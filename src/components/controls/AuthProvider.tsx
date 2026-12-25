"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
} from "firebase/auth";
import { getFirebaseClient, isFirebaseConfigured } from "@/lib/firebase/client";

export type OperatorRole = "DISPATCHER" | "HOSPITAL_OFFICER";

export interface AuthSession {
  email: string;
  role: OperatorRole;
  mode: "FIREBASE_AUTH" | "LOCAL_SESSION";
  facilityId?: string;
}

interface AuthContextValue {
  session: AuthSession | null;
  loading: boolean;
  firebaseEnabled: boolean;
  signIn: (
    email: string,
    password: string,
    role: OperatorRole,
    facilityId?: string
  ) => Promise<void>;
  signInWithGoogle: (
    role: OperatorRole,
    facilityId?: string
  ) => Promise<void>;
  signOut: () => Promise<void>;
}

const LOCAL_AUTH_KEY = "prana_tpl_operator_session";

const AuthContext = createContext<AuthContextValue>({
  session: null,
  loading: false,
  firebaseEnabled: false,
  signIn: async () => {},
  signInWithGoogle: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const firebaseEnabled = isFirebaseConfigured();

  useEffect(() => {
    if (firebaseEnabled) {
      const { app } = getFirebaseClient();
      if (app) {
        const auth = getAuth(app);
        const unsub = onAuthStateChanged(auth, (user) => {
          if (user?.email) {
            let storedRole: OperatorRole = "DISPATCHER";
            let storedFacility: string | undefined;
            try {
              const raw = window.localStorage.getItem(LOCAL_AUTH_KEY);
              if (raw) {
                const parsed = JSON.parse(raw) as Partial<AuthSession>;
                if (parsed.role === "HOSPITAL_OFFICER" || parsed.role === "DISPATCHER") {
                  storedRole = parsed.role;
                }
                storedFacility = parsed.facilityId;
              }
            } catch {
              // ignore storage errors
            }
            setSession({
              email: user.email,
              role: storedRole,
              facilityId: storedFacility,
              mode: "FIREBASE_AUTH",
            });
          } else {
            setSession(null);
          }
          setLoading(false);
        });
        return () => unsub();
      }
    }

    try {
      const raw = window.localStorage.getItem(LOCAL_AUTH_KEY);
      if (raw) {
        setSession(JSON.parse(raw) as AuthSession);
      }
    } catch {
      // ignore storage errors
    }
    setLoading(false);
  }, [firebaseEnabled]);

  const signIn = useCallback(
    async (
      email: string,
      password: string,
      role: OperatorRole,
      facilityId?: string
    ) => {
      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail || !trimmedEmail.includes("@")) {
        throw new Error("Enter a valid operator email address.");
      }
      if (password.length < 6) {
        throw new Error("Password must be at least 6 characters.");
      }

      if (firebaseEnabled) {
        const { app } = getFirebaseClient();
        if (app) {
          const auth = getAuth(app);
          await signInWithEmailAndPassword(auth, trimmedEmail, password);
          const next: AuthSession = {
            email: trimmedEmail,
            role,
            facilityId,
            mode: "FIREBASE_AUTH",
          };
          try {
            window.localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          setSession(next);
          return;
        }
      }

      // Local operator session (never stores password)
      const next: AuthSession = {
        email: trimmedEmail,
        role,
        facilityId,
        mode: "LOCAL_SESSION",
      };
      try {
        window.localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      setSession(next);
    },
    [firebaseEnabled]
  );

  const signInWithGoogle = useCallback(
    async (role: OperatorRole, facilityId?: string) => {
      if (!firebaseEnabled) {
        throw new Error(
          "Configure NEXT_PUBLIC_FIREBASE_* env vars and enable Google Sign-In in Firebase Console."
        );
      }
      const { app } = getFirebaseClient();
      if (!app) {
        throw new Error("Firebase client failed to initialize.");
      }
      const auth = getAuth(app);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      let signedInUser = null;
      try {
        const cred = await signInWithPopup(auth, provider);
        signedInUser = cred.user;
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";
        // If COOP or popup timing fires popup-closed-by-user after auth succeeded, accept currentUser.
        if (code === "auth/popup-closed-by-user" && auth.currentUser) {
          signedInUser = auth.currentUser;
        } else {
          throw err;
        }
      }
      const next: AuthSession = {
        email: signedInUser.email ?? "google-operator@pranatpl",
        role,
        facilityId,
        mode: "FIREBASE_AUTH",
      };
      try {
        window.localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      setSession(next);
    },
    [firebaseEnabled]
  );

  const signOut = useCallback(async () => {
    try {
      window.localStorage.removeItem(LOCAL_AUTH_KEY);
    } catch {
      // ignore storage errors
    }
    if (firebaseEnabled) {
      const { app } = getFirebaseClient();
      if (app) {
        await firebaseSignOut(getAuth(app));
      }
    }
    setSession(null);
  }, [firebaseEnabled]);

  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        firebaseEnabled,
        signIn,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

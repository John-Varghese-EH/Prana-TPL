import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const REQUIRED_KEYS: ReadonlyArray<readonly [keyof typeof firebaseConfig, string]> = [
  ["apiKey", "NEXT_PUBLIC_FIREBASE_API_KEY"],
  ["projectId", "NEXT_PUBLIC_FIREBASE_PROJECT_ID"],
  ["appId", "NEXT_PUBLIC_FIREBASE_APP_ID"],
];

let loggedMissingEnv = false;

export function getMissingFirebaseEnvVars(): string[] {
  return REQUIRED_KEYS.filter(([k]) => !firebaseConfig[k]).map(([, envName]) => envName);
}

export function isFirebaseConfigured(): boolean {
  return getMissingFirebaseEnvVars().length === 0;
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseClient(): { app: FirebaseApp | null; db: Firestore | null } {
  if (!isFirebaseConfigured()) {
    if (typeof window !== "undefined" && !loggedMissingEnv) {
      loggedMissingEnv = true;
      console.info(
        `[PranaTPL] Firestore offline (local mode). Missing env vars: ${getMissingFirebaseEnvVars().join(", ")}`
      );
    }
    return { app: null, db: null };
  }

  if (cachedApp && cachedDb) {
    return { app: cachedApp, db: cachedDb };
  }

  const isBrowser = typeof window !== "undefined";
  const alreadyInitialized = getApps().length > 0;
  cachedApp = alreadyInitialized ? getApp() : initializeApp(firebaseConfig);

  try {
    if (isBrowser && !alreadyInitialized) {
      cachedDb = initializeFirestore(cachedApp, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } else {
      cachedDb = getFirestore(cachedApp);
    }
  } catch {
    cachedDb = getFirestore(cachedApp);
  }

  return { app: cachedApp, db: cachedDb };
}

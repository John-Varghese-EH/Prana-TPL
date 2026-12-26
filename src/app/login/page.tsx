"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, Lock, ShieldCheck } from "lucide-react";
import {
  useAuth,
  type OperatorRole,
} from "@/components/controls/AuthProvider";
import { GlassSegmentedControl } from "@/components/controls/GlassSegmentedControl";
import { PranaLogo } from "@/components/layout/PranaLogo";
import { TopNav } from "@/components/layout/TopNav";
import { NH16_HOSPITALS } from "@/lib/data/nh16Hospitals";

export default function LoginPage() {
  const router = useRouter();
  const { signIn, signInWithGoogle, firebaseEnabled } = useAuth();
  const [role, setRole] = useState<OperatorRole>("DISPATCHER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [facilityId, setFacilityId] = useState(NH16_HOSPITALS[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle(
        role,
        role === "HOSPITAL_OFFICER" ? facilityId : undefined
      );
      router.push(role === "HOSPITAL_OFFICER" ? "/hospital" : "/dispatch");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn(
        email,
        password,
        role,
        role === "HOSPITAL_OFFICER" ? facilityId : undefined
      );
      router.push(role === "HOSPITAL_OFFICER" ? "/hospital" : "/dispatch");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#F2F2F7] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      <TopNav />

      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:py-16">
        <div className="prana-tray-light">
          <div className="prana-card-light p-6 sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <PranaLogo size="md" showWordmark={false} />
              <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/25 bg-[#ECFDF5] px-2.5 py-1 font-mono-data text-[10px] font-semibold text-[#047857]">
                <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                {firebaseEnabled ? "Firebase Auth" : "Local Session"}
              </span>
            </div>

            <h1 className="text-xl font-semibold tracking-[-0.025em] text-[#09090B]">
              Operator Sign In
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
              Sign in for 108/112 Dispatch Command or Hospital ER Nodal Officer
              access. Field Triage stays open without login for bystanders.
            </p>

            <div className="mt-5">
              <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                Role
              </div>
              <GlassSegmentedControl
                ariaLabel="Operator role"
                height={38}
                value={role}
                onChange={(val) => setRole(val as OperatorRole)}
                options={[
                  { value: "DISPATCHER", label: "Dispatcher" },
                  { value: "HOSPITAL_OFFICER", label: "Hospital ER" },
                ]}
              />
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1 block text-xs font-medium text-[#09090B]"
                >
                  Operator Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@health.gov.in"
                  className="w-full rounded-xl border border-[#D4D4D8] bg-zinc-50 px-3 py-2.5 text-xs text-zinc-950 focus:border-[#2563EB] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1 block text-xs font-medium text-[#09090B]"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-[#D4D4D8] bg-zinc-50 px-3 py-2.5 text-xs text-zinc-950 focus:border-[#2563EB] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA]"
                />
              </div>

              {role === "HOSPITAL_OFFICER" && (
                <div>
                  <label
                    htmlFor="login-facility"
                    className="mb-1 block text-xs font-medium text-[#09090B]"
                  >
                    Assigned Facility
                  </label>
                  <select
                    id="login-facility"
                    value={facilityId}
                    onChange={(e) => setFacilityId(e.target.value)}
                    className="w-full rounded-xl border border-[#D4D4D8] bg-zinc-50 px-3 py-2.5 text-xs text-zinc-950 focus:border-[#2563EB] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA]"
                  >
                    {NH16_HOSPITALS.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="prana-btn-dark prana-press flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 text-xs font-semibold disabled:opacity-60"
              >
                <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                {submitting ? "Signing in..." : "Sign In"}
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>

              <div className="flex items-center gap-3 py-1">
                <span className="h-px flex-1 bg-black/[0.08]" />
                <span className="font-mono-data text-[10px] uppercase tracking-[0.08em] text-[#71717A]">
                  or
                </span>
                <span className="h-px flex-1 bg-black/[0.08]" />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleSignIn}
                className="prana-press flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-full border border-[#D4D4D8] bg-white px-5 text-xs font-semibold text-[#09090B] shadow-sm hover:bg-[#FAFAFA] disabled:opacity-60"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </button>
            </form>

            <div className="mt-5 border-t border-black/[0.06] pt-4 text-center text-[11px] text-[#52525B]">
              Bystander at a crash site?{" "}
              <Link href="/triage" className="font-semibold text-[#2563EB] hover:underline">
                Open Field Triage without login
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

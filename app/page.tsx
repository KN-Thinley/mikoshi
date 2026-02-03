"use client";

import { FormEvent, useEffect, useState } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useConvexAuth,
} from "convex/react";
import { useRouter } from "next/navigation";

export default function Home() {
  const { signIn } = useAuthActions();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const router = useRouter();

  const [authMode, setAuthMode] = useState<"signIn" | "signUp">("signIn");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [toast, setToast] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!authEmail.trim() || !authPassword.trim()) return;

    setAuthLoading(true);
    setAuthError("");
    setToast(null);
    try {
      const result = await signIn("password", {
        flow: authMode,
        email: authEmail.trim(),
        password: authPassword,
      });
      if (result.signingIn) {
        setToast({
          tone: "success",
          message: "Signed in. Redirecting to dashboard…",
        });
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to sign in.";
      setAuthError(message);
      setToast({ tone: "error", message });
    } finally {
      setAuthLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {toast ? (
        <div className="fixed right-6 top-6 z-50 rounded-2xl border border-surface-border bg-surface px-4 py-3 text-xs shadow-sm">
          <span
            className={`font-semibold ${
              toast.tone === "success" ? "text-success" : "text-danger"
            }`}
          >
            {toast.message}
          </span>
        </div>
      ) : null}
      <AuthLoading>
        <div className="flex min-h-screen items-center justify-center px-6">
          <div className="rounded-2xl border border-surface-border bg-surface px-8 py-6 text-sm text-muted shadow-sm">
            Establishing secure session…
          </div>
        </div>
      </AuthLoading>

      <Unauthenticated>
        <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-12 px-6 py-16 lg:flex-row lg:items-center">
          <div className="flex-1 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
              <span className="font-logo text-base tracking-[0.2em]">
                神蔵
              </span>
            </p>
            <h1 className="font-display text-4xl leading-tight text-foreground md:text-5xl">
              A clean vault for your environment keys.
            </h1>
            <p className="max-w-xl text-base text-muted md:text-lg">
              Keep secrets organized, audited, and instantly accessible. Built
              for teams who demand trust and clarity.
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-muted">
              {[
                "Encrypted at rest",
                "Role-based access",
                "Versioned history",
                "Audit log ready",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-surface-border bg-surface px-3 py-2"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="w-full max-w-md">
            <div className="rounded-3xl border border-surface-border bg-surface px-6 py-8 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-muted">
                    Access
                  </p>
                  <h2 className="mt-2 font-display text-2xl">Sign in</h2>
                </div>
                <div className="rounded-full border border-surface-border bg-surface px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-muted">
                  {authMode}
                </div>
              </div>

              <div className="mt-6 flex rounded-full border border-surface-border bg-surface p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setAuthMode("signIn")}
                  className={`flex-1 rounded-full px-4 py-2 transition ${
                    authMode === "signIn"
                      ? "bg-foreground text-background"
                      : "text-muted"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode("signUp")}
                  className={`flex-1 rounded-full px-4 py-2 transition ${
                    authMode === "signUp"
                      ? "bg-foreground text-background"
                      : "text-muted"
                  }`}
                >
                  Sign up
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="text-xs uppercase tracking-[0.3em] text-muted">
                    Email
                  </label>
                  <input
                    className="mt-2 w-full rounded-2xl border border-surface-border bg-surface px-4 py-3 text-sm text-foreground outline-none transition focus:border-foreground"
                    placeholder="you@company.com"
                    value={authEmail}
                    onChange={(event) => setAuthEmail(event.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-[0.3em] text-muted">
                    Password
                  </label>
                  <input
                    type="password"
                    className="mt-2 w-full rounded-2xl border border-surface-border bg-surface px-4 py-3 text-sm text-foreground outline-none transition focus:border-foreground"
                    placeholder="••••••••"
                    value={authPassword}
                    onChange={(event) => setAuthPassword(event.target.value)}
                  />
                </div>
                {authError ? (
                  <p className="text-xs text-danger">{authError}</p>
                ) : null}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-2xl bg-foreground px-4 py-3 text-xs font-semibold uppercase tracking-[0.3em] text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {authLoading ? "Verifying…" : "Continue"}
                </button>
              </form>
              <p className="mt-6 text-xs text-muted">
                Sessions are encrypted and stored securely with Convex Auth.
              </p>
            </div>
          </div>
        </div>
      </Unauthenticated>

      <Authenticated>
        <div className="flex min-h-screen items-center justify-center px-6">
          <div className="rounded-2xl border border-surface-border bg-surface px-8 py-6 text-sm text-muted shadow-sm">
            Redirecting to your dashboard…
          </div>
        </div>
      </Authenticated>
    </div>
  );
}

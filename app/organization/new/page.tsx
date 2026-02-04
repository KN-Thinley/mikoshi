"use client";

import { FormEvent, useEffect, useState } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useConvexAuth,
} from "convex/react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/api";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AppHeader } from "@/components/app-header";

export default function NewOrganizationPage() {
  const { signOut } = useAuthActions();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const router = useRouter();

  const createOrganization = useMutation(api.organizations.create);

  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, isLoading, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const orgId = await createOrganization({ name: name.trim() });
      if (orgId) {
        router.push(`/dashboard/org/${orgId.toString()}`);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 bg-gradient" />
      <div className="relative">
        <AuthLoading>
          <div className="flex min-h-screen items-center justify-center px-6">
            <div className="rounded-2xl border border-surface-border bg-surface px-8 py-6 text-sm text-muted shadow-sm">
              Loading dashboard…
            </div>
          </div>
        </AuthLoading>

        <Unauthenticated>
          <div className="flex min-h-screen items-center justify-center px-6">
            <div className="rounded-3xl border border-surface-border bg-surface px-8 py-8 text-center shadow-sm">
              <p className="text-sm text-muted">You are signed out.</p>
              <Button
                type="button"
                onClick={() => router.push("/")}
                className="mt-4"
              >
                Return home
              </Button>
            </div>
          </div>
        </Unauthenticated>

        <Authenticated>
          <AppHeader
            pageLabel="New Organization"
            rightSlot={
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((open) => !open)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-surface-border bg-surface text-xs font-semibold text-foreground transition hover:bg-surface-strong"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                >
                  MK
                </button>
                {userMenuOpen && (
                  <div
                    className="absolute right-0 top-12 z-30 w-48 rounded-2xl border border-surface-border bg-surface p-2 text-sm shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]"
                    role="menu"
                  >
                    <button
                      type="button"
                      className="flex w-full items-center rounded-xl px-3 py-2 text-left text-sm text-foreground transition hover:bg-surface-strong"
                    >
                      User settings
                    </button>
                    <button
                      type="button"
                      onClick={() => signOut()}
                      className="mt-1 flex w-full items-center rounded-xl px-3 py-2 text-left text-sm text-danger transition hover:bg-danger/10"
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            }
          />

          <main className="w-full px-4 py-10 pt-16">
            <div className="mx-auto max-w-xl">
              <Card className="rounded-lg">
                <CardHeader>
                  <CardTitle className="font-semibold">
                    Create organization
                  </CardTitle>
                  <CardDescription>
                    Set up a workspace for your team.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
                        Organization name
                      </label>
                      <Input
                        className="mt-2 rounded-lg"
                        placeholder="Mikoshi Labs"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                      />
                    </div>
                    <Button
                      type="submit"
                      variant="accent"
                      disabled={submitting}
                      className="w-full rounded-lg  "
                    >
                      {submitting ? "Creating…" : "Create organization"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </main>
        </Authenticated>
      </div>
    </div>
  );
}

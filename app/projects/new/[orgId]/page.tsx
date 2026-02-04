"use client";

import { FormEvent, use, useEffect, useMemo, useRef, useState } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useConvexAuth,
} from "convex/react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/api";
import { useRouter } from "next/navigation";
import type { Organization } from "../../../../types";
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
import { Check, Code, Plus } from "lucide-react";

export default function NewProjectPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { signOut } = useAuthActions();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const router = useRouter();
  const { orgId: routeOrgId } = use(params);

  const organizations = useQuery(api.organizations.list) as
    | Organization[]
    | undefined;
  const createProject = useMutation(api.projects.create);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [orgId, setOrgId] = useState<string>(routeOrgId ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [error, setError] = useState("");
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const orgMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const orderedOrganizations = useMemo(() => {
    if (!organizations) return [];
    return [...organizations].sort((a, b) =>
      (a.name ?? "").localeCompare(b.name ?? "")
    );
  }, [organizations]);

  const selectedOrganization = useMemo(
    () => organizations?.find((org) => org._id === orgId) ?? null,
    [organizations, orgId]
  );

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    if (routeOrgId && routeOrgId !== orgId) {
      setOrgId(routeOrgId);
      return;
    }
    if (!orgId && orderedOrganizations.length > 0) {
      setOrgId(orderedOrganizations[0]._id);
    }
  }, [orgId, orderedOrganizations, routeOrgId]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (
        orgMenuOpen &&
        orgMenuRef.current &&
        !orgMenuRef.current.contains(target)
      ) {
        setOrgMenuOpen(false);
      }
      if (
        userMenuOpen &&
        userMenuRef.current &&
        !userMenuRef.current.contains(target)
      ) {
        setUserMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [orgMenuOpen, userMenuOpen]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !orgId) return;
    setSubmitting(true);
    setError("");
    try {
      await createProject({
        name: name.trim(),
        description: description.trim() || undefined,
        repoUrl: repoUrl.trim() || undefined,
        orgId,
      });
      router.push(`/dashboard/org/${orgId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create project."
      );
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
            pageLabel={
              <div className="flex items-center gap-2">
                <div className="relative" ref={orgMenuRef}>
                  <button
                    type="button"
                    onClick={() => setOrgMenuOpen((open) => !open)}
                    className="flex items-center gap-1 text-sm font-semibold text-foreground"
                    aria-haspopup="menu"
                    aria-expanded={orgMenuOpen}
                  >
                    <span>{selectedOrganization?.name ?? "Organization"}</span>
                    <Code className="h-3 w-3 rotate-90" />
                  </button>
                  {orgMenuOpen && (
                    <div
                      className="absolute left-10 top-7 z-30 w-66 rounded-lg border border-surface-border bg-surface p-2 text-sm shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]"
                      role="menu"
                    >
                      {organizations?.map((org) => (
                        <button
                          key={org._id}
                          type="button"
                          onClick={() => {
                            setOrgMenuOpen(false);
                            router.push(`/projects/new/${org._id}`);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-surface-strong"
                        >
                          <span>{org.name}</span>
                          {org._id === orgId ? (
                            <span className="text-xs text-muted">
                              <Check className="h-3 w-3" />
                            </span>
                          ) : null}
                        </button>
                      ))}
                      <div className="h-0.5 bg-background" />
                      <div className="py-1">
                        <button
                          type="button"
                          onClick={() => {
                            setOrgMenuOpen(false);
                            router.push("/dashboard");
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-1 text-left text-xs transition hover:bg-surface-strong"
                        >
                          <span>All Organizations</span>
                        </button>
                      </div>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setOrgMenuOpen(false);
                            router.push("/organization/new");
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-1 text-left text-sm transition hover:bg-surface-strong"
                        >
                          <Plus className="h-3 w-3" />
                          <span>New organization</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <span className="text-sm text-muted">/</span>
                <span>New Project</span>
              </div>
            }
            rightSlot={
              <div className="relative flex items-center" ref={userMenuRef}>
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
                    Create project
                  </CardTitle>
                  <CardDescription>
                    Add a new project to an organization.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
                        Project name
                      </label>
                      <Input
                        className="mt-2 rounded-lg"
                        placeholder="Vault API"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
                        Description
                      </label>
                      <Input
                        className="mt-2 rounded-lg"
                        placeholder="Secure secrets vault"
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
                        Repository URL
                      </label>
                      <Input
                        className="mt-2 rounded-lg"
                        placeholder="https://github.com/org/project"
                        value={repoUrl}
                        onChange={(event) => setRepoUrl(event.target.value)}
                      />
                    </div>
                    {error ? (
                      <div className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs text-danger">
                        {error}
                      </div>
                    ) : null}
                    <Button
                      type="submit"
                      variant="accent"
                      disabled={submitting || !name.trim() || !orgId}
                      className="w-full rounded-lg"
                    >
                      {submitting ? "Creating…" : "Create project"}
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

"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useConvexAuth,
} from "convex/react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../../convex/api";
import { useRouter } from "next/navigation";
import type { Organization } from "../../../../../types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { AppHeader } from "@/components/app-header";
import { Check, Code, Plus } from "lucide-react";

function IconUsers(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path
        d="M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3ZM8 12a3 3 0 1 1 3-3 3 3 0 0 1-3 3Zm8 2c2.5 0 5 1.2 5 3v2H11v-2c0-1.8 2.5-3 5-3Zm-8 1c-2.5 0-5 1.2-5 3v1h8v-1c0-1.8-2.5-3-5-3Z"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconFolder(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path
        d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5v-9Z"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconSettings(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
      <path
        d="M12 8.5a3.5 3.5 0 1 0 3.5 3.5A3.5 3.5 0 0 0 12 8.5Zm8.5 3.5a7.8 7.8 0 0 0-.1-1.3l2-1.6-2-3.4-2.4.9a8.7 8.7 0 0 0-2.2-1.3L13.5 2h-3L9.7 5.3a8.7 8.7 0 0 0-2.2 1.3l-2.4-.9-2 3.4 2 1.6A7.8 7.8 0 0 0 5 12c0 .4 0 .9.1 1.3l-2 1.6 2 3.4 2.4-.9a8.7 8.7 0 0 0 2.2 1.3L10.5 22h3l.8-3.3a8.7 8.7 0 0 0 2.2-1.3l2.4.9 2-3.4-2-1.6a7.8 7.8 0 0 0 .1-1.3Z"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function OrganizationSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { signOut } = useAuthActions();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const router = useRouter();
  const { id } = use(params);

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [deleteOrgOpen, setDeleteOrgOpen] = useState(false);
  const [deleteOrgName, setDeleteOrgName] = useState("");
  const [deleteOrgLoading, setDeleteOrgLoading] = useState(false);
  const [deleteOrgError, setDeleteOrgError] = useState("");
  const orgMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const organizations = useQuery(api.organizations.list) as
    | Organization[]
    | undefined;
  const removeOrganization = useMutation(api.organizations.remove);

  const selectedOrganization = useMemo(
    () => organizations?.find((org) => org._id === id) ?? null,
    [organizations, id]
  );

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, isLoading, router]);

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

  function openDeleteOrgModal() {
    setDeleteOrgOpen(true);
    setDeleteOrgName("");
    setDeleteOrgError("");
  }

  function closeDeleteOrgModal() {
    setDeleteOrgOpen(false);
    setDeleteOrgName("");
    setDeleteOrgError("");
    setDeleteOrgLoading(false);
  }

  async function confirmDeleteOrganization() {
    if (!id) return;
    setDeleteOrgLoading(true);
    setDeleteOrgError("");
    try {
      await removeOrganization({ orgId: id });
      closeDeleteOrgModal();
      router.push("/dashboard");
    } catch (error) {
      setDeleteOrgError(
        error instanceof Error ? error.message : "Unable to delete organization."
      );
      setDeleteOrgLoading(false);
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
                          router.push(`/dashboard/org/settings/${org._id}`);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-surface-strong"
                        )}
                      >
                        <span>{org.name}</span>
                        {org._id === id ? (
                          <span className="text-xs text-muted">
                            <Check className="w-3 h-3" />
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

                    <div className="h-0.5 bg-background" />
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
            }
            searchValue={projectSearch}
            onSearchChange={setProjectSearch}
            searchPlaceholder="Search settings"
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
                    className="absolute right-0 top-12 z-30 w-48 rounded-lg border border-surface-border bg-surface p-2 text-sm shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]"
                    role="menu"
                  >
                    <button
                      type="button"
                      className="flex w-full items-center rounded-lg px-3 py-1 text-left text-sm text-foreground transition hover:bg-surface-strong"
                    >
                      User settings
                    </button>
                    <button
                      type="button"
                      onClick={() => signOut()}
                      className="mt-1 flex w-full items-center rounded-lg px-3 py-1 text-left text-sm text-danger transition hover:bg-danger/10"
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            }
          />

          <main className="w-full">
            <div className="relative">
              <aside className="group/sidebar fixed left-0 top-13 bottom-0 z-30 w-12 overflow-hidden transition-all duration-200 hover:w-56">
                <div className="flex h-full flex-col  border-r border-surface-border bg-surface p-2 shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]">
                  <button
                    type="button"
                    aria-label="Projects"
                    onClick={() => router.push(`/dashboard/org/${id}`)}
                    className={cn(
                      "flex items-center gap-2 rounded-md p-2 text-left text-sm transition text-foreground/70",
                      "text-muted hover:bg-surface-strong/60"
                    )}
                  >
                    <IconFolder className="h-4 w-4 shrink-0 text-foreground opacity-100" />
                    <span className="max-w-0 overflow-hidden whitespace-nowrap font-semibold opacity-0 transition-[max-width,opacity] duration-200 group-hover/sidebar:max-w-xs group-hover/sidebar:opacity-100">
                      Projects
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Team"
                    onClick={() => router.push(`/dashboard/org/teams/${id}`)}
                    className={cn(
                      "flex items-center gap-2 rounded-md p-2 text-left text-sm transition text-foreground/70",
                      "text-muted hover:bg-surface-strong/60"
                    )}
                  >
                    <IconUsers className="h-4 w-4 shrink-0 text-foreground opacity-100" />
                    <span className="max-w-0 overflow-hidden whitespace-nowrap font-semibold opacity-0 transition-[max-width,opacity] duration-200 group-hover/sidebar:max-w-xs group-hover/sidebar:opacity-100">
                      Team
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Organization settings"
                    onClick={() => router.push(`/dashboard/org/settings/${id}`)}
                    className={cn(
                      "flex items-center gap-2 rounded-md p-2 text-left text-sm transition text-foreground/70",
                      "bg-surface-strong text-foreground"
                    )}
                  >
                    <IconSettings className="h-4 w-4 shrink-0 text-foreground opacity-100" />
                    <span className="max-w-0 overflow-hidden whitespace-nowrap font-semibold opacity-0 transition-[max-width,opacity] duration-200 group-hover/sidebar:max-w-xs group-hover/sidebar:opacity-100">
                      Settings
                    </span>
                  </button>
                </div>
              </aside>

              <div className="space-y-6 pl-24 pr-6 py-8">
                <div>
                  <h1 className="text-2xl font-semibold">Settings</h1>
                  <p className="text-sm text-muted">
                    {selectedOrganization
                      ? `Update settings for ${selectedOrganization.name}.`
                      : "Choose an organization to update settings."}
                  </p>
                </div>

                <Card>
                  <CardHeader>
                    <div className="flex flex-col gap-2">
                      <CardTitle className="font-semibold">
                        Organization details
                      </CardTitle>
                      <CardDescription>
                        Change the organization name or ownership.
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <Separator />
                  <CardContent className="pt-6 space-y-4">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
                        Organization name
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <Input
                          className="flex-1"
                          defaultValue={selectedOrganization?.name ?? ""}
                          placeholder="Organization name"
                          disabled
                        />
                        <Button variant="accent" disabled>
                          Save name
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
                        Transfer ownership
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <Input
                          className="flex-1"
                          placeholder="new-owner@company.com"
                          disabled
                        />
                        <Button variant="accent" disabled>
                          Transfer
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex flex-col gap-2">
                      <CardTitle className="font-semibold text-danger">
                        Danger zone
                      </CardTitle>
                      <CardDescription>
                        Deleting an organization is permanent.
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <Separator />
                  <CardContent className="pt-6">
                    <Button
                      variant="ghost"
                      className="text-danger"
                      onClick={openDeleteOrgModal}
                    >
                      Delete organization
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </Authenticated>
      </div>
      {deleteOrgOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-6"
          onClick={closeDeleteOrgModal}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-surface-border bg-surface p-6 shadow-[0_30px_80px_-50px_rgba(15,23,42,0.6)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="space-y-2">
              <p className="text-lg font-semibold text-foreground">
                Delete organization
              </p>
              <p className="text-sm text-muted">
                Type{" "}
                <span className="font-semibold text-foreground">
                  {selectedOrganization?.name ?? "Organization"}
                </span>{" "}
                to confirm deletion. This removes all projects and members.
              </p>
            </div>
            <div className="mt-4 space-y-2">
              <input
                className="w-full rounded-2xl border border-surface-border bg-surface px-4 py-3 text-sm text-foreground outline-none transition focus:border-foreground/40"
                placeholder="Type organization name"
                value={deleteOrgName}
                onChange={(event) => setDeleteOrgName(event.target.value)}
              />
              {deleteOrgError ? (
                <div className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs text-danger">
                  {deleteOrgError}
                </div>
              ) : null}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
              <Button type="button" variant="ghost" onClick={closeDeleteOrgModal}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="accent"
                disabled={
                  deleteOrgLoading ||
                  deleteOrgName.trim() !==
                    (selectedOrganization?.name ?? "Organization")
                }
                onClick={confirmDeleteOrganization}
              >
                {deleteOrgLoading ? "Deleting…" : "Delete organization"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

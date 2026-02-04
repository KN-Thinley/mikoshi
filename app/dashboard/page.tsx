"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useConvexAuth,
} from "convex/react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/api";
import { useRouter } from "next/navigation";
import type { Organization } from "../../types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { AppHeader } from "@/components/app-header";
import { Plus } from "lucide-react";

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

export default function DashboardPage() {
  const { signOut } = useAuthActions();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const router = useRouter();

  const [orgSearch, setOrgSearch] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const organizations = useQuery(api.organizations.list) as
    | Organization[]
    | undefined;
  const organizationCount = useMemo(
    () => organizations?.length ?? 0,
    [organizations]
  );
  const filteredOrganizations = useMemo(() => {
    if (!organizations) return organizations;
    const query = orgSearch.trim().toLowerCase();
    if (!query) return organizations;
    return organizations.filter((org) =>
      org.name.toLowerCase().includes(query)
    );
  }, [orgSearch, organizations]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, isLoading, router]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_15%_0%,rgba(156,29,20,0.18)_0%,rgba(245,245,247,0)_60%),radial-gradient(35%_50%_at_85%_5%,rgba(212,175,55,0.14)_0%,rgba(245,245,247,0)_55%)]" />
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
            pageLabel="Organizations"
            searchValue={orgSearch}
            onSearchChange={setOrgSearch}
            searchPlaceholder="Search organizations"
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

          <main className="w-full px-4 py-8 pt-16">
            <div className="mx-auto max-w-5xl space-y-6">
              <Card className="rounded-lg bg-transparent border-none shadow-none">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <CardTitle className="font-semibold">
                        Your Organizations
                      </CardTitle>
                      <CardDescription>
                        Teams live inside organizations.
                      </CardDescription>
                    </div>
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      onClick={() => router.push("/organization/new")}
                      className="flex gap-2 rounded-lg text-sm"
                    >
                      <Plus className="h-2 w-2" />
                      <p className="text-[8px]">New organization</p>
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <span className="rounded-2xl border border-surface-border bg-surface px-3 py-2">
                      {organizationCount} total
                    </span>
                  </div>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {organizations === undefined && (
                      <div className="rounded-2xl border border-surface-border bg-surface px-4 py-4 text-sm text-muted">
                        Syncing organizations…
                      </div>
                    )}
                    {filteredOrganizations &&
                      filteredOrganizations.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-surface-border bg-surface px-4 py-6 text-sm text-muted">
                          No organizations match your search.
                        </div>
                      )}
                    {filteredOrganizations?.map((org) => (
                      <button
                        key={org._id}
                        type="button"
                        onClick={() => router.push(`/dashboard/org/${org._id}`)}
                        className={cn(
                          "group rounded-lg border border-surface-border bg-surface px-4 py-4 text-left shadow-sm transition hover:border-foreground/30 hover:bg-surface-strong cursor-pointer"
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-surface-border bg-surface">
                            <IconUsers className="h-5 w-5" />
                          </div>
                          <Badge>{org.role ?? "member"}</Badge>
                        </div>
                        <p className="mt-4 text-lg font-semibold text-foreground">
                          {org.name}
                        </p>
                        <p className="mt-2 text-xs text-muted">
                          Shared workspace access
                        </p>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </Authenticated>
      </div>
    </div>
  );
}

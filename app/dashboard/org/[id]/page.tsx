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
import { api } from "../../../../convex/api";
import { useRouter } from "next/navigation";
import type { Organization, Project } from "../../../../types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { AppHeader } from "@/components/app-header";
import {
  Check,
  Code,
  LayoutGrid,
  List,
  MoreVertical,
  Plus,
  Trash2,
} from "lucide-react";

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

export default function OrganizationPage({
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
  const [projectView, setProjectView] = useState<"cards" | "table">("cards");
  const [projectMenuOpenId, setProjectMenuOpenId] = useState<string | null>(
    null
  );
  const [deleteProjectTarget, setDeleteProjectTarget] =
    useState<Project | null>(null);
  const [deleteProjectName, setDeleteProjectName] = useState("");
  const [deleteProjectLoading, setDeleteProjectLoading] = useState(false);
  const [deleteProjectError, setDeleteProjectError] = useState("");
  const orgMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const organizations = useQuery(api.organizations.list) as
    | Organization[]
    | undefined;
  const projects = useQuery(api.projects.list, id ? { orgId: id } : "skip") as
    | Project[]
    | undefined;
  const removeProject = useMutation(api.projects.remove);
  const selectedOrganization = useMemo(
    () => organizations?.find((org) => org._id === id) ?? null,
    [organizations, id]
  );

  const filteredProjects = useMemo(() => {
    if (!projects) return projects;
    const query = projectSearch.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter((project) => {
      const name = project.name?.toLowerCase() ?? "";
      const description = project.description?.toLowerCase() ?? "";
      const repo = project.repoUrl?.toLowerCase() ?? "";
      return (
        name.includes(query) ||
        description.includes(query) ||
        repo.includes(query)
      );
    });
  }, [projectSearch, projects]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      const element = event.target as Element | null;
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
      if (
        projectMenuOpenId &&
        element &&
        !element.closest("[data-project-menu]")
      ) {
        setProjectMenuOpenId(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [orgMenuOpen, projectMenuOpenId, userMenuOpen]);

  function openDeleteProjectModal(project: Project) {
    setDeleteProjectTarget(project);
    setDeleteProjectName("");
    setDeleteProjectError("");
  }

  function closeDeleteProjectModal() {
    setDeleteProjectTarget(null);
    setDeleteProjectName("");
    setDeleteProjectError("");
    setDeleteProjectLoading(false);
  }

  async function confirmDeleteProject() {
    if (!deleteProjectTarget) return;
    setDeleteProjectLoading(true);
    setDeleteProjectError("");
    try {
      await removeProject({ projectId: deleteProjectTarget._id });
      closeDeleteProjectModal();
    } catch (error) {
      setDeleteProjectError(
        error instanceof Error ? error.message : "Unable to delete project."
      );
      setDeleteProjectLoading(false);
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
                          router.push(`/dashboard/org/${org._id}`);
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
            searchPlaceholder="Search projects"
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

          <main className="w-full pt-12">
            <div className="relative">
              <aside className="group/sidebar fixed left-0 top-13 bottom-0 z-30 w-12 overflow-hidden transition-all duration-200 hover:w-56">
                <div className="flex h-full flex-col border-r border-surface-border bg-surface p-2 shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]">
                  <button
                    type="button"
                    aria-label="Projects"
                    onClick={() => router.push(`/dashboard/org/${id}`)}
                    className={cn(
                      "flex items-center gap-2 rounded-md p-2 text-left text-sm transition text-foreground/70",
                      "bg-surface-strong text-foreground"
                    )}
                  >
                    <IconFolder className="h-4 w-4 shrink-0 text-foreground opacity-100" />
                    <span className="max-w-0 overflow-hidden whitespace-nowrap font-semibold opacity-0 transition-[max-width,opacity] duration-200 group-hover/sidebar:max-w-xs group-hover/sidebar:bg-surface-strong group-hover/sidebar:opacity-100">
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
                      "text-muted hover:bg-surface-strong/60"
                    )}
                  >
                    <IconSettings className="h-4 w-4 shrink-0 text-foreground opacity-100" />
                    <span className="max-w-0 overflow-hidden whitespace-nowrap font-semibold opacity-0 transition-[max-width,opacity] duration-200 group-hover/sidebar:max-w-xs group-hover/sidebar:opacity-100">
                      Settings
                    </span>
                  </button>
                </div>
              </aside>

              <div className="space-y-6 pl-24 pr-6 py-8 flex justify-center flex-col items-center">
                <div className="flex flex-wrap items-center justify-between gap-4 w-2/3">
                  <div className="justify-start items-start">
                    <h1 className="text-2xl font-semibold text-start">
                      Projects
                    </h1>
                    <p className="text-sm text-muted">
                      {selectedOrganization
                        ? `in ${selectedOrganization.name}.`
                        : "Choose an organization to view projects."}
                    </p>
                  </div>
                </div>

                <Card className="border-none bg-transparent shadow-none w-2/3">
                  <CardHeader className="!px-0">
                    <div className="flex flex-wrap items-center justify-end gap-3 w-full">
                      <div className="flex items-center rounded-lg border border-surface-border bg-surface p-1 text-xs shadow-sm">
                        <button
                          type="button"
                          onClick={() => setProjectView("cards")}
                          className={cn(
                            "flex items-center gap-1 rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.3em] transition",
                            projectView === "cards"
                              ? "bg-surface-strong text-foreground"
                              : "text-muted hover:text-foreground"
                          )}
                        >
                          <LayoutGrid className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setProjectView("table")}
                          className={cn(
                            "flex items-center gap-1 rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.3em] transition",
                            projectView === "table"
                              ? "bg-surface-strong text-foreground"
                              : "text-muted hover:text-foreground"
                          )}
                        >
                          <List className="h-3 w-3" />
                        </button>
                      </div>
                      <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        onClick={() => router.push(`/projects/new/${id}`)}
                        className="flex gap-2 rounded-lg text-sm w-fit"
                      >
                        <Plus className="h-2 w-2" />
                        <p className="text-[8px]">New project</p>
                      </Button>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-6 !px-0">
                    {projectView === "table" ? (
                      <div className="overflow-auto rounded-2xl border border-surface-border bg-white/80">
                        <table className="min-w-full text-left text-xs overflow-auto">
                          <thead className="border-b border-surface-border bg-surface/80 text-[10px] uppercase tracking-[0.3em] text-muted">
                            <tr>
                              <th className="px-4 py-3 font-semibold">Name</th>
                              <th className="px-4 py-3 font-semibold">Repo</th>
                              <th className="px-4 py-3 font-semibold">Role</th>
                              <th className="px-4 py-3 font-semibold text-right">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {projects === undefined && (
                              <tr>
                                <td
                                  colSpan={4}
                                  className="px-4 py-4 text-sm text-muted"
                                >
                                  Syncing projects…
                                </td>
                              </tr>
                            )}
                            {filteredProjects &&
                              filteredProjects.length === 0 && (
                                <tr>
                                  <td
                                    colSpan={4}
                                    className="px-4 py-4 text-sm text-muted"
                                  >
                                    No projects match your search.
                                  </td>
                                </tr>
                              )}
                            {filteredProjects?.map((project) => (
                              <tr
                                key={project._id}
                                className="border-b border-surface-border last:border-b-0 transition hover:bg-surface"
                              >
                                <td className="px-4 py-3 text-sm font-semibold text-foreground">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      router.push(`/project/${project._id}`)
                                    }
                                    className="text-left hover:text-foreground/80"
                                  >
                                    {project.name}
                                  </button>
                                </td>
                                <td className="px-4 py-3 text-xs text-muted">
                                  {project.repoUrl || "No repository connected"}
                                </td>
                                <td className="px-4 py-3">
                                  <Badge>{project.role ?? "viewer"}</Badge>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div
                                    className="relative inline-flex"
                                    data-project-menu
                                    onClick={(event) => event.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setProjectMenuOpenId((current) =>
                                          current === project._id
                                            ? null
                                            : project._id
                                        )
                                      }
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-surface-border bg-surface text-foreground transition hover:bg-surface-strong"
                                      aria-haspopup="menu"
                                      aria-expanded={
                                        projectMenuOpenId === project._id
                                      }
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </button>
                                    {projectMenuOpenId === project._id && (
                                      <div
                                        className="absolute right-0 top-10 z-30 w-40 rounded-lg border border-surface-border bg-surface p-2 text-sm shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]"
                                        role="menu"
                                      >
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            setProjectMenuOpenId(null);
                                            openDeleteProjectModal(project);
                                          }}
                                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-danger transition hover:bg-danger/10"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                          Delete project
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {projects === undefined && (
                          <div className="rounded-2xl border border-surface-border bg-surface px-4 py-4 text-sm text-muted">
                            Syncing projects…
                          </div>
                        )}
                        {filteredProjects && filteredProjects.length === 0 && (
                          <div className="rounded-2xl border border-dashed border-surface-border bg-surface px-4 py-6 text-sm text-muted">
                            No projects match your search.
                          </div>
                        )}
                        {filteredProjects?.map((project) => (
                          <div
                            key={project._id}
                            className="group rounded-2xl border border-surface-border bg-white/80 px-4 py-4 text-left shadow-sm transition hover:border-foreground/30 hover:bg-surface"
                            role="button"
                            tabIndex={0}
                            onClick={() =>
                              router.push(`/project/${project._id}`)
                            }
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                router.push(`/project/${project._id}`);
                              }
                            }}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-surface-border bg-surface">
                                <IconFolder className="h-5 w-5" />
                              </div>
                              <div
                                className="relative inline-flex items-center gap-2"
                                data-project-menu
                                onClick={(event) => event.stopPropagation()}
                              >
                                <Badge>{project.role ?? "viewer"}</Badge>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProjectMenuOpenId((current) =>
                                      current === project._id
                                        ? null
                                        : project._id
                                    )
                                  }
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-surface-border bg-surface text-foreground transition hover:bg-surface-strong"
                                  aria-haspopup="menu"
                                  aria-expanded={
                                    projectMenuOpenId === project._id
                                  }
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </button>
                                {projectMenuOpenId === project._id && (
                                  <div
                                    className="absolute right-0 top-10 z-30 w-40 rounded-lg border border-surface-border bg-surface p-2 text-sm shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]"
                                    role="menu"
                                  >
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        setProjectMenuOpenId(null);
                                        openDeleteProjectModal(project);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-danger transition hover:bg-danger/10"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                      Delete project
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                            <p className="mt-4 text-lg font-semibold text-foreground">
                              {project.name}
                            </p>
                            <p className="mt-2 text-xs text-muted">
                              {project.description || "No description yet"}
                            </p>
                            <p className="mt-3 text-xs text-muted">
                              {project.repoUrl || "No repository connected"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </Authenticated>
      </div>
      {deleteProjectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-6"
          onClick={closeDeleteProjectModal}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-surface-border bg-surface p-6 shadow-[0_30px_80px_-50px_rgba(15,23,42,0.6)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="space-y-2">
              <p className="text-lg font-semibold text-foreground">
                Delete project
              </p>
              <p className="text-sm text-muted">
                Type{" "}
                <span className="font-semibold text-foreground">
                  {deleteProjectTarget.name || "Untitled project"}
                </span>{" "}
                to confirm deletion. This cannot be undone.
              </p>
            </div>
            <div className="mt-4 space-y-2">
              <input
                className="w-full rounded-2xl border border-surface-border bg-surface px-4 py-3 text-sm text-foreground outline-none transition focus:border-foreground/40"
                placeholder="Type project name"
                value={deleteProjectName}
                onChange={(event) => setDeleteProjectName(event.target.value)}
              />
              {deleteProjectError ? (
                <div className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs text-danger">
                  {deleteProjectError}
                </div>
              ) : null}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={closeDeleteProjectModal}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="accent"
                disabled={
                  deleteProjectLoading ||
                  deleteProjectName.trim() !==
                    (deleteProjectTarget.name || "Untitled project")
                }
                onClick={confirmDeleteProject}
              >
                {deleteProjectLoading ? "Deleting…" : "Delete project"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

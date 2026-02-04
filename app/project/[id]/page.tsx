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
import { api } from "../../../convex/api";
import { useRouter } from "next/navigation";
import type { Organization, Project } from "../../../types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AppHeader } from "@/components/app-header";
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  Clipboard,
  Code,
  Download,
  Eye,
  EyeOff,
  FileUp,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from "lucide-react";

type EnvRow = {
  id: string;
  key: string;
  value: string;
};

type SecretEntry = {
  _id: string;
  key: string;
  valueEnc: string;
  iv: string;
  salt: string;
  envs: string[];
  updatedAt: number;
  updatedByName?: string | null;
  updatedByEmail?: string | null;
};

type EnvDraft = {
  id: string;
  key: string;
  value: string;
};

function parseEnvFile(content: string): EnvRow[] {
  const rows: EnvRow[] = [];
  const lines = content.split(/\r?\n/);
  let index = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const sanitized = line.startsWith("export ")
      ? line.slice("export ".length).trim()
      : line;
    const separatorIndex = sanitized.indexOf("=");
    if (separatorIndex <= 0) continue;
    const key = sanitized.slice(0, separatorIndex).trim();
    let value = sanitized.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    rows.push({ id: `${Date.now()}-${index++}`, key, value });
  }

  return rows;
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function base64ToBytes(value: string) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importKeyFromBase64(base64Key: string) {
  return window.crypto.subtle.importKey(
    "raw",
    base64ToBytes(base64Key),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptValue(keyBase64: string, plainText: string) {
  const encoder = new TextEncoder();
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const key = await importKeyFromBase64(keyBase64);
  const cipherBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(plainText)
  );
  return {
    valueEnc: bytesToBase64(new Uint8Array(cipherBuffer)),
    iv: bytesToBase64(iv),
    salt: "",
  };
}

async function decryptValue(keyBase64: string, valueEnc: string, iv: string) {
  const decoder = new TextDecoder();
  const key = await importKeyFromBase64(keyBase64);
  const plainBuffer = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ToBytes(iv) },
    key,
    base64ToBytes(valueEnc)
  );
  return decoder.decode(plainBuffer);
}

export default function ProjectEnvPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { signOut } = useAuthActions();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const router = useRouter();
  const { id } = use(params);

  const project = useQuery(
    api.projects.get,
    id ? { projectId: id } : "skip"
  ) as (Project & { role?: string }) | undefined;
  const secrets = useQuery(
    api.projects.listSecrets,
    id ? { projectId: id } : "skip"
  ) as SecretEntry[] | undefined;
  const organizations = useQuery(api.organizations.list) as
    | Organization[]
    | undefined;
  const orgProjects = useQuery(
    api.projects.list,
    project?.orgId ? { orgId: project.orgId } : "skip"
  ) as Project[] | undefined;
  const removeProject = useMutation(api.projects.remove);
  const createSecret = useMutation(api.projects.createSecret);
  const updateSecret = useMutation(api.projects.updateSecret);
  const deleteSecret = useMutation(api.projects.deleteSecret);
  const getSecretKey = useMutation(api.projects.getSecretKey);

  const [bulkInput, setBulkInput] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "settings">(
    "overview"
  );
  const [variableTab, setVariableTab] = useState<"project" | "shared">(
    "project"
  );
  const [searchValue, setSearchValue] = useState("");
  const [envFilter, setEnvFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"updated" | "key">("updated");
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [editingSecretId, setEditingSecretId] = useState<string | null>(null);
  const [secretMenuOpenId, setSecretMenuOpenId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<EnvDraft[]>([
    { id: "draft-0", key: "", value: "" },
  ]);
  const [selectedEnvs, setSelectedEnvs] = useState<string[]>([
    "production",
    "preview",
    "development",
  ]);
  const [secretKeyBase64, setSecretKeyBase64] = useState("");
  const [decryptedValues, setDecryptedValues] = useState<
    Record<string, string>
  >({});
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<"key" | "value" | null>(null);
  const [envMenuOpen, setEnvMenuOpen] = useState(false);
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false);
  const [deleteProjectName, setDeleteProjectName] = useState("");
  const [deleteProjectLoading, setDeleteProjectLoading] = useState(false);
  const [deleteProjectError, setDeleteProjectError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const orgMenuRef = useRef<HTMLDivElement>(null);
  const projectMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const draftRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  const filteredSecrets = useMemo(() => {
    const query = searchValue.trim().toLowerCase();
    let list = secrets ?? [];
    if (envFilter !== "all") {
      list = list.filter((secret) => secret.envs.includes(envFilter));
    }
    if (query) {
      list = list.filter((secret) => secret.key.toLowerCase().includes(query));
    }
    if (sortBy === "key") {
      list = [...list].sort((a, b) => a.key.localeCompare(b.key));
    } else {
      list = [...list].sort((a, b) => b.updatedAt - a.updatedAt);
    }
    return list;
  }, [envFilter, secrets, searchValue, sortBy]);
  const selectedOrganization = useMemo(
    () => organizations?.find((org) => org._id === project?.orgId) ?? null,
    [organizations, project?.orgId]
  );

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    if (!project?._id || secretKeyBase64) return;
    (async () => {
      const key = await getSecretKey({ projectId: project._id });
      setSecretKeyBase64(key);
    })();
  }, [getSecretKey, project?._id, secretKeyBase64]);

  useEffect(() => {
    drafts.forEach((draft) => {
      const keyEl = draftRefs.current[draft.id];
      const valueEl = draftRefs.current[`${draft.id}-value`];
      [keyEl, valueEl].forEach((el) => {
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight}px`;
      });
    });
  }, [drafts]);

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
        projectMenuOpen &&
        projectMenuRef.current &&
        !projectMenuRef.current.contains(target)
      ) {
        setProjectMenuOpen(false);
      }
      if (envMenuOpen && element && !element.closest("[data-env-menu]")) {
        setEnvMenuOpen(false);
      }
      if (
        secretMenuOpenId &&
        element &&
        !element.closest("[data-secret-menu]")
      ) {
        setSecretMenuOpenId(null);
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
  }, [
    envMenuOpen,
    orgMenuOpen,
    projectMenuOpen,
    secretMenuOpenId,
    userMenuOpen,
  ]);

  function openDeleteProjectModal() {
    setDeleteProjectOpen(true);
    setDeleteProjectName("");
    setDeleteProjectError("");
  }

  function closeDeleteProjectModal() {
    setDeleteProjectOpen(false);
    setDeleteProjectName("");
    setDeleteProjectError("");
    setDeleteProjectLoading(false);
  }

  async function confirmDeleteProject() {
    if (!project) return;
    setDeleteProjectLoading(true);
    setDeleteProjectError("");
    try {
      await removeProject({ projectId: project._id });
      closeDeleteProjectModal();
      if (project.orgId) {
        router.push(`/dashboard/org/${project.orgId}`);
      } else {
        router.push("/dashboard");
      }
    } catch (error) {
      setDeleteProjectError(
        error instanceof Error ? error.message : "Unable to delete project."
      );
      setDeleteProjectLoading(false);
    }
  }

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseEnvFile(text);
    if (parsed.length) {
      setEditingSecretId(null);
      setDrafts(
        parsed.map((entry, index) => ({
          id: `draft-${Date.now()}-${index}`,
          key: entry.key,
          value: entry.value,
        }))
      );
      setShowAddDrawer(true);
    }
    event.target.value = "";
  }

  function handleBulkAdd() {
    if (!bulkInput.trim()) return;
    const parsed = parseEnvFile(bulkInput);
    if (parsed.length) {
      setEditingSecretId(null);
      setDrafts(
        parsed.map((entry, index) => ({
          id: `draft-${Date.now()}-${index}`,
          key: entry.key,
          value: entry.value,
        }))
      );
      setShowAddDrawer(true);
      setBulkInput("");
    }
  }

  function handleAddVariable() {
    const prepared = drafts
      .map((draft) => ({
        key: draft.key.trim(),
        value: draft.value,
      }))
      .filter((draft) => draft.key);
    if (!prepared.length) return;
    if (!secretKeyBase64) return;
    (async () => {
      if (!project?._id) return;
      if (editingSecretId) {
        const entry = prepared[0];
        const encrypted = await encryptValue(secretKeyBase64, entry.value);
        await updateSecret({
          secretId: editingSecretId,
          key: entry.key,
          valueEnc: encrypted.valueEnc,
          iv: encrypted.iv,
          salt: encrypted.salt,
          envs: selectedEnvs,
        });
      } else {
        for (const entry of prepared) {
          const encrypted = await encryptValue(secretKeyBase64, entry.value);
          await createSecret({
            projectId: project._id,
            key: entry.key,
            valueEnc: encrypted.valueEnc,
            iv: encrypted.iv,
            salt: encrypted.salt,
            envs: selectedEnvs,
          });
        }
      }
      setEditingSecretId(null);
      setDrafts([{ id: `draft-${Date.now()}`, key: "", value: "" }]);
      setShowAddDrawer(false);
    })();
  }

  function handleDraftChange(
    draftId: string,
    field: "key" | "value",
    value: string
  ) {
    setDrafts((prev) =>
      prev.map((draft) =>
        draft.id === draftId ? { ...draft, [field]: value } : draft
      )
    );
  }

  function handleDraftPaste(
    event: React.ClipboardEvent<Element>,
    draftId: string
  ) {
    const text = event.clipboardData.getData("text");
    if (!text || !text.includes("\n") || !text.includes("=")) return;
    event.preventDefault();
    const parsed = parseEnvFile(text);
    if (!parsed.length) return;

    setDrafts((prev) => {
      const withoutTarget = prev.filter((draft) => draft.id !== draftId);
      const mapped = parsed.map((entry, index) => ({
        id: `draft-${Date.now()}-${index}`,
        key: entry.key,
        value: entry.value,
      }));
      return [...withoutTarget, ...mapped];
    });
  }

  function autoResizeTextarea(event: React.FormEvent<HTMLTextAreaElement>) {
    const target = event.currentTarget;
    target.style.height = "auto";
    target.style.height = `${target.scrollHeight}px`;
  }

  function handleAddDraftRow() {
    setDrafts((prev) => [
      ...prev,
      { id: `draft-${Date.now()}-${prev.length}`, key: "", value: "" },
    ]);
  }

  function handleRemoveDraftRow(draftId: string) {
    setDrafts((prev) => prev.filter((draft) => draft.id !== draftId));
  }

  function handleClearDrafts() {
    setDrafts([{ id: `draft-${Date.now()}`, key: "", value: "" }]);
  }

  function toggleEnvSelection(env: string) {
    setSelectedEnvs((prev) =>
      prev.includes(env) ? prev.filter((item) => item !== env) : [...prev, env]
    );
  }

  async function toggleReveal(secret: SecretEntry) {
    if (!secretKeyBase64) return;
    if (revealedIds.has(secret._id)) {
      setRevealedIds((prev) => {
        const next = new Set(prev);
        next.delete(secret._id);
        return next;
      });
      return;
    }
    if (!decryptedValues[secret._id]) {
      try {
        const value = await decryptValue(
          secretKeyBase64,
          secret.valueEnc,
          secret.iv
        );
        setDecryptedValues((prev) => ({ ...prev, [secret._id]: value }));
      } catch {
        setCopyMessage("Unable to decrypt.");
        setTimeout(() => setCopyMessage(""), 2000);
        return;
      }
    }
    setRevealedIds((prev) => new Set(prev).add(secret._id));
  }

  async function handleCopySecret(secret: SecretEntry, field: "key" | "value") {
    if (!secretKeyBase64) return;
    let copyValue = "";
    if (field === "key") {
      copyValue = secret.key;
    } else {
      let value = decryptedValues[secret._id];
      if (!value) {
        try {
          value = await decryptValue(
            secretKeyBase64,
            secret.valueEnc,
            secret.iv
          );
          setDecryptedValues((prev) => ({ ...prev, [secret._id]: value }));
        } catch {
          setCopyMessage("Unable to decrypt.");
          setTimeout(() => setCopyMessage(""), 2000);
          return;
        }
      }
      copyValue = value;
    }
    await navigator.clipboard.writeText(copyValue);
    setCopiedId(secret._id);
    setCopiedField(field);
    setTimeout(() => {
      setCopiedId(null);
      setCopiedField(null);
    }, 1500);
  }

  async function handleEditSecret(secret: SecretEntry) {
    if (!secretKeyBase64) return;
    let value = decryptedValues[secret._id];
    if (!value) {
      try {
        value = await decryptValue(secretKeyBase64, secret.valueEnc, secret.iv);
        setDecryptedValues((prev) => ({ ...prev, [secret._id]: value }));
      } catch {
        setCopyMessage("Unable to decrypt.");
        setTimeout(() => setCopyMessage(""), 2000);
        return;
      }
    }
    setEditingSecretId(secret._id);
    setDrafts([{ id: `draft-${Date.now()}`, key: secret.key, value }]);
    setSelectedEnvs(secret.envs);
    setShowAddDrawer(true);
  }

  async function handleDeleteSecret(secret: SecretEntry) {
    await deleteSecret({ secretId: secret._id });
  }

  function getEnvLabel(envs: string[]) {
    const normalized = [...envs].sort().join("|");
    if (envs.length === 0) return "Select environments";
    if (envs.length === 3) return "All Environments";
    if (normalized === "development|preview") return "Pre production";
    if (normalized === "development|production")
      return "Production and development";
    if (normalized === "preview|production") return "Production and preview";
    const single = envs[0];
    return single
      ? `${single.charAt(0).toUpperCase()}${single.slice(1)}`
      : "Select environments";
  }

  function formatUpdated(value: number) {
    const now = Date.now();
    if (now - value < 24 * 60 * 60 * 1000) {
      return new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(value));
    }
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(new Date(value));
  }

  function getUpdatedByLabel(secret: SecretEntry) {
    return secret.updatedByName ?? secret.updatedByEmail ?? "Unknown";
  }

  async function handleCopyAll() {
    if (!secretKeyBase64) return;
    if (!secrets?.length) return;
    try {
      const lines: string[] = [];
      for (const secret of secrets) {
        const value =
          decryptedValues[secret._id] ??
          (await decryptValue(secretKeyBase64, secret.valueEnc, secret.iv));
        lines.push(`${secret.key}=${value}`);
      }
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopyMessage("Copied to clipboard.");
      setTimeout(() => setCopyMessage(""), 2000);
    } catch {
      setCopyMessage("Copy failed. Please try again.");
    }
  }

  function handleDownload() {
    if (!secretKeyBase64) return;
    if (!secrets?.length) return;
    (async () => {
      const lines: string[] = [];
      for (const secret of secrets) {
        const value =
          decryptedValues[secret._id] ??
          (await decryptValue(secretKeyBase64, secret.valueEnc, secret.iv));
        lines.push(`${secret.key}=${value}`);
      }
      const blob = new Blob([lines.join("\n")], {
        type: "text/plain;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${project?.name ?? "project"}.env`;
      link.click();
      URL.revokeObjectURL(url);
    })();
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 bg-gradient" />
      <div className="relative">
        <AuthLoading>
          <div className="flex min-h-screen items-center justify-center px-6">
            <div className="rounded-lg border border-surface-border bg-surface px-8 py-6 text-sm text-muted shadow-sm">
              Loading project…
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
                            router.push(`/dashboard/org/${org._id}`);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-surface-strong"
                        >
                          <span>{org.name}</span>
                          {org._id === project?.orgId ? (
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
                <div className="relative" ref={projectMenuRef}>
                  <button
                    type="button"
                    onClick={() => setProjectMenuOpen((open) => !open)}
                    className="flex items-center gap-1 text-sm font-semibold text-foreground"
                    aria-haspopup="menu"
                    aria-expanded={projectMenuOpen}
                  >
                    <span>{project?.name ?? "Project"}</span>
                    <Code className="h-3 w-3 rotate-90" />
                  </button>
                  {projectMenuOpen && (
                    <div
                      className="absolute left-10 top-7 z-30 w-66 rounded-lg border border-surface-border bg-surface p-2 text-sm shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]"
                      role="menu"
                    >
                      {orgProjects?.map((entry) => (
                        <button
                          key={entry._id}
                          type="button"
                          onClick={() => {
                            setProjectMenuOpen(false);
                            router.push(`/project/${entry._id}`);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-surface-strong"
                        >
                          <span>{entry.name}</span>
                          {entry._id === project?._id ? (
                            <span className="text-xs text-muted">
                              <Check className="h-3 w-3" />
                            </span>
                          ) : null}
                        </button>
                      ))}
                      <div className="h-0.5 bg-background" />
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setProjectMenuOpen(false);
                            if (project?.orgId) {
                              router.push(`/projects/new/${project.orgId}`);
                            }
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-1 text-left text-sm transition hover:bg-surface-strong"
                        >
                          <Plus className="h-3 w-3" />
                          <span>New project</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            }
            rightSlot={
              <div className="relative flex items-center" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((open) => !open)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-border bg-surface text-xs font-semibold text-foreground transition hover:bg-surface-strong"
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

          <main className="w-full px-4 py-10 pt-12">
            <div className="relative">
              <aside className="group/sidebar fixed left-0 top-13 bottom-0 z-30 w-12 overflow-hidden transition-all duration-200 hover:w-56">
                <div className="flex h-full flex-col gap-2 border-r border-surface-border bg-surface/80 p-2 shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]">
                  <button
                    type="button"
                    aria-label="Project overview"
                    onClick={() => setActiveTab("overview")}
                    className={`flex items-center gap-2 rounded-md p-2 text-left text-sm transition ${
                      activeTab === "overview"
                        ? "bg-surface-strong text-foreground"
                        : "text-muted hover:bg-surface-strong/60"
                    }`}
                  >
                    <Plus className="h-4 w-4 shrink-0 text-foreground opacity-100" />
                    <span className="max-w-0 overflow-hidden whitespace-nowrap font-semibold opacity-0 transition-[max-width,opacity] duration-200 group-hover/sidebar:max-w-xs group-hover/sidebar:opacity-100">
                      Overview
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Project settings"
                    onClick={() => setActiveTab("settings")}
                    className={`flex items-center gap-2 rounded-md p-2 text-left text-sm transition ${
                      activeTab === "settings"
                        ? "bg-surface-strong text-foreground"
                        : "text-muted hover:bg-surface-strong/60"
                    }`}
                  >
                    <Settings className="h-4 w-4 shrink-0 text-foreground opacity-100" />
                    <span className="max-w-0 overflow-hidden whitespace-nowrap font-semibold opacity-0 transition-[max-width,opacity] duration-200 group-hover/sidebar:max-w-xs group-hover/sidebar:opacity-100">
                      Settings
                    </span>
                  </button>
                </div>
              </aside>

              <div className="mx-auto max-w-3/4 space-y-6 pl-24 pr-6">
                {activeTab === "overview" ? (
                  <Card className="rounded-lg border-none bg-transparent shadow-none">
                    <CardHeader>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <CardTitle className="font-semibold text-2xl">
                            Environment Variables
                          </CardTitle>
                          <CardDescription className="mt-2">
                            Store API keys and tokens.
                          </CardDescription>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="accent"
                            onClick={() => {
                              setEditingSecretId(null);
                              setDrafts([
                                {
                                  id: `draft-${Date.now()}`,
                                  key: "",
                                  value: "",
                                },
                              ]);
                              setSelectedEnvs([
                                "production",
                                "preview",
                                "development",
                              ]);
                              setShowAddDrawer(true);
                            }}
                            className="rounded-lg !text-[10px] !py-0.5 !px-4"
                          >
                            Add Environment Variable
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      {copyMessage ? (
                        <div className="rounded-lg border border-surface-border bg-surface px-4 py-3 text-xs text-muted">
                          {copyMessage}
                        </div>
                      ) : null}
                      <div className="flex items-center gap-6 border-b border-surface-border pb-2 text-sm">
                        <button
                          type="button"
                          onClick={() => setVariableTab("project")}
                          className={`pb-2 text-sm font-semibold transition ${
                            variableTab === "project"
                              ? "text-foreground border-b-2 border-foreground"
                              : "text-muted hover:text-foreground"
                          }`}
                        >
                          Project
                        </button>
                        <button
                          type="button"
                          onClick={() => setVariableTab("shared")}
                          className={`pb-2 text-sm font-semibold transition ${
                            variableTab === "shared"
                              ? "text-foreground border-b-2 border-foreground"
                              : "text-muted hover:text-foreground"
                          }`}
                        >
                          Shared
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <div className="relative flex-1 min-w-[220px]">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                          <Input
                            className="pl-9 rounded-lg"
                            placeholder="Search..."
                            value={searchValue}
                            onChange={(event) =>
                              setSearchValue(event.target.value)
                            }
                          />
                        </div>
                        <div className="relative" data-env-menu>
                          <button
                            type="button"
                            onClick={() => setEnvMenuOpen((open) => !open)}
                            className="flex items-center gap-2 rounded-lg border border-surface-border bg-surface px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-surface-strong"
                          >
                            {envFilter === "all"
                              ? "All Environments"
                              : envFilter === "production"
                                ? "Production"
                                : envFilter === "preview"
                                  ? "Preview"
                                  : "Development"}
                            <ChevronDown className="h-3 w-3 text-muted" />
                          </button>
                          {envMenuOpen && (
                            <div className="absolute left-0 top-11 z-20 w-44 rounded-lg border border-surface-border bg-surface p-2 shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]">
                              {[
                                { id: "all", label: "All Environments" },
                                { id: "production", label: "Production" },
                                { id: "preview", label: "Preview" },
                                { id: "development", label: "Development" },
                              ].map((env) => (
                                <button
                                  key={env.id}
                                  type="button"
                                  onClick={() => {
                                    setEnvFilter(env.id);
                                    setEnvMenuOpen(false);
                                  }}
                                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs transition hover:bg-surface-strong"
                                >
                                  <span>{env.label}</span>
                                  <span className="text-xs text-muted">
                                    {envFilter === env.id ? "✓" : ""}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="relative" data-env-menu>
                          <button
                            type="button"
                            onClick={() =>
                              setSortBy((value) =>
                                value === "updated" ? "key" : "updated"
                              )
                            }
                            className="flex items-center gap-2 rounded-lg border border-surface-border bg-surface px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-surface-strong"
                          >
                            {sortBy === "updated" ? "Last Updated" : "Key Name"}
                            <ArrowLeftRight className="h-3 w-3 text-muted" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={handleCopyAll}
                          >
                            {copyMessage === "Copied to clipboard."
                              ? "Copied"
                              : "Copy all"}
                          </Button>
                          <Button
                            type="button"
                            variant="accent"
                            onClick={handleDownload}
                          >
                            Download .env
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2 rounded-lg border border-surface-border bg-white/80">
                        {filteredSecrets.length === 0 ? (
                          <div className="px-4 py-6 text-sm text-muted">
                            No variables yet.
                          </div>
                        ) : (
                          filteredSecrets.map((secret) => (
                            <div
                              key={secret._id}
                              className="grid grid-cols-3 gap-4 border-b border-surface-border px-4 py-4 last:border-b-0"
                            >
                              <div className="flex items-center gap-4">
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-border bg-surface text-xs text-muted">
                                  &lt;/&gt;
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-foreground">
                                    <span className="relative inline-flex group">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleCopySecret(secret, "key")
                                        }
                                        className="cursor-pointer hover:text-foreground/80"
                                      >
                                        {secret.key}
                                      </button>
                                      <span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-surface-border bg-surface px-2 py-1 text-[10px] text-foreground opacity-0 shadow-sm transition group-hover:opacity-100">
                                        {copiedId === secret._id &&
                                        copiedField === "key"
                                          ? "Copied"
                                          : "Click to copy"}
                                      </span>
                                    </span>
                                  </p>
                                  <p className="text-xs text-muted">
                                    {getEnvLabel(secret.envs)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 text-sm text-muted">
                                <button
                                  type="button"
                                  onClick={() => toggleReveal(secret)}
                                  className="rounded-lg p-2 text-muted transition hover:bg-surface-strong hover:text-foreground"
                                  aria-label="Toggle visibility"
                                >
                                  {revealedIds.has(secret._id) ? (
                                    <EyeOff className="h-4 w-4" />
                                  ) : (
                                    <Eye className="h-4 w-4" />
                                  )}
                                </button>
                                <span className="relative inline-flex group">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopySecret(secret, "value")
                                    }
                                    className="cursor-pointer hover:text-foreground/80 max-w-[180px] truncate"
                                  >
                                    {revealedIds.has(secret._id)
                                      ? (decryptedValues[secret._id] ??
                                        "••••••••")
                                      : "••••••••"}
                                  </button>
                                  <span className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-surface-border bg-surface px-2 py-1 text-[10px] text-foreground opacity-0 shadow-sm transition group-hover:opacity-100">
                                    {copiedId === secret._id &&
                                    copiedField === "value"
                                      ? "Copied"
                                      : "Click to copy"}
                                  </span>
                                </span>
                              </div>
                              <div className="flex items-center gap-3 text-xs text-muted">
                                <span>
                                  Updated {formatUpdated(secret.updatedAt)} by{" "}
                                  {getUpdatedByLabel(secret)}
                                </span>
                                <span className="relative inline-flex group">
                                  <span className="h-6 w-6 rounded-lg bg-gradient-to-br from-rose-400 via-indigo-400 to-cyan-400" />
                                  <span className="pointer-events-none absolute right-0 top-full mt-2 whitespace-nowrap rounded-md border border-surface-border bg-surface px-2 py-1 text-[10px] text-foreground opacity-0 shadow-sm transition group-hover:opacity-100">
                                    {secret.updatedByEmail ?? "Unknown email"}
                                  </span>
                                </span>
                                <div className="relative" data-secret-menu>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSecretMenuOpenId((current) =>
                                        current === secret._id
                                          ? null
                                          : secret._id
                                      )
                                    }
                                    className="rounded-lg p-2 text-muted transition hover:bg-surface-strong hover:text-foreground"
                                  >
                                    <MoreVertical className="h-4 w-4" />
                                  </button>
                                  {secretMenuOpenId === secret._id && (
                                    <div className="absolute right-0 top-10 z-30 w-36 rounded-lg border border-surface-border bg-surface p-2 shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSecretMenuOpenId(null);
                                          handleEditSecret(secret);
                                        }}
                                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs transition hover:bg-surface-strong"
                                      >
                                        <Pencil className="h-3 w-3" />
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSecretMenuOpenId(null);
                                          handleCopySecret(secret, "value");
                                        }}
                                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs transition hover:bg-surface-strong"
                                      >
                                        <Clipboard className="h-3 w-3" />
                                        Copy
                                      </button>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          setSecretMenuOpenId(null);
                                          await handleDeleteSecret(secret);
                                        }}
                                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs text-danger transition hover:bg-danger/10"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                        Delete
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="rounded-lg">
                    <CardHeader>
                      <div className="flex flex-col gap-2">
                        <CardTitle className="font-semibold">
                          Settings
                        </CardTitle>
                        <CardDescription>
                          Manage project access and deletion.
                        </CardDescription>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={openDeleteProjectModal}
                      >
                        Delete project
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </main>
        </Authenticated>
      </div>
      {showAddDrawer && (
        <div
          className="fixed inset-0 z-50 bg-foreground/30"
          onClick={() => setShowAddDrawer(false)}
        >
          <div
            className="absolute right-0 top-0 h-full w-[45%] max-w-none overflow-y-auto border-l border-surface-border bg-surface p-6 text-xs shadow-[0_30px_80px_-50px_rgba(15,23,42,0.6)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  {editingSecretId
                    ? "Edit Environment Variable"
                    : "Add Environment Variable"}
                </h2>
                <p className="text-xs text-muted">
                  Add variables for one or more environments.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddDrawer(false)}
                className="rounded-full p-2 text-muted transition hover:bg-surface-strong hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {drafts.map((draft, index) => (
                <div key={draft.id} className="grid gap-3">
                  <div className="grid gap-3 md:grid-cols-11">
                    <div className="col-span-5">
                      <label className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
                        Key
                      </label>
                      <Textarea
                        className="mt-2 h-auto !min-h-[32px] resize-none overflow-hidden rounded-lg py-1 leading-4"
                        placeholder="CLIENT_KEY..."
                        value={draft.key}
                        ref={(el) => {
                          draftRefs.current[draft.id] = el;
                        }}
                        onPaste={(event) => handleDraftPaste(event, draft.id)}
                        onChange={(event) =>
                          handleDraftChange(draft.id, "key", event.target.value)
                        }
                        onInput={autoResizeTextarea}
                        rows={1}
                      />
                    </div>
                    <div className="col-span-5">
                      <label className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
                        Value
                      </label>
                      <Textarea
                        className="mt-2 h-auto !min-h-[32px] resize-none overflow-hidden rounded-lg py-1 leading-4"
                        placeholder="••••••"
                        value={draft.value}
                        ref={(el) => {
                          draftRefs.current[`${draft.id}-value`] = el;
                        }}
                        onPaste={(event) => handleDraftPaste(event, draft.id)}
                        onChange={(event) =>
                          handleDraftChange(
                            draft.id,
                            "value",
                            event.target.value
                          )
                        }
                        onInput={autoResizeTextarea}
                        rows={1}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-6">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => handleRemoveDraftRow(draft.id)}
                        className="hover:rounded-lg"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleAddDraftRow}
                  className="rounded-lg border border-gray-300 gap-2 !text-[10px]"
                >
                  <Plus className="h-3 w-3" />
                  Add Another
                </Button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
                  Environments
                </p>
                <div className="relative" data-env-menu>
                  <button
                    type="button"
                    onClick={() => setEnvMenuOpen((open) => !open)}
                    className="flex w-full items-center justify-between rounded-lg border border-surface-border bg-surface px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-surface-strong"
                    data-env-menu
                  >
                    <span>{getEnvLabel(selectedEnvs)}</span>
                    <ChevronDown className="h-3 w-3 text-muted" />
                  </button>
                  {envMenuOpen && (
                    <div className="absolute left-0 top-11 z-20 w-full rounded-lg border border-surface-border bg-surface p-2 shadow-[0_24px_60px_-50px_rgba(15,23,42,0.4)]">
                      {[
                        { id: "production", label: "Production" },
                        { id: "preview", label: "Preview" },
                        { id: "development", label: "Development" },
                      ].map((env) => (
                        <button
                          key={env.id}
                          type="button"
                          onClick={() => toggleEnvSelection(env.id)}
                          className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs transition hover:bg-surface-strong"
                        >
                          <span>{env.label}</span>
                          <span className="text-xs text-muted">
                            {selectedEnvs.includes(env.id) ? "✓" : ""}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="sticky bottom-0 mt-6 flex items-center justify-between gap-3 border-t border-surface-border bg-surface pt-4">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FileUp className="h-4 w-4" />
                  Import .env
                </Button>
                <span className="text-xs text-muted">
                  or paste .env contents in key input
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowAddDrawer(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="accent"
                  onClick={handleAddVariable}
                >
                  Save
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      {deleteProjectOpen && (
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
                  {project?.name ?? "Project"}
                </span>{" "}
                to confirm deletion. This cannot be undone.
              </p>
            </div>
            <div className="mt-4 space-y-2">
              <input
                className="w-full rounded-lg border border-surface-border bg-surface px-4 py-3 text-sm text-foreground outline-none transition focus:border-foreground/40"
                placeholder="Type project name"
                value={deleteProjectName}
                onChange={(event) => setDeleteProjectName(event.target.value)}
              />
              {deleteProjectError ? (
                <div className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-xs text-danger">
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
                variant="destructive"
                disabled={
                  deleteProjectLoading ||
                  deleteProjectName.trim() !== (project?.name ?? "Project")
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

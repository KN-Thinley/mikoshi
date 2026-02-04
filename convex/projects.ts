import { getAuthUserId } from "@convex-dev/auth/server";
import { mutationGeneric, queryGeneric } from "convex/server";
import { v } from "convex/values";

const roleRank = {
  owner: 4,
  admin: 3,
  editor: 2,
  viewer: 1,
} as const;

type Role = keyof typeof roleRank;

async function requireUser(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error("Not authenticated");
  }
  return userId;
}

async function getMembership(ctx: any, projectId: string, userId: string) {
  return await ctx.db
    .query("projectMembers")
    .withIndex("by_project_user", (q: any) =>
      q.eq("projectId", projectId).eq("userId", userId)
    )
    .unique();
}

function assertRole(role: Role | undefined, minimum: Role) {
  if (!role || roleRank[role] < roleRank[minimum]) {
    throw new Error("Insufficient permissions");
  }
}

export const list = queryGeneric({
  args: { orgId: v.optional(v.id("organizations")) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId || !args.orgId) return [];

    const orgMembership = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org_user", (q: any) =>
        q.eq("orgId", args.orgId).eq("userId", userId)
      )
      .unique();

    if (!orgMembership) {
      throw new Error("Not authorized");
    }

    const memberships = await ctx.db
      .query("projectMembers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const projectMap = new Map(
      memberships.map((membership) => [membership.projectId, membership.role])
    );

    const projects = await ctx.db
      .query("projects")
      .withIndex("by_org", (q: any) => q.eq("orgId", args.orgId))
      .collect();

    return projects.map((project: any) => ({
      ...project,
      role: projectMap.get(project._id) ?? "viewer",
    }));
  },
});

export const listSecrets = queryGeneric({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const membership = await getMembership(ctx, args.projectId, userId);
    if (!membership) {
      const project = await ctx.db.get(args.projectId);
      if (!project?.orgId) {
        throw new Error("Not authorized");
      }
      const orgMembership = await ctx.db
        .query("organizationMembers")
        .withIndex("by_org_user", (q: any) =>
          q.eq("orgId", project.orgId).eq("userId", userId)
        )
        .unique();
      if (!orgMembership) {
        throw new Error("Not authorized");
      }
    }

    const secrets = await ctx.db
      .query("projectSecrets")
      .withIndex("by_project", (q: any) => q.eq("projectId", args.projectId))
      .collect();

    const userIds = Array.from(
      new Set(secrets.map((secret: any) => secret.updatedBy))
    );
    const users = await Promise.all(userIds.map((id) => ctx.db.get(id)));
    const userMap = new Map(
      users
        .filter((user) => user)
        .map((user: any) => [user._id, user])
    );

    return secrets.map((secret: any) => {
      const user = userMap.get(secret.updatedBy);
      return {
        ...secret,
        updatedByName: user?.name ?? null,
        updatedByEmail: user?.email ?? null,
      };
    });
  },
});

export const createSecret = mutationGeneric({
  args: {
    projectId: v.id("projects"),
    key: v.string(),
    valueEnc: v.string(),
    iv: v.string(),
    salt: v.string(),
    envs: v.array(
      v.union(
        v.literal("production"),
        v.literal("preview"),
        v.literal("development")
      )
    ),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const membership = await getMembership(ctx, args.projectId, userId);
    assertRole(membership?.role, "editor");

    const now = Date.now();
    return await ctx.db.insert("projectSecrets", {
      projectId: args.projectId,
      key: args.key.trim(),
      valueEnc: args.valueEnc,
      iv: args.iv,
      salt: args.salt,
      envs: args.envs,
      createdAt: now,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId,
    });
  },
});

export const updateSecret = mutationGeneric({
  args: {
    secretId: v.id("projectSecrets"),
    key: v.string(),
    valueEnc: v.string(),
    iv: v.string(),
    salt: v.string(),
    envs: v.array(
      v.union(
        v.literal("production"),
        v.literal("preview"),
        v.literal("development")
      )
    ),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const secret = await ctx.db.get(args.secretId);
    if (!secret) {
      throw new Error("Secret not found");
    }
    const membership = await getMembership(ctx, secret.projectId, userId);
    assertRole(membership?.role, "editor");

    await ctx.db.patch(args.secretId, {
      key: args.key.trim(),
      valueEnc: args.valueEnc,
      iv: args.iv,
      salt: args.salt,
      envs: args.envs,
      updatedAt: Date.now(),
      updatedBy: userId,
    });
    return args.secretId;
  },
});

export const deleteSecret = mutationGeneric({
  args: { secretId: v.id("projectSecrets") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const secret = await ctx.db.get(args.secretId);
    if (!secret) {
      throw new Error("Secret not found");
    }
    const membership = await getMembership(ctx, secret.projectId, userId);
    assertRole(membership?.role, "editor");

    await ctx.db.delete(args.secretId);
    return args.secretId;
  },
});

export const getSecretKey = mutationGeneric({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const membership = await getMembership(ctx, args.projectId, userId);
    if (!membership) {
      const project = await ctx.db.get(args.projectId);
      if (!project?.orgId) {
        throw new Error("Not authorized");
      }
      const orgMembership = await ctx.db
        .query("organizationMembers")
        .withIndex("by_org_user", (q: any) =>
          q.eq("orgId", project.orgId).eq("userId", userId)
        )
        .unique();
      if (!orgMembership) {
        throw new Error("Not authorized");
      }
    }

    const existing = await ctx.db
      .query("projectSecretKeys")
      .withIndex("by_project", (q: any) => q.eq("projectId", args.projectId))
      .unique();

    if (existing) {
      return existing.keyBase64;
    }

    const keyBytes = new Uint8Array(32);
    crypto.getRandomValues(keyBytes);
    const keyBase64 = btoa(String.fromCharCode(...keyBytes));

    await ctx.db.insert("projectSecretKeys", {
      projectId: args.projectId,
      keyBase64,
      createdAt: Date.now(),
    });

    return keyBase64;
  },
});

export const get = queryGeneric({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    const membership = await getMembership(ctx, args.projectId, userId);
    if (!membership && project.orgId) {
      const orgMembership = await ctx.db
        .query("organizationMembers")
        .withIndex("by_org_user", (q: any) =>
          q.eq("orgId", project.orgId).eq("userId", userId)
        )
        .unique();
      if (!orgMembership) {
        throw new Error("Not authorized");
      }
    }

    return {
      ...project,
      role: membership?.role ?? "viewer",
    };
  },
});

export const create = mutationGeneric({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    repoUrl: v.optional(v.string()),
    orgId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const orgMembership = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org_user", (q: any) =>
        q.eq("orgId", args.orgId).eq("userId", userId)
      )
      .unique();

    if (!orgMembership) {
      throw new Error("Not authorized");
    }

    const now = Date.now();
    const projectId = await ctx.db.insert("projects", {
      name: args.name,
      description: args.description,
      repoUrl: args.repoUrl,
      ownerId: userId,
      orgId: args.orgId,
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("projectMembers", {
      projectId,
      userId,
      role: "owner",
      createdAt: now,
    });
    return projectId;
  },
});

export const listMembers = queryGeneric({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const membership = await getMembership(ctx, args.projectId, userId);
    if (!membership) {
      const project = await ctx.db.get(args.projectId);
      if (!project?.orgId) {
        throw new Error("Not authorized");
      }
      const orgMembership = await ctx.db
        .query("organizationMembers")
        .withIndex("by_org_user", (q: any) =>
          q.eq("orgId", project.orgId).eq("userId", userId)
        )
        .unique();
      if (!orgMembership) {
        throw new Error("Not authorized");
      }
    }

    const members = await ctx.db
      .query("projectMembers")
      .withIndex("by_project", (q: any) => q.eq("projectId", args.projectId))
      .collect();

    const users = await Promise.all(
      members.map((member: any) => ctx.db.get(member.userId))
    );

    return members
      .map((member: any, index: number) => {
        const user = users[index];
        return {
          memberId: member._id,
          userId: member.userId,
          role: member.role,
          email: user?.email ?? null,
          name: user?.name ?? null,
          createdAt: member.createdAt,
        };
      })
      .sort((a: any, b: any) => {
        const rank = roleRank[b.role as Role] - roleRank[a.role as Role];
        if (rank !== 0) return rank;
        return (a.email ?? "").localeCompare(b.email ?? "");
      });
  },
});

export const inviteMember = mutationGeneric({
  args: {
    projectId: v.id("projects"),
    email: v.string(),
    role: v.optional(
      v.union(
        v.literal("owner"),
        v.literal("admin"),
        v.literal("editor"),
        v.literal("viewer")
      )
    ),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const membership = await getMembership(ctx, args.projectId, userId);
    assertRole(membership?.role, "admin");

    const normalizedEmail = args.email.trim().toLowerCase();
    if (!normalizedEmail) {
      throw new Error("Email is required");
    }

    if (args.role === "owner" && membership?.role !== "owner") {
      throw new Error("Only owners can assign ownership");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("email", (q: any) => q.eq("email", normalizedEmail))
      .unique();

    if (!user) {
      throw new Error("User not found");
    }

    const existing = await getMembership(ctx, args.projectId, user._id);
    if (existing) {
      return existing._id;
    }

    const project = await ctx.db.get(args.projectId);
    if (project?.orgId) {
      const orgMembership = await ctx.db
        .query("organizationMembers")
        .withIndex("by_org_user", (q: any) =>
          q.eq("orgId", project.orgId).eq("userId", user._id)
        )
        .unique();
      if (!orgMembership) {
        await ctx.db.insert("organizationMembers", {
          orgId: project.orgId,
          userId: user._id,
          role: "member",
          createdAt: Date.now(),
        });
      }
    }

    return await ctx.db.insert("projectMembers", {
      projectId: args.projectId,
      userId: user._id,
      role: args.role ?? "viewer",
      createdAt: Date.now(),
    });
  },
});

export const updateMemberRole = mutationGeneric({
  args: {
    memberId: v.id("projectMembers"),
    role: v.union(
      v.literal("owner"),
      v.literal("admin"),
      v.literal("editor"),
      v.literal("viewer")
    ),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const member = await ctx.db.get(args.memberId);
    if (!member) {
      throw new Error("Member not found");
    }

    const membership = await getMembership(ctx, member.projectId, userId);
    assertRole(membership?.role, "admin");

    if (member.role === "owner" && membership?.role !== "owner") {
      throw new Error("Only owners can change owner roles");
    }

    if (args.role === "owner" && membership?.role !== "owner") {
      throw new Error("Only owners can assign ownership");
    }

    if (member.role === "owner" && args.role !== "owner") {
      const owners = await ctx.db
        .query("projectMembers")
        .withIndex("by_project_role", (q: any) =>
          q.eq("projectId", member.projectId).eq("role", "owner")
        )
        .collect();

      if (owners.length <= 1) {
        throw new Error("At least one owner is required");
      }
    }

    await ctx.db.patch(args.memberId, { role: args.role });
    return args.memberId;
  },
});

export const removeMember = mutationGeneric({
  args: { memberId: v.id("projectMembers") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const member = await ctx.db.get(args.memberId);
    if (!member) {
      throw new Error("Member not found");
    }

    const membership = await getMembership(ctx, member.projectId, userId);
    assertRole(membership?.role, "admin");

    if (member.role === "owner") {
      if (membership?.role !== "owner") {
        throw new Error("Only owners can remove an owner");
      }
      const owners = await ctx.db
        .query("projectMembers")
        .withIndex("by_project_role", (q: any) =>
          q.eq("projectId", member.projectId).eq("role", "owner")
        )
        .collect();
      if (owners.length <= 1) {
        throw new Error("At least one owner is required");
      }
    }

    await ctx.db.delete(args.memberId);
    return args.memberId;
  },
});

export const remove = mutationGeneric({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const membership = await getMembership(ctx, args.projectId, userId);
    assertRole(membership?.role, "admin");

    const members = await ctx.db
      .query("projectMembers")
      .withIndex("by_project", (q: any) => q.eq("projectId", args.projectId))
      .collect();

    for (const member of members) {
      await ctx.db.delete(member._id);
    }

    await ctx.db.delete(args.projectId);
    return args.projectId;
  },
});

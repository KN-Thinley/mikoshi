import { getAuthUserId } from "@convex-dev/auth/server";
import { mutationGeneric, queryGeneric } from "convex/server";
import { v } from "convex/values";

const roleRank = {
  owner: 3,
  admin: 2,
  member: 1,
} as const;

type OrgRole = keyof typeof roleRank;

async function requireUser(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error("Not authenticated");
  }
  return userId;
}

async function getMembership(ctx: any, orgId: string, userId: string) {
  return await ctx.db
    .query("organizationMembers")
    .withIndex("by_org_user", (q: any) =>
      q.eq("orgId", orgId).eq("userId", userId)
    )
    .unique();
}

function assertRole(role: OrgRole | undefined, minimum: OrgRole) {
  if (!role || roleRank[role] < roleRank[minimum]) {
    throw new Error("Insufficient permissions");
  }
}

export const list = queryGeneric({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const memberships = await ctx.db
      .query("organizationMembers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const orgMap = new Map(
      memberships.map((membership) => [membership.orgId, membership.role])
    );

    const organizations = await Promise.all(
      memberships.map((membership) => ctx.db.get(membership.orgId))
    );

    return organizations
      .filter((org) => org !== null)
      .map((org) => ({
        ...org,
        role: orgMap.get(org._id) ?? "member",
      }));
  },
});

export const create = mutationGeneric({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const trimmedName = args.name.trim();
    if (!trimmedName) {
      throw new Error("Organization name is required");
    }

    const now = Date.now();
    const orgId = await ctx.db.insert("organizations", {
      name: trimmedName,
      ownerId: userId,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("organizationMembers", {
      orgId,
      userId,
      role: "owner",
      createdAt: now,
    });

    return orgId;
  },
});

export const listMembers = queryGeneric({
  args: { orgId: v.id("organizations") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const membership = await getMembership(ctx, args.orgId, userId);

    if (!membership) {
      throw new Error("Not authorized");
    }

    const members = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org", (q) => q.eq("orgId", args.orgId))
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
        const rank = roleRank[b.role as OrgRole] - roleRank[a.role as OrgRole];
        if (rank !== 0) return rank;
        return (a.email ?? "").localeCompare(b.email ?? "");
      });
  },
});

export const inviteMember = mutationGeneric({
  args: {
    orgId: v.id("organizations"),
    email: v.string(),
    role: v.optional(
      v.union(v.literal("owner"), v.literal("admin"), v.literal("member"))
    ),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const membership = await getMembership(ctx, args.orgId, userId);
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

    const existing = await getMembership(ctx, args.orgId, user._id);
    if (existing) {
      return existing._id;
    }

    return await ctx.db.insert("organizationMembers", {
      orgId: args.orgId,
      userId: user._id,
      role: args.role ?? "member",
      createdAt: Date.now(),
    });
  },
});

export const updateMemberRole = mutationGeneric({
  args: {
    memberId: v.id("organizationMembers"),
    role: v.union(v.literal("owner"), v.literal("admin"), v.literal("member")),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const member = await ctx.db.get(args.memberId);
    if (!member) {
      throw new Error("Member not found");
    }

    const membership = await getMembership(ctx, member.orgId, userId);
    assertRole(membership?.role, "admin");

    if (args.role === "owner" && membership?.role !== "owner") {
      throw new Error("Only owners can assign ownership");
    }

    await ctx.db.patch(args.memberId, { role: args.role });
  },
});

export const removeMember = mutationGeneric({
  args: { memberId: v.id("organizationMembers") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const member = await ctx.db.get(args.memberId);
    if (!member) {
      throw new Error("Member not found");
    }

    const membership = await getMembership(ctx, member.orgId, userId);
    assertRole(membership?.role, "admin");

    await ctx.db.delete(args.memberId);
  },
});

export const remove = mutationGeneric({
  args: { orgId: v.id("organizations") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const membership = await getMembership(ctx, args.orgId, userId);
    assertRole(membership?.role, "owner");

    const projects = await ctx.db
      .query("projects")
      .withIndex("by_org", (q: any) => q.eq("orgId", args.orgId))
      .collect();

    for (const project of projects) {
      const members = await ctx.db
        .query("projectMembers")
        .withIndex("by_project", (q: any) => q.eq("projectId", project._id))
        .collect();
      for (const member of members) {
        await ctx.db.delete(member._id);
      }
      await ctx.db.delete(project._id);
    }

    const orgMembers = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org", (q: any) => q.eq("orgId", args.orgId))
      .collect();

    for (const member of orgMembers) {
      await ctx.db.delete(member._id);
    }

    await ctx.db.delete(args.orgId);
    return args.orgId;
  },
});

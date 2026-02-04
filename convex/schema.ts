import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  ...authTables,
  projects: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    repoUrl: v.optional(v.string()),
    ownerId: v.optional(v.id("users")),
    orgId: v.optional(v.id("organizations")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_org", ["orgId"])
    .index("by_name", ["name"]),
  organizations: defineTable({
    name: v.string(),
    ownerId: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_name", ["name"]),
  organizationMembers: defineTable({
    orgId: v.id("organizations"),
    userId: v.id("users"),
    role: v.union(
      v.literal("owner"),
      v.literal("admin"),
      v.literal("member")
    ),
    createdAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_user", ["userId"])
    .index("by_org_user", ["orgId", "userId"]),
  projectMembers: defineTable({
    projectId: v.id("projects"),
    userId: v.id("users"),
    role: v.union(
      v.literal("owner"),
      v.literal("admin"),
      v.literal("editor"),
      v.literal("viewer")
    ),
    createdAt: v.number(),
  })
    .index("by_project", ["projectId"])
    .index("by_project_role", ["projectId", "role"])
    .index("by_user", ["userId"])
    .index("by_project_user", ["projectId", "userId"]),
  projectSecrets: defineTable({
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
    createdAt: v.number(),
    updatedAt: v.number(),
    createdBy: v.id("users"),
    updatedBy: v.id("users"),
  })
    .index("by_project", ["projectId"])
    .index("by_project_key", ["projectId", "key"]),
  projectSecretKeys: defineTable({
    projectId: v.id("projects"),
    keyBase64: v.string(),
    createdAt: v.number(),
  }).index("by_project", ["projectId"]),
});

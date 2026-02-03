import { makeFunctionReference } from "convex/server";

export const api = {
  organizations: {
    list: makeFunctionReference<"query">("organizations:list"),
    create: makeFunctionReference<"mutation">("organizations:create"),
    listMembers: makeFunctionReference<"query">("organizations:listMembers"),
    inviteMember: makeFunctionReference<"mutation">("organizations:inviteMember"),
    updateMemberRole: makeFunctionReference<"mutation">(
      "organizations:updateMemberRole"
    ),
    removeMember: makeFunctionReference<"mutation">(
      "organizations:removeMember"
    ),
  },
  projects: {
    list: makeFunctionReference<"query">("projects:list"),
    create: makeFunctionReference<"mutation">("projects:create"),
    listMembers: makeFunctionReference<"query">("projects:listMembers"),
    inviteMember: makeFunctionReference<"mutation">("projects:inviteMember"),
    updateMemberRole: makeFunctionReference<"mutation">(
      "projects:updateMemberRole"
    ),
    removeMember: makeFunctionReference<"mutation">("projects:removeMember"),
  },
};

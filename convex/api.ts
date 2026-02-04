import { makeFunctionReference } from "convex/server";

export const api = {
  organizations: {
    list: makeFunctionReference<"query">("organizations:list"),
    create: makeFunctionReference<"mutation">("organizations:create"),
    remove: makeFunctionReference<"mutation">("organizations:remove"),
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
    get: makeFunctionReference<"query">("projects:get"),
    create: makeFunctionReference<"mutation">("projects:create"),
    remove: makeFunctionReference<"mutation">("projects:remove"),
    listSecrets: makeFunctionReference<"query">("projects:listSecrets"),
    createSecret: makeFunctionReference<"mutation">("projects:createSecret"),
    updateSecret: makeFunctionReference<"mutation">("projects:updateSecret"),
    deleteSecret: makeFunctionReference<"mutation">("projects:deleteSecret"),
    getSecretKey: makeFunctionReference<"mutation">("projects:getSecretKey"),
    listMembers: makeFunctionReference<"query">("projects:listMembers"),
    inviteMember: makeFunctionReference<"mutation">("projects:inviteMember"),
    updateMemberRole: makeFunctionReference<"mutation">(
      "projects:updateMemberRole"
    ),
    removeMember: makeFunctionReference<"mutation">("projects:removeMember"),
  },
};

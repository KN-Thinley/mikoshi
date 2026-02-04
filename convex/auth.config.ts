import { AuthConfig } from "convex/server";

export default {
  providers: [
    {
      domain: process.env.CONVEX_SITE_URL ?? "http://localhost:3000",
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;

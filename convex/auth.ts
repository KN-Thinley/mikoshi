import { convexAuth } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
      profile: (params) => {
        const emailRaw = params.email;
        if (typeof emailRaw !== "string" || emailRaw.trim().length === 0) {
          throw new Error("Email is required.");
        }
        return {
          email: emailRaw.trim().toLowerCase(),
        };
      },
    }),
  ],
});

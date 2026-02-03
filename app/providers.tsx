"use client";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import { ReactNode } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

export function Providers({ children }: { children: ReactNode }) {
  if (!convex) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-6">
          <div className="rounded-3xl border border-surface-border bg-surface px-8 py-10 text-center shadow-[0_0_80px_var(--glow)]">
            <p className="text-lg font-semibold">
              Missing Convex configuration
            </p>
            <p className="mt-3 text-sm text-muted">
              Add NEXT_PUBLIC_CONVEX_URL to your environment to connect MIKOSHI.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <ConvexAuthProvider client={convex}>{children}</ConvexAuthProvider>;
}

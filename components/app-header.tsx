"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Input } from "@/components/ui/input";

type AppHeaderProps = {
  pageLabel: React.ReactNode;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  rightSlot?: React.ReactNode;
};

export function AppHeader({
  pageLabel,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search",
  rightSlot,
}: AppHeaderProps) {
  const [logoHover, setLogoHover] = useState(false);
  const showSearch = typeof onSearchChange === "function";

  return (
    <header
      className="fixed w-full top-0 z-20 border-b border-surface-border bg-surface/80 backdrop-blur"
      onMouseEnter={() => setLogoHover(true)}
      onMouseLeave={() => setLogoHover(false)}
    >
      <div className="flex w-full items-center justify-between  px-4 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="group/mark">
            <div className="relative h-5 min-w-[120px] overflow-hidden">
              <AnimatePresence mode="wait">
                {logoHover ? (
                  <motion.div
                    key="logo-en"
                    initial={{ y: "100%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: "-100%" }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="absolute inset-0"
                  >
                    <span className="font-logo text-sm tracking-[0.35em] text-foreground">
                      {Array.from("MIKOSHI").map((letter, index) => (
                        <motion.span
                          key={`${letter}-${index}`}
                          initial={{ y: "100%" }}
                          animate={{ y: "0%" }}
                          exit={{ y: "-100%" }}
                          transition={{
                            duration: 0.3,
                            delay: index * 0.03,
                            ease: "easeOut",
                          }}
                          className="inline-block"
                        >
                          {letter}
                        </motion.span>
                      ))}
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    key="logo-jp"
                    initial={{ y: "-100%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: "100%" }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="absolute inset-0"
                  >
                    <span className="!font-logo text-sm tracking-[0.2em] text-foreground">
                      神輿
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          <span className="text-sm text-muted">/</span>
          <div className="min-w-0 text-sm font-semibold text-foreground">
            {pageLabel}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {showSearch ? (
            <div className="relative hidden w-full max-w-sm md:block ">
              <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                <svg
                  viewBox="0 0 24 24"
                  className="h-3 w-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </div>
              <Input
                className="px-3 pl-9 rounded-full text-sm"
                placeholder={searchPlaceholder}
                value={searchValue ?? ""}
                onChange={(event) => onSearchChange(event.target.value)}
              />
            </div>
          ) : null}
          {rightSlot}
        </div>
      </div>
    </header>
  );
}

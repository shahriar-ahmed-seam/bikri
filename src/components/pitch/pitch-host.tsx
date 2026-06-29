"use client";

import { PitchProvider } from "@/lib/pitch-mode";
import { PitchFab } from "./pitch-fab";
import { PitchProgress } from "./pitch-progress";

/**
 * Single mount point for pitch mode. Drop this into the (app)
 * layout; it provides the context, the top progress banner, and
 * the floating action button.
 */
export function PitchHost({ children }: { children: React.ReactNode }) {
  return (
    <PitchProvider>
      <PitchProgress />
      {children}
      <PitchFab />
    </PitchProvider>
  );
}

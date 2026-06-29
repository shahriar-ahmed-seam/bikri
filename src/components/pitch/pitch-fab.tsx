"use client";

import { Sparkles, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePitch } from "@/lib/pitch-mode";

/**
 * Floating action button anchored to the bottom-right of the app
 * shell. Triggers the 60-second pitch scenario when idle, and
 * stops it when active. Sits at z-50 so it floats above the
 * NetworkBanner pill.
 */
export function PitchFab() {
  const { pitchActive, start, stop } = usePitch();

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-end gap-2">
      {pitchActive ? (
        <Button
          size="lg"
          variant="destructive"
          onClick={stop}
          className="shadow-lg"
          aria-label="Stop pitch scenario"
        >
          <Square className="mr-2 size-4" /> Stop pitch
        </Button>
      ) : (
        <Button
          size="lg"
          onClick={start}
          className="shadow-lg"
          aria-label="Launch pitch scenario"
        >
          <Sparkles className="mr-2 size-4" /> Launch Pitch Scenario
        </Button>
      )}
    </div>
  );
}

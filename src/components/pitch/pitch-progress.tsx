"use client";

import * as React from "react";
import { Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePitch, PITCH_DURATION } from "@/lib/pitch-mode";

/**
 * Top-of-shell progress banner. Visible only while the pitch is
 * running. Shows seconds remaining as a percentage bar plus the
 * current phase label.
 */
export function PitchProgress() {
  const { pitchActive, elapsedMs, stop } = usePitch();
  const [phase, setPhase] = React.useState("Boot");

  // Derive a friendly phase label from elapsed time.
  React.useEffect(() => {
    if (!pitchActive) {
      setPhase("Boot");
      return;
    }
    const s = Math.floor(elapsedMs / 1000);
    let label = "Boot";
    if (s < 8) label = "Flash metrics";
    else if (s < 30) label = "Live stream burst";
    else if (s < 45) label = "Auto-verify bKash";
    else if (s < 60) label = "Pathao handover";
    else label = "Wrap up";
    setPhase(label);
  }, [elapsedMs, pitchActive]);

  if (!pitchActive) return null;

  const pct = Math.min(100, (elapsedMs / PITCH_DURATION) * 100);

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-40 w-full border-b border-primary/30 bg-primary/10 backdrop-blur"
    >
      <div className="mx-auto flex max-w-screen-2xl items-center gap-3 px-4 py-2 text-xs">
        <Sparkles className="size-4 text-primary" />
        <span className="font-semibold uppercase tracking-wide text-primary">
          Pitch mode
        </span>
        <span className="text-muted-foreground">· {phase}</span>
        <div className="ml-2 h-1.5 flex-1 overflow-hidden rounded-full bg-primary/20">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="tabular-nums text-muted-foreground">
          {Math.max(0, Math.ceil((PITCH_DURATION - elapsedMs) / 1000))}s
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={stop}
          aria-label="Stop pitch"
          className="size-6"
        >
          <X className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

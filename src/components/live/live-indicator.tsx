"use client";

import { Heart, Radio } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function LiveIndicator({ viewers, className }: { viewers: number; className?: string }) {
  return (
    <Badge variant="destructive" className={cn("gap-1.5 px-2.5 py-1 text-[11px] font-semibold uppercase", className)}>
      <span className="live-dot inline-block size-1.5 rounded-full bg-white" />
      <Radio className="size-3" /> Live
    </Badge>
  );
}

export function ViewerPill({ viewers }: { viewers: number }) {
  return (
    <Badge variant="muted" className="gap-1 px-2.5 py-1 text-[11px]">
      <Eye className="size-3" />
      {viewers.toLocaleString("en-IN")}
    </Badge>
  );
}

function Eye({ className }: { className?: string }) {
  return <Heart className={className} />;
}

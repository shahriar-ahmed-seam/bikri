"use client";

import { Skeleton } from "@/components/ui/skeleton";

export function ChartSkeleton({ height = 200 }: { height?: number }) {
  return (
    <div
      className="flex w-full items-center justify-center"
      style={{ height }}
      aria-hidden
    >
      <Skeleton className="h-full w-full" />
    </div>
  );
}

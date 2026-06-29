"use client";

import { ArrowDown, ArrowUp, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface MetricCardProps {
  label: string;
  value: string;
  delta?: { value: number; positive?: boolean };
  icon: LucideIcon;
  hint?: string;
  accent?: "primary" | "success" | "warning" | "destructive";
}

const accentMap: Record<NonNullable<MetricCardProps["accent"]>, string> = {
  primary: "bg-primary/10 text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/15 text-warning",
  destructive: "bg-destructive/10 text-destructive",
};

export function MetricCard({ label, value, delta, icon: Icon, hint, accent = "primary" }: MetricCardProps) {
  const positive = delta?.positive ?? (delta ? delta.value >= 0 : true);
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold tracking-tight tabular-nums">{value}</p>
            {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
          </div>
          <div className={cn("grid size-9 shrink-0 place-items-center rounded-lg", accentMap[accent])}>
            <Icon className="size-4" />
          </div>
        </div>
        {delta && (
          <div
            className={cn(
              "mt-3 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium",
              positive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
            )}
          >
            {positive ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}
            {Math.abs(delta.value).toFixed(1)}%
          </div>
        )}
      </CardContent>
    </Card>
  );
}

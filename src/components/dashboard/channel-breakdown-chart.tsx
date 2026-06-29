"use client";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
} from "recharts";
import { CHANNEL_BREAKDOWN } from "@/lib/mock-data";

const PIE_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--success))",
  "hsl(var(--warning))",
  "hsl(var(--destructive))",
];

/**
 * Heavy Recharts container. Imported via `next/dynamic({ ssr: false })`
 * from the dashboard page.
 */
export default function ChannelBreakdownChart() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={CHANNEL_BREAKDOWN}
          dataKey="value"
          nameKey="channel"
          innerRadius={50}
          outerRadius={80}
          paddingAngle={3}
          stroke="none"
        >
          {CHANNEL_BREAKDOWN.map((_, i) => (
            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
          ))}
        </Pie>
        <RTooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0].payload as (typeof CHANNEL_BREAKDOWN)[number];
            return (
              <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
                <div className="font-semibold">{d.channel}</div>
                <div className="text-muted-foreground">{d.value}% of orders</div>
              </div>
            );
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

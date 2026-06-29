"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { HOURLY_SALES } from "@/lib/mock-data";
import { formatBDT } from "@/lib/utils";

/**
 * Heavy Recharts container. Imported via `next/dynamic({ ssr: false })`
 * from the dashboard page so the chart JS only ships on the
 * client and only when the dashboard route is visited.
 */
export default function HourlySalesChart() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={HOURLY_SALES}
        margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
      >
        <defs>
          <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.45} />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="hour" tickLine={false} axisLine={false} fontSize={11} stroke="hsl(var(--muted-foreground))" />
        <YAxis
          tickFormatter={(v) => formatBDT(v, { compact: true })}
          tickLine={false}
          axisLine={false}
          fontSize={11}
          stroke="hsl(var(--muted-foreground))"
        />
        <RTooltip
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            return (
              <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
                <div className="font-semibold">{label}</div>
                <div className="text-muted-foreground">
                  Sales: {formatBDT(payload[0].value as number)}
                </div>
              </div>
            );
          }}
        />
        <Area
          type="monotone"
          dataKey="sales"
          stroke="hsl(var(--primary))"
          strokeWidth={2}
          fill="url(#salesGradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

"use client";

import dynamic from "next/dynamic";
import {
  Activity,
  BarChart3,
  Eye,
  Radio,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { MetricCard } from "@/components/dashboard/metric-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { ChartSkeleton } from "@/components/dashboard/chart-skeleton";
import { useLocale } from "@/lib/locale-provider";
import { t } from "@/lib/format";
import { formatBDT, formatNumber, relativeTime } from "@/lib/utils";
import {
  CHANNEL_BREAKDOWN,
  METRICS,
  SEED_ORDERS,
} from "@/lib/mock-data";
import { usePitch } from "@/lib/pitch-mode";

const PIE_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--success))",
  "hsl(var(--warning))",
  "hsl(var(--destructive))",
];

// Recharts is heavy; ship it only on the client and only on this route.
const HourlySalesChart = dynamic(
  () => import("@/components/dashboard/hourly-sales-chart"),
  {
    ssr: false,
    loading: () => <ChartSkeleton height={240} />,
  },
);
const ChannelBreakdownChart = dynamic(
  () => import("@/components/dashboard/channel-breakdown-chart"),
  {
    ssr: false,
    loading: () => <ChartSkeleton height={200} />,
  },
);

export default function DashboardPage() {
  const { locale } = useLocale();
  const { metricOverrides } = usePitch();
  const salesDelta =
    ((METRICS.todaySales - METRICS.yesterdaySales) / METRICS.yesterdaySales) *
    100;

  const recent = [...SEED_ORDERS]
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <PageHeader
        titleKey="dashboard.title"
        subtitleKey="dashboard.subtitle"
        right={
          <>
            <Button variant="outline" size="sm">
              {t(locale, "common.export")}
            </Button>
            <Button size="sm">{t(locale, "common.viewAll")}</Button>
          </>
        }
      />

      {/* Metrics ribbon */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label={t(locale, "dashboard.metric.sales")}
          value={
            metricOverrides.sales ??
            formatBDT(METRICS.todaySales, { compact: true })
          }
          delta={{ value: salesDelta, positive: salesDelta >= 0 }}
          icon={ShoppingBag}
          hint={
            t(locale, "dashboard.metric.sales.delta") +
            ` ৳${formatNumber(METRICS.yesterdaySales)}`
          }
          accent="primary"
        />
        <MetricCard
          label={t(locale, "dashboard.metric.conversion")}
          value={
            metricOverrides.conversion ??
            `${METRICS.conversionRate.toFixed(1)}%`
          }
          delta={{ value: 0.7, positive: true }}
          icon={TrendingUp}
          hint="From 1,284 sessions"
          accent="success"
        />
        <MetricCard
          label={t(locale, "dashboard.metric.viewers")}
          value={metricOverrides.viewers ?? formatNumber(METRICS.activeLiveViewers)}
          icon={Radio}
          hint="FB Live · M1 Drop"
          accent="destructive"
        />
        <MetricCard
          label={t(locale, "dashboard.metric.pending")}
          value={formatNumber(METRICS.pendingDeliverySyncs)}
          icon={Activity}
          hint="Awaiting courier handover"
          accent="warning"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>{t(locale, "dashboard.chart.hourly")}</CardTitle>
              <CardDescription>Last 12 hours · orders and gross BDT</CardDescription>
            </div>
            <Badge variant="muted" className="gap-1">
              <BarChart3 className="size-3" /> Live
            </Badge>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ErrorBoundary name="Hourly Sales Chart">
              <HourlySalesChart />
            </ErrorBoundary>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t(locale, "dashboard.chart.channels")}</CardTitle>
            <CardDescription>FB Live dominates the funnel</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <div className="h-[200px] w-full">
              <ErrorBoundary name="Channel Breakdown Chart">
                <ChannelBreakdownChart />
              </ErrorBoundary>
            </div>
            <ul className="w-full space-y-1.5 text-xs">
              {CHANNEL_BREAKDOWN.map((c, i) => (
                <li key={c.channel} className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span
                      className="size-2 rounded-full"
                      style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}
                    />
                    {c.channel}
                  </span>
                  <span className="font-medium tabular-nums">{c.value}%</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Recent activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="size-4 text-muted-foreground" />
              {t(locale, "dashboard.activity")}
            </CardTitle>
            <CardDescription>Latest orders and stream events</CardDescription>
          </div>
          <Button variant="ghost" size="sm">
            {t(locale, "common.viewAll")}
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          <ErrorBoundary name="Recent Activity">
            {recent.map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between rounded-md border bg-card px-3 py-2.5 text-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="grid size-8 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {o.customerName
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <div>
                    <div className="font-medium">{o.customerName}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {o.channel} · {o.items[0].name}{" "}
                      {o.items.length > 1 ? `+${o.items.length - 1}` : ""}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-semibold tabular-nums">
                      {formatBDT(o.totalAmount)}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {relativeTime(o.createdAt, locale)}
                    </div>
                  </div>
                  <Eye className="size-4 text-muted-foreground" />
                </div>
              </div>
            ))}
          </ErrorBoundary>
        </CardContent>
      </Card>
    </div>
  );
}

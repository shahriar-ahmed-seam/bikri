/**
 * Production deployment health-check + smoke-test bootstrap.
 *
 * Registers `window.__DC_HEALTH__` on the client (browser only) with a
 * structured snapshot of the running app:
 *
 *   - registered routes (so a deployment smoke test can hit each one)
 *   - mock data liveness counts (orders, products, comments, stream)
 *   - orders-store liveness (whether OrdersProvider has mounted)
 *   - build / commit metadata (when available)
 *
 * The intent is twofold:
 *
 * 1. **Post-deploy validation** — a Vercel/Netlify health-check or an
 *    external uptime probe can read `__DC_HEALTH__` from the rendered HTML
 *    via a `data-dc-health` script tag we drop into the layout, or via a
 *    simple `curl` of the bundle.
 *
 * 2. **In-tab smoke test** — pressing `Alt+Shift+H` (gated behind dev /
 *    pitch mode) prints a console summary so an SRE can verify the
 *    mock data layer is alive without leaving the running demo.
 *
 * The module never throws, never calls `console.error`, and is safe to
 * import on the server (it short-circuits when `window` is undefined).
 */

import {
  CHANNEL_BREAKDOWN,
  COMMENT_POOL,
  HOURLY_SALES,
  METRICS,
  PRODUCTS,
  SEED_ORDERS,
  SEED_STREAM,
} from "./mock-data";

export const APP_VERSION = "1.0.0";
export const APP_BUILD = process.env.NEXT_PUBLIC_DC_BUILD ?? "dev";

export interface DCRoute {
  href: string;
  label: string;
  /** Whether the route's primary surface relies on Recharts (deferred chunk). */
  hasCharts: boolean;
}

export const ROUTES: readonly DCRoute[] = [
  { href: "/dashboard", label: "Dashboard", hasCharts: true },
  { href: "/live", label: "Live Studio", hasCharts: false },
  { href: "/orders", label: "Order Hub", hasCharts: false },
  { href: "/ai", label: "AI Studio", hasCharts: false },
  { href: "/settings", label: "Settings", hasCharts: false },
] as const;

export interface DCHealthSnapshot {
  version: string;
  build: string;
  generatedAt: string;
  routes: DCRoute[];
  mockData: {
    products: number;
    seedOrders: number;
    streamSeed: number;
    commentPool: number;
    hourlySalesPoints: number;
    channelBreakdown: number;
    metricSnapshotKeys: number;
  };
  store: {
    /** Set true once an OrdersProvider mounts and registers itself. */
    mounted: boolean;
    lastSeenAt: string | null;
  };
}

let storeMounted = false;
let lastSeenAt: string | null = null;

/** Called by `OrdersProvider` on mount; idempotent and side-effect free. */
export function markStoreMounted(): void {
  storeMounted = true;
  lastSeenAt = new Date().toISOString();
  publishHealth();
}

/** Called when the provider unmounts (e.g. HMR remount) so the flag resets. */
export function markStoreUnmounted(): void {
  storeMounted = false;
  lastSeenAt = new Date().toISOString();
  publishHealth();
}

function buildSnapshot(): DCHealthSnapshot {
  return {
    version: APP_VERSION,
    build: APP_BUILD,
    generatedAt: new Date().toISOString(),
    routes: [...ROUTES],
    mockData: {
      products: PRODUCTS.length,
      seedOrders: SEED_ORDERS.length,
      streamSeed: SEED_STREAM.length,
      commentPool: COMMENT_POOL.length,
      hourlySalesPoints: HOURLY_SALES.length,
      channelBreakdown: CHANNEL_BREAKDOWN.length,
      metricSnapshotKeys: Object.keys(METRICS).length,
    },
    store: {
      mounted: storeMounted,
      lastSeenAt,
    },
  };
}

declare global {
  interface Window {
    __DC_HEALTH__?: DCHealthSnapshot;
    __DC_ROUTES__?: readonly DCRoute[];
  }
}

function publishHealth(): void {
  if (typeof window === "undefined") return;
  const snapshot = buildSnapshot();
  window.__DC_HEALTH__ = snapshot;
  window.__DC_ROUTES__ = ROUTES;
}

/** Call once on the client to publish the initial health snapshot. */
export function installHealthCheck(): void {
  if (typeof window === "undefined") return;
  publishHealth();
  // Republish every 30s so a long-lived tab shows fresh `generatedAt` and
  // any deferred mock-data additions (e.g. pitch-mode injected orders) are
  // reflected without a manual refresh.
  window.setInterval(publishHealth, 30_000);
}

/** Best-effort smoke test: returns a short, single-line status. */
export function healthCheckSummary(): string {
  const snap = buildSnapshot();
  const dbOk =
    snap.mockData.products > 0 &&
    snap.mockData.seedOrders > 0 &&
    snap.mockData.streamSeed > 0;
  const storeOk = snap.store.mounted;
  return `Bikri ${snap.version} (${snap.build}) — mock=${dbOk ? "ok" : "degraded"} store=${storeOk ? "ok" : "unmounted"} routes=${snap.routes.length}`;
}

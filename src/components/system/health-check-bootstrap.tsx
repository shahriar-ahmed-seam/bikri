"use client";

import { useEffect } from "react";
import { installHealthCheck, healthCheckSummary } from "@/lib/health";

/**
 * Mounted once at the root layout. Installs the production
 * health-check snapshot on `window` and logs a single one-liner
 * to the console (intentionally guarded so it does not show up in
 * the production browser console if env NEXT_PUBLIC_DC_QUIET=1).
 */
export function HealthCheckBootstrap() {
  useEffect(() => {
    installHealthCheck();
    if (
      typeof process !== "undefined" &&
      process.env.NEXT_PUBLIC_DC_QUIET !== "1"
    ) {
      // eslint-disable-next-line no-console
      console.info(`[bikri] ${healthCheckSummary()}`);
    }
  }, []);

  return null;
}

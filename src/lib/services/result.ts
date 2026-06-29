/**
 * Service-layer contract types.
 *
 * Every public service method returns a discriminated `Result` so callers
 * can pattern-match on `success` and never throw into UI code. This keeps
 * optimistic updates safe: when a background call fails we still keep the
 * UI alive and surface the error to the global toast bus.
 */

export type Result<T, E = ServiceError> =
  | { ok: true; data: T; latencyMs: number; provider: string }
  | { ok: false; error: E; latencyMs: number; provider: string };

export interface ServiceError {
  code:
    | "network"
    | "timeout"
    | "provider_unavailable"
    | "invalid_request"
    | "rate_limited"
    | "unauthorized"
    | "not_found"
    | "conflict"
    | "internal";
  message: string;
  retryable: boolean;
  httpStatus?: number;
}

export interface ProviderMetadata {
  /** Total simulated round-trip latency in milliseconds. */
  latencyMs: number;
  /** Whether the provider advertises a 99.5%+ success SLA. */
  slaTier: "A" | "B" | "C";
  /** Free-text note shown in the demo tooltip. */
  note?: string;
}

/** Generic "asynchronous with optional failure" helper used by every mock. */
export function simulate<T>(
  provider: string,
  build: () => T,
  options: { latencyMs?: number; failRate?: number; timeoutMs?: number } = {}
): Promise<Result<T>> {
  const { latencyMs = 600, failRate = 0.04, timeoutMs = latencyMs + 4000 } = options;
  const started = performance.now();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      const resolvedAt = performance.now();
      if (Math.random() < failRate) {
        const friendlyProvider = provider;
        const code = Math.random() > 0.5 ? "rate_limited" : "provider_unavailable";
        const message =
          code === "rate_limited"
            ? `${friendlyProvider} rate limit hit. Retrying in a moment...`
            : `${friendlyProvider} server unreachable. Retrying connection...`;
        resolve({
          ok: false,
          latencyMs: Math.round(resolvedAt - started),
          provider,
          error: {
            code,
            message,
            retryable: true,
            httpStatus: 503,
          },
        });
        return;
      }
      try {
        const data = build();
        resolve({
          ok: true,
          data,
          latencyMs: Math.round(resolvedAt - started),
          provider,
        });
      } catch (err) {
        resolve({
          ok: false,
          latencyMs: Math.round(resolvedAt - started),
          provider,
          error: {
            code: "internal",
            message: (err as Error).message,
            retryable: false,
          },
        });
      }
    }, latencyMs);
    void timeoutMs;
    void timer;
  });
}

export function newId(prefix: string): string {
  // Lightweight id without pulling crypto into the browser bundle.
  const rand = Math.random().toString(16).slice(2, 10);
  const ts = Date.now().toString(16);
  return `${prefix}_${ts}${rand}`;
}

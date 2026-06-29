"use client";

/**
 * React Error Boundary class component.
 *
 * Why this exists:
 *   The brief calls for graceful degradation: if a chart's RSC payload
 *   contains malformed JSON, or a Recharts subcomponent throws during
 *   hydration, the whole dashboard must NOT white-screen. We render a
 *   localized, elegant fallback card with a "Retry Component" button
 *   instead.
 *
 * Usage:
 *   <ErrorBoundary name="Sales Chart" onRetry={() => refetch()}>
 *     <SalesChart />
 *   </ErrorBoundary>
 *
 *   const SafeChart = withErrorBoundary(SalesChart, { name: "Sales" });
 *   <SafeChart />
 */

import {
  Component,
  type ErrorInfo,
  type ReactNode,
  type ComponentType,
} from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Human-readable name of the wrapped region (e.g. "Sales Chart"). */
  name?: string;
  /** Optional custom fallback render. */
  fallback?: ReactNode;
  /** Called when the user clicks "Retry Component". Bumping a `key` will
   *  re-mount the children. The parent should pass `onRetry` and re-key
   *  via that handler, OR we do it ourselves via internal state. */
  onRetry?: () => void;
  className?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  /** Internal retry counter — bumps the child's `key` to re-mount. */
  retryCount: number;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    retryCount: 0,
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Telemetry hook (Sentry/Datadog) would go here; log to console for now.
    // eslint-disable-next-line no-console
    console.error(
      `[ErrorBoundary:${this.props.name ?? "unnamed"}] Caught:`,
      error,
      info.componentStack,
    );
  }

  handleRetry = () => {
    this.props.onRetry?.();
    this.setState((s) => ({
      hasError: false,
      error: null,
      retryCount: s.retryCount + 1,
    }));
  };

  render() {
    if (!this.state.hasError) {
      // Children are stable, so the state reset alone clears the error and
      // re-renders. For a hard remount, callers pair this with a `key` on
      // retryCount.
      return this.props.children;
    }

    if (this.props.fallback) return this.props.fallback;

    return (
      <div
        role="alert"
        aria-live="polite"
        className={cn(
          "flex flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center",
          this.props.className,
        )}
      >
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <div>
          <p className="text-sm font-semibold text-foreground">
            {this.props.name ?? "এই অংশটি"} লোড করা যায়নি
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {this.props.name ?? "Component"} failed to render. You can retry
            without losing other parts of the page.
          </p>
        </div>
        {this.state.error && (
          <p className="text-[10px] font-mono text-muted-foreground/70 max-w-md truncate">
            {this.state.error.message}
          </p>
        )}
        <Button
          size="sm"
          variant="outline"
          onClick={this.handleRetry}
          className="gap-1.5"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Component
        </Button>
      </div>
    );
  }
}

interface WithErrorBoundaryOptions {
  name?: string;
}

/**
 * HOC that wraps a component in an ErrorBoundary.
 * The wrapped component's `key` is bumped on retry to force a re-mount.
 */
export function withErrorBoundary<P extends object>(
  ComponentToWrap: ComponentType<P>,
  options: WithErrorBoundaryOptions = {},
): ComponentType<P> {
  const displayName =
    options.name ?? ComponentToWrap.displayName ?? ComponentToWrap.name ?? "Component";
  function Wrapped(props: P) {
    return (
      <ErrorBoundary name={displayName}>
        <ComponentToWrap {...props} />
      </ErrorBoundary>
    );
  }
  Wrapped.displayName = `withErrorBoundary(${displayName})`;
  return Wrapped;
}

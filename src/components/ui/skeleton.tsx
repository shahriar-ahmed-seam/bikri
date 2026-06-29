/**
 * shadcn-style Skeleton primitive.
 *
 * Standard shadcn component — just a `div` with a pulse animation and
 * muted background. Use as a placeholder while data is loading so
 * the layout doesn't shift.
 */
import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}

export { Skeleton };

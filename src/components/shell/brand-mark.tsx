import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "grid size-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-[hsl(354_80%_52%)] font-bangla text-base font-bold leading-none text-primary-foreground shadow-sm",
        className
      )}
      aria-hidden
    >
      ব
    </div>
  );
}

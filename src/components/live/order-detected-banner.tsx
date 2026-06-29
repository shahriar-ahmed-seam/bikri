"use client";

import { ShoppingCart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/locale-provider";
import { t } from "@/lib/format";
import type { StreamMessage } from "@/lib/types";

export function OrderDetectedBanner({ message, onDismiss }: { message: StreamMessage | null; onDismiss: () => void }) {
  const { locale } = useLocale();
  if (!message) return null;
  return (
    <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-success/30 bg-success/10 px-4 py-2.5 shadow-md backdrop-blur">
      <ShoppingCart className="size-4 shrink-0 text-success" />
      <p className="flex-1 text-xs font-medium text-success">
        <span className="font-semibold">{message.senderName}:</span> {t(locale, "live.banner.detected")}
      </p>
      <Button size="sm" variant="default" className="h-7 px-3 text-[11px]">
        Open cart
      </Button>
      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={onDismiss}>
        <X className="size-3" />
      </Button>
    </div>
  );
}

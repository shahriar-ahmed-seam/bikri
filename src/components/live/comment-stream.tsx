"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { COMMENT_POOL, SEED_STREAM } from "@/lib/mock-data";
import type { StreamIntent, StreamMessage } from "@/lib/types";
import { flaggedCommentsStore, type FlaggedComment } from "./flagged-comments";
import { getStoredJSON, setStoredJSON, StorageKeys } from "@/lib/session-storage";

// Map the 8 PascalCase StreamIntent values to a Badge variant and a short label.
const intentVariant: Record<
  StreamIntent,
  "default" | "success" | "warning" | "destructive" | "muted"
> = {
  "Order Request": "success",
  "Order Confirmation": "success",
  "Price Inquiry": "muted",
  "Shipping Inquiry": "warning",
  "Payment Inquiry": "warning",
  Inquiry: "muted",
  Greeting: "muted",
  Complaint: "destructive",
};

const intentLabel: Record<StreamIntent, string> = {
  "Order Request": "Order",
  "Order Confirmation": "Confirmed",
  "Price Inquiry": "Price",
  "Shipping Inquiry": "Shipping",
  "Payment Inquiry": "Payment",
  Inquiry: "Q",
  Greeting: "Hi",
  Complaint: "Issue",
};

// Intent strings that should trigger the auto-cart "order detected" callback.
const ORDER_INTENTS: StreamIntent[] = ["Order Request", "Order Confirmation"];

interface PersistedStreamState {
  seenIds: string[];
  cursor: number;
}

const DEFAULT_PERSISTED: PersistedStreamState = {
  seenIds: SEED_STREAM.map((m) => m.id),
  cursor: 0,
};

export function CommentStream({
  onOrderDetected,
}: {
  onOrderDetected: (m: StreamMessage) => void;
}) {
  const [messages, setMessages] = useState<StreamMessage[]>(SEED_STREAM);
  const [cursor, setCursor] = useState(0);
  const seenIdsRef = useRef<Set<string>>(new Set(SEED_STREAM.map((m) => m.id)));
  const scrollerRef = useRef<HTMLDivElement>(null);

  // Hydrate seen-IDs + cursor from localStorage so a refresh continues
  // from where the merchant left off and doesn't replay history.
  useEffect(() => {
    const persisted = getStoredJSON<PersistedStreamState>(
      StorageKeys.liveSessionStream,
      DEFAULT_PERSISTED,
    );
    seenIdsRef.current = new Set(persisted.seenIds);
    setCursor(persisted.cursor);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCursor((i) => {
        const next = COMMENT_POOL[i % COMMENT_POOL.length];
        const nextIndex = i + 1;
        const msg: StreamMessage = {
          id: `live-${Date.now()}-${nextIndex}`,
          userId: "u_merchant_demo",
          channel: next.channel,
          platformUid: `fb_pool_${nextIndex}`,
          senderName: next.senderName,
          messageText: next.messageText,
          detectedIntent: next.detectedIntent,
          processed: true,
          receivedAt: new Date().toISOString(),
        };
        if (seenIdsRef.current.has(msg.id)) return nextIndex;
        seenIdsRef.current.add(msg.id);
        setMessages((prev) => [...prev.slice(-40), msg]);
        if (ORDER_INTENTS.includes(next.detectedIntent)) {
          onOrderDetected(msg);
        } else {
          // Non-order comments that carry no clear intent or product match
          // go to the review bucket instead of the cart.
          const isUnknown = next.detectedIntent === ("Unknown" as StreamIntent);
          const isInquiryWithoutProduct =
            (next.detectedIntent === "Price Inquiry" ||
              next.detectedIntent === "Shipping Inquiry" ||
              next.detectedIntent === "Payment Inquiry") &&
            !next.matchedProductSku;
          if (isUnknown || isInquiryWithoutProduct) {
            const flagged: FlaggedComment = {
              id: msg.id,
              senderName: msg.senderName,
              messageText: msg.messageText,
              receivedAt: msg.receivedAt,
              reason: isUnknown ? "unknown-intent" : "no-product-match",
            };
            flaggedCommentsStore.add(flagged);
          }
        }
        // Persist progress so a refresh picks up at the same point.
        setStoredJSON<PersistedStreamState>(StorageKeys.liveSessionStream, {
          seenIds: Array.from(seenIdsRef.current).slice(-300),
          cursor: nextIndex,
        });
        return nextIndex;
      });
    }, 3500);
    return () => clearInterval(interval);
  }, [onOrderDetected]);

  useEffect(() => {
    scrollerRef.current?.scrollTo({
      top: scrollerRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border bg-card">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Bot className="size-4 text-primary" />
          <p className="text-sm font-semibold">Live Comments</p>
          <Badge variant="muted" className="text-[10px]">
            AI Watching
          </Badge>
        </div>
        <p className="text-[10px] text-muted-foreground">
          Auto-classifying in real-time
        </p>
      </div>
      <div ref={scrollerRef} className="flex-1 space-y-2 overflow-y-auto p-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              "group flex items-start gap-2 rounded-md p-2 text-sm transition-colors hover:bg-muted/50",
              ORDER_INTENTS.includes(m.detectedIntent) &&
                "bg-success/5 ring-1 ring-success/20",
            )}
          >
            <div className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/70 text-[10px] font-bold text-white">
              {m.senderName
                .split(" ")
                .map((n: string) => n[0])
                .join("")
                .slice(0, 2)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold">{m.senderName}</span>
                <Badge
                  variant={intentVariant[m.detectedIntent]}
                  className="px-1.5 py-0 text-[9px]"
                >
                  {intentLabel[m.detectedIntent]}
                </Badge>
                {ORDER_INTENTS.includes(m.detectedIntent) && (
                  <Sparkles className="size-3 text-success" />
                )}
                {m.matchedProductSku && (
                  <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
                    {m.matchedProductSku}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-foreground/90">{m.messageText}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

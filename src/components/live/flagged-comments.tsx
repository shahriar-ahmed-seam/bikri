"use client";

/**
 * "Review Flagged Comments" sidebar queue for the Live Selling Studio.
 *
 * Why:
 *   The AI parser in `services/messaging.ts` does best-effort intent +
 *   product-keyword extraction from a scrolling FB live comment stream.
 *   When the heuristic gives up — e.g. "sir er sathe kotha bolte chai" (a
 *   customer asking to speak to the seller), or comments in dialects the
 *   parser wasn't trained on — it returns `detectedIntent: "Unknown"`.
 *   Terminal failure (dropping the message) is wrong: a human merchant
 *   can often resolve these in 2 seconds. So we route them here for
 *   manual review.
 *
 * Behavior:
 *   - Hook `useFlaggedComments()` subscribes to a local store of
 *     flagged `StreamMessage`s, exposed by the parent comment-stream
 *     component.
 *   - Each flagged item shows: sender, raw message text, the time it
 *     arrived, and a "Resolve" button that removes it from the queue.
 *   - The list is also persisted to `localStorage` so an accidental
 *     refresh doesn't lose merchant work-in-progress.
 */

import { useEffect, useState, useCallback, useMemo } from "react";
import { Flag, X, MessageSquare, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  getStoredJSON,
  setStoredJSON,
  StorageKeys,
} from "@/lib/session-storage";

// Minimal shape of a comment that landed in the flagged bucket.
export interface FlaggedComment {
  id: string;
  senderName: string;
  messageText: string;
  receivedAt: string;
  reason: "unknown-intent" | "no-product-match" | "mixed-script";
}

type Listener = (items: FlaggedComment[]) => void;

let memoryItems: FlaggedComment[] = [];
const listeners = new Set<Listener>();

function emit() {
  for (const l of listeners) l(memoryItems);
}

/** Module-level API for the parser/comment-stream to call. */
export const flaggedCommentsStore = {
  add(item: FlaggedComment) {
    if (memoryItems.some((existing) => existing.id === item.id)) return;
    memoryItems = [item, ...memoryItems].slice(0, 50);
    setStoredJSON(StorageKeys.liveSessionFlagged, memoryItems);
    emit();
  },
  remove(id: string) {
    memoryItems = memoryItems.filter((c) => c.id !== id);
    setStoredJSON(StorageKeys.liveSessionFlagged, memoryItems);
    emit();
  },
  clear() {
    memoryItems = [];
    setStoredJSON(StorageKeys.liveSessionFlagged, []);
    emit();
  },
  snapshot(): FlaggedComment[] {
    return memoryItems;
  },
};

export function useFlaggedComments() {
  const [items, setItems] = useState<FlaggedComment[]>([]);

  useEffect(() => {
    // Hydrate from localStorage on mount, then subscribe.
    const persisted = getStoredJSON<FlaggedComment[]>(
      StorageKeys.liveSessionFlagged,
      [],
    );
    if (persisted.length > 0) {
      memoryItems = persisted;
    }
    setItems(memoryItems);

    const listener: Listener = (next) => setItems(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const resolve = useCallback((id: string) => {
    flaggedCommentsStore.remove(id);
  }, []);

  const clearAll = useCallback(() => {
    flaggedCommentsStore.clear();
  }, []);

  return useMemo(
    () => ({ items, resolve, clearAll, count: items.length }),
    [items, resolve, clearAll],
  );
}

interface FlaggedCommentsProps {
  className?: string;
}

export function FlaggedComments({ className }: FlaggedCommentsProps) {
  const { items, resolve, clearAll, count } = useFlaggedComments();

  return (
    <div
      className={cn(
        "flex flex-col rounded-lg border border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/10",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-2 border-b border-amber-500/20 px-3 py-2">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <h3 className="text-sm font-semibold text-foreground">
            Review Flagged Comments
          </h3>
          {count > 0 && (
            <Badge
              variant="warning"
              className="ml-1 h-5 min-w-5 justify-center px-1.5 text-[10px]"
            >
              {count}
            </Badge>
          )}
        </div>
        {count > 0 && (
          <Button
            size="sm"
            variant="ghost"
            onClick={clearAll}
            className="h-6 px-2 text-[10px] text-muted-foreground"
          >
            Clear all
          </Button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-2 py-2 max-h-72">
        {count === 0 ? (
          <EmptyState />
        ) : (
          <ul className="space-y-1.5">
            {items.map((c) => (
              <li
                key={c.id}
                className="group rounded-md border border-amber-500/15 bg-background/60 p-2 text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-foreground truncate">
                    {c.senderName}
                  </p>
                  <button
                    type="button"
                    onClick={() => resolve(c.id)}
                    aria-label={`Resolve flagged comment from ${c.senderName}`}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground line-clamp-2">
                  {c.messageText}
                </p>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wide text-amber-700 dark:text-amber-400">
                    {c.reason === "unknown-intent" && "Unknown intent"}
                    {c.reason === "no-product-match" && "No product match"}
                    {c.reason === "mixed-script" && "Mixed script"}
                  </span>
                  <span className="text-[10px] text-muted-foreground/70">
                    {new Date(c.receivedAt).toLocaleTimeString("en-GB", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => resolve(c.id)}
                  className="mt-1.5 h-6 w-full text-[10px]"
                >
                  Mark resolved
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-2 py-6 text-center">
      <Inbox className="h-6 w-6 text-amber-500/60" />
      <p className="text-xs text-muted-foreground">
        Comments the parser can&apos;t understand will land here for manual
        review.
      </p>
      <p className="flex items-center gap-1 text-[10px] text-muted-foreground/70">
        <MessageSquare className="h-3 w-3" />
        কোনো ফ্ল্যাগ করা মন্তব্য নেই
      </p>
    </div>
  );
}

// Lightweight placeholder used by Suspense fallbacks around FlaggedComments.
export function FlaggedCommentsSkeleton() {
  return (
    <div className="rounded-lg border border-amber-500/20 p-3">
      <Skeleton className="h-4 w-40" />
      <div className="mt-2 space-y-1.5">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}

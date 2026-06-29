"use client";

import { useState } from "react";
import { Eye, Heart, MessageCircle, Radio, Share2 } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CommentStream } from "@/components/live/comment-stream";
import { AutoCart } from "@/components/live/auto-cart";
import { ProductPin } from "@/components/live/product-pin";
import { OrderDetectedBanner } from "@/components/live/order-detected-banner";
import { FlaggedComments } from "@/components/live/flagged-comments";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { useLocale } from "@/lib/locale-provider";
import { t } from "@/lib/format";
import { formatNumber } from "@/lib/utils";
import { METRICS, PRODUCTS } from "@/lib/mock-data";
import type { StreamMessage } from "@/lib/types";

export default function LivePage() {
  const { locale } = useLocale();
  const [banner, setBanner] = useState<StreamMessage | null>(null);
  const pinned = PRODUCTS[0];

  return (
    <div className="space-y-6">
      <PageHeader
        titleKey="live.title"
        subtitleKey="live.subtitle"
        right={
          <Button size="sm" className="gap-1.5">
            <Radio className="size-3.5" /> Go Live
          </Button>
        }
      />

      <ErrorBoundary name="Live Studio">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: simulated video + pinned product */}
        <div className="space-y-3 lg:col-span-3">
          <Card className="relative overflow-hidden">
            <div className="gradient-mesh aspect-[9/16] w-full">
              <div className="absolute inset-0 grid place-items-center">
                <div className="text-center text-white/90">
                  <p className="text-xs uppercase tracking-widest opacity-80">FB Live Preview</p>
                  <p className="mt-1 text-lg font-semibold">Three-Piece Drop</p>
                </div>
              </div>
            </div>
            <div className="absolute left-2 top-2 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md bg-destructive/90 px-2 py-0.5 text-[10px] font-semibold text-white">
                <span className="live-dot inline-block size-1.5 rounded-full bg-white" /> LIVE
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-black/50 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                <Eye className="size-3" /> {formatNumber(METRICS.activeLiveViewers)}
              </span>
            </div>
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-white">
              <span className="rounded bg-black/50 px-2 py-0.5 backdrop-blur">@sadia.liveshop</span>
              <div className="flex gap-1.5">
                <span className="rounded bg-black/50 p-1 backdrop-blur">
                  <Heart className="size-3" />
                </span>
                <span className="rounded bg-black/50 p-1 backdrop-blur">
                  <MessageCircle className="size-3" />
                </span>
                <span className="rounded bg-black/50 p-1 backdrop-blur">
                  <Share2 className="size-3" />
                </span>
              </div>
            </div>
          </Card>
          <ProductPin product={pinned} />
          <Card className="p-3">
            <p className="text-xs font-semibold">Stream Stats</p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-md bg-muted/40 p-2">
                <p className="text-muted-foreground">Peak</p>
                <p className="font-bold tabular-nums">421</p>
              </div>
              <div className="rounded-md bg-muted/40 p-2">
                <p className="text-muted-foreground">Reactions</p>
                <p className="font-bold tabular-nums">1,284</p>
              </div>
              <div className="rounded-md bg-muted/40 p-2">
                <p className="text-muted-foreground">Orders</p>
                <p className="font-bold tabular-nums text-success">23</p>
              </div>
              <div className="rounded-md bg-muted/40 p-2">
                <p className="text-muted-foreground">Conv.</p>
                <p className="font-bold tabular-nums">6.7%</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Center: comment stream */}
        <div className="lg:col-span-5">
          <div className="flex h-[640px] flex-col">
            <CommentStream onOrderDetected={(m) => setBanner(m)} />
          </div>
        </div>

        {/* Right: auto-cart */}
        <div className="space-y-3 lg:col-span-4">
          <div className="h-[640px]">
            <AutoCart />
          </div>
          <ErrorBoundary name="Flagged Comments">
            <FlaggedComments />
          </ErrorBoundary>
        </div>
        </div>
      </ErrorBoundary>

      {/* Floating banner */}
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
        <OrderDetectedBanner message={banner} onDismiss={() => setBanner(null)} />
      </div>
    </div>
  );
}

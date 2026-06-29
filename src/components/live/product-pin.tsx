"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatBDT } from "@/lib/utils";
import type { Product } from "@/lib/types";

export function ProductPin({ product }: { product: Product }) {
  return (
    <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card">
      <div className="flex items-center gap-3 p-3">
        <div className="grid size-14 shrink-0 place-items-center rounded-md bg-muted text-2xl font-bold text-primary">
          {product.sku.slice(0, 1)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Sparkles className="size-3 text-primary" />
            <p className="text-[10px] font-medium uppercase tracking-wider text-primary">Pinned to Live</p>
          </div>
          <p className="truncate text-sm font-semibold">{product.name}</p>
          <p className="text-xs text-muted-foreground">
            ৳{formatBDT(product.price)} · {product.stock} in stock
          </p>
        </div>
        <Button size="sm" variant="default" className="h-8 px-3">
          Mention
        </Button>
      </div>
    </Card>
  );
}

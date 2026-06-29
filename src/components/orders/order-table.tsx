"use client";

import { useMemo, useState } from "react";
import { Copy, ExternalLink, Loader2, Printer, Truck, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { useLocale } from "@/lib/locale-provider";
import { t } from "@/lib/format";
import { formatBDT, relativeTime } from "@/lib/utils";
import { useOrders } from "@/lib/order-store";
import type { OrderStatus, PaymentStatus } from "@/lib/domain";
import { toast } from "sonner";

type StatusFilter = "all" | "pending_verification" | "ready_to_ship" | "in_transit" | "delivered";

const statusToFilter: Record<StatusFilter, OrderStatus[] | "all"> = {
  all: "all",
  pending_verification: ["Pending Verification"],
  ready_to_ship: ["Processing", "Ready to Ship"],
  in_transit: ["In Transit", "Shipped"],
  delivered: ["Delivered"],
};

const statusBadge: Record<OrderStatus, { variant: "default" | "success" | "warning" | "destructive" | "muted" | "secondary"; label: string }> = {
  New: { variant: "muted", label: "New" },
  "Pending Verification": { variant: "warning", label: "Pending" },
  Processing: { variant: "secondary", label: "Processing" },
  "Ready to Ship": { variant: "default", label: "Ready" },
  Shipped: { variant: "secondary", label: "Shipped" },
  "In Transit": { variant: "default", label: "Transit" },
  Delivered: { variant: "success", label: "Delivered" },
  Cancelled: { variant: "destructive", label: "Cancelled" },
};

const paymentBadge: Record<PaymentStatus, { variant: "default" | "success" | "warning" | "destructive" | "muted"; label: string }> = {
  "Pending Verification": { variant: "warning", label: "Pending" },
  Paid: { variant: "success", label: "Verified" },
  Failed: { variant: "destructive", label: "Failed" },
  Refunded: { variant: "muted", label: "Refunded" },
};

export function OrderTable() {
  const { locale } = useLocale();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const { orders, verifyPayment, bookConsignmentForOrder, markDelivered, pendingOrderIds } = useOrders();

  const filtered = useMemo(() => {
    const allowed = statusToFilter[filter];
    if (allowed === "all") return orders;
    return orders.filter((o) => allowed.includes(o.orderStatus));
  }, [orders, filter]);

  const verify = async (id: string) => {
    setBusyId(id);
    try {
      await verifyPayment(id);
    } finally {
      setBusyId(null);
    }
  };

  const book = async (id: string) => {
    const order = orders.find((o) => o.id === id);
    setBusyId(id);
    try {
      // Store picks the partner from the order's courierPartner field,
      // defaulting to Pathao if none was set.
      await bookConsignmentForOrder(id, (order?.courierPartner as "Pathao" | "Steadfast") ?? "Pathao");
    } finally {
      setBusyId(null);
    }
  };

  const deliver = async (id: string) => {
    setBusyId(id);
    try {
      await markDelivered(id);
    } finally {
      setBusyId(null);
    }
  };

  const isPending = (id: string) => busyId === id || pendingOrderIds.includes(id);

  return (
    <div className="space-y-4">
      <Tabs value={filter} onValueChange={(v) => setFilter(v as StatusFilter)}>
        <TabsList>
          <TabsTrigger value="all">{t(locale, "orders.filter.all")}</TabsTrigger>
          <TabsTrigger value="pending_verification">{t(locale, "orders.filter.pending")}</TabsTrigger>
          <TabsTrigger value="ready_to_ship">{t(locale, "orders.filter.ready")}</TabsTrigger>
          <TabsTrigger value="in_transit">{t(locale, "orders.filter.transit")}</TabsTrigger>
          <TabsTrigger value="delivered">{t(locale, "orders.filter.delivered")}</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-2.5">{t(locale, "orders.col.customer")}</th>
                  <th className="px-4 py-2.5">{t(locale, "orders.col.items")}</th>
                  <th className="px-4 py-2.5">{t(locale, "orders.col.total")}</th>
                  <th className="px-4 py-2.5">{t(locale, "orders.col.payment")}</th>
                  <th className="px-4 py-2.5">{t(locale, "orders.col.channel")}</th>
                  <th className="px-4 py-2.5">{t(locale, "orders.col.status")}</th>
                  <th className="px-4 py-2.5">{t(locale, "orders.col.courier")}</th>
                  <th className="px-4 py-2.5 text-right">{t(locale, "orders.col.action")}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => {
                  const sBadge = statusBadge[o.orderStatus];
                  const pBadge = paymentBadge[o.paymentStatus];
                  const pending = isPending(o.id);
                  return (
                    <tr
                      key={o.id}
                      className={[
                        "border-b last:border-0 transition-colors hover:bg-muted/30",
                        pending ? "animate-pulse bg-primary/5" : "",
                      ].join(" ")}
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium">{o.customerName}</div>
                        <div className="text-[11px] text-muted-foreground">{relativeTime(o.createdAt, locale)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="max-w-[220px] truncate text-xs">
                          {o.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums">{formatBDT(o.totalAmount)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={pBadge.variant}>{pBadge.label}</Badge>
                        <div className="mt-1 text-[10px] text-muted-foreground">{o.paymentMethod}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">{o.channel}</td>
                      <td className="px-4 py-3">
                        <Badge variant={sBadge.variant}>{sBadge.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {o.courierTrackingId ? (
                          <span className="font-mono text-[11px] text-success">{o.courierTrackingId}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {o.paymentStatus === "Pending Verification" && (
                            <Button size="sm" variant="outline" className="h-7 gap-1 px-2 text-[11px]" onClick={() => verify(o.id)} disabled={pending}>
                              <Wallet className="size-3" />
                              {pending ? <Loader2 className="size-3 animate-spin" /> : t(locale, "orders.action.verify")}
                            </Button>
                          )}
                          {o.paymentStatus === "Paid" && !o.courierTrackingId && (
                            <Button size="sm" variant="default" className="h-7 gap-1 px-2 text-[11px]" onClick={() => book(o.id)} disabled={pending}>
                              <Truck className="size-3" />
                              {pending ? <Loader2 className="size-3 animate-spin" /> : t(locale, "orders.action.book")}
                            </Button>
                          )}
                          {(o.orderStatus === "In Transit" || o.orderStatus === "Shipped") && (
                            <>
                              <Button size="sm" variant="ghost" className="h-7 gap-1 px-2 text-[11px]" onClick={() => deliver(o.id)} disabled={pending}>
                                <ExternalLink className="size-3" /> Deliver
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 gap-1 px-2 text-[11px]"
                                onClick={() => o.courierTrackingId && navigator.clipboard?.writeText(o.courierTrackingId)}
                              >
                                Track
                              </Button>
                            </>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            onClick={() => {
                              navigator.clipboard?.writeText(o.id);
                              toast.success("Copied to clipboard", { description: o.id });
                            }}
                          >
                            <Copy className="size-3" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
                            <Printer className="size-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-sm text-muted-foreground">
                      No orders in this stage.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, Truck, Package, AlertCircle } from "lucide-react";
import { useMemo } from "react";
import { SEED_ORDERS } from "@/lib/mock-data";
import { formatBDT } from "@/lib/utils";

export function OrdersSummary() {
  const stats = useMemo(() => {
    const pending = SEED_ORDERS.filter((o) => o.paymentStatus === "Pending Verification").length;
    const ready = SEED_ORDERS.filter((o) => o.orderStatus === "Ready to Ship").length;
    const transit = SEED_ORDERS.filter((o) => o.orderStatus === "In Transit").length;
    const gross = SEED_ORDERS.reduce((s, o) => s + o.totalAmount, 0);
    return [
      { label: "Pending verification", value: pending.toString(), icon: AlertCircle, color: "text-warning" },
      { label: "Ready to ship", value: ready.toString(), icon: Package, color: "text-primary" },
      { label: "In transit", value: transit.toString(), icon: Truck, color: "text-foreground" },
      { label: "Gross today", value: formatBDT(gross, { compact: true }), icon: Wallet, color: "text-success" },
    ];
  }, []);

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s) => (
        <Card key={s.label}>
          <CardContent className="flex items-center gap-3 p-4">
            <s.icon className={`size-5 ${s.color}`} />
            <div>
              <p className="text-[11px] text-muted-foreground">{s.label}</p>
              <p className="text-lg font-bold tabular-nums">{s.value}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

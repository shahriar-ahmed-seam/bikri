"use client";

import { Plus, Download } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { OrderTable } from "@/components/orders/order-table";
import { OrdersSummary } from "@/components/orders/orders-summary";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { Button } from "@/components/ui/button";

export default function OrdersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        titleKey="orders.title"
        subtitleKey="orders.subtitle"
        right={
          <>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Download className="size-3.5" /> Export
            </Button>
            <Button size="sm" className="gap-1.5">
              <Plus className="size-3.5" /> New order
            </Button>
          </>
        }
      />
      <OrdersSummary />
      <ErrorBoundary name="Orders Table">
        <OrderTable />
      </ErrorBoundary>
    </div>
  );
}

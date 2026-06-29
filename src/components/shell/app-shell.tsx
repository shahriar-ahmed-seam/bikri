"use client";

import { useState } from "react";
import { WifiOff } from "lucide-react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { PromoTicker } from "./promo-ticker";
import { useOrders } from "@/lib/order-store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const { isOnline } = useOrders();
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar collapsed={collapsed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <PromoTicker />
        {!isOnline && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-center gap-2 border-b border-warning/30 bg-warning/10 px-4 py-1.5 text-xs font-medium text-warning-foreground"
          >
            <WifiOff className="size-3.5" />
            <span>Connection lost — changes are saved locally and will sync when you reconnect.</span>
          </div>
        )}
        <Topbar onToggleSidebar={() => setCollapsed((c) => !c)} />
        <main className="flex-1 overflow-x-hidden px-4 py-6 md:px-6 md:py-8">{children}</main>
      </div>
    </div>
  );
}

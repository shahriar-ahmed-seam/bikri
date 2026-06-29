"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  LayoutDashboard,
  Package,
  Radio,
  Settings,
  Sparkles,
} from "lucide-react";
import { useLocale } from "@/lib/locale-provider";
import { t } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BrandMark } from "./brand-mark";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type NavItem = { href: string; labelKey: string; icon: React.ComponentType<{ className?: string }>; badge?: string };

const NAV: NavItem[] = [
  { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { href: "/live", labelKey: "nav.live", icon: Radio, badge: "LIVE" },
  { href: "/orders", labelKey: "nav.orders", icon: Package },
  { href: "/ai", labelKey: "nav.ai", icon: Sparkles },
  { href: "/settings", labelKey: "nav.settings", icon: Settings },
];

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();
  const { locale } = useLocale();
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 border-r bg-card/40 transition-all duration-200 md:flex md:flex-col",
        collapsed ? "w-[68px]" : "w-[240px]"
      )}
    >
      <div className={cn("flex h-14 items-center gap-2 border-b px-4", collapsed && "justify-center px-0")}>
        <BrandMark />
        {!collapsed && (
          <div className="leading-tight">
            <div className="text-sm font-semibold">{t(locale, "app.name")}</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{t(locale, "app.tagline")}</div>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 p-2">
        {NAV.map((item) => {
          const active = pathname === item.href || pathname?.startsWith(item.href + "/");
          const link = (
            <Link
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <item.icon className="size-4 shrink-0" />
              {!collapsed && <span className="truncate">{t(locale, item.labelKey)}</span>}
              {!collapsed && item.badge && (
                <span className="ml-auto inline-flex items-center gap-1 rounded bg-destructive/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-destructive">
                  <span className="live-dot" /> {item.badge}
                </span>
              )}
            </Link>
          );
          if (collapsed) {
            return (
              <Tooltip key={item.href} delayDuration={200}>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">{t(locale, item.labelKey)}</TooltipContent>
              </Tooltip>
            );
          }
          return <div key={item.href}>{link}</div>;
        })}
      </nav>

      {!collapsed && (
        <div className="m-3 rounded-lg border bg-gradient-to-br from-primary/8 to-success/8 p-3 text-xs text-muted-foreground">
          <div className="mb-1 flex items-center gap-1 font-semibold text-foreground">
            <BarChart3 className="size-3" /> Pro tip
          </div>
          Pin a product on Live Studio to drive 2.3× add-to-cart.
        </div>
      )}
    </aside>
  );
}

"use client";

import { BadgePercent, Bike, Sparkles, Truck, Wallet } from "lucide-react";
import { useLocale } from "@/lib/locale-provider";

type TickerItem = { icon: React.ComponentType<{ className?: string }>; en: string; bn: string };

const ITEMS: TickerItem[] = [
  { icon: Truck, en: "Free delivery across Bangladesh on orders over ৳1,500", bn: "৳১,৫০০+ অর্ডারে সারা দেশে ফ্রি ডেলিভারি" },
  { icon: Wallet, en: "bKash · Nagad · Rocket auto-verified in seconds", bn: "বিকাশ · নগদ · রকেট পেমেন্ট মুহূর্তেই যাচাই" },
  { icon: Sparkles, en: "Eid collection drop — live now on the broadcast", bn: "ঈদ কালেকশন লাইভে — এখনই দেখুন" },
  { icon: Bike, en: "Pathao & Steadfast courier booked from one click", bn: "এক ক্লিকেই পাঠাও ও স্টেডফাস্ট কুরিয়ার বুকিং" },
  { icon: BadgePercent, en: "Live-only price — comment to grab yours", bn: "শুধু লাইভ অফার — কমেন্ট করে নিন আপনারটি" },
];

function Row({ locale }: { locale: "en" | "bn" }) {
  return (
    <div className="flex shrink-0 items-center gap-10 px-5" aria-hidden>
      {ITEMS.map((item, i) => (
        <span key={i} className="flex items-center gap-2 whitespace-nowrap text-xs font-medium tracking-wide">
          <item.icon className="size-3.5 opacity-90" />
          <span className={locale === "bn" ? "font-bangla" : undefined}>{locale === "bn" ? item.bn : item.en}</span>
          <span className="opacity-50">•</span>
        </span>
      ))}
    </div>
  );
}

export function PromoTicker() {
  const { locale } = useLocale();
  return (
    <div className="group relative overflow-hidden bg-primary text-primary-foreground">
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        <Row locale={locale} />
        <Row locale={locale} />
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-primary to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-primary to-transparent" />
    </div>
  );
}

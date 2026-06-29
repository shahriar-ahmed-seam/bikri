import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a number as Bangladeshi Taka (BDT / ৳).
 * Uses en-IN style grouping (1,23,456) by default which matches
 * how amounts are typically displayed in BD retail/social commerce.
 */
export function formatBDT(value: number | string, opts: { compact?: boolean } = {}): string {
  const n = typeof value === "string" ? Number(value.replace(/[^\d.-]/g, "")) : value;
  if (Number.isNaN(n)) return "৳0";
  if (opts.compact && Math.abs(n) >= 1000) {
    return "৳" + new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  }
  return "৳" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);
}

export function formatNumber(value: number, opts: { compact?: boolean } = {}): string {
  if (opts.compact && Math.abs(value) >= 1000) {
    return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
  }
  return new Intl.NumberFormat("en-IN").format(value);
}

export function relativeTime(date: Date | string | number, locale: "en" | "bn" = "en"): string {
  const d = typeof date === "object" ? date : new Date(date);
  const diff = Date.now() - d.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (locale === "bn") {
    if (seconds < 60) return "এইমাত্র";
    if (minutes < 60) return `${minutes} মিনিট আগে`;
    if (hours < 24) return `${hours} ঘণ্টা আগে`;
    return `${days} দিন আগে`;
  }
  if (seconds < 60) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

export function maskPhone(phone: string): string {
  if (phone.length < 6) return phone;
  return phone.slice(0, 4) + "****" + phone.slice(-2);
}

export function detectPhoneInText(text: string): string | null {
  const match = text.match(/(?:\+?88)?01[3-9]\d{8}/);
  return match ? match[0] : null;
}

export function randomId(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

import type { Metadata } from "next";
import { Inter, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { LocaleProvider } from "@/lib/locale-provider";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { HealthCheckBootstrap } from "@/components/system/health-check-bootstrap";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const hind = Hind_Siliguri({ subsets: ["bengali"], weight: ["400", "500", "600", "700"], variable: "--font-bangla", display: "swap" });

export const metadata: Metadata = {
  title: "Bikri — Live Commerce Cockpit",
  description:
    "One cockpit for Bangladeshi live sellers: capture orders from Facebook Live, Messenger and WhatsApp comments, verify bKash and Nagad payments, book Pathao and Steadfast couriers, and draft bilingual campaign copy.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${hind.variable}`}>
      <body>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <LocaleProvider>
            <TooltipProvider delayDuration={200}>
              {children}
              <Toaster />
              <HealthCheckBootstrap />
            </TooltipProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

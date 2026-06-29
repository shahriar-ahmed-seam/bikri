# Bikri — Live Commerce Cockpit

Bikri (বিক্রি, "sale") is a single cockpit for Bangladeshi sellers who run their shops on Facebook Live, Messenger, and WhatsApp. It catches orders from live comments, verifies bKash and Nagad payments, books Pathao and Steadfast couriers, and drafts bilingual campaign copy — without leaving the screen.

This repository is a front-end build. Every screen runs on a deterministic mock layer, so you can explore the full flow without API keys or a backend.

## Stack

- Next.js 14 (App Router) with TypeScript in strict mode
- Tailwind CSS with HSL design tokens, light/dark via `next-themes`
- Radix UI primitives, styled locally in the shadcn/ui pattern
- Recharts for the sales and channel visualizations
- Sonner for toasts, lucide-react for icons

## Getting started

```bash
npm install
npm run dev
# http://localhost:3000
```

## Screens

- `/dashboard` — KPI ribbon, hourly sales chart, channel split, recent activity
- `/live` — live preview, tagged comment stream, auto-captured cart, order banner
- `/orders` — filterable table with bKash verification and courier booking
- `/ai` — bilingual campaign copy, hashtag sets, creative briefs
- `/settings` — store profile, theme, language, automation toggles

## Localization

Toggle EN / বাং from the top bar. Bengali switches the UI to the Hind Siliguri typeface and renders BDT amounts with South Asian digit grouping (for example `৳1,45,000`).

## Deploy

Built for Vercel. Push to GitHub and import the repo, or run `vercel` from the project root.

# Bikri

> বিক্রি — a live-commerce operations cockpit for Bangladeshi social sellers.

Bikri is the single screen a Facebook Live / Messenger / WhatsApp seller runs their shop from. It captures orders straight out of live comments, verifies bKash and Nagad payments, books Pathao and Steadfast couriers, and drafts bilingual campaign copy — without context-switching between a dozen apps.

This repository is a **front-end build**. Every integration runs against a deterministic in-browser mock layer, so the entire product is explorable with no API keys, no database, and no server.

<p>
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-14-000?logo=next.js&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-green">
</p>

## Features

- **Operations dashboard** — KPI ribbon, hourly sales area chart, order-source donut, and a live activity feed.
- **Live selling studio** — simulated broadcast preview, a real-time comment stream with intent tagging, an auto-built cart, and a floating "order detected" banner.
- **Order & payment hub** — filterable order table with inline bKash/Nagad verification (including duplicate-TrxID protection) and one-click courier booking.
- **AI marketing engine** — bilingual post copy, hashtag sets, and creative briefs across five campaign styles.
- **Pitch mode** — a 60-second choreographed walkthrough that demos the full order lifecycle on demand.
- **Bilingual UI** — instant EN ⇄ বাংলা switching with locale-aware fonts and South Asian digit grouping (`৳1,45,000`).
- **Light & dark themes**, responsive layout, optimistic UI with rollback, skeleton loaders, and toast feedback throughout.

## Tech stack

| Concern        | Choice                                             |
| -------------- | -------------------------------------------------- |
| Framework      | Next.js 14 (App Router, React Server Components)   |
| Language       | TypeScript (strict)                                |
| Styling        | Tailwind CSS with HSL design tokens                |
| Components     | Radix UI primitives, styled in the shadcn/ui style |
| Charts         | Recharts                                           |
| Theming        | `next-themes`                                      |
| Notifications  | Sonner                                             |
| Icons          | lucide-react                                       |
| Fonts          | Inter (Latin) + Hind Siliguri (Bengali)            |

## Getting started

**Prerequisites:** Node.js 18.17+ and npm.

```bash
git clone https://github.com/shahriar-ahmed-seam/Bikri.git
cd Bikri
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The root route redirects to `/dashboard`.

### Scripts

| Command             | Description                              |
| ------------------- | ---------------------------------------- |
| `npm run dev`       | Start the dev server                     |
| `npm run build`     | Production build                         |
| `npm run start`     | Serve the production build               |
| `npm run lint`      | Run ESLint (`next lint`)                 |
| `npm run typecheck` | Type-check with `tsc --noEmit`           |

## Project structure

```
src/
├── app/
│   ├── (app)/                 # Authenticated shell + feature routes
│   │   ├── dashboard/         # Operations dashboard
│   │   ├── live/              # Live selling studio
│   │   ├── orders/            # Order & payment hub
│   │   ├── ai/                # AI marketing engine
│   │   └── settings/          # Store profile & preferences
│   ├── globals.css            # Design tokens + base styles
│   └── layout.tsx             # Root layout, providers, fonts
├── components/
│   ├── shell/                 # Sidebar, topbar, promo ticker, brand mark
│   ├── dashboard/             # KPI cards, charts, page header
│   ├── live/                  # Comment stream, auto-cart, banners
│   ├── orders/                # Order table & summary
│   ├── ai/                    # Campaign generator
│   ├── pitch/                 # Pitch-mode controller UI
│   ├── system/                # Health-check bootstrap
│   └── ui/                    # Reusable shadcn/ui primitives
└── lib/
    ├── services/              # Mock service layer (see services/README.md)
    ├── domain.ts              # Domain types mirroring database_schema.sql
    ├── mock-data.ts           # Deterministic seed data
    ├── order-store.tsx        # Order state, optimistic mutations
    ├── pitch-mode.tsx         # Scripted demo orchestration
    ├── format.ts              # i18n dictionary + Bengali numerals
    ├── normalize.ts           # BD phone normalization
    └── utils.ts               # Formatting & class helpers
```

## Architecture notes

**Mock-first service layer.** Each third-party integration (bKash/Nagad, Pathao/Steadfast, Meta webhooks, Resend/SMS) lives in `src/lib/services` behind a `Result<T, E>` contract. No call throws; every call resolves to a tagged success/failure object with latency and provider metadata. Swapping a mock for a real network client is a single-file change with no call-site edits. See [`src/lib/services/README.md`](src/lib/services/README.md).

**Optimistic UI with rollback.** State-mutating actions in `order-store.tsx` apply changes to local state immediately, fire the background service call, then commit the real values or roll back and surface a toast on failure.

**Session resilience.** Cart and live-session state persist to `localStorage` under the `bikri:` namespace, so a refresh or brief disconnect resumes where the seller left off.

## Design system

Colors are defined as HSL custom properties in `globals.css` and consumed through Tailwind tokens (`bg-primary`, `text-muted-foreground`, …), so light/dark theming and palette tweaks happen in one place. The palette draws on Bangladeshi commerce cues — a bKash-style magenta primary, a deep BD-green for trust/verification states, and warm amber for promotions.

## Localization

Toggle **EN / বাং** from the top bar. Bengali switches the interface to the Hind Siliguri typeface (via the `lang` attribute) and renders BDT amounts with South Asian grouping. All copy lives in the dictionary in `src/lib/format.ts`.

## Deployment

Optimized for [Vercel](https://vercel.com). Import the GitHub repository at [vercel.com/new](https://vercel.com/new) — Next.js is auto-detected and needs no extra configuration — or deploy from the CLI:

```bash
vercel --prod
```

## License

MIT

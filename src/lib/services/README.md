# DeshiCommerce AI — Service Layer

This directory implements the **Service Repository Pattern**: each third-party
integration is exposed as a TypeScript module with a stable interface, a
fully-functional mock implementation, and an obvious swap point for the real
network client.

```
src/lib/services/
├── result.ts        # Result<T, E> helper + simulate() mock harness
├── mfs.ts           # bKash + Nagad TrxID verification
├── courier.ts       # Pathao + Steadfast consignment booking + rate table
├── messaging.ts     # Resend (email) + Greenweb/Twilio (SMS)
└── meta.ts          # Meta Graph webhook classifier + intent regexes
```

## Core contract: `Result<T, E>`

No method throws. Every call resolves to:

```ts
type Result<T, E = ServiceError> =
  | { ok: true;  data: T;  latencyMs: number; provider: string }
  | { ok: false; error: E; latencyMs: number; provider: string };
```

This shape guarantees the UI can pattern-match on `ok` and never needs a
`try/catch`. The `provider` field is duplicated on both branches so the
demo tooltip can always render the call source even when the network fails.

## Trade-off: optimistic UI first, background sync

All state-mutating actions (`createOrder`, `verifyPayment`,
`bookConsignmentForOrder`, `markDelivered`) live in
`src/lib/order-store.tsx` and follow this protocol:

1. **Optimistic state mutation** — apply the change to local React state
   immediately. The order table re-renders, the tracking ID appears, the
   row moves between tabs.
2. **Background service call** — fire the corresponding `xxxService` call.
3. **Commit or rollback** — on success, replace any tentative values (e.g.
   the `PT-PENDING-XXXX` placeholder) with the real provider response. On
   failure, restore the prior state and surface a toast.

The pending IDs are tracked in `useOrders().pendingOrderIds` so views can
render a spinner or pulse animation on the affected row.

## Swap-in path (mock → real)

The interface is intentionally a *plain* object (`bkashService.verify(...)`)
so swapping to a real fetch-based client is a single-file change:

```ts
// Before (mock)
export const bkashService = {
  provider: "bKash Payment Inquiry v2.0",
  verify(req: VerifyMfsRequest): Promise<Result<VerifyMfsSuccess>> {
    return simulate("bKash", () => ({...}), { latencyMs: 720, failRate: 0.06 });
  },
};

// After (real)
export const bkashService = {
  provider: "bKash Payment Inquiry v2.0",
  async verify(req: VerifyMfsRequest): Promise<Result<VerifyMfsSuccess>> {
    const t0 = performance.now();
    try {
      const r = await fetch("/api/mfs/bkash/verify", { method: "POST", body: JSON.stringify(req) });
      if (!r.ok) throw new Error(`bKash ${r.status}`);
      const data = await r.json();
      return { ok: true, data, latencyMs: performance.now() - t0, provider: "bKash" };
    } catch (e) {
      return { ok: false, latencyMs: performance.now() - t0, provider: "bKash",
               error: { code: "provider_unavailable", message: (e as Error).message, retryable: true } };
    }
  },
};
```

The call sites in `order-store.tsx` do not need to change.

## Adding a new courier

1. Add the partner label to the `CourierPartner` union in `src/lib/domain.ts`.
2. Create a `xxxService` object in `courier.ts` with the same `book(req)`
   signature.
3. Add a branch in `bookConsignment()`.
4. Add the rate to `RATE_TABLE`.

That's it — every view in the app will pick it up automatically.

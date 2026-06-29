"use client";

/**
 * Pitch Mode
 * ----------
 * A 60-second choreographed demo loop intended for live hackathon
 * judging sessions. Triggers from the floating "Launch Pitch Scenario"
 * button and runs through:
 *
 *   1. 0s   – flash-populate the analytics dashboard
 *              (৳84,200 sales, 94% automation rate, +1,420 viewers)
 *   2. 8s   – navigate to the Live Selling Studio
 *   3. 10-50s – burst ~10 Banglish purchase comments into the stream
 *   4. 30s  – auto-verify the resulting bKash payments
 *   5. 45s  – book a Pathao consignment + emit a tracking toast
 *   6. 60s  – restore real metrics and end the sequence
 *
 * The module owns:
 *   - the PitchProvider (React context)
 *   - a deterministic timeline of script lines
 *   - a `start()` function that schedules everything via setTimeout
 *   - a `usePitch()` consumer hook
 *
 * Side-effects (router.push, ingestStreamMessage, verifyPayment,
 * bookConsignmentForOrder, sonner toasts) are dispatched lazily inside
 * the timeline so the module stays free of circular imports.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PRODUCTS, METRICS } from "./mock-data";
import { useOrders } from "./order-store";
import { newId } from "./services/result";

// ----------------------------------------------------------------- script

export type PitchScriptLine = {
  atMs: number;
  author: string;
  text: string;
  productCode?: string;
  intent?: "order" | "inquiry" | "address" | "payment";
};

/** Hand-crafted 60s Banglish burst — short, varied, ordering-friendly. */
const PITCH_SCRIPT: PitchScriptLine[] = [
  { atMs: 1000, author: "Sumaiya Akter", text: "A1 confirmation done", productCode: "M1", intent: "order" },
  { atMs: 4200, author: "Rakib Hasan", text: "M2 price?", productCode: "M2", intent: "inquiry" },
  { atMs: 6800, author: "Tania Rahman", text: "M1 3 piece dite chai", productCode: "M1", intent: "order" },
  { atMs: 9500, author: "Imran Hossain", text: "address: Mirpur 10, house 21", intent: "address" },
  { atMs: 12500, author: "Nusrat Jahan", text: "bKash korlam 84200, Trx: 9KQ7M4X2P1", intent: "payment" },
  { atMs: 15500, author: "Shuvo Ahmed", text: "M2 one piece, Dhanmondi", productCode: "M2", intent: "order" },
  { atMs: 18500, author: "Mim Akter", text: "M1 size M confirm?", productCode: "M1", intent: "inquiry" },
  { atMs: 22000, author: "Faisal Karim", text: "Nagad pathacchi 5500", intent: "payment" },
  { atMs: 25500, author: "Laboni Yesmin", text: "M1+M2 combo koto?", productCode: "M1", intent: "inquiry" },
  { atMs: 29000, author: "Sabbir Khan", text: "order: M2, Uttara sector 7", productCode: "M2", intent: "order" },
  { atMs: 33000, author: "Rina Akter", text: "bKash 4200 done, Trx 7H3X9LMQ22", intent: "payment" },
  { atMs: 37000, author: "Tareq Aziz", text: "Pathao nao 12pm e", intent: "address" },
  { atMs: 41000, author: "Shahin Alam", text: "M1 confirm, Mohammadpur", productCode: "M1", intent: "order" },
  { atMs: 45000, author: "Anika Tabassum", text: "M2 ekta, bKash 5500 sent", productCode: "M2", intent: "order" },
];

const PITCH_DURATION_MS = 60_000;

// ----------------------------------------------------------------- context

export type MetricOverrides = {
  sales?: string;
  conversion?: string;
  viewers?: string;
};

type PitchContextValue = {
  pitchActive: boolean;
  startedAt: number | null;
  elapsedMs: number;
  durationMs: number;
  metricOverrides: MetricOverrides;
  start: () => void;
  stop: () => void;
};

const PitchContext = React.createContext<PitchContextValue | null>(null);

export function usePitch(): PitchContextValue {
  const ctx = React.useContext(PitchContext);
  if (!ctx) {
    // Outside the provider (e.g. during SSR or in error boundaries),
    // return a safe no-op default so consumers don't crash.
    return {
      pitchActive: false,
      startedAt: null,
      elapsedMs: 0,
      durationMs: PITCH_DURATION_MS,
      metricOverrides: {},
      start: () => {},
      stop: () => {},
    };
  }
  return ctx;
}

// ----------------------------------------------------------------- helpers

function pickProductForCode(code?: string) {
  if (!code) return PRODUCTS[0];
  return PRODUCTS.find((p) => p.sku === code) ?? PRODUCTS[0];
}

function getTrxIdFromText(text: string): string | undefined {
  const m = text.match(/Trx[:\s]+([A-Z0-9]{6,})/i);
  return m?.[1];
}

function mapIntentToDetected(
  intent: PitchScriptLine["intent"],
): import("./domain").StreamIntent {
  switch (intent) {
    case "order":
      return "Order Request";
    case "inquiry":
      return "Inquiry";
    case "address":
      return "Order Confirmation";
    case "payment":
      return "Payment Inquiry";
    default:
      return "Greeting";
  }
}

// ----------------------------------------------------------------- provider

export function PitchProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const orders = useOrders();

  const [pitchActive, setPitchActive] = React.useState(false);
  const [startedAt, setStartedAt] = React.useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = React.useState(0);
  const [metricOverrides, setMetricOverrides] =
    React.useState<MetricOverrides>({});

  // Track a ref of the active timer ids so we can cancel on stop().
  const timersRef = React.useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  // Track order ids that were created during the pitch so we can verify+book.
  const createdOrdersRef = React.useRef<string[]>([]);

  // ------------------------------------------------------------- ticker
  React.useEffect(() => {
    if (!pitchActive || startedAt == null) return;
    const id = setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 100);
    return () => clearInterval(id);
  }, [pitchActive, startedAt]);

  // ----------------------------------------------------------- start/stop
  const clearAllTimers = React.useCallback(() => {
    for (const t of timersRef.current) clearTimeout(t);
    timersRef.current.clear();
  }, []);

  const stop = React.useCallback(() => {
    clearAllTimers();
    setPitchActive(false);
    setStartedAt(null);
    setElapsedMs(0);
    setMetricOverrides({});
    createdOrdersRef.current = [];
  }, [clearAllTimers]);

  const schedule = React.useCallback(
    (atMs: number, fn: () => void) => {
      const handle = setTimeout(() => {
        timersRef.current.delete(handle);
        fn();
      }, atMs);
      timersRef.current.add(handle);
    },
    [],
  );

  const start = React.useCallback(() => {
    if (pitchActive) return;
    clearAllTimers();
    createdOrdersRef.current = [];

    const t0 = Date.now();
    setPitchActive(true);
    setStartedAt(t0);
    setElapsedMs(0);

    // 0s – flash metrics
    setMetricOverrides({
      sales: "৳84,200",
      conversion: "94%",
      viewers: "1,420",
    });
    toast.success("Pitch scenario started", {
      description: "60-second choreographed demo running.",
    });

    // 8s – navigate to live
    schedule(8_000, () => {
      try {
        router.push("/live");
      } catch {
        /* router may be unavailable in some environments */
      }
    });

    // 10-50s – inject comments + auto-create orders
    PITCH_SCRIPT.forEach((line) => {
      schedule(line.atMs, () => {
        orders.ingestStreamMessage({
          id: newId("msg"),
          userId: "pitch-demo",
          channel: "Facebook Live",
          platformUid: "fb-" + newId("u").slice(-6),
          senderName: line.author,
          messageText: line.text,
          detectedIntent: mapIntentToDetected(line.intent),
          matchedProductSku: line.productCode,
          processed: false,
          receivedAt: new Date().toISOString(),
        });

        if (line.intent === "order") {
          const product = pickProductForCode(line.productCode);
          orders
            .createOrder({
              customerName: line.author,
              customerPhone:
                "017" +
                Math.floor(10_000_000 + Math.random() * 89_999_999),
              deliveryAddress: "Mirpur 10, Dhaka",
              deliveryZone: "Inside Dhaka",
              items: [
                {
                  productId: product.id,
                  sku: product.sku,
                  name: product.name,
                  quantity: 1,
                  unitPrice: product.price,
                },
              ],
              paymentMethod: "bKash",
              bkashTrxId: getTrxIdFromText(line.text),
              channel: "Facebook Live",
              sourceMessageId: `pitch-${line.atMs}`,
            })
            .then((o) => {
              createdOrdersRef.current.push(o.id);
            })
            .catch(() => {
              /* pitch is best-effort — swallow errors */
            });
        }
      });
    });

    // 30s – verify payments on whatever orders have been created
    schedule(30_000, () => {
      createdOrdersRef.current.slice(0, 4).forEach((id, i) => {
        setTimeout(() => {
          orders.verifyPayment(id).catch(() => {});
        }, i * 600);
      });
    });

    // 45s – book a Pathao courier
    schedule(45_000, () => {
      const firstId = createdOrdersRef.current[0];
      if (firstId) {
        orders.bookConsignmentForOrder(firstId, "Pathao").catch(() => {});
      }
    });

    // 60s – end of sequence
    schedule(PITCH_DURATION_MS, () => {
      setMetricOverrides({});
      setPitchActive(false);
      setStartedAt(null);
      setElapsedMs(PITCH_DURATION_MS);
      toast.success("Pitch scenario complete", {
        description: "Demo sequence ended. Real metrics restored.",
      });
    });
  }, [pitchActive, schedule, clearAllTimers, router, orders]);

  // Cleanup on unmount
  React.useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const value = React.useMemo<PitchContextValue>(
    () => ({
      pitchActive,
      startedAt,
      elapsedMs,
      durationMs: PITCH_DURATION_MS,
      metricOverrides,
      start,
      stop,
    }),
    [pitchActive, startedAt, elapsedMs, metricOverrides, start, stop],
  );

  return (
    <PitchContext.Provider value={value}>{children}</PitchContext.Provider>
  );
}

export const PITCH_DURATION = PITCH_DURATION_MS;
export { PITCH_SCRIPT };

/** Surface the seed metric baseline so the progress banner can show deltas. */
export const PITCH_BASELINE = {
  sales: METRICS.todaySales,
  conversion: METRICS.conversionRate,
  viewers: METRICS.activeLiveViewers,
};

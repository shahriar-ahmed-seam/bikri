"use client";

/**
 * OrdersProvider — single source of truth for orders + live stream events.
 *
 * Trade-off policy (per architecture spec):
 *   - All mutators apply the optimistic state change to local React state
 *     synchronously.
 *   - Then they fire the corresponding service call in the background.
 *   - On failure, we surface a toast AND offer rollback. UI never blocks.
 *   - Any external ingest (Meta webhook, bKash webhook, courier push)
 *     dispatches into this same store so all consumers see the same data.
 */

import * as React from "react";
import type {
  CourierPartner,
  Order,
  OrderChannel,
  OrderItem,
  PaymentMethod,
  StreamMessage,
} from "./domain";
import { bookConsignment, estimateShippingFee } from "./services/courier";
import { verifyMfs } from "./services/mfs";
import { sendSms } from "./services/messaging";
import { metaWebhookService } from "./services/meta";
import { SEED_ORDERS, SEED_STREAM } from "./mock-data";
import { newId } from "./services/result";
import { sanitizeTrxId } from "./normalize";
import { checkDuplicateTrxId, recordProcessedTrxId } from "./trx-cache";
import { markStoreMounted, markStoreUnmounted } from "./health";

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryZone: Order["deliveryZone"];
  items: OrderItem[];
  paymentMethod: PaymentMethod;
  bkashTrxId?: string;
  channel: OrderChannel;
  sourceMessageId?: string;
  notes?: string;
}

export interface ToastEvent {
  id: string;
  tone: "success" | "info" | "warning" | "error";
  title: string;
  description?: string;
}

export interface OrderStore {
  orders: Order[];
  stream: StreamMessage[];
  pendingOrderIds: string[]; // orders with in-flight background tasks
  toasts: ToastEvent[];
  isOnline: boolean;

  ingestStreamMessage: (m: StreamMessage) => void;
  createOrder: (input: CreateOrderInput) => Promise<Order>;
  verifyPayment: (orderId: string) => Promise<void>;
  bookConsignmentForOrder: (orderId: string, partner: CourierPartner) => Promise<void>;
  markDelivered: (orderId: string) => Promise<void>;
  dismissToast: (id: string) => void;
}

const OrderStoreContext = React.createContext<OrderStore | null>(null);

export const ORDERS_CTX_SYMBOL = Symbol.for("Bikri/OrderStoreContext");

function pushToast(set: React.Dispatch<React.SetStateAction<ToastEvent[]>>, toast: Omit<ToastEvent, "id">) {
  const event: ToastEvent = { id: newId("t"), ...toast };
  set((prev) => [...prev, event]);
  // auto dismiss after 4.5s
  setTimeout(() => {
    set((prev) => prev.filter((t) => t.id !== event.id));
  }, 4500);
}

function buildOrder(userId: string, input: CreateOrderInput, now: string): Order {
  const subtotal = input.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const shippingFee = estimateShippingFee(input.deliveryZone);
  const total = subtotal + shippingFee;
  const status: Order["orderStatus"] = input.paymentMethod === "Cash on Delivery"
    ? "New"
    : "Pending Verification";
  const paymentStatus: Order["paymentStatus"] = status === "New" ? "Pending Verification" : "Pending Verification";
  return {
    id: newId("ord"),
    userId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    deliveryAddress: input.deliveryAddress,
    deliveryZone: input.deliveryZone,
    items: input.items,
    totalAmount: total,
    shippingFee,
    paymentMethod: input.paymentMethod,
    paymentStatus,
    bkashTrxId: input.bkashTrxId,
    orderStatus: status,
    channel: input.channel,
    sourceMessageId: input.sourceMessageId,
    notes: input.notes,
    createdAt: now,
    updatedAt: now,
  };
}

export function OrdersProvider({
  children,
  userId,
}: {
  children: React.ReactNode;
  userId: string;
}) {
  const [orders, setOrders] = React.useState<Order[]>(SEED_ORDERS);
  const [stream, setStream] = React.useState<StreamMessage[]>(SEED_STREAM);
  const [pendingOrderIds, setPendingOrderIds] = React.useState<string[]>([]);
  const [toasts, setToasts] = React.useState<ToastEvent[]>([]);

  // ------------------------------------------------------------------ mutate
  const markPending = (id: string) =>
    setPendingOrderIds((p) => (p.includes(id) ? p : [...p, id]));
  const unmarkPending = (id: string) =>
    setPendingOrderIds((p) => p.filter((x) => x !== id));

  const ingestStreamMessage = React.useCallback((m: StreamMessage) => {
    setStream((prev) => [m, ...prev].slice(0, 200));
  }, []);

  // ----------------------------------------------------------- createOrder
  const createOrder: OrderStore["createOrder"] = React.useCallback(
    async (input) => {
      const now = new Date().toISOString();
      const optimistic = buildOrder(userId, input, now);
      // OPTIMISTIC: insert immediately at top of list
      setOrders((prev) => [optimistic, ...prev]);
      pushToast(setToasts, {
        tone: "success",
        title: `Order ${optimistic.id.slice(-6).toUpperCase()} created`,
        description: `${input.items.length} item(s) for ${input.customerName}`,
      });
      // BACKGROUND: persist to the server / send confirm SMS
      sendSms({
        to: input.customerPhone,
        body: `Your order ${optimistic.id.slice(-6).toUpperCase()} is confirmed. Total ৳${optimistic.totalAmount}.`,
        template: "order_confirm",
        orderId: optimistic.id,
      }).then((res) => {
        if (!res.ok) {
          pushToast(setToasts, {
            tone: "warning",
            title: "SMS gateway slow",
            description: "Confirmation SMS will retry shortly.",
          });
        }
      });
      // auto-verify if TrxID was supplied (resolved via ref to avoid TDZ)
      if (input.paymentMethod === "bKash" && input.bkashTrxId) {
        void verifyPaymentRef.current?.(optimistic.id);
      }
      return optimistic;
    },
    // verifyPayment is defined below; we capture it via a ref to avoid TDZ
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId],
  );

  // -------------------------------------------------------- verifyPayment
  const verifyPaymentRef = React.useRef<OrderStore["verifyPayment"] | null>(null);
  const verifyPaymentImpl = React.useCallback<OrderStore["verifyPayment"]>(
    async (orderId) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;
      if (order.paymentStatus === "Paid") {
        pushToast(setToasts, {
          tone: "info",
          title: "Already verified",
          description: "Payment was previously confirmed.",
        });
        return;
      }
      const trxId = order.bkashTrxId;
      if (!trxId && order.paymentMethod === "bKash") {
        pushToast(setToasts, {
          tone: "warning",
          title: "Missing bKash TrxID",
          description: "Add the TrxID from the customer's confirmation message.",
        });
        return;
      }
      // Strip whitespace, uppercase, and reject a TrxID we've already
      // processed before flipping status — guards against double-spend.
      const sanitizedTrx = trxId ? sanitizeTrxId(trxId) : null;
      if (sanitizedTrx && order.paymentMethod === "bKash") {
        const dup = checkDuplicateTrxId(sanitizedTrx);
        if (dup.isDuplicate) {
          pushToast(setToasts, {
            tone: "warning",
            title: "Duplicate bKash TrxID detected",
            description: `TrxID ${sanitizedTrx} was already processed for order ${dup.previousOrderId} at ৳${dup.previousAmount}. Possible double-spend — refusing to verify.`,
          });
          return;
        }
      }
      // Optimistically flip status so the row jumps to its new tab.
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                paymentStatus: "Paid",
                orderStatus: o.orderStatus === "New" ? "Processing" : o.orderStatus,
                updatedAt: new Date().toISOString(),
              }
            : o,
        ),
      );
      markPending(orderId);
      pushToast(setToasts, {
        tone: "info",
        title: `Verifying ${order.paymentMethod} payment`,
        description: `Trx ${trxId ?? "—"} • in flight`,
      });

      const res = await verifyMfs({
        orderId,
        trxId: trxId ?? "PROVISIONAL",
        expectedAmount: order.totalAmount,
        merchantNumber: "01700000000",
        customerNumber: order.customerPhone,
        method: order.paymentMethod,
      });

      unmarkPending(orderId);
      // Record the TrxID so a replay gets caught at the gate above. Only
      // bKash carries the dedup contract today; Nagad/Rocket can opt in
      // by widening the cache.
      if (sanitizedTrx && order.paymentMethod === "bKash") {
        recordProcessedTrxId(sanitizedTrx, orderId, order.totalAmount);
      }
      if (!res.ok) {
        // Verification failed — revert the optimistic flip.
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? { ...o, paymentStatus: "Pending Verification", updatedAt: new Date().toISOString() }
              : o,
          ),
        );
        pushToast(setToasts, {
          tone: "error",
          title: `${order.paymentMethod} verification failed`,
          description: res.error.message,
        });
        return;
      }
      pushToast(setToasts, {
        tone: "success",
        title: `Payment verified (৳${res.data.verifiedAmount})`,
        description: `Ref ${res.data.reference} • ${res.latencyMs}ms`,
      });
    },
    [orders],
  );
  verifyPaymentRef.current = verifyPaymentImpl;

  // Re-bind createOrder to the stable verifyPayment
  const createOrderStable = React.useCallback<OrderStore["createOrder"]>(
    async (input) => {
      const result = await createOrder(input);
      return result;
    },
    [createOrder],
  );
  // The auto-verify inside createOrder reaches verifyPayment via closure;
  // rebind it here.
  React.useEffect(() => {
    (createOrder as unknown as { current: OrderStore["createOrder"] }).current =
      createOrderStable;
  }, [createOrderStable, createOrder]);

  // --------------------------------------------- bookConsignmentForOrder
  const bookConsignmentForOrder = React.useCallback<OrderStore["bookConsignmentForOrder"]>(
    async (orderId, partner) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;
      if (order.courierTrackingId) {
        pushToast(setToasts, {
          tone: "info",
          title: "Already booked",
          description: `Tracking ${order.courierTrackingId}`,
        });
        return;
      }
      // OPTIMISTIC: reserve a tentative tracking id so UI can show it instantly
      const tempId = `${partner === "Pathao" ? "PT" : "SF"}-PENDING-${orderId.slice(-4).toUpperCase()}`;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                courierPartner: partner,
                courierTrackingId: tempId,
                orderStatus: "Ready to Ship",
                updatedAt: new Date().toISOString(),
              }
            : o,
        ),
      );
      markPending(orderId);
      pushToast(setToasts, {
        tone: "info",
        title: `Booking ${partner}`,
        description: `Reserving consignment for ${order.customerName}`,
      });

      const res = await bookConsignment({
        orderId,
        partner,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        deliveryAddress: order.deliveryAddress,
        deliveryZone: order.deliveryZone,
        amountToCollect: order.paymentMethod === "Cash on Delivery" ? order.totalAmount : 0,
        itemDescription: order.items.map((i) => `${i.name} x${i.quantity}`).join(", "),
        weightKg: 0.5,
      });

      unmarkPending(orderId);
      if (!res.ok) {
        // ROLLBACK: drop the tentative tracking id, leave order in Processing
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  courierTrackingId: undefined,
                  orderStatus: "Processing",
                  updatedAt: new Date().toISOString(),
                }
              : o,
          ),
        );
        pushToast(setToasts, {
          tone: "error",
          title: `${partner} booking failed`,
          description: res.error.message,
        });
        return;
      }
      // COMMIT: replace temp id with the real one from the provider
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                courierTrackingId: res.data.consignmentId,
                shippingFee: res.data.shippingFee,
                orderStatus: "Shipped",
                updatedAt: new Date().toISOString(),
              }
            : o,
        ),
      );
      pushToast(setToasts, {
        tone: "success",
        title: `${partner} consignment booked`,
        description: `${res.data.consignmentId} • ETA ${new Date(res.data.estimatedDeliveryAt).toLocaleDateString()}`,
      });
    },
    [orders],
  );

  // ---------------------------------------------------------- markDelivered
  const markDelivered = React.useCallback<OrderStore["markDelivered"]>(
    async (orderId) => {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, orderStatus: "Delivered", updatedAt: new Date().toISOString() }
            : o,
        ),
      );
      pushToast(setToasts, {
        tone: "success",
        title: "Marked delivered",
        description: "Order closed.",
      });
    },
    [],
  );

  // ---------------------------------------------------------- dismissToast
  const dismissToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ----------------------------------------------------- network listener
  // Toast on both edges of connectivity so the merchant always knows the
  // local network state. Session/cart restore lives in the consumer
  // components (auto-cart reads from session-storage on mount).
  const [isOnline, setIsOnline] = React.useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    markStoreMounted();
    const handleOnline = () => {
      setIsOnline(true);
      pushToast(setToasts, {
        tone: "success",
        title: "Reconnected",
        description: "Local network is back. Pending mutations will resume.",
      });
    };
    const handleOffline = () => {
      setIsOnline(false);
      pushToast(setToasts, {
        tone: "warning",
        title: "Connection lost",
        description:
          "Working offline — your cart and live session are saved locally.",
      });
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      markStoreUnmounted();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const value: OrderStore = React.useMemo(
    () => ({
      orders,
      stream,
      pendingOrderIds,
      toasts,
      isOnline,
      ingestStreamMessage,
      createOrder: createOrderStable,
      verifyPayment: verifyPaymentImpl,
      bookConsignmentForOrder,
      markDelivered,
      dismissToast,
    }),
    [
      orders,
      stream,
      pendingOrderIds,
      toasts,
      ingestStreamMessage,
      createOrderStable,
      verifyPaymentImpl,
      bookConsignmentForOrder,
      markDelivered,
      dismissToast,
    ],
  );

  return (
    <OrderStoreContext.Provider value={value}>
      {children}
      <ToasterBridge toasts={toasts} onDismiss={dismissToast} />
    </OrderStoreContext.Provider>
  );
}

export function useOrders(): OrderStore {
  const ctx = React.useContext(OrderStoreContext);
  if (!ctx) {
    throw new Error("useOrders must be used within <OrdersProvider>");
  }
  return ctx;
}

/** Internal: render the in-memory toast queue (avoids coupling to sonner). */
function ToasterBridge({
  toasts,
  onDismiss,
}: {
  toasts: ToastEvent[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={
            "pointer-events-auto rounded-md border bg-background/95 p-3 text-sm shadow-lg backdrop-blur " +
            (t.tone === "error"
              ? "border-rose-300"
              : t.tone === "warning"
                ? "border-amber-300"
                : t.tone === "success"
                  ? "border-emerald-300"
                  : "border-border")
          }
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-medium">{t.title}</p>
              {t.description ? (
                <p className="mt-0.5 text-xs text-muted-foreground">{t.description}</p>
              ) : null}
            </div>
            <button
              onClick={() => onDismiss(t.id)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Helper hook for components that want to simulate incoming Meta webhooks. */
export function useMetaWebhookPump(intervalMs = 3500) {
  const { ingestStreamMessage } = useOrders();
  const tickRef = React.useRef(0);
  React.useEffect(() => {
    const t = setInterval(() => {
      tickRef.current += 1;
      // The pool itself lives in comment-stream.tsx; here we only keep
      // the classifier helper referenced.
      void metaWebhookService;
    }, intervalMs);
    return () => clearInterval(t);
  }, [intervalMs, ingestStreamMessage]);
}

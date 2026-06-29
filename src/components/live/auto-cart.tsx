"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, Loader2, MapPin, Package, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useLocale } from "@/lib/locale-provider";
import { t } from "@/lib/format";
import { formatBDT, maskPhone } from "@/lib/utils";
import { normalizeBDPhone } from "@/lib/normalize";
import { getStoredJSON, setStoredJSON, StorageKeys } from "@/lib/session-storage";
import { PRODUCTS, SEED_ORDERS } from "@/lib/mock-data";
import type { CartItem, Order } from "@/lib/domain";
import { useOrders } from "@/lib/order-store";
import { toast } from "sonner";

interface AutoCartPersistedState {
  items: CartItem[];
  customer: string;
  phone: string;
  address: string;
  confirmedOrderId: string | null;
}

const EMPTY_CART: CartItem[] = [
  {
    productId: PRODUCTS[0].id,
    sku: PRODUCTS[0].sku,
    name: PRODUCTS[0].name,
    unitPrice: PRODUCTS[0].price,
    quantity: 1,
    addedAt: new Date().toISOString(),
  },
];

const SHIPPING_FEE = { "Inside Dhaka": 60, "Outside Dhaka": 120, Remote: 150 } as const;

function inferZone(text: string): Order["deliveryZone"] {
  const t = text.toLowerCase();
  if (t.includes("uttara") || t.includes("dhanmondi") || t.includes("gulshan") || t.includes("mirpur") || t.includes("mohammadpur") || t.includes("dhaka")) {
    return "Inside Dhaka";
  }
  if (t.includes("chittagong") || t.includes("sylhet") || t.includes("khulna") || t.includes("rajshahi") || t.includes("barisal") || t.includes("rangpur") || t.includes("comilla") || t.includes("gazipur") || t.includes("narayanganj")) {
    return "Outside Dhaka";
  }
  return "Remote";
}

export function AutoCart() {
  const { locale } = useLocale();
  const { createOrder } = useOrders();

  // Restore the cart from localStorage on mount so a refresh keeps the
  // active live session intact.
  const [hydrated, setHydrated] = useState(false);
  const [items, setItems] = useState<CartItem[]>(EMPTY_CART);
  const [customer, setCustomer] = useState(SEED_ORDERS[0].customerName);
  const [phone, setPhone] = useState(SEED_ORDERS[0].customerPhone);
  const [address, setAddress] = useState(SEED_ORDERS[0].deliveryAddress);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const persisted = getStoredJSON<AutoCartPersistedState>(StorageKeys.cart, {
      items: EMPTY_CART,
      customer: SEED_ORDERS[0].customerName,
      phone: SEED_ORDERS[0].customerPhone,
      address: SEED_ORDERS[0].deliveryAddress,
      confirmedOrderId: null,
    });
    setItems(persisted.items);
    setCustomer(persisted.customer);
    setPhone(persisted.phone);
    setAddress(persisted.address);
    setConfirmedOrderId(persisted.confirmedOrderId);
    setHydrated(true);
  }, []);

  // Persist on every change once hydrated.
  useEffect(() => {
    if (!hydrated) return;
    setStoredJSON<AutoCartPersistedState>(StorageKeys.cart, {
      items,
      customer,
      phone,
      address,
      confirmedOrderId,
    });
  }, [hydrated, items, customer, phone, address, confirmedOrderId]);

  const total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const updateQty = (sku: string, q: number) =>
    setItems((prev) => prev.map((i) => (i.sku === sku ? { ...i, quantity: Math.max(1, q) } : i)));
  const remove = (sku: string) => setItems((prev) => prev.filter((i) => i.sku !== sku));
  const add = (sku: string) => {
    const p = PRODUCTS.find((x) => x.sku === sku);
    if (!p) return;
    setItems((prev) =>
      prev.find((i) => i.sku === sku)
        ? prev
        : [
            ...prev,
            {
              productId: p.id,
              sku: p.sku,
              name: p.name,
              unitPrice: p.price,
              quantity: 1,
              addedAt: new Date().toISOString(),
            },
          ],
    );
  };

  const handleCheckout = async () => {
    if (!customer.trim()) {
      toast.error("Customer name is required");
      return;
    }
    // Accept +88017..., 88017... and 017... and normalize to 01XXXXXXXXX.
    const normalizedPhone = normalizeBDPhone(phone);
    if (!normalizedPhone) {
      toast.error("Invalid phone number", {
        description: "Use 01XXXXXXXXX, +880XXXXXXXXXX, or 880XXXXXXXXXX",
      });
      return;
    }
    if (!address.trim()) {
      toast.error("Delivery address is required");
      return;
    }
    if (items.length === 0) {
      toast.error("Cart is empty");
      return;
    }
    setSubmitting(true);
    try {
      const order = await createOrder({
        customerName: customer.trim(),
        customerPhone: normalizedPhone, // sanitized 11-digit form
        deliveryAddress: address.trim(),
        deliveryZone: inferZone(address),
        items,
        paymentMethod: "bKash",
        channel: "Facebook Live",
        notes: "Captured from live stream cart",
      });
      setConfirmedOrderId(order.id);
      toast.success("Order auto-captured from live stream", {
        description: `${customer} · ${formatBDT(total)}`,
      });
    } catch (e) {
      toast.error("Could not create order", {
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setConfirmedOrderId(null);
    setItems(EMPTY_CART);
  };

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardHeader className="border-b">
        <CardTitle className="flex items-center justify-between text-base">
          <span className="flex items-center gap-2">
            <ShoppingCart className="size-4 text-primary" />
            {t(locale, "live.tab.carts")}
          </span>
          <Badge variant="muted">{items.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 space-y-4 overflow-y-auto p-4">
        <div className="space-y-1.5">
          {items.map((i) => (
            <div key={i.sku} className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2 text-sm">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{i.name}</p>
                <p className="text-[10px] text-muted-foreground">SKU {i.sku}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" className="h-6 w-6 p-0" onClick={() => updateQty(i.sku, i.quantity - 1)}>
                  −
                </Button>
                <span className="w-6 text-center text-xs font-semibold tabular-nums">{i.quantity}</span>
                <Button size="sm" variant="outline" className="h-6 w-6 p-0" onClick={() => updateQty(i.sku, i.quantity + 1)}>
                  +
                </Button>
                <span className="w-20 text-right text-xs font-semibold tabular-nums">{formatBDT(i.unitPrice * i.quantity)}</span>
                <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => remove(i.sku)}>
                  <Trash2 className="size-3 text-muted-foreground" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRODUCTS.filter((p) => !items.find((i) => i.sku === p.sku)).map((p) => (
            <Button key={p.sku} size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={() => add(p.sku)}>
              + {p.sku}
            </Button>
          ))}
        </div>

        <div className="space-y-2 rounded-md border bg-muted/20 p-3 text-xs">
          <div className="flex items-center gap-2">
            <Package className="size-3.5 text-muted-foreground" />
            <Input
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              className="h-7 text-xs"
              placeholder="Customer name"
            />
          </div>
          <div className="flex items-center gap-2">
            <CreditCard className="size-3.5 text-muted-foreground" />
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-7 text-xs tabular-nums"
              placeholder="01XXXXXXXXX"
            />
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-1.5 size-3.5 shrink-0 text-muted-foreground" />
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-7 text-xs"
              placeholder="Delivery address"
            />
          </div>
        </div>

        <div className="rounded-md border bg-card p-3 text-sm">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Phone detected</span>
            <span className="font-mono">{maskPhone(phone)}</span>
          </div>
          <div className="mt-2 flex items-center justify-between font-semibold">
            <span>Total</span>
            <span className="tabular-nums text-primary">{formatBDT(total)}</span>
          </div>
        </div>

        {confirmedOrderId ? (
          <div className="rounded-md border border-success/30 bg-success/10 p-3 text-xs text-success">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="size-4" /> Order #{confirmedOrderId} created
            </div>
            <p className="mt-1 text-success/80">Sent to Order Hub for bKash verification.</p>
            <Button variant="outline" size="sm" className="mt-2 h-6 text-[10px]" onClick={reset}>
              Start a new cart
            </Button>
          </div>
        ) : (
          <Button className="w-full" onClick={handleCheckout} disabled={submitting}>
            {submitting ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <ShoppingCart className="mr-2 size-4" />
            )}
            Confirm checkout
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

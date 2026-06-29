/**
 * Courier integrations — Pathao + Steadfast (with stubs for RedX/Sundarban/SAP).
 *
 * Pathao real flow:
 *   - POST /aladdin/api/v1/issue-token  (issue access token)
 *   - POST /aladdin/api/v1/orders        (book consignment with store_id, city_id, item_type=2, weight=0.5)
 *   - GET  /aladdin/api/v1/orders/{id}   (poll tracking status)
 *
 * Steadfast real flow:
 *   - POST /api/v1/create_order  (single-call booking with API key in headers)
 *
 * Both return a consignment/tracking id. The mock matches the same shape.
 */

import type { CourierPartner, DeliveryZone } from "@/lib/domain";
import type { Result } from "./result";
import { simulate, newId } from "./result";

export interface BookConsignmentRequest {
  orderId: string;
  partner: CourierPartner;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryZone: DeliveryZone;
  amountToCollect: number; // 0 = prepaid; >0 = COD
  itemDescription: string;
  weightKg: number;
}

export interface ConsignmentResult {
  consignmentId: string;
  trackingUrl: string;
  shippingFee: number;
  estimatedDeliveryAt: string;
  partner: CourierPartner;
  raw: Record<string, unknown>;
}

const RATE_TABLE: Record<DeliveryZone, number> = {
  "Inside Dhaka": 60,
  "Outside Dhaka": 120,
  Remote: 150,
};

export function estimateShippingFee(zone: DeliveryZone): number {
  return RATE_TABLE[zone];
}

export const pathaoService = {
  provider: "Pathao Courier v2",

  book(req: BookConsignmentRequest): Promise<Result<ConsignmentResult>> {
    return simulate(
      "Pathao",
      () => {
        const fee = RATE_TABLE[req.deliveryZone];
        const consignmentId = `PT-${newId("cs").slice(-10).toUpperCase()}`;
        const eta = new Date(Date.now() + (req.deliveryZone === "Inside Dhaka" ? 1 : 2) * 86_400_000);
        return {
          consignmentId,
          trackingUrl: `https://pathao.com/track/${consignmentId}`,
          shippingFee: fee,
          estimatedDeliveryAt: eta.toISOString(),
          partner: "Pathao",
          raw: {
            orderId: req.orderId,
            storeId: 1234,
            cityId: req.deliveryZone === "Inside Dhaka" ? 1 : 2,
            itemType: 2,
            weight: req.weightKg,
            amountToCollect: req.amountToCollect,
          },
        };
      },
      { latencyMs: 1100, failRate: 0.05 },
    );
  },
};

export const steadfastService = {
  provider: "Steadfast Courier v1",

  book(req: BookConsignmentRequest): Promise<Result<ConsignmentResult>> {
    return simulate(
      "Steadfast",
      () => {
        const fee = RATE_TABLE[req.deliveryZone] - 10; // SF is usually slightly cheaper
        const consignmentId = `SF-${newId("cs").slice(-10).toUpperCase()}`;
        const eta = new Date(Date.now() + (req.deliveryZone === "Inside Dhaka" ? 2 : 3) * 86_400_000);
        return {
          consignmentId,
          trackingUrl: `https://steadfast.com.bd/consignment/${consignmentId}`,
          shippingFee: Math.max(fee, 50),
          estimatedDeliveryAt: eta.toISOString(),
          partner: "Steadfast",
          raw: {
            invoice: req.orderId,
            recipient_name: req.customerName,
            recipient_phone: req.customerPhone,
            cod_amount: req.amountToCollect,
            note: req.itemDescription,
          },
        };
      },
      { latencyMs: 950, failRate: 0.04 },
    );
  },
};

export function bookConsignment(req: BookConsignmentRequest): Promise<Result<ConsignmentResult>> {
  if (req.partner === "Steadfast") return steadfastService.book(req);
  return pathaoService.book(req);
}

export const KNOWN_COURIERS: CourierPartner[] = [
  "Pathao",
  "Steadfast",
  "RedX",
  "Sundarban",
  "SA Poribohon",
];

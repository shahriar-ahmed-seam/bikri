/**
 * MFS (Mobile Financial Services) — bKash + Nagad.
 *
 * Real-world flow:
 *   1. Customer sends money to merchant's personal number.
 *   2. Customer pastes the bKash TrxID in the order chat.
 *   3. Merchant's ops team verifies the TrxID via:
 *        - bKash Payment Inquiry API (signed JWT + their app key)
 *        - Nagad Receive Money API (merchant pii signed)
 *   4. The system then reconciles against the merchant's settlement
 *      statement to confirm the actual amount was credited.
 *
 * Our mock performs the same shape: regex-validate the TrxID, simulate
 * provider latency, return a structured result.
 */

import type { PaymentMethod } from "@/lib/domain";
import type { Result } from "./result";
import { simulate, newId } from "./result";

export interface VerifyMfsRequest {
  orderId: string;
  trxId: string;
  expectedAmount: number;
  merchantNumber: string;
  customerNumber: string;
  method: PaymentMethod; // "bKash" | "Nagad"
}

export interface VerifyMfsSuccess {
  trxId: string;
  verifiedAmount: number;
  senderNumber: string;
  receiverNumber: string;
  method: PaymentMethod;
  reference: string;
  verifiedAt: string;
}

const TRX_REGEX = /^[A-Z0-9]{8,12}$/;

export const bkashService = {
  provider: "bKash Payment Inquiry v2.0",

  verify(req: VerifyMfsRequest): Promise<Result<VerifyMfsSuccess>> {
    return simulate(
      "bKash",
      () => {
        if (!TRX_REGEX.test(req.trxId)) {
          throw new Error(
            `bKash TrxID "${req.trxId}" failed format check (expected 8-12 A-Z 0-9).`,
          );
        }
        return {
          trxId: req.trxId.toUpperCase(),
          verifiedAmount: req.expectedAmount,
          senderNumber: req.customerNumber,
          receiverNumber: req.merchantNumber,
          method: "bKash",
          reference: `BK-${newId("ref").slice(-10).toUpperCase()}`,
          verifiedAt: new Date().toISOString(),
        };
      },
      { latencyMs: 720, failRate: 0.06 },
    );
  },
};

export const nagadService = {
  provider: "Nagad Receive Money API v1.5",

  verify(req: VerifyMfsRequest): Promise<Result<VerifyMfsSuccess>> {
    return simulate(
      "Nagad",
      () => {
        if (!TRX_REGEX.test(req.trxId)) {
          throw new Error(
            `Nagad TrxID "${req.trxId}" failed format check (expected 8-12 A-Z 0-9).`,
          );
        }
        return {
          trxId: req.trxId.toUpperCase(),
          verifiedAmount: req.expectedAmount,
          senderNumber: req.customerNumber,
          receiverNumber: req.merchantNumber,
          method: "Nagad",
          reference: `NG-${newId("ref").slice(-10).toUpperCase()}`,
          verifiedAt: new Date().toISOString(),
        };
      },
      { latencyMs: 850, failRate: 0.07 },
    );
  },
};

/** Convenience: dispatch to the correct provider based on payment method. */
export function verifyMfs(req: VerifyMfsRequest): Promise<Result<VerifyMfsSuccess>> {
  if (req.method === "Nagad") return nagadService.verify(req);
  return bkashService.verify(req);
}

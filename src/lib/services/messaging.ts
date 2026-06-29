/**
 * Transactional infrastructure: Resend (email) + Greenweb/Twilio (SMS).
 *
 * Real flow:
 *   - Resend: POST /emails with from=brand@deshicommerce.ai, html body, react
 *     component. Returns id `re_xxx`.
 *   - Greenweb SMS: GET https://api.greenweb.com.bd/api.php?to=...&msg=...
 *     with token in query. Returns balance + status.
 *   - Twilio: POST /Messages.json with from=+1-415..., to=+880..., body=...
 *
 * The mock just persists the message and returns a fake transport id.
 */

import type { Result } from "./result";
import { simulate, newId } from "./result";

export interface EmailRequest {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  template: "order_invoice" | "tracking_link" | "verification_otp";
  orderId?: string;
}

export interface EmailResult {
  transportId: string;
  acceptedAt: string;
  previewText: string;
  recipient: string;
  provider: "Resend";
}

export const resendService = {
  provider: "Resend v1",

  send(req: EmailRequest): Promise<Result<EmailResult>> {
    return simulate(
      "Resend",
      () => ({
        transportId: `re_${newId("mail").slice(-12)}`,
        acceptedAt: new Date().toISOString(),
        previewText: req.html.replace(/<[^>]+>/g, "").slice(0, 140),
        recipient: req.to,
        provider: "Resend",
      }),
      { latencyMs: 540, failRate: 0.03 },
    );
  },
};

export interface SmsRequest {
  to: string;
  body: string;
  template: "order_confirm" | "tracking_link" | "verification_otp";
  orderId?: string;
}

export interface SmsResult {
  transportId: string;
  acceptedAt: string;
  maskedRecipient: string;
  provider: "Greenweb" | "Twilio";
}

function maskPhone(phone: string): string {
  if (phone.length < 8) return phone;
  return `${phone.slice(0, 4)}••••${phone.slice(-2)}`;
}

export const greenwebService = {
  provider: "Greenweb SMS Gateway",

  send(req: SmsRequest): Promise<Result<SmsResult>> {
    return simulate(
      "Greenweb",
      () => ({
        transportId: `gw_${newId("sms").slice(-10)}`,
        acceptedAt: new Date().toISOString(),
        maskedRecipient: maskPhone(req.to),
        provider: "Greenweb",
      }),
      { latencyMs: 410, failRate: 0.04 },
    );
  },
};

export const twilioService = {
  provider: "Twilio Programmable SMS",

  send(req: SmsRequest): Promise<Result<SmsResult>> {
    return simulate(
      "Twilio",
      () => ({
        transportId: `SM${newId("sms").slice(-12)}`,
        acceptedAt: new Date().toISOString(),
        maskedRecipient: maskPhone(req.to),
        provider: "Twilio",
      }),
      { latencyMs: 470, failRate: 0.03 },
    );
  },
};

export function sendSms(req: SmsRequest): Promise<Result<SmsResult>> {
  // Default: Greenweb for BD numbers, Twilio for international.
  if (req.to.startsWith("+880") || req.to.startsWith("01")) {
    return greenwebService.send(req);
  }
  return twilioService.send(req);
}

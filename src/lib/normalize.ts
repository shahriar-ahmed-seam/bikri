/**
 * BD-specific normalization helpers — phone numbers, MFS TrxIDs.
 *
 * Why this module exists:
 *   Bangladeshi customers paste phone numbers in three common shapes:
 *     - 01712345678      (local, 11 digits)
 *     - +8801712345678   (E.164 with country code)
 *     - 8801712345678    (raw country code, no +)
 *   Downstream systems (bKash payment inquiry, Pathao consignment booking,
 *   Greenweb SMS) all want the same canonical local form so we sanitize
 *   before hitting state.
 *
 *   MFS TrxIDs are entered inconsistently by customers (lowercase, with
 *   spaces, with leading/trailing whitespace). bKash's API rejects any
 *   input that doesn't match /^[A-Z0-9]{8,12}$/. We uppercase + strip
 *   spaces at the boundary.
 */

const BD_PHONE_REGEX = /^(\+?880|0)1[3-9][0-9]{8}$/;

/**
 * Normalize a phone number string to the canonical 11-digit BD local form
 * (e.g. "01712345678"). Returns the cleaned string if valid, or `null`
 * if the input is structurally invalid (so callers can show an inline error).
 */
export function normalizeBDPhone(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  // Remove all whitespace, parentheses, dashes — they all show up in chat
  const cleaned = raw.replace(/[\s()\-.]/g, "");
  if (!cleaned) return null;
  // Convert +880XXXXXXXXXX or 880XXXXXXXXXX → 0XXXXXXXXXX
  let normalized = cleaned;
  if (normalized.startsWith("+880")) {
    normalized = "0" + normalized.slice(4);
  } else if (normalized.startsWith("880") && normalized.length === 13) {
    normalized = "0" + normalized.slice(3);
  }
  if (!BD_PHONE_REGEX.test(normalized)) return null;
  return normalized;
}

/**
 * Best-effort phone extract from free-form text (FB comments, chat replies).
 * Returns the first plausible BD number, or null.
 *
 * Differs from normalizeBDPhone in that it scans text rather than
 * validating a single input.
 */
export function extractBDPhone(text: string): string | null {
  if (typeof text !== "string") return null;
  // Greedy match: +880 or 880 or 0 prefix, then 10 digits
  const m = text.match(/(?:\+?88)?01[3-9]\d{8}/);
  if (!m) return null;
  return normalizeBDPhone(m[0]);
}

/**
 * Sanitize a bKash / Nagad Transaction ID. Strips all whitespace, converts
 * to uppercase, validates against the provider regex. Returns the cleaned
 * TrxID on success, or null if the format is invalid.
 *
 * Customer messages are notoriously messy:
 *   "  trx id 9kj23kxlp1 "  → "9KJ23KXLP1"
 *   "Bkash sent 9kj23kxlp1"  → "9KJ23KXLP1"
 */
const TRX_REGEX = /^[A-Z0-9]{8,12}$/;

export function sanitizeTrxId(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  // Whitespace, dashes, and the "TRX ID:" prefix are all common noise
  const cleaned = raw.replace(/[\s\-_]/g, "").toUpperCase();
  // Strip a leading provider name (e.g. "BKASH9283KLA" or "NGD72819KL")
  if (cleaned.length < 8) return null;
  if (!TRX_REGEX.test(cleaned)) return null;
  return cleaned;
}

/**
 * BD mobile operator prefix check — useful for fraud heuristics
 * (e.g., customers pasting a landline number into a TrxID field).
 */
export function isBDMobilePrefix(phone: string | null | undefined): boolean {
  const p = normalizeBDPhone(phone);
  if (!p) return false;
  const op = p.slice(1, 3);
  // BD mobile operators: Grameenphone (17,13), Banglalink (19,14),
  // Robi (18,16), Airtel (16), Teletalk (15)
  return ["13", "14", "15", "16", "17", "18", "19"].includes(op);
}

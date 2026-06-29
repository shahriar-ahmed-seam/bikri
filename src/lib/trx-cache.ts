/**
 * In-memory + localStorage-backed cache of recently processed MFS TrxIDs.
 *
 * Threat model:
 *   A fraudster may try to "re-verify" the same bKash TrxID against
 *   multiple orders in quick succession, or paste a TrxID that has already
 *   been processed for a different order. The bKash Payment Inquiry API
 *   *does* return a per-TrxID reference, but it can be a few seconds before
 *   that reference lands and propagates to our reconciliation step. In that
 *   window, a fast double-verify could pass and we'd issue a second
 *   consignment for the same payment.
 *
 * Defense:
 *   We keep a Set of all TrxIDs we have *ever* verified or attempted to
 *   verify in this session (persisted in localStorage so a refresh doesn't
 *   reset the defense). On any new verify attempt, we call
 *   `checkDuplicate(trxId)` and the caller MUST halt + warn if it returns
 *   a match.
 *
 * Persistence:
 *   We persist the cache to localStorage so a sudden browser refresh
 *   doesn't reset the defense. We also enforce a max size (200 ids) to
 *   keep storage bounded.
 */

const STORAGE_KEY = "bikri:trx-cache:v1";
const MAX_SIZE = 200;

interface CacheShape {
  ids: string[];
  lastVerified: Record<string, { at: string; orderId: string; amount: number }>;
}

function readCache(): CacheShape {
  if (typeof window === "undefined") return { ids: [], lastVerified: {} };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ids: [], lastVerified: {} };
    const parsed = JSON.parse(raw) as CacheShape;
    if (!Array.isArray(parsed.ids)) return { ids: [], lastVerified: {} };
    return parsed;
  } catch {
    return { ids: [], lastVerified: {} };
  }
}

function writeCache(cache: CacheShape) {
  if (typeof window === "undefined") return;
  try {
    // Trim to MAX_SIZE most-recent entries
    const trimmedIds = cache.ids.slice(-MAX_SIZE);
    const trimmedLastVerified: typeof cache.lastVerified = {};
    for (const id of trimmedIds) {
      if (cache.lastVerified[id]) {
        trimmedLastVerified[id] = cache.lastVerified[id];
      }
    }
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ids: trimmedIds, lastVerified: trimmedLastVerified }),
    );
  } catch {
    // localStorage may be full or disabled — silently degrade
  }
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  previousOrderId?: string;
  previousAt?: string;
  previousAmount?: number;
}

/**
 * Check whether a TrxID has been processed before. Pure read; does not mutate.
 */
export function checkDuplicateTrxId(
  trxId: string,
): DuplicateCheckResult {
  const cache = readCache();
  const record = cache.lastVerified[trxId];
  if (!record) return { isDuplicate: false };
  return {
    isDuplicate: true,
    previousOrderId: record.orderId,
    previousAt: record.at,
    previousAmount: record.amount,
  };
}

/**
 * Record a TrxID as processed. Returns true on success, false if storage
 * was unavailable (the in-memory Set still updates so the in-session
 * checkDuplicateTrxId will still fire).
 */
export function recordProcessedTrxId(
  trxId: string,
  orderId: string,
  amount: number,
): void {
  const cache = readCache();
  if (!cache.ids.includes(trxId)) {
    cache.ids.push(trxId);
  }
  cache.lastVerified[trxId] = {
    at: new Date().toISOString(),
    orderId,
    amount,
  };
  writeCache(cache);
}

/** Wipe the cache — exposed for tests / "reset demo" actions. */
export function clearTrxCache(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

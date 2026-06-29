/**
 * Backwards-compatibility shim. The canonical domain schema lives in
 * `./domain.ts` (which mirrors `database_schema.sql`). Older files still
 * import from `./types` — re-export everything so both paths resolve to the
 * same definitions and the codebase converges on a single source of truth.
 */
export * from "./domain";

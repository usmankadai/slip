/**
 * Debug IDs tie each built file to its source map in Sentry (D30). The Sentry bundler plugin adds
 * them to a global map in whichever context runs the file. A worker's map stays in the worker,
 * but its errors are reported from the main thread, so the worker sends its map with the error and
 * the main thread adds it to its own. Builds without source map upload have no map, and nothing
 * is sent.
 */
import type { ErrorDetail } from '@slip/engine';

type DebugIdMap = Record<string, string>;
type Holder = { _sentryDebugIds?: unknown };

const DEBUG_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_ENTRIES = 50;
const MAX_KEY = 4000;

/** Only string keys of reasonable length mapped to UUIDs, at most 50 of them. */
export function validDebugIds(value: unknown): DebugIdMap | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  const entries = Object.entries(value)
    .filter(([key, id]) => key.length <= MAX_KEY && typeof id === 'string' && DEBUG_ID.test(id))
    .slice(0, MAX_ENTRIES) as [string, string][];
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

/** In a worker: the detail with this worker's debug IDs added, if it has any. */
export function withDebugIds(
  detail: ErrorDetail | undefined,
  scope: Holder = globalThis as Holder,
): ErrorDetail | undefined {
  if (detail === undefined) return undefined;
  const debugIds = validDebugIds(scope._sentryDebugIds);
  return debugIds === undefined ? detail : { ...detail, debugIds };
}

/** On the main thread: adds a worker's debug IDs to this page's map, checked first. */
export function adoptDebugIds(value: unknown, scope: Holder = globalThis as Holder): void {
  const debugIds = validDebugIds(value);
  if (debugIds === undefined) return;
  const own = typeof scope._sentryDebugIds === 'object' && scope._sentryDebugIds !== null;
  scope._sentryDebugIds = { ...(own ? (scope._sentryDebugIds as DebugIdMap) : {}), ...debugIds };
}

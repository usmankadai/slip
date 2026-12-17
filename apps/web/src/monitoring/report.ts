/**
 * Error reporting. Off unless VITE_SENTRY_DSN is set at build time; then Sentry is loaded with a
 * dynamic import once the page has drawn, so it never delays the first paint, and visitors to a
 * build without a DSN download none of it.
 *
 * Reports go to /api/monitor on Slip's own origin, which passes them to Sentry
 * (apps/api/src/monitor.ts, decision D29). The page still connects only to itself.
 *
 * Errors reported before Sentry has loaded wait in a short queue; past its length they are
 * dropped rather than held, since a page in trouble should not also fill its memory.
 */
import type { ErrorDetail } from '@slip/engine';
import { adoptDebugIds } from '../workers/debugIds.ts';

type Sentry = typeof import('@sentry/browser');

const DSN = import.meta.env.VITE_SENTRY_DSN ?? '';
const QUEUE_LIMIT = 20;

/** Where an error came from: the page, or one of the workers by name. */
export type ErrorSource = 'page' | 'parse-worker' | 'engine-worker' | 'generate-worker';

interface Waiting {
  error: unknown;
  tags: Record<string, string>;
}

let sentry: Sentry | null = null;
let started = false;
const waiting: Waiting[] = [];

export function monitoringEnabled(): boolean {
  return DSN !== '';
}

/** Loads and starts Sentry after the page has drawn. Does nothing without a DSN. */
export function startMonitoring(): void {
  if (!monitoringEnabled() || started) return;
  started = true;
  const load = () => {
    void Promise.all([import('@sentry/browser'), import('./sentryOptions.ts')])
      .then(([Sentry, { sentryOptions }]) => {
        Sentry.init(sentryOptions(Sentry, DSN));
        sentry = Sentry;
        for (const item of waiting.splice(0)) send(item);
      })
      .catch(() => {
        // Monitoring that cannot load must never break the page.
        waiting.length = 0;
      });
  };
  if (document.readyState === 'complete') setTimeout(load, 0);
  else window.addEventListener('load', () => setTimeout(load, 0), { once: true });
}

function send({ error, tags }: Waiting): void {
  sentry?.withScope((scope) => {
    scope.setTags(tags);
    sentry?.captureException(error);
  });
}

/**
 * Reports an error that Slip caught, with where it came from. The scrubber cleans it before it
 * is sent (sentryOptions.ts), so callers may pass any error as it is.
 */
export function reportError(
  error: unknown,
  source: ErrorSource = 'page',
  tags: Record<string, string> = {},
): void {
  if (!monitoringEnabled()) return;
  const item = { error, tags: { source, ...tags } };
  if (sentry) send(item);
  else if (waiting.length < QUEUE_LIMIT) waiting.push(item);
}

/** An Error rebuilt from the detail a worker sent back, so its stack shows where it failed. */
export function errorFromDetail(detail: ErrorDetail): Error {
  adoptDebugIds(detail.debugIds);
  const error = new Error(detail.message);
  error.name = detail.name;
  if (detail.stack !== undefined) error.stack = detail.stack;
  return error;
}

/** An Error for a worker that stopped without answering, from the browser's ErrorEvent. */
export function errorFromWorkerEvent(event: ErrorEvent | Event): Error {
  if (typeof ErrorEvent !== 'undefined' && event instanceof ErrorEvent) {
    if (event.error instanceof Error) return event.error;
    const error = new Error(event.message || 'The worker stopped unexpectedly.');
    error.name = 'WorkerError';
    if (event.filename)
      error.stack = `${error.name}: ${error.message}\n    at ${event.filename}:${event.lineno}:${event.colno}`;
    return error;
  }
  const error = new Error('The worker stopped unexpectedly.');
  error.name = 'WorkerError';
  return error;
}

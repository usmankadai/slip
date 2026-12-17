/**
 * POST /api/monitor: passes the browser's error reports to Sentry (decision D29).
 *
 * The browser sends Sentry envelopes here, on Slip's own origin, so the page's Content Security
 * Policy can keep `connect-src 'self'`. This route forwards only what it should:
 *
 * - only to the Sentry project configured in VITE_SENTRY_DSN, never to a DSN the request names;
 * - only error events: any other kind of item (sessions, replays, attachments) is refused;
 * - nothing about the visitor: no headers, cookies or IP address are passed on, so Sentry sees
 *   the server, not the person.
 *
 * The browser has already scrubbed each event (apps/web/src/monitoring/scrub.ts). Nothing is
 * stored here, and the log line holds only the outcome.
 */

export interface MonitorDeps {
  /** The browser's DSN, as configured. Empty or missing turns the route off. */
  dsn: string | undefined;
  fetch: typeof fetch;
  log: (line: Record<string, string | number | boolean>) => void;
}

/** Larger than any scrubbed error event; anything bigger is not one. */
export const MAX_ENVELOPE_BYTES = 200 * 1024;

interface Target {
  host: string;
  publicKey: string;
  projectId: string;
}

function parseDsn(dsn: string): Target | null {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.split('/').filter(Boolean).pop() ?? '';
    if (url.protocol !== 'https:' || !url.username || !/^\d+$/.test(projectId)) return null;
    return { host: url.host, publicKey: url.username, projectId };
  } catch {
    return null;
  }
}

function sameTarget(a: Target, b: Target): boolean {
  return a.host === b.host && a.publicKey === b.publicKey && a.projectId === b.projectId;
}

function refuse(status: number, code: string, deps: MonitorDeps): Response {
  deps.log({ event: 'monitor', outcome: code, status });
  return new Response(null, { status });
}

/**
 * Checks an envelope: a header line naming our DSN, then item header and payload line pairs, every
 * item an error event. Returns the reason it fails, or null if it passes.
 */
export function checkEnvelope(text: string, target: Target): string | null {
  const lines = text.split('\n');
  if (lines.at(-1) === '') lines.pop();
  if (lines.length < 3 || lines.length % 2 === 0) return 'shape';
  let header: unknown;
  try {
    header = JSON.parse(lines[0]!);
  } catch {
    return 'shape';
  }
  const dsn = (header as { dsn?: unknown } | null)?.dsn;
  const named = typeof dsn === 'string' ? parseDsn(dsn) : null;
  if (!named || !sameTarget(named, target)) return 'dsn';
  const encoder = new TextEncoder();
  for (let at = 1; at < lines.length; at += 2) {
    let item: { type?: unknown; length?: unknown };
    try {
      item = JSON.parse(lines[at]!) as typeof item;
    } catch {
      return 'shape';
    }
    if (item?.type !== 'event') return 'item';
    const payload = lines[at + 1]!;
    if (item.length !== undefined && item.length !== encoder.encode(payload).length) return 'shape';
    try {
      JSON.parse(payload);
    } catch {
      return 'shape';
    }
  }
  return null;
}

export async function handleMonitor(request: Request, deps: MonitorDeps): Promise<Response> {
  const target = deps.dsn ? parseDsn(deps.dsn) : null;
  if (!target) return refuse(404, 'off', deps);

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_ENVELOPE_BYTES) return refuse(413, 'too-large', deps);
  const body = new Uint8Array(await request.arrayBuffer());
  if (body.length === 0) return refuse(400, 'empty', deps);
  if (body.length > MAX_ENVELOPE_BYTES) return refuse(413, 'too-large', deps);

  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(body);
  } catch {
    return refuse(400, 'shape', deps);
  }
  const problem = checkEnvelope(text, target);
  if (problem) return refuse(400, problem, deps);

  try {
    const upstream = await deps.fetch(`https://${target.host}/api/${target.projectId}/envelope/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-sentry-envelope' },
      body: text,
    });
    deps.log({ event: 'monitor', outcome: 'sent', status: upstream.status });
    return new Response(null, { status: upstream.ok ? 200 : 502 });
  } catch {
    return refuse(502, 'unreachable', deps);
  }
}

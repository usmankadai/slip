import { describe, expect, it } from 'vitest';
import { createApp, type AppDeps } from './app.ts';
import { describeModelError } from './claudeStream.ts';
import { MAX_ENVELOPE_BYTES } from './monitor.ts';
import { createMemoryGuards } from './rateLimit.ts';

const ORIGIN = 'https://slip.example';
const DSN = 'https://abc123@o1.ingest.sentry.io/4507';

interface Sent {
  url: string;
  init: RequestInit | undefined;
}

function setup(overrides: Partial<AppDeps> = {}) {
  const sent: Sent[] = [];
  const logs: Record<string, string | number | boolean>[] = [];
  const deps: AppDeps = {
    ...baseDeps(),
    log: (line) => logs.push(line),
    sentryDsn: DSN,
    fetch: (input, init) => {
      sent.push({ url: String(input), init });
      return Promise.resolve(new Response(null, { status: 200 }));
    },
    ...overrides,
  };
  const app = createApp(deps);
  const post = (body: string, headers: Record<string, string> = {}) =>
    app.request('/monitor', { method: 'POST', body, headers: { Origin: ORIGIN, ...headers } });
  return { post, sent, logs };
}

const envelope = (
  items: { header: object; payload: string }[] = [
    { header: { type: 'event' }, payload: '{"message":"x"}' },
  ],
  dsn = DSN,
) =>
  [
    JSON.stringify({ event_id: 'e1', dsn }),
    ...items.flatMap((item) => [JSON.stringify(item.header), item.payload]),
  ].join('\n') + '\n';

describe('POST /monitor', () => {
  it('passes an error event to the configured Sentry project, without the visitor', async () => {
    const { post, sent, logs } = setup();
    const response = await post(envelope(), {
      Cookie: 'a=b',
      'X-Forwarded-For': '1.2.3.4',
      'User-Agent': 'Test',
    });
    expect(response.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.url).toBe('https://o1.ingest.sentry.io/api/4507/envelope/');
    expect(sent[0]!.init?.headers).toEqual({ 'Content-Type': 'application/x-sentry-envelope' });
    expect(sent[0]!.init?.body).toBe(envelope());
    expect(logs).toEqual([{ event: 'monitor', outcome: 'sent', status: 200 }]);
  });

  it('is off when no DSN is configured', async () => {
    const { post, sent } = setup({ sentryDsn: undefined });
    expect((await post(envelope())).status).toBe(404);
    expect(sent).toHaveLength(0);
  });

  it.each([
    ['another project', envelope(undefined, 'https://abc123@o1.ingest.sentry.io/9999')],
    ['another host', envelope(undefined, 'https://abc123@evil.example/4507')],
    ['another key', envelope(undefined, 'https://other@o1.ingest.sentry.io/4507')],
    ['no DSN', '{"event_id":"e1"}\n{"type":"event"}\n{}\n'],
    ['a session', envelope([{ header: { type: 'session' }, payload: '{}' }])],
    [
      'a replay beside an event',
      envelope([
        { header: { type: 'event' }, payload: '{}' },
        { header: { type: 'replay_recording' }, payload: '{}' },
      ]),
    ],
    ['an item with no payload', `${JSON.stringify({ dsn: DSN })}\n{"type":"event"}\n`],
    ['a wrong length', envelope([{ header: { type: 'event', length: 99 }, payload: '{}' }])],
    ['a payload that is not JSON', envelope([{ header: { type: 'event' }, payload: 'oops' }])],
    ['a header that is not JSON', 'not json\n{"type":"event"}\n{}\n'],
    ['an empty body', ''],
  ])('refuses %s and sends nothing', async (_name, body) => {
    const { post, sent } = setup();
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(sent).toHaveLength(0);
  });

  it('refuses anything larger than an error report', async () => {
    const { post, sent } = setup();
    const big = envelope([
      { header: { type: 'event' }, payload: JSON.stringify({ m: 'x'.repeat(MAX_ENVELOPE_BYTES) }) },
    ]);
    expect((await post(big)).status).toBe(413);
    expect(sent).toHaveLength(0);
  });

  it('refuses other origins, like every route', async () => {
    const { post, sent } = setup();
    expect((await post(envelope(), { Origin: 'https://evil.example' })).status).toBe(403);
    expect(sent).toHaveLength(0);
  });

  it('answers 502 when Sentry cannot be reached, and logs no content', async () => {
    const { post, logs } = setup({ fetch: () => Promise.reject(new Error('down')) });
    expect((await post(envelope())).status).toBe(502);
    expect(logs).toEqual([{ event: 'monitor', outcome: 'unreachable', status: 502 }]);
  });

  it('says in /health whether error reporting is on', async () => {
    const on = createApp({ ...baseDeps(), sentryDsn: DSN });
    expect(await (await on.request('/health')).json()).toMatchObject({ monitoring: true });
  });
});

function baseDeps(): AppDeps {
  return {
    env: { apiKey: undefined, model: undefined, live: false, effort: 'medium' },
    // The assistant is not used by these tests.
    streamModel: () => ({
      [Symbol.asyncIterator]: () => ({ next: () => Promise.reject(new Error('not used')) }),
    }),
    guards: createMemoryGuards({ questionLimit: 3, windowMs: 60_000, dailyCalls: 10 }),
    describeError: describeModelError,
    log: () => {},
    now: () => 0,
    appOrigin: ORIGIN,
    commit: 'abc1234',
    sentryDsn: undefined,
    fetch: () => Promise.reject(new Error('no network')),
  };
}

import { describe, expect, it } from 'vitest';
import { scrubBreadcrumb, scrubEvent, scrubText, stripQuery } from './scrub.ts';

// Ported from switchboard (lib/monitoring/scrub.test.ts), with Slip's cases.

const NAME = 'Excavate platform edge, section 2';

describe('scrubText', () => {
  it.each([
    [`Cannot read "${NAME}"`, 'Cannot read [removed]'],
    [`Unexpected token in '${NAME}'`, 'Unexpected token in [removed]'],
    [`No match for “${NAME}”`, 'No match for [removed]'],
    ['Sent to sam.taylor@example.co.uk', 'Sent to [email]'],
  ])('cleans %j', (input, expected) => {
    expect(scrubText(input)).toBe(expected);
  });

  it('leaves ordinary messages alone', () => {
    expect(scrubText("Cannot read properties of undefined (reading 'x')")).toBe(
      'Cannot read properties of undefined (reading [removed])',
    );
    expect(scrubText('Row 118204 has 58 fields, expected 61')).toBe(
      'Row 118204 has 58 fields, expected 61',
    );
  });

  it('cuts long text short', () => {
    expect(scrubText('a'.repeat(1000))).toHaveLength(301);
  });
});

describe('stripQuery', () => {
  it('removes query strings and fragments', () => {
    expect(stripQuery('https://slip.example/changes?filter=late&q=Excavate')).toBe(
      'https://slip.example/changes',
    );
    expect(stripQuery('/trace#A1010')).toBe('/trace');
  });
});

describe('scrubEvent', () => {
  const event = {
    event_id: 'abc',
    level: 'error',
    release: 'abc123',
    message: `Failed on "${NAME}"`,
    user: { id: 'u1', ip_address: '1.2.3.4' },
    request: {
      url: 'https://slip.example/changes?q=Excavate',
      headers: { 'User-Agent': 'x', Referer: 'https://slip.example/?q=Excavate' },
      cookies: { a: 'b' },
      data: { name: NAME },
      query_string: 'q=Excavate',
    },
    exception: {
      values: [
        {
          type: 'TypeError',
          value: `Cannot use "${NAME}"`,
          mechanism: { type: 'onerror', handled: false, data: { name: NAME } },
          stacktrace: {
            frames: [
              {
                filename: 'https://slip.example/assets/index-abc.js?v=1',
                function: 'drawRow',
                lineno: 10,
                colno: 4,
                in_app: true,
                context_line: `label = "${NAME}"`,
                vars: { label: NAME },
              },
            ],
          },
        },
      ],
    },
    tags: { worker: 'engine', mode: 'scripted', bad: { name: NAME } },
    contexts: {
      browser: { name: 'Chrome', version: '143' },
      state: { name: NAME },
    },
    extra: { row: { name: NAME } },
    debug_meta: {
      images: [
        {
          type: 'sourcemap',
          code_file: 'https://slip.example/assets/index-abc.js?v=1',
          debug_id: '0d2b6c1e-7a4f-4c2e-9b1d-3f5a6e7c8d90',
          extra: NAME,
        },
        { type: 'sourcemap', code_file: 'https://slip.example/a.js', debug_id: NAME },
        { type: 'macho', code_file: NAME, debug_id: '0d2b6c1e-7a4f-4c2e-9b1d-3f5a6e7c8d90' },
      ],
      sdk_info: { name: NAME },
    },
    breadcrumbs: [
      { category: 'ui.click', message: `button[aria-label="${NAME}"]` },
      { category: 'console', message: NAME },
      { category: 'navigation', data: { from: '/?q=Excavate', to: '/changes?q=Excavate' } },
    ],
  };

  const scrubbed = scrubEvent(event) as unknown as Record<string, unknown>;

  it('leaves no trace of the schedule anywhere in the event', () => {
    const text = JSON.stringify(scrubbed);
    expect(text).not.toContain('Excavate');
    expect(text).not.toContain('1.2.3.4');
  });

  it('drops user details, extra data and unknown contexts', () => {
    expect(scrubbed).not.toHaveProperty('user');
    expect(scrubbed).not.toHaveProperty('extra');
    expect(scrubbed.contexts).toEqual({ browser: { name: 'Chrome', version: '143' } });
  });

  it('keeps the page address without its query and the User-Agent, and nothing else', () => {
    expect(scrubbed.request).toEqual({
      url: 'https://slip.example/changes',
      headers: { 'User-Agent': 'x' },
    });
  });

  it('keeps where the error happened, without context lines or variables', () => {
    expect(scrubbed.exception).toEqual({
      values: [
        {
          type: 'TypeError',
          value: 'Cannot use [removed]',
          mechanism: { type: 'onerror', handled: false },
          stacktrace: {
            frames: [
              {
                filename: 'https://slip.example/assets/index-abc.js',
                function: 'drawRow',
                lineno: 10,
                colno: 4,
                in_app: true,
              },
            ],
          },
        },
      ],
    });
  });

  it('keeps simple tags and drops the rest', () => {
    expect(scrubbed.tags).toEqual({ worker: 'engine', mode: 'scripted' });
  });

  it('keeps only navigation breadcrumbs, without their queries', () => {
    expect(scrubbed.breadcrumbs).toEqual([
      { category: 'navigation', data: { from: '/', to: '/changes' } },
    ]);
  });

  it('keeps only the source map images, as file address and debug ID', () => {
    expect(scrubbed.debug_meta).toEqual({
      images: [
        {
          type: 'sourcemap',
          code_file: 'https://slip.example/assets/index-abc.js',
          debug_id: '0d2b6c1e-7a4f-4c2e-9b1d-3f5a6e7c8d90',
        },
      ],
    });
  });

  it('drops debug_meta that holds no valid source map image', () => {
    const bare = scrubEvent({ event_id: 'a', debug_meta: { images: [{ type: 'sourcemap' }] } });
    expect(bare).not.toHaveProperty('debug_meta');
  });

  it('does not change the original event', () => {
    expect(event.user.ip_address).toBe('1.2.3.4');
    expect(event.exception.values[0]?.value).toContain(NAME);
  });
});

describe('scrubBreadcrumb', () => {
  it('drops clicks, console lines and requests', () => {
    expect(scrubBreadcrumb({ category: 'ui.click', message: 'div.row' })).toBeNull();
    expect(scrubBreadcrumb({ category: 'console', message: 'anything' })).toBeNull();
    expect(scrubBreadcrumb({ category: 'fetch', data: { url: '/api/agent/chat' } })).toBeNull();
  });
});

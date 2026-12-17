import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const init = vi.fn();
const captureException = vi.fn();
const tagsSet: Record<string, string>[] = [];

vi.mock('@sentry/browser', () => ({
  init,
  captureException,
  withScope: (run: (scope: { setTags: (tags: Record<string, string>) => void }) => void) =>
    run({ setTags: (tags) => tagsSet.push(tags) }),
  breadcrumbsIntegration: (options: object) => ({ name: 'Breadcrumbs', options }),
}));

async function load(dsn: string) {
  vi.resetModules();
  vi.stubEnv('VITE_SENTRY_DSN', dsn);
  return import('./report.ts');
}

beforeEach(() => {
  init.mockClear();
  captureException.mockClear();
  tagsSet.length = 0;
  vi.stubGlobal('__BUILD_COMMIT__', 'abc1234');
  vi.stubGlobal('__BUILD_ENV__', 'test');
  vi.stubGlobal('document', { readyState: 'complete' });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('error reporting', () => {
  it('does nothing at all without a DSN', async () => {
    const report = await load('');
    expect(report.monitoringEnabled()).toBe(false);
    report.startMonitoring();
    report.reportError(new Error('x'));
    await vi.dynamicImportSettled();
    expect(init).not.toHaveBeenCalled();
    expect(captureException).not.toHaveBeenCalled();
  });

  it('holds errors until Sentry has loaded, then sends them with where they came from', async () => {
    const report = await load('https://key@o1.ingest.sentry.io/1');
    const early = new Error('early');
    report.reportError(early, 'engine-worker', { request: 'trace' });
    report.startMonitoring();
    await vi.waitFor(() => expect(init).toHaveBeenCalledOnce());
    expect(captureException).toHaveBeenCalledWith(early);
    expect(tagsSet).toEqual([{ source: 'engine-worker', request: 'trace' }]);

    const options = init.mock.calls[0]![0] as Record<string, unknown>;
    expect(options).toMatchObject({
      dsn: 'https://key@o1.ingest.sentry.io/1',
      tunnel: '/api/monitor',
      release: 'abc1234',
      environment: 'test',
      tracesSampleRate: 0,
      sendClientReports: false,
    });
    expect(typeof options.beforeSend).toBe('function');
    expect(typeof options.beforeBreadcrumb).toBe('function');
  });

  it('leaves out the integrations that would send more than errors', async () => {
    const report = await load('https://key@o1.ingest.sentry.io/1');
    report.startMonitoring();
    await vi.waitFor(() => expect(init).toHaveBeenCalledOnce());
    const { integrations } = init.mock.calls[0]![0] as {
      integrations: (defaults: { name: string }[]) => { name: string; options?: object }[];
    };
    const kept = integrations(
      ['GlobalHandlers', 'BrowserSession', 'Console', 'ConversationId', 'Breadcrumbs'].map(
        (name) => ({ name }),
      ),
    );
    expect(kept.map((integration) => integration.name)).toEqual(['GlobalHandlers', 'Breadcrumbs']);
    expect(kept[1]!.options).toEqual({
      dom: false,
      fetch: false,
      xhr: false,
      sentry: false,
      history: true,
    });
  });

  it('rebuilds a worker error with its stack', async () => {
    const report = await load('');
    const error = report.errorFromDetail({
      name: 'TypeError',
      message: 'x is undefined',
      stack: 'TypeError: x is undefined\n    at cpm (engine.js:1:2)',
    });
    expect(error.name).toBe('TypeError');
    expect(error.message).toBe('x is undefined');
    expect(error.stack).toContain('engine.js:1:2');
  });
});

/**
 * Sentry's settings, loaded with Sentry itself. Ported from switchboard
 * (lib/monitoring/sentryOptions.ts) and narrowed for Slip:
 *
 * - every kind of data collection is off: user details, cookies, headers, bodies, query strings;
 * - no performance tracing, no session tracking, no replay, no console capture;
 * - breadcrumbs are page navigations only;
 * - every event and breadcrumb passes through the scrubber (scrub.ts) last.
 */
import type { BrowserOptions } from '@sentry/browser';
import { scrubBreadcrumb, scrubEvent } from './scrub.ts';

type Sentry = typeof import('@sentry/browser');

/** Default integrations that would send something Slip does not want sent. */
const LEFT_OUT = new Set(['BrowserSession', 'Console', 'ConversationId', 'Breadcrumbs']);

export function sentryOptions(Sentry: Sentry, dsn: string): BrowserOptions {
  return {
    dsn,
    tunnel: '/api/monitor',
    release: __BUILD_COMMIT__ || undefined,
    environment: __BUILD_ENV__,
    sendClientReports: false,
    tracesSampleRate: 0,
    maxBreadcrumbs: 20,
    dataCollection: {
      userInfo: false,
      cookies: false,
      // Only the User-Agent, from which Sentry names the browser; the scrubber drops the rest.
      httpHeaders: { request: { allow: ['User-Agent'] }, response: false },
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
    },
    integrations: (defaults) => [
      ...defaults.filter((integration) => !LEFT_OUT.has(integration.name)),
      // Console lines are left out with the Console integration above.
      Sentry.breadcrumbsIntegration({
        dom: false,
        fetch: false,
        xhr: false,
        sentry: false,
        history: true,
      }),
    ],
    beforeSend: (event) => scrubEvent(event),
    beforeBreadcrumb: (breadcrumb) => scrubBreadcrumb(breadcrumb),
  };
}

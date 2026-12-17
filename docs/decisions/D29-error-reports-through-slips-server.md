# D29: Error reports through Slip's own server

Date: 17 December 2026. Status: accepted.

## Context

The deployment spec asks for Sentry, off unless a DSN is set, loaded after first paint, with a scrubber on every event, and worker errors reported with the worker's name. The security spec said the Content Security Policy would add the Sentry ingest host to `connect-src` when Sentry is configured.

Two things make that hard. The policy is one fixed list in `config/securityHeaders.ts`, served by `vercel.json` and checked by a test, so "only when configured" would mean building the policy per deploy. And a browser that sends reports straight to Sentry also sends its IP address with them.

The second constraint is the content. A scrubber cannot recognise an activity name: names are free text, and the browser has no list of them (the schedules live in the engine worker).

## Options

- **Where reports go.**
  - Straight to Sentry, with its ingest host added to `connect-src`. That opens the policy, and Sentry sees each visitor's IP address.
  - Through Slip's own server: the SDK's `tunnel` option posts to `/api/monitor`, which passes the report to Sentry. The policy stays `connect-src 'self'`, Sentry sees the server rather than the visitor, and ad blockers that drop requests to Sentry do not drop these.
- **How to scrub.**
  - Remove what looks like personal data (switchboard's approach: emails and postcodes). That does not work for schedule content, which has no pattern.
  - Keep only what is known to be safe, and drop the rest.

## Decision

- **Through Slip's server.** `POST /api/monitor` (`apps/api/src/monitor.ts`) forwards only to the project in `VITE_SENTRY_DSN`, never to a DSN the request names, and only envelopes whose items are all error events: sessions, replays and attachments are refused. It forwards no headers, cookies or IP address, stores nothing, and logs only the outcome. It sits behind the same origin check as the assistant.
- **Keep only what is safe** (`apps/web/src/monitoring/scrub.ts`). Kept: the error's type and message, the stack frames' file, function, line and column, the release and environment, the browser's User-Agent (from which Sentry names the browser and operating system), Slip's own tags, the page address without its query, page navigations, and, since D30, the debug IDs that tie Slip's files to their source maps. Dropped: user details, request headers, cookies and bodies, extra data, every other context, stack frame source lines and variables, and every breadcrumb except navigations. In what is kept, text in quotes is removed (where a value from a file shows up in a message), and messages are cut at 300 characters.
- **The SDK collects as little as it can:** every data collection setting off, no performance tracing, no session tracking, no replay, no console capture, no client reports.
- **Worker errors:** an unexpected error in a worker now carries its name, message and stack back to the main thread (`ErrorDetail` in `packages/engine/src/queue.ts`), where it is reported with the worker's name. Expected failures (a file that is not XER, a cancelled import) are not reported.
- **React:** errors React cannot recover from are reported from `createRoot`'s handlers.
- **Checked end to end:** a build with a test DSN, an error thrown with an activity name and an email in its message, and the request it sent captured on the way to `/api/monitor`. The report held neither, carried `infer_ip: never`, and passed the route's own check.
- **Loading:** `@sentry/browser`, pinned to 11.23.0, is a separate chunk of about 145KB compressed, imported only when a DSN is set and only after the page's `load` event. Errors before then wait in a queue of up to 20.

## Consequences

- The security spec's line about adding the Sentry host to `connect-src` is replaced: the policy does not change.
- An error in the first moments of a page load, before the `load` event, is held and sent once Sentry has loaded; one that stops the page from loading at all is missed.
- Error messages lose quoted text, which is sometimes useful for debugging (`reading 'x'`). The trade is deliberate.
- The server cannot check what is inside an event, only its kind; the browser's scrubber is what keeps content out. Its tests use an activity name in every field an event can carry and check that none of it survives.
- Anyone who can call `/api/monitor` from Slip's origin can send error events to the project. Sentry's own rate limits for the project are the cap.
- To switch it on: create a Sentry project, set `VITE_SENTRY_DSN` in the Vercel project's environment variables, and turn on "Prevent storing of IP addresses" in the project's security settings as a second layer.

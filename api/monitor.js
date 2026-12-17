/**
 * POST /api/monitor: error reports passed on to Sentry, from the agent server (apps/api), bundled
 * into `_agent.mjs` by `pnpm build`. One file per route: a catch-all matched only one segment.
 */
export { default } from './_agent.mjs';

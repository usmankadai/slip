import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import { SECURITY_HEADERS } from '../../config/securityHeaders.ts';

// Source maps for readable stack traces in Sentry (D30). Only a build with SENTRY_AUTH_TOKEN, which
// Vercel's production builds have, uploads them; every other build is left exactly as it was. The
// maps go to Sentry and are removed from the output, so they are never served.
const sentryToken = process.env.SENTRY_AUTH_TOKEN;
const commit = process.env.VERCEL_GIT_COMMIT_SHA ?? '';

function sourceMaps(part: 'page' | 'workers'): PluginOption[] {
  if (!sentryToken) return [];
  return [
    sentryVitePlugin({
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: sentryToken,
      telemetry: false,
      sourcemaps: { delete: true },
      // The release is set at runtime from __BUILD_COMMIT__, so the plugin adds none to the code. The
      // page's build creates the release in Sentry; the workers' build only uploads.
      release: {
        ...(commit ? { name: commit } : {}),
        inject: false,
        create: part === 'page',
        setCommits: false,
        deploy: false,
      },
      // A failed upload must not fail the deploy: errors are still reported, with minified stacks.
      errorHandler: (error) => console.warn(`Source map upload failed: ${error.message}`),
    }),
  ];
}

export default defineConfig({
  plugins: [react(), sourceMaps('page')],
  // Vercel sets the commit and environment when it builds. Locally the commit is empty and the
  // footer says so; error reports name the environment so previews are told apart from production.
  define: {
    __BUILD_COMMIT__: JSON.stringify(process.env.VERCEL_GIT_COMMIT_SHA ?? ''),
    __BUILD_ENV__: JSON.stringify(process.env.VERCEL_ENV ?? 'development'),
  },
  worker: { format: 'es', plugins: () => sourceMaps('workers') },
  // Never inline an asset as a data: URI. The small font subsets would otherwise be
  // inlined, and the Content Security Policy only allows fonts from our own origin.
  // Hidden source maps (no sourceMappingURL comment) only when they are uploaded to Sentry.
  build: { assetsInlineLimit: 0, sourcemap: sentryToken ? 'hidden' : false },
  // In development the agent server runs on its own (`pnpm --filter @slip/api dev`, port 8787)
  // and is reached at /api, as it is on Vercel. Without it running, the assistant is scripted.
  server: {
    proxy: {
      '/api': { target: 'http://localhost:8787', rewrite: (path) => path.replace(/^\/api/, '') },
    },
  },
  // Serve the production headers when previewing the build, so the perf and
  // end-to-end suites run under the same Content Security Policy as production.
  preview: {
    headers: Object.fromEntries(SECURITY_HEADERS.map(({ key, value }) => [key, value])),
  },
});

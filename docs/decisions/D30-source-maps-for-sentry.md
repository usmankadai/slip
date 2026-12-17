# D30: Source maps for readable stack traces in Sentry

Date: 17 December 2026. Status: accepted.

## Context

Error reports reach Sentry (D29), but their stack traces point into the built, minified files: `assets/prod-Bz_hzdUX.js`, line 5, column 1013. Sentry can map those back to the source files if it has the build's source maps. Slip serves no source maps today, and the security spec keeps the served files to what the page needs.

Three things shape the choice. Errors in the three workers are reported from the main thread (D29), so whatever ties a file to its map has to work for worker files too. The scrubber keeps only fields it knows (D29), so the field that carries that tie has to be allowed through. And the upload needs a Sentry auth token, a secret, at build time.

## Options

- **Serve the source maps** with the site. Sentry fetches them itself. Simple, but anyone can read the original source from the site (it is public on GitHub anyway), and Sentry would fetch them from the live site at the moment an error is processed, which may be a later deploy.
- **Upload them with the Sentry CLI** after the build, matched by release and file name. A second step to keep in line with the build, and file name matching breaks when the same release is built twice.
- **Upload them with the Sentry Vite plugin, matched by debug ID.** The plugin writes a unique ID into each built file and its map, uploads the maps, and removes them from the output. The SDK sends each file's ID with an error, so the match does not depend on releases or file names.

## Decision

The Vite plugin, `@sentry/vite-plugin` pinned to 11.23.0, the same version as `@sentry/browser`.

- **Only when `SENTRY_AUTH_TOKEN` is set.** Vercel's production builds have it, as a secret variable with `SENTRY_ORG` and `SENTRY_PROJECT`. Local, CI and preview builds do not, and are built exactly as before: no source maps, no debug IDs.
- **Hidden maps, removed after upload.** The build writes source maps without a `sourceMappingURL` comment, the plugin uploads them and deletes them, so none is served. `pnpm check:secrets` fails if a `.map` file or a `sourceMappingURL` is left in the output, and the Vercel build command now runs it after the build.
- **Workers too.** The plugin also runs on the worker builds. A worker's debug IDs live in the worker, so a worker now sends them with the detail of an unexpected error (`apps/web/src/workers/debugIds.ts`), and the main thread adds them to its own before reporting. Both ends accept only UUIDs, at most 50.
- **The scrubber keeps `debug_meta`**, limited to source map entries: each file's address without its query, and its debug ID. Nothing else in it is sent.
- **Releases.** The page's build creates a release in Sentry named after the commit, which is also the release the SDK sets at runtime. The plugin adds no release to the code, does not associate commits and records no deploys.
- **Plugin telemetry off.** The plugin otherwise reports its own errors and timings to Sentry.
- **A failed upload does not fail the deploy.** It is logged as a warning; errors are still reported, with minified stacks.

## Consequences

- Production stack traces in Sentry show Slip's source files and lines, for the page and the workers.
- Slip's source code goes to Sentry at build time, from Vercel. It is the code already public on GitHub; no schedule or user data is involved, and nothing leaves the browser that did not before, apart from the debug IDs of Slip's own files.
- Production builds carry a small debug ID snippet in each file, so their files differ slightly from CI's, which the performance budgets measure. The snippet is a few hundred bytes per file.
- The token has to be created in Sentry and added to Vercel by hand. Until then nothing changes.
- Errors from a preview deploy keep minified stacks.

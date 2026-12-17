/** Set at build time in vite.config.ts: the commit the build was made from, or '' locally. */
declare const __BUILD_COMMIT__: string;
/** Set at build time: Vercel's environment (production or preview), or 'development' locally. */
declare const __BUILD_ENV__: string;

interface ImportMetaEnv {
  /** Where the design system's Storybook is published. Not a secret; optional. */
  readonly VITE_STORYBOOK_URL?: string;
  /** Sentry's DSN. Not a secret: it only says where reports go. Error reporting is off without it. */
  readonly VITE_SENTRY_DSN?: string;
}

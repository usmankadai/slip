/**
 * Removes anything that could be schedule content from an error report before it leaves the
 * browser. Used as Sentry's beforeSend and beforeBreadcrumb. Ported from switchboard's scrubber
 * (lib/monitoring/scrub.ts), with Slip's own rules.
 *
 * The scrubber cannot recognise an activity name, so it works by keeping only what is known to be
 * safe: which error, where in Slip's code, the browser, and the tags Slip sets itself. Free text
 * that remains (error messages) loses anything in quotes, where a value from a file would appear.
 *
 * Belt and braces: Slip's own error messages already hold only indices and counts (the deployment
 * spec), and the SDK is set up to collect as little as it can.
 */

const EMAIL = /[^\s@"'<>()[\],;:]+@[^\s@"'<>()[\],;:]+\.[a-z]{2,}/gi;
/** Text in straight or curly quotes or backticks: where a value from a file shows up in a message. */
const QUOTED = /"[^"]*"|'[^']*'|“[^”]*”|‘[^’]*’|`[^`]*`/g;
const MAX_TEXT = 300;

/** The only top-level parts of an event that are sent. Everything else is dropped. */
const EVENT_KEYS = new Set([
  'event_id',
  'timestamp',
  'platform',
  'level',
  'logger',
  'release',
  'environment',
  'dist',
  'sdk',
  'message',
  'exception',
  'tags',
  'contexts',
  'request',
  'breadcrumbs',
  'type',
  'debug_meta',
]);

/** A debug ID as the Sentry bundler plugin writes it: a UUID. */
const DEBUG_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_DEBUG_IMAGES = 50;

/** Contexts that describe the browser, not the user or the schedule. */
const CONTEXT_KEYS = new Set(['browser', 'os', 'device', 'culture', 'runtime', 'trace']);

/** Parts of a stack frame that say where in the code; context lines and variables are dropped. */
const FRAME_KEYS = ['filename', 'abs_path', 'function', 'module', 'lineno', 'colno', 'in_app'];

type Json = Record<string, unknown>;

export function scrubText(text: string): string {
  const cleaned = text.replace(QUOTED, '[removed]').replace(EMAIL, '[email]');
  return cleaned.length > MAX_TEXT ? `${cleaned.slice(0, MAX_TEXT)}…` : cleaned;
}

/** "https://slip.example/changes?a=...#x" → "https://slip.example/changes" */
export function stripQuery(url: string): string {
  return url.split(/[?#]/)[0] ?? url;
}

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pick(source: Json, keys: Iterable<string>): Json {
  const out: Json = {};
  for (const key of keys) if (source[key] !== undefined) out[key] = source[key];
  return out;
}

function scrubFrame(frame: unknown): Json | null {
  if (!isObject(frame)) return null;
  const out = pick(frame, FRAME_KEYS);
  for (const key of ['filename', 'abs_path'] as const) {
    if (typeof out[key] === 'string') out[key] = stripQuery(out[key]);
  }
  return out;
}

function scrubException(value: unknown): Json | null {
  if (!isObject(value)) return null;
  const out: Json = {};
  if (typeof value.type === 'string') out.type = scrubText(value.type);
  if (typeof value.value === 'string') out.value = scrubText(value.value);
  if (isObject(value.mechanism)) out.mechanism = pick(value.mechanism, ['type', 'handled']);
  const frames = isObject(value.stacktrace) ? value.stacktrace.frames : undefined;
  if (Array.isArray(frames)) {
    out.stacktrace = { frames: frames.map(scrubFrame).filter((frame) => frame !== null) };
  }
  return out;
}

function scrubTags(tags: unknown): Json | undefined {
  if (!isObject(tags)) return undefined;
  const out: Json = {};
  for (const [key, value] of Object.entries(tags)) {
    if (typeof value === 'string') out[key] = scrubText(value);
    else if (typeof value === 'number' || typeof value === 'boolean') out[key] = value;
  }
  return out;
}

/** For error events. Returns a cleaned copy and never changes the original. */
export function scrubEvent<T extends object>(event: T): T {
  const source = event as Json;
  const out = pick(source, EVENT_KEYS);

  if (typeof out.message === 'string') out.message = scrubText(out.message);
  else if (isObject(out.message) && typeof out.message.formatted === 'string') {
    out.message = scrubText(out.message.formatted);
  } else delete out.message;

  if (isObject(out.exception) && Array.isArray(out.exception.values)) {
    out.exception = {
      values: out.exception.values.map(scrubException).filter((value) => value !== null),
    };
  } else delete out.exception;

  const tags = scrubTags(out.tags);
  if (tags) out.tags = tags;
  else delete out.tags;

  if (isObject(out.contexts)) out.contexts = pick(out.contexts, CONTEXT_KEYS);
  else delete out.contexts;

  // The page address and the browser's User-Agent, from which Sentry names the browser. No query
  // string, fragment, other headers, cookies or body.
  if (isObject(out.request) && typeof out.request.url === 'string') {
    const request: Json = { url: stripQuery(out.request.url) };
    const agent = isObject(out.request.headers) ? out.request.headers['User-Agent'] : undefined;
    if (typeof agent === 'string') request.headers = { 'User-Agent': agent.slice(0, 300) };
    out.request = request;
  } else delete out.request;

  if (Array.isArray(out.breadcrumbs)) {
    out.breadcrumbs = out.breadcrumbs.map(scrubBreadcrumb).filter((crumb) => crumb !== null);
  } else delete out.breadcrumbs;

  const debugMeta = scrubDebugMeta(out.debug_meta);
  if (debugMeta) out.debug_meta = debugMeta;
  else delete out.debug_meta;

  return out as T;
}

/**
 * Which uploaded source map belongs to each of Slip's files (D30): the file's address without its
 * query, and its debug ID. Nothing else of debug_meta is kept.
 */
function scrubDebugMeta(value: unknown): Json | null {
  if (!isObject(value) || !Array.isArray(value.images)) return null;
  const images = value.images
    .filter(
      (image): image is Json =>
        isObject(image) &&
        image.type === 'sourcemap' &&
        typeof image.code_file === 'string' &&
        typeof image.debug_id === 'string' &&
        DEBUG_ID.test(image.debug_id),
    )
    .slice(0, MAX_DEBUG_IMAGES)
    .map((image) => ({
      type: 'sourcemap',
      code_file: stripQuery(String(image.code_file)).slice(0, MAX_TEXT),
      debug_id: image.debug_id,
    }));
  return images.length > 0 ? { images } : null;
}

/**
 * For breadcrumbs. Only page navigations are kept, without their query strings: a click can name
 * the activity it was on, and console lines and requests can hold anything.
 */
export function scrubBreadcrumb<T extends object>(breadcrumb: T): T | null {
  const source = breadcrumb as Json;
  if (source.category !== 'navigation') return null;
  const out = pick(source, ['type', 'category', 'timestamp', 'level']);
  if (isObject(source.data)) {
    const data: Json = {};
    for (const key of ['from', 'to'] as const) {
      const value = source.data[key];
      if (typeof value === 'string') data[key] = stripQuery(value);
    }
    out.data = data;
  }
  return out as T;
}

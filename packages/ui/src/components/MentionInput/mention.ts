/** A `#` mention being typed: where it starts and ends in the text, and what follows the `#`. */
export interface Mention {
  /** Index of the `#`. */
  start: number;
  /** One past the last character of the mention, which may be beyond the caret. */
  end: number;
  query: string;
}

const SPACE = /\s/;

/**
 * The mention the caret is in, or null. A mention is a `#` at the start of the text or after
 * white space, followed by anything but white space, with the caret after the `#`.
 */
export function mentionAt(text: string, caret: number): Mention | null {
  if (caret < 1 || caret > text.length) return null;
  let start = caret - 1;
  while (start >= 0 && text[start] !== '#') {
    if (SPACE.test(text[start]!)) return null;
    start--;
  }
  if (start < 0) return null;
  if (start > 0 && !SPACE.test(text[start - 1]!)) return null;
  let end = caret;
  while (end < text.length && !SPACE.test(text[end]!)) end++;
  return { start, end, query: text.slice(start + 1, end) };
}

/**
 * Replaces the mention with `written` (such as `#P01-A001` or `WBS RAIL.P07`) and one space, and
 * gives where the caret goes after it.
 */
export function insertMention(
  text: string,
  mention: Mention,
  inserted: string,
): { text: string; caret: number } {
  const after = text.slice(mention.end);
  const written = `${inserted}${after.startsWith(' ') ? '' : ' '}`;
  return {
    text: text.slice(0, mention.start) + written + after,
    caret: mention.start + written.length + (after.startsWith(' ') ? 1 : 0),
  };
}

/**
 * Starts a mention at the caret, as the # button does: writes `#`, with a space before it when
 * it would otherwise join the word before. Inside a mention already, it changes nothing.
 */
export function startMention(text: string, caret: number): { text: string; caret: number } {
  const at = Math.min(Math.max(caret, 0), text.length);
  if (mentionAt(text, at)) return { text, caret: at };
  const before = at > 0 && !SPACE.test(text[at - 1]!) ? ' ' : '';
  const written = `${before}#`;
  return { text: text.slice(0, at) + written + text.slice(at), caret: at + written.length };
}

import { describe, expect, it } from 'vitest';
import { adoptDebugIds, validDebugIds, withDebugIds } from './debugIds.ts';

const ID = '0d2b6c1e-7a4f-4c2e-9b1d-3f5a6e7c8d90';
const OTHER = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const STACK = 'Error\n    at https://slip.example/assets/engine.worker-abc.js:1:200';

describe('validDebugIds', () => {
  it('keeps string keys mapped to UUIDs', () => {
    expect(validDebugIds({ [STACK]: ID })).toEqual({ [STACK]: ID });
  });

  it('refuses anything else', () => {
    expect(validDebugIds(null)).toBeUndefined();
    expect(validDebugIds('x')).toBeUndefined();
    expect(validDebugIds([ID])).toBeUndefined();
    expect(validDebugIds({ a: 'Excavate platform edge' })).toBeUndefined();
    expect(validDebugIds({ a: 42 })).toBeUndefined();
    expect(validDebugIds({ ['x'.repeat(5000)]: ID })).toBeUndefined();
  });

  it('keeps at most 50 entries', () => {
    const many = Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`k${i}`, ID]));
    expect(Object.keys(validDebugIds(many) ?? {})).toHaveLength(50);
  });
});

describe('withDebugIds', () => {
  const detail = { name: 'Error', message: 'failed' };

  it('adds the worker map when there is one', () => {
    expect(withDebugIds(detail, { _sentryDebugIds: { [STACK]: ID } })).toEqual({
      ...detail,
      debugIds: { [STACK]: ID },
    });
  });

  it('leaves the detail alone in a build without debug IDs', () => {
    expect(withDebugIds(detail, {})).toBe(detail);
    expect(withDebugIds(undefined, { _sentryDebugIds: { [STACK]: ID } })).toBeUndefined();
  });
});

describe('adoptDebugIds', () => {
  it("adds a worker's IDs to the page's own", () => {
    const page = { _sentryDebugIds: { own: OTHER } as unknown };
    adoptDebugIds({ [STACK]: ID }, page);
    expect(page._sentryDebugIds).toEqual({ own: OTHER, [STACK]: ID });
  });

  it('creates the map when the page has none, and ignores bad input', () => {
    const page: { _sentryDebugIds?: unknown } = {};
    adoptDebugIds({ bad: 'not an id' }, page);
    expect(page._sentryDebugIds).toBeUndefined();
    adoptDebugIds({ [STACK]: ID }, page);
    expect(page._sentryDebugIds).toEqual({ [STACK]: ID });
  });
});

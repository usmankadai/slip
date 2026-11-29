/** The engine's WBS search and filter, on a generated pair whose WBS is known. */
import { describe, expect, it } from 'vitest';
import {
  EngineError,
  EngineSession,
  wbsPathOf,
  wbsPaths,
  type EngineResult,
  type SortSpec,
} from '@slip/engine';
import { NONE, parseXerText, stringAt } from '@slip/xer';
import { generatePair, xerText } from '../src/index.ts';

const pair = generatePair({ activities: 1000, seed: 42, sector: 'rail' });
const dataB = parseXerText(xerText(pair.update02));
const session = new EngineSession();
session.handle({ type: 'load', slot: 'a', data: parseXerText(xerText(pair.update01)) });
session.handle({ type: 'load', slot: 'b', data: parseXerText(xerText(pair.update02)) });
session.handle({ type: 'cpm', slot: 'a' });
session.handle({ type: 'cpm', slot: 'b' });

const wbs = (text?: string, limit?: number) =>
  session.handle({
    type: 'wbs',
    ...(text !== undefined ? { text } : {}),
    ...(limit !== undefined ? { limit } : {}),
  }) as Extract<EngineResult, { type: 'wbs' }>;
const rows = (filter: object) =>
  session.handle({
    type: 'rows',
    slot: 'b',
    range: [0, 2000],
    columns: ['code'],
    filter,
  }) as Extract<EngineResult, { type: 'rows' }>;

describe('WBS paths', () => {
  const paths = wbsPaths(dataB);

  it('name every node by its short codes from the project down, and are unique', () => {
    expect(paths[0]).toBe('RAIL');
    expect(paths).toContain('RAIL.MS');
    expect(paths.some((path) => /^RAIL\.P\d\d\.A\d{3}\.[A-Z]+$/.test(path))).toBe(true);
    expect(new Set(paths).size).toBe(paths.length);
    // A short code repeats across the tree; its path does not.
    const short = paths.map((path) => path.split('.').at(-1));
    expect(new Set(short).size).toBeLessThan(short.length);
  });

  it('agree with the path worked out for one node', () => {
    for (let node = 0; node < dataB.wbs.n; node += 7)
      expect(wbsPathOf(dataB, node)).toBe(paths[node]);
    expect(wbsPathOf(dataB, -1)).toBe('');
  });
});

describe('the wbs request', () => {
  it('counts every activity under each node, the project holding them all', () => {
    const root = wbs('RAIL', 50).nodes.find((node) => node.path === 'RAIL')!;
    expect(root.activities).toBe(dataB.n);
  });

  it('finds by path or name, largest slip first, and says how many matched', () => {
    const found = wbs('p01', 3);
    expect(found.total).toBeGreaterThan(found.nodes.length);
    expect(found.nodes.every((node) => node.path.includes('P01'))).toBe(true);
    const slips = found.nodes.map((node) => node.largestSlip).filter((slip) => slip !== NONE);
    expect(slips).toEqual([...slips].sort((x, y) => y - x));
    const byName = wbs('milestones');
    expect(byName.nodes.map((node) => node.path)).toContain('RAIL.MS');
  });

  it('gives the slip of the node from its worst activity', () => {
    const node = wbs('RAIL.MS').nodes.find((entry) => entry.path === 'RAIL.MS')!;
    const milestones = session.handle({
      type: 'rows',
      slot: 'b',
      range: [0, 50],
      columns: ['finishDeltaDays'],
      filter: { wbs: 'RAIL.MS' },
      sort: { column: 'finishDeltaDays', direction: 'desc' },
    }) as Extract<EngineResult, { type: 'rows' }>;
    expect(node.largestSlip).toBe(milestones.numbers.finishDeltaDays![0]);
    expect(node.activities).toBe(milestones.total);
  });

  it('refuses a limit out of range', () => {
    expect(() => wbs('', 0)).toThrow(EngineError);
    expect(() => wbs('', 51)).toThrow(EngineError);
  });
});

describe('the wbs filter', () => {
  it('keeps the activities in a node and under it, and no others', () => {
    const area = wbsPaths(dataB).find((path) => /^RAIL\.P01\.A001$/.test(path))!;
    const under = rows({ wbs: area });
    expect(under.total).toBeGreaterThan(0);
    const paths = wbsPaths(dataB);
    for (let k = 0; k < under.indices.length; k++) {
      const node = dataB.wbsIndex[under.indices[k]!]!;
      expect(paths[node]!.startsWith(`${area}.`) || paths[node] === area).toBe(true);
    }
    const everything = rows({ wbs: 'RAIL' });
    expect(everything.total).toBe(dataB.n);
  });

  it('combines with the other filters', () => {
    const changed = rows({ wbs: 'RAIL.MS', changedOnly: true });
    const all = rows({ wbs: 'RAIL.MS' });
    expect(changed.total).toBeLessThanOrEqual(all.total);
    for (const code of changed.text.code ?? []) expect(code.startsWith('MS')).toBe(true);
  });

  it('refuses a WBS that is not there, or text that is not a WBS code', () => {
    expect(() => rows({ wbs: 'RAIL.P99' })).toThrow(/no WBS with that code/);
    expect(() => rows({ wbs: 'A001' })).toThrow(/no WBS with that code/);
    expect(() => rows({ wbs: 42 })).toThrow(EngineError);
  });

  it('names the WBS of an activity by name and by path', () => {
    const code = stringAt(dataB.strings, dataB.taskCode[100]!);
    const found = session.handle({ type: 'activity', taskCode: code }) as Extract<
      EngineResult,
      { type: 'activity' }
    >;
    expect(found.current!.wbsPath).toMatch(/^RAIL\./);
    expect(found.current!.wbs).not.toBe('');
    expect(found.current!.wbsPath.split('.').length).toBeGreaterThan(1);
  });
});

describe('a second sort key', () => {
  const sorted = (then?: object) =>
    session.handle({
      type: 'rows',
      slot: 'b',
      range: [0, 2000],
      columns: ['code', 'finishDeltaDays', 'successorCount'],
      // Bad second keys are passed on purpose, to check the engine refuses them.
      sort: { column: 'finishDeltaDays', direction: 'desc', ...(then ? { then } : {}) } as SortSpec,
    }) as Extract<EngineResult, { type: 'rows' }>;

  it('orders rows that tie on the first key, fewest successors first when asked', () => {
    const result = sorted({ column: 'successorCount', direction: 'asc' });
    const slip = result.numbers.finishDeltaDays!;
    const next = result.numbers.successorCount!;
    let ties = 0;
    for (let k = 1; k < result.indices.length; k++) {
      if (slip[k] === slip[k - 1] && slip[k] !== NONE) {
        ties++;
        expect(next[k]!).toBeGreaterThanOrEqual(next[k - 1]!);
      }
    }
    expect(ties).toBeGreaterThan(0);
  });

  it('counts successors from the logic', () => {
    const result = sorted();
    const counts = result.numbers.successorCount!;
    for (let k = 0; k < 50; k++) {
      const i = result.indices[k]!;
      expect(counts[k]).toBe(dataB.succOffsets[i + 1]! - dataB.succOffsets[i]!);
    }
  });

  it('refuses a text column or an unknown one as the second key', () => {
    expect(() => sorted({ column: 'name', direction: 'asc' })).toThrow(EngineError);
    expect(() => sorted({ column: 'nope', direction: 'asc' })).toThrow(EngineError);
  });
});

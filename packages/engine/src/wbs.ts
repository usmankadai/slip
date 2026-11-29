/**
 * The work breakdown structure as Slip names it: by its path of short codes from the project
 * down, joined with full stops (`RAIL-10K.P07.A002`), as P6 shows a WBS code. A node's own short
 * code repeats across the tree (an `A001` under every phase), so only the path is unique. Pure.
 */
import { NONE, stringAt, type ScheduleData } from '@slip/xer';

/** The path of every WBS node, by node index. */
export function wbsPaths(data: ScheduleData): string[] {
  const { wbs, strings } = data;
  const paths = new Array<string>(wbs.n);
  const pathOf = (node: number, depth = 0): string => {
    if (paths[node] !== undefined) return paths[node]!;
    const code = stringAt(strings, wbs.code[node]!);
    const parent = wbs.parent[node]!;
    // A loop in the parents, or a very deep tree, stops here rather than running forever.
    const path =
      parent < 0 || parent === node || depth > 64 ? code : `${pathOf(parent, depth + 1)}.${code}`;
    paths[node] = path;
    return path;
  };
  for (let node = 0; node < wbs.n; node++) pathOf(node);
  return paths;
}

/** One node's path, without building them all. */
export function wbsPathOf(data: ScheduleData, node: number): string {
  if (node < 0) return '';
  const parts: string[] = [];
  for (let at = node, depth = 0; at >= 0 && depth <= 64; at = data.wbs.parent[at]!, depth++) {
    parts.push(stringAt(data.strings, data.wbs.code[at]!));
    if (data.wbs.parent[at] === at) break;
  }
  return parts.reverse().join('.');
}

export interface WbsStats {
  /** Activities in each node and everything under it. */
  activities: Int32Array;
  /** The largest value of `slip` among them, or NONE when none has one. */
  largestSlip: Int32Array;
}

/** Counts and largest slip for every node, summed up the tree. One pass over the activities. */
export function wbsStats(data: ScheduleData, slip: Int32Array | null): WbsStats {
  const { wbs } = data;
  const activities = new Int32Array(wbs.n);
  const largestSlip = new Int32Array(wbs.n).fill(NONE);
  for (let i = 0; i < data.n; i++) {
    const value = slip ? slip[i]! : NONE;
    for (let at = data.wbsIndex[i]!, depth = 0; at >= 0 && depth <= 64; depth++) {
      activities[at]!++;
      if (value !== NONE && (largestSlip[at] === NONE || value > largestSlip[at]!)) {
        largestSlip[at] = value;
      }
      const parent = wbs.parent[at]!;
      if (parent === at) break;
      at = parent;
    }
  }
  return { activities, largestSlip };
}

/** Which nodes are the node at `path` or under it, or null when no node has that path. */
export function wbsSubtree(data: ScheduleData, paths: string[], path: string): Uint8Array | null {
  const root = paths.indexOf(path);
  if (root < 0) return null;
  const inside = new Uint8Array(data.wbs.n);
  for (let node = 0; node < data.wbs.n; node++) {
    for (let at = node, depth = 0; at >= 0 && depth <= 64; depth++) {
      if (at === root) {
        inside[node] = 1;
        break;
      }
      const parent = data.wbs.parent[at]!;
      if (parent === at) break;
      at = parent;
    }
  }
  return inside;
}

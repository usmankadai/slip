/**
 * Slip's CPM against real P6 exports: the dates P6 stored in each file in
 * fixtures/real are compared with the dates Slip recalculates from the same
 * logic, durations and calendars. Sources and licences: fixtures/real/SOURCE.md.
 * Results are published in docs/perf.md and explained in decision D28.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseXerText } from '@slip/xer';
import { compareWithFile, prepareClocks, runCpm, staleStoredDates } from '@slip/engine';

const ROOT = fileURLToPath(new URL('../../../fixtures/real/', import.meta.url));

function xerFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return xerFiles(path);
    return entry.name.endsWith('.xer') ? [path] : [];
  });
}

/**
 * Files whose stored dates were not recalculated after their durations were
 * changed, so no scheduler can reproduce them. Each needs a reason in D28.
 */
const OUT_OF_DATE = new Set(['vt-p6-schedules/rf-0.75/P116_CPM.xer']);

const files = xerFiles(ROOT).sort();
const checked = files.map((path) => {
  const name = relative(ROOT, path).split('\\').join('/');
  const data = parseXerText(new TextDecoder('windows-1252').decode(readFileSync(path)));
  const clocks = prepareClocks(data);
  const result = runCpm(data, clocks);
  return {
    name,
    data,
    result,
    comparison: compareWithFile(data, result, clocks),
    stale: staleStoredDates(data, clocks),
  };
});

describe('CPM against real P6 exports', () => {
  it('finds every committed real file', () => {
    expect(files.length).toBe(143);
  });

  it('reads every file without warnings, loops or ignored relationships', () => {
    for (const { name, data, result } of checked) {
      expect(data.meta.warnings, name).toEqual([]);
      expect(result.loopActivities.length, name).toBe(0);
      expect(result.ignoredRelationships, name).toBe(0);
    }
  });

  it('records the scheduling options these files were calculated with', () => {
    for (const { name, data } of checked) {
      const options = data.meta.schedulingOptions;
      expect(options.sched_retained_logic, name).toBe('Y');
      expect(options.sched_progress_override, name).toBe('N');
      expect(options.sched_calendar_on_relationship_lag, name).toBe('rcal_Predecessor');
      expect(options.sched_float_type, name).toBe('FT_FF');
    }
  });

  it('matches P6 to the minute on every file whose stored dates are current', () => {
    for (const { name, comparison, stale } of checked) {
      if (OUT_OF_DATE.has(name)) continue;
      expect(stale, name).toBe(0);
      expect(comparison.compared, name).toBeGreaterThan(0);
      expect(comparison.exact, name).toBe(comparison.compared);
      expect(comparison.lateOutsideDay, name).toBe(0);
      expect(comparison.floatOutsideDay, name).toBe(0);
    }
  });

  it('flags the out of date files by their stored dates, not by the CPM', () => {
    for (const { name, data, comparison, stale } of checked) {
      if (!OUT_OF_DATE.has(name)) continue;
      // Most stored spans disagree with the file's own durations.
      expect(stale, name).toBeGreaterThan(data.n / 2);
      expect(comparison.exact, name).toBeLessThan(comparison.compared);
    }
  });

  it('keeps at least 99% of activities within one working day across all files', () => {
    let compared = 0;
    let within = 0;
    for (const { comparison } of checked) {
      compared += comparison.compared;
      within += comparison.withinDay;
    }
    expect(within / compared).toBeGreaterThanOrEqual(0.99);
  });
});

describe('staleStoredDates', () => {
  it('counts nothing on a file that was scheduled after its last change', () => {
    const current = checked.find((c) => c.name.endsWith('MDL4RA.xer'))!;
    expect(current.stale).toBe(0);
  });
});

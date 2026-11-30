/**
 * How Slip's recalculated dates compare with the dates P6 stored in the file.
 *
 * Used to validate the CPM against real exports (fixtures/real), and small
 * enough to run on import. Differences are measured in working time on each
 * activity's own calendar, so a weekend between two dates is not a difference.
 */
import { NONE, type ScheduleData } from '@slip/xer';
import type { CpmResult } from './cpm.ts';
import { workBetween, type WorkClock } from './worktime.ts';

export interface FileDateComparison {
  /** Activities compared: not complete, and with early dates stored in the file. */
  compared: number;
  /** Early start and early finish both equal to the minute. */
  exact: number;
  /** Early start and early finish both within one working day of the file. */
  withinDay: number;
  /** Activities whose late finish is more than one working day from the file. */
  lateOutsideDay: number;
  /** Activities whose total float is more than one working day from the file. */
  floatOutsideDay: number;
  /** The largest early date difference, in working days, and the activity it was on. -1 if none. */
  largestDays: number;
  largestIndex: number;
}

/** The clock CPM uses for activity i: its own calendar, the default, or the fallback week. */
function clockFor(data: ScheduleData, clocks: WorkClock[], i: number): WorkClock {
  const fallback = clocks.length - 1;
  const index = data.calendarIndex[i]!;
  if (index >= 0 && index < fallback) return clocks[index]!;
  const preset = data.calendars.defaultIndex;
  return clocks[preset >= 0 ? preset : fallback]!;
}

function dayMinutesFor(data: ScheduleData, i: number): number {
  const index = data.calendarIndex[i]!;
  const calendar =
    index >= 0
      ? data.calendars.calendars[index]
      : data.calendars.calendars[data.calendars.defaultIndex];
  return calendar && calendar.dayMinutes > 0 ? calendar.dayMinutes : 480;
}

export function compareWithFile(
  data: ScheduleData,
  result: CpmResult,
  clocks: WorkClock[],
): FileDateComparison {
  const out: FileDateComparison = {
    compared: 0,
    exact: 0,
    withinDay: 0,
    lateOutsideDay: 0,
    floatOutsideDay: 0,
    largestDays: -1,
    largestIndex: -1,
  };
  for (let i = 0; i < data.n; i++) {
    if (data.actualFinish[i] !== NONE) continue;
    if (data.earlyStart[i] === NONE || data.earlyFinish[i] === NONE) continue;
    const clock = clockFor(data, clocks, i);
    const day = dayMinutesFor(data, i);
    const start = Math.abs(workBetween(clock, data.earlyStart[i]!, result.earlyStart[i]!));
    const finish = Math.abs(workBetween(clock, data.earlyFinish[i]!, result.earlyFinish[i]!));
    out.compared++;
    if (start === 0 && finish === 0) out.exact++;
    if (start <= day && finish <= day) out.withinDay++;
    if (
      data.lateFinish[i] !== NONE &&
      result.lateFinish[i] !== NONE &&
      Math.abs(workBetween(clock, data.lateFinish[i]!, result.lateFinish[i]!)) > day
    )
      out.lateOutsideDay++;
    if (
      data.totalFloatMin[i] !== NONE &&
      result.totalFloat[i] !== NONE &&
      Math.abs(data.totalFloatMin[i]! - result.totalFloat[i]!) > day
    )
      out.floatOutsideDay++;
    const days = Math.max(start, finish) / day;
    if (days > out.largestDays) {
      out.largestDays = days;
      out.largestIndex = i;
    }
  }
  return out;
}

/**
 * Activities not yet started whose stored early dates do not span their
 * remaining duration. A file with many of these was changed after it was
 * last scheduled in P6, so its stored dates cannot be reproduced by any
 * scheduler; they are out of date, not wrong in Slip.
 */
export function staleStoredDates(data: ScheduleData, clocks: WorkClock[]): number {
  let stale = 0;
  for (let i = 0; i < data.n; i++) {
    if (data.actualStart[i] !== NONE || data.actualFinish[i] !== NONE) continue;
    const start = data.earlyStart[i]!;
    const finish = data.earlyFinish[i]!;
    const remaining = data.remainingDurationMin[i]!;
    if (start === NONE || finish === NONE || remaining === NONE) continue;
    if (workBetween(clockFor(data, clocks, i), start, finish) !== remaining) stale++;
  }
  return stale;
}

# D28: Checking the CPM against real P6 exports

Date: 29 November 2026. Status: accepted.

## Context

The engine spec asks for Slip's recalculated dates to be compared with the dates P6 stored in real exports, with a target of at least 99% of activities within one working day on files scheduled with retained logic, and for each class of difference to be explained here. Until now the engine had only been checked against the synthetic generator, which follows the same rules ([D18](D18-cpm-rules-and-simplifications.md)), so it could not catch a rule both had wrong.

Public P6 exports with a clear licence are rare. Two sources were found and checked, and Usman approved the downloads: 142 research networks from Virginia Tech (CC BY 3.0 US) and one demo file from an MIT repository. Sources, licences and hashes are in [fixtures/real/SOURCE.md](../../fixtures/real/SOURCE.md).

## Options

- **What to compare.** Early dates only, or early and late dates and total float. Early dates are what the trace and the diff use; late dates and float catch a backward pass that is wrong while the forward pass is right. All three are compared; the published rate is on early start and early finish, as the spec words it.
- **How to measure a difference.** In calendar minutes, or in working time on the activity's own calendar. Working time, so a weekend between two dates is not counted as a difference.
- **What to commit.** A sample, or every file. Every file: 143 files, 9.7MB of text, under 2MB once git compresses it, and none near the 10MB limit for a single file. A sample would hide the one file that differs.
- **Where the check lives.** A one-off script, or in the engine with a test. In the engine (`compareWithFile` and `staleStoredDates` in `packages/engine/src/filecheck.ts`), run by `tools/real-fixtures/test/cpm.test.ts` in `pnpm check`. The test reads files, so it sits in a tools package with Node types; the engine stays free of Node. A change to the CPM that breaks agreement with P6 then fails the build.

## Decision

- Every real file is recalculated and compared on every test run. Files whose stored dates are current must match P6 to the minute on early start, early finish, late finish and total float.
- A file can be listed as out of date only if its stored dates fail to span its own durations (`staleStoredDates`) on more than half of its activities, and each one needs a reason below.
- Across all files at least 99% of activities must be within one working day.

## Results

| Files | Activities compared | Equal to the minute | Within one working day |
|---|---|---|---|
| 142 current files | 9,336 | 9,336 (100%) | 9,336 (100%) |
| 1 out of date file (P116) | 88 | 1 | 1 |
| **All 143** | **9,424** | **9,337 (99.08%)** | **9,337 (99.08%)** |

Late finish and total float also match on every current file.

## Classes of difference

- **Stored dates out of date (P116_CPM.xer).** In 78 of its 88 activities, the early dates P6 stored do not span the activity's own remaining duration: one activity of 64 hours is stored with a span of 8 hours, another of 16 hours with a span of 80. The durations were changed after the project was last scheduled, so no scheduler, P6 included, would produce those dates from what is in the file. Its largest difference is 40 working days. This is the file, not the CPM.
- **Calendar simplifications.** None seen. These files use weekly working hours on two or three calendars, and the dates match to the minute across weekends. Their holiday exceptions fall outside every project's dates, so holidays are not tested by these files.
- **Scheduling options.** None seen: every file was scheduled with retained logic, lag on the predecessor's calendar and finish float, which are Slip's rules.

## What these files do not test

- **Progress.** No activity in any file has started, so retained logic, progress override and out of sequence progress are not tested by real data. They are still tested against the generator.
- **Constraints, start to finish links, level of effort and WBS summary activities.** None appear. Lags, start to start links, milestones and resource dependent activities appear only in the demo file.
- **Scale.** The largest file has 92 activities. Performance is measured on synthetic files ([docs/perf.md](../perf.md)).
- **Update pairs.** Each file is one snapshot. The diff and the trace are not tested on real pairs.

## Consequences

- The `SCHEDOPTIONS` field names are confirmed and recorded in the [XER format spec](../spec/xer-format.md).
- `staleStoredDates` could also warn on import that a file was changed after it was last scheduled. Not built: that is a decision on product and copy.
- More real files, above all progressed ones and update pairs, would test what these do not. Each needs a known licence before it is added.

# UI and interaction principles

Part of the Slip spec. Start at [CLAUDE.md](../../CLAUDE.md).


- **Density first.** Planners live in this tool all day. Default is compact (24px rows). Comfortable density (32px) is a toggle.
- **Keyboard first.** Arrow keys move through the grid, Enter opens detail, `/` focuses search, `t` traces the selected activity, `Esc` closes panels. Show shortcuts in tooltips.
- **Every panel has four states**: loading (skeleton, plus progress for imports), empty (with a next action), error (with recovery), populated. Streaming is a fifth state for agent output.
- **Numbers are aligned and tabular** (`font-variant-numeric: tabular-nums`), right aligned, with explicit units ("12d", "-3d").
- **Slip direction is consistent everywhere**: late = warm (diverging scale), early = cool, no change = neutral. Never rely on colour alone; always show a sign and value.
- **Selections are shared.** Selecting an activity in the grid, Gantt, trace or agent chip selects it everywhere.
- **Large-number honesty.** If a view is filtered, the count of hidden rows is always visible.
- **Copy:** plain British English, sentence case, no em dashes, no exclamation marks. Use planner vocabulary (data date, total float, driving path, constraint, update).

## Layout
- Top bar (exploration 13, option A, built 29 November 2026): the mark, the project, the two updates in words, Change files, the screens as tabs (Summary, Changes, Health, Finish update), the activity log and Ask. A trace or the log shows as a short path under the bar. "Where your data goes" stays in the footer (exploration 09).
- Left: grid. Its columns, in order: row, activity code, name, finish slip, was, now, total float, what changed. Finish slip follows the name so it stays on screen beside the Gantt ([design review](../design/reviews/2026-11-29-design-review.md), finding 1). Columns are fixed, not configurable. Centre: Gantt. Right: switchable panel (Trace, Health, Agent, Audit).
- Bottom drawer for the selected activity (exploration 10, option C, chosen 15 November 2026): a What changed tab first, with the fields that changed, the logic that changed and one sentence from the trace on why it moved; then Logic (predecessors and successors) and Everything (every field in both updates). This replaces the five tabs first listed (General, Changes, Predecessors, Successors, Trace); nothing in them is lost.
- Use our own visual identity. **Do not copy Planlab's branding, colours or logo.** It should look like it belongs in the same category, not like a clone.

## Canvas rules (Gantt and network view)
Canvas is invisible to assistive technology and to axe, so these rules replace what the DOM would give for free.

- **The grid is the accessible equivalent of the Gantt.** Every fact drawn on the canvas (dates, baseline dates, critical, progress, relationships) is reachable as text in the grid or the activity drawer. The canvas element has `role="img"` and a label that says so and summarises the visible range.
- **Keyboard:** the canvas is focusable. Arrow keys move the shared selection; the selected and focused bar gets a drawn focus ring using `--focus-ring` that meets 3:1 contrast against the bar and the background.
- **Sharpness:** size the backing store by `devicePixelRatio`, redraw on DPR change (moving between monitors, browser zoom), and snap 1px lines to device pixels.
- **Motion:** honour `prefers-reduced-motion`: no animated pans, zooms or transitions.
- **Colour:** painters read colours from tokens (resolved once per theme change, never hard-coded). The late/early diverging scale and the critical colour must be distinguishable under deuteranopia, protanopia and tritanopia; check with a simulator and keep the screenshots in `docs/decisions/`. Critical bars also differ by shape or pattern, not colour alone.
- **Text on canvas** uses the token font and never goes below 11px.
- **Hit testing** goes through a spatial index of the visible bars, not a loop over all activities.
- Hover tooltips have a keyboard equivalent (shown for the focused bar).
- Visual regression tests cover the canvas at DPR 1 and 2.

## What the Gantt does today (12 November 2026)

Built in `apps/web/src/features/changes/gantt`, following exploration 02, option C.

| Rule above | State |
|---|---|
| The grid is the accessible equivalent; `role="img"` and a label | Done. The label gives the rows and the dates in view and says the grid holds every date |
| Keyboard: focusable, arrow keys move the shared selection, drawn focus ring | Done. The ring uses `--focus-ring`. Its contrast against the bar has not been measured |
| Sharpness: backing store by device pixel ratio, redraw on change, 1px lines snapped | Done |
| Motion | Nothing animates |
| Colour from tokens, resolved once | Done, read when the chart mounts. There is no theme change to react to yet |
| Late and early distinguishable under colour-blindness; critical differs by pattern | Late and early also differ by which side of the bar the tail is on. Critical bars are hatched. Checked in the exploration's simulated views, not on the built chart, and no screenshots are kept in `docs/decisions/` |
| Text on canvas uses the token font, 11px or more | Done |
| Hit testing through a spatial index | Not needed yet: a click selects a row, found from its vertical position. A spatial index is for when bars themselves are targets |
| Hover tooltips with a keyboard equivalent | Not built. There are no tooltips |
| Visual regression at DPR 1 and 2 | Not built |

Relationship lines (exploration 11, option C): only for the selected activity. Its driving path is heavy, its other links thin, links added since update A are labelled "New link", links removed are dashed, pale and labelled "Removed", and links whose other end is off screen end in a dashed stub with words ("2 above", "1 below", "1 not in this view"). The activity drawer lists the same links as text. Not built: the today line, summary bars, and zoom by gesture. The time axis has three fixed scales, is dragged or scrolled sideways, fits itself to the rows on screen when a view first loads, and moves to show a selected activity's bar.


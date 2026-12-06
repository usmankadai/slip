# Exploration 13: a top bar

Status: **decided on 29 November 2026: option A, the screens as tabs. Built.**

## Problem

Slip has no frame. No mark, no project or pair named, and each screen puts its own buttons top right in its own order: the summary has See all changes, Finish update, Activity log and Back to import; the changes, health and trace screens each have a Back to summary. The design review of 29 November 2026 (finding 4) found that a planner cannot see where they are or move across in one step. The UI spec's layout asks for a top bar with the project, update A against B and Finish update, and planners who use other planning tools expect one.

What makes it hard: the grid needs every row it can get at 900px tall, so the bar must be one line; the trace is about one activity, not a screen of its own, so it does not fit a list of screens; and the Ask button, which floats over the footer today (finding 9), should move into the bar without becoming the loudest thing on it.

## Options

All three are on one page at 1240px, with a switch between the summary, the changes screen and a trace: [options.html](options.html). Run the `design` preview and open `/explorations/13-top-bar/options.html`. In every option "Where your data goes" stays in the footer (exploration 09), and the mark is the identity's two offset bars.

| Option | Does well | Does badly |
| --- | --- | --- |
| **A. One bar, with the screens as tabs** | Every screen one click from every other, and the tab says where you are; the per-screen buttons go; one 48px line | Tabs make the four screens look equal though the flow runs in order; the trace needs a second line; Finish update loses its weight as the main action |
| **B. A path from the project down, with Finish update as the main action** | Says where you are and how you got there, each step back a link; a project / update path planners know; Finish update keeps its weight | Moving across means going up first or a link beside the path; long at 1280px with a long project name |
| **C. The two updates lead, and the screens are in a menu** | Update A against B always in view, with Change files from any screen; the bar stays short | The screens are hidden in a menu, two clicks apart; repeats what the summary's header says; swapping files mid-review is rare |

Things the drawing made visible:

- Every option removes four to six buttons from the screens below it, so each screen's header can be just its title and its own question.
- The trace is the awkward case for A and C; B handles it naturally as one more step on the path.
- Ask fits best as the bar's last button. It should not be the only filled button if Finish update is on the bar too, so in B it is plain.

## Recommendation (the agent's)

**A**, with the trace shown as a short path under the bar only when one is open. Planners move between the summary, the changes and health back and forth while they review, and A makes each of those one click and always visible; the flow's order matters less than reaching any screen at once. Finish update can keep some weight as the last tab.

## Decision

**Option A**, chosen by me on 29 November 2026 ("A, screens as tabs"). I accepted the recommendation, so the reasons are the agent's: planners move between the summary, the changes and health back and forth while they review, and A makes each of those one click and always in view.

## What changed

- `AppBar` in `packages/ui`: the mark, the project, the pair in words ("20 January 2027 against 23 December 2026"), Change files, the four screens as tabs, the activity log and Ask. A trace or the activity log is not a tab: the bar shows a short path under it, from the screen it was opened over, which is the way back.
- Each tab shows one screen. The changes grid remembers how it was left, so its tab opens it the same way; a trace keeps the grid in place behind it.
- The buttons each screen carried are gone: See all changes, Finish update, Activity log and Back to import on the summary, and Back to summary on the others. The summary keeps Back to import in its error and empty states, where it is the way forward.
- Ask moved into the bar and the floating button is gone (finding 9). The assistant's panel opens below the bar, so the tabs and Ask stay in reach.
- "Change files" is not in the drawing: it replaces the summary's Back to import, which had nowhere else to go.
- Each screen's header is now just its own title (Update summary, Changes, Health, Finish update, Activity log): the project and the two dates are in the bar. The trace keeps its activity's title and dates, which are its own. Done the same day, as a follow-up.

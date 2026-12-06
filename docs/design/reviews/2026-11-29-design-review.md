# Design review, 29 November 2026

Status: **findings 1 to 9 fixed on 29 November 2026; 10 left as it is.**

## How it was done

I asked for a critique of Slip's design and UI before the case study, with Planlab's own product (planlab.ai, the Plan, Manage and Analyse pages) as the reference for what planners will already know. The agent reviewed the seven screens (import, summary, changes with the activity drawer, slip trace, health, Finish update, the assistant) in the running app at 1440 by 900, on the generated 10,000 activity rail pair, against each screen's question and the design review checklist in [design.md](../../spec/design.md).

This is an AI reviewing work an AI drew. Its findings are a second opinion, not evidence of how the design works for planners; that is what the usability session is for.

## Where Slip sits beside Planlab

Planlab's Schedule updates has its agent do the update: read the site diaries, progress the schedule, write the report. Slip is the step after: review what changed, explain why with evidence, and leave each decision to a person. Conventions planners will know from it, and that Slip shares or could: a persistent top bar with the project and the agent, items attached to a prompt as chips, the agent's steps as a list, a document beside the agent. Planlab's look (logo, colours, its agent's name, its dotted canvas) is not to be copied.

## Findings

| # | Finding | Proposed change | Decision |
|---|---|---|---|
| 1 | At 1440px the changes grid shows 765px of 1,100px of columns: Finish slip, the column it sorts by, is cut after its bar, so the number is hidden; Total float and What changed need sideways scrolling. | Finish slip straight after the name; narrower row, code and name columns. | **Fixed.** My call: fix it. Now Row, Code, Name, Finish slip, Was and most of Now fit beside the Gantt in both densities. |
| 2 | Phase 7 complete and Project completion tie at +65d, and Phase 7 won the tie everywhere: the summary's first row, the narrative and the assistant's answer. | Of milestones that slip as far, project completion first. | **Fixed.** My call: fix it. The engine's sort takes a second key, and a tie goes to the milestone with no successors, the end of the schedule. |
| 3 | For the same milestone the narrative said 9 activities "added time of their own", counting 2 that recovered time; the assistant said 7. | Count only the activities that added time, everywhere; say the recoveries apart. | **Fixed.** My call: fix it. |
| 4 | No app frame: no Slip mark, no project breadcrumb, and each screen groups its buttons differently. The UI spec's layout asked for a top bar. | A thin persistent bar: mark, project and the two updates, the screens, Ask. Draw options first. | **Fixed.** I chose option A of [exploration 13](../explorations/13-top-bar/README.md), the screens as tabs. |
| 5 | The import screen does not say what Slip is; "Generate a sample pair" is a small link; "Slip could not reopen" stays after new files load. | A line on what Slip is, a proper button for the sample pair, clear the notice once files load. | **Fixed.** My call: fix it. The label stays "Generate a sample pair", which the README and scripts use. |
| 6 | Trace copy: "finishes +65d later" says later twice; "0d in all"; "−2d of the slip is not explained" reads as an error. | "finishes 65 working days later"; say the causes add up to more than the slip because some recovered time. | **Fixed.** My call: fix it. Without the "because": the trace cannot say why the causes add up to more, so it says only that they do. Small causes that cancel out say so. |
| 7 | Health: "Worse +0.4 points (−15 activities)" reads as a contradiction; columns run "In update B, Update A, Update B". | Say the share rose though fewer activities fail; status after the values. | **Fixed.** My call: fix it. "+0.4 points as a share, though 15 fewer activities". |
| 8 | Activity names repeat ("Excavate platform edge, section 2" is two activities) and the narrative names them without codes. | A code beside any name that repeats. | **Fixed.** My call: fix it. In the narrative, where two activities in one sentence share a name; the trace, grid and answers already show codes. |
| 9 | The floating Ask button sits over the footer. | Into the top bar, with 4. | **Fixed** with 4. |
| 10 | The summary leaves wide empty space at 1440px. | Leave it: calm is a design goal. | Left as it is, as proposed. |

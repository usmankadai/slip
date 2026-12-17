# Initial decisions (create these files in phase 1)

Part of the Slip spec. Start at [AGENTS.md](../../AGENTS.md).


- **D1: Columnar typed arrays for schedule data.** Object-per-activity does not scale to 1M rows and cannot be transferred to workers without copying.
- **D2: DOM grid, canvas Gantt.** Grid cells need text selection, accessibility and editing, so they stay DOM (windowed). Gantt bars and lines are thousands of simple shapes per frame, so canvas. The grid is the accessible equivalent of the canvas.
- **D3: Schedules live in workers, results come back small.** Avoids the cost of copying large data that Planlab names as the main trade-off of using workers. Buffers are transferred, not shared, so no cross-origin isolation is needed.
- **D4: Match by task code across updates.** Task IDs are not reliable across exported copies.
- **D5: Agent works through tools, not raw data.** Keeps answers grounded and auditable. Files are never uploaded; in live mode only requested rows are sent.
- **D6: Agent edits are proposals.** High-stakes data; a human approves every change and every decision is logged.
- **D7: Stateless agent server; the tool loop runs in the client.** Works on serverless hosting, keeps streams short, and keeps the engine in the browser.
- **D8: Server-Sent Events, no WebSockets.** The agent stream is one-way and there is no multi-user feature. A socket would add reconnection and hosting complexity for nothing.
- **D9: Browser-side persistence (OPFS and IndexedDB), no server database.** A reload must not lose work, and the privacy position depends on the server holding no user data.
- **D10: Redis only for rate-limit counters and the global spend cap.** In-memory limits do not hold on serverless hosting; nothing else justifies a shared store.
- **D11: Scripted agent mode is the public default.** The public link must always work and must not be able to run up a bill.
- **D12: Retained logic only in v1.** State the limit in the UI rather than imply a match with P6 that is not there.
- **D13: Dates are wall-clock integers, never `Date` objects.** XER dates have no timezone; timezone-aware parsing corrupts them around daylight saving changes.
- **D14: Performance budgets are enforced loosely in CI and strictly on a recorded local machine.** Shared runners are too noisy for absolute numbers.
- **D15: The generator runs in the browser.** Large fixtures cannot be committed or bundled, and generating on demand keeps the demo self-contained.
- **D16: Visual identity.** Light, warm-neutral working surface; one violet accent kept outside the data colours; warm for late and blue for early; Inter and JetBrains Mono, self-hosted. Confirmed by me on 10 November 2026 from an agent-drafted proposal; colour values chosen on 11 November 2026. See [D16](D16-visual-identity.md).
- **D17: The synthetic generator has its own simple scheduler.** It shares only the calendar arithmetic with the engine, so validating the engine against it is a real comparison. See [D17](D17-generator-scheduling-conventions.md).
- **D18: What the engine's CPM does, and what it simplifies.** Kahn ordering, loops broken and reported, and a table of known differences from P6. See [D18](D18-cpm-rules-and-simplifications.md).
- **D19: How the engine worker takes requests.** Cancel and supersede act on waiting requests; a started job finishes, because nothing runs long enough to need interrupting. See [D19](D19-engine-worker-protocol.md).
- **D20: How the agent server is built.** One request is one model call; four events; tools in a shared package; model output checked twice; two guards. See [D20](D20-agent-server.md).
- **D21: Storybook is deployed as its own project.** The app's Content Security Policy stays strict and has no exception for documentation. See [D21](D21-storybook-on-its-own-deployment.md).
- **D22: Scripted answers come from an in-browser transport, not MSW.** Same events, same loop, same real tools; no service worker. See [D22](D22-scripted-agent-without-msw.md).
- **D23: How the design-system rules are enforced.** Lint rules for code, tests for CSS and for screen states, axe on every story. See [D23](D23-how-design-system-rules-are-enforced.md).
- **D24: What goes in the address bar.** Updates by hash, open screens and codes only, never typed search; screens are history steps. See [D24](D24-url-state.md).
- **D25: The narrative's PDF, written without a library.** Helvetica, text only, every string escaped; characters outside Windows Latin become a question mark and the planner is told. See [D25](D25-pdf-without-a-library.md).
- **D27: Withholding activity names from the assistant.** A switch under the question box, live mode only; names left out of tool results in the browser, with a note telling the model; changing it starts a new conversation. See [D27](D27-withholding-activity-names.md).
- **D28: Checking the CPM against real P6 exports.** 143 public files, compared on every test run; current files match P6 to the minute, one file's stored dates are out of date. See [D28](D28-cpm-against-real-p6-exports.md).
- **D26: The live assistant on the public site.** One Vercel Function under /api on the app's origin, live only when the server says so, a notice before the first live question, scripted when live is off or capped. See [D26](D26-live-assistant-on-vercel.md).
- **D29: Error reports through Slip's own server.** Sentry's tunnel option posts to `/api/monitor`, which forwards only error events to the configured project; the policy stays `connect-src 'self'`; the scrubber keeps only what is known to be safe. See [D29](D29-error-reports-through-slips-server.md).
- **D30: Source maps for readable stack traces in Sentry.** The Sentry Vite plugin uploads hidden source maps from production builds only and removes them from the output; files and maps are matched by debug ID, workers included. See [D30](D30-source-maps-for-sentry.md).

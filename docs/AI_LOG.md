# AI Development Log (Code0)

Tool: Code0 (VS Code extension) with Codex as the agent.

My approach: write the spec first (`docs/SPEC.md`), have Code0 produce a plan, review and approve it, then verify every result myself instead of trusting the agent's reports.

## Entry 1: Understanding the codebase
- **Task:** Check that Code0 and the agent work, and that it can read my scaffold.
- **Prompt (summary):** "Explain how this server starts and how the health check works."
- **What Code0 produced:** A step-by-step explanation of `server.js` (env loading, port default, connect to MongoDB before listening, exit on failure) and `app.js` (middleware, `/api/health` returning 200 or 503 from the Mongoose connection state).
- **What I verified independently:** Read `server.js`, `app.js` and `db.js` and compared each claim. All were accurate.
- **What I corrected or rejected:** Nothing in the answer. Earlier, Codex failed to start with a Windows sandbox error, and I troubleshot the Codex configuration until it ran.
- **Outcome:** Confirmed the toolchain works and that I understand my own server code.
- **Evidence:** [01-explain-server.png](ai-evidence/01-explain-server.png)

## Entry 2: Planning the incident API
- **Task:** Plan the backend before any code was written.
- **Prompt (summary):** Plan-only request for an incident API in `server/src` (routes → controllers → services → models) with fields, endpoints, status rules, validation, error handling, pagination, and no authentication.
- **What Code0 produced:** A plan covering the model, Zod validators, a service layer enforcing the lifecycle rules, controllers and routes, a central error handler, and tests. In planning mode Code0 was blocked from running commands, as intended.
- **What I verified independently:** Checked the plan against my requirements (layering, 400/404/409 codes, closed incidents final, auth out of scope) before approving.
- **What I corrected or rejected:** I approved the plan as written after checking it against my spec.
- **Outcome:** An approved plan with three tasks.
- **Evidence:** [02-plan-prompt-commands-blocked.png](ai-evidence/02-plan-prompt-commands-blocked.png), [03-plan-approach.png](ai-evidence/03-plan-approach.png), [04-plan-approved-run-all.png](ai-evidence/04-plan-approved-run-all.png)

## Entry 3: Building the API, and what a blank spec taught me
- **Task:** Implement the approved plan.
- **Prompt (summary):** "Run all" on the plan, with `docs/SPEC.md` as the source of truth.
- **What Code0 produced:** It stopped at task 1 because my spec left the allowed severities, statuses and transition rules blank. After I completed `SPEC.md` and re-ran, it noticed that task 1 had been marked complete with no code written, rechecked, then built the incident and timeline schemas, validators, service, controller, routes, central error handler, list filters and pagination, stats endpoint, and tests. It stopped again at task 3 because `cd server && npm test` failed in PowerShell (`&&` is not a valid separator there).
- **What I verified independently:** Ran `npm test` myself (4 passing). Tested the endpoints by hand in PowerShell: create (201), invalid input (400), list and filters, bad id (404), illegal transition (409), legal transitions with `resolvedAt` set, and stats. Checked the saved documents in MongoDB with `mongosh`.
- **What I corrected or rejected:** Completed the spec rules myself. Treated Code0's task status as unverified and checked the real result. Ran the test command separately because of the PowerShell issue.
- **Outcome:** A working, verified incident API. Lesson: a precise spec produces better agent output, and "complete" status needs checking.
- **Evidence:** [05-blank-spec-stop.png](ai-evidence/05-blank-spec-stop.png), [06-task-status-recheck.png](ai-evidence/06-task-status-recheck.png), [07-implementation-progress.png](ai-evidence/07-implementation-progress.png), [08-summary-powershell-stop.png](ai-evidence/08-summary-powershell-stop.png), [09-task3-resumed.png](ai-evidence/09-task3-resumed.png), [10-all-tasks-complete.png](ai-evidence/10-all-tasks-complete.png)

## Entry 4: Checking that the tests can fail
- **Task:** Confirm the tests Code0 wrote are meaningful.
- **Prompt (summary):** None; this was my own verification of Code0's tests.
- **What Code0 produced:** Four tests covering request validation (400), pagination validation, unknown routes (404), and the status-transition rules.
- **What I verified independently:** Temporarily allowed `open → resolved` in the transition rule. The transition test failed. I restored the rule and confirmed the suite passed again. I also checked that the tests never connect to my development database.
- **What I corrected or rejected:** Identified gaps: database-backed flows (create, list, notes, stats) and some illegal transitions are not covered.
- **Outcome:** Tests are shown to catch regressions. Remaining gaps are listed in the README.
- **Evidence:** screenshots of the failing and passing runs (to be added)

## Entry 5: Building the React UI
- **Task:** Build the frontend for the incident workflows.
- **Prompt (summary):** Read the spec and server code, then build the list (filters, search, pagination, stats strip), the create form, and the detail page with timeline notes, with all API calls in `api.js`, plain CSS, and clear loading, empty and error states.
- **What Code0 produced:** The pages, a centralized `api.js`, and a full stylesheet. It reported that it could not install `react-router-dom` (no network in its sandbox), so the build was not verified.
- **What I verified independently:** Installed the dependency myself and ran `npm run build`. Tested the flows in the browser: create, validation errors, filters, search, pagination, timeline notes, and status changes. The page first rendered unstyled; I found that `App.css` was written but never imported, added the import to `main.jsx`, and confirmed the styled page.
- **What I corrected or rejected:** Fixed the missing stylesheet import.
- **Outcome:** A working, styled UI merged to `main` through a pull request.
- **Evidence:** screenshots of the unstyled and styled pages and Code0's summary (to be added)
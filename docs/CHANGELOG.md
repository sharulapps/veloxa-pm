# Changelog

## 2026-09-30

**Gantt / Timeline**
- New zoom levels: **Half Year** (H1/H2) and **Year** (Jan–Dec). Month-block header with week ticks; period fits the screen width.
- Year selector (+ H1/H2 selector in Half Year). Other zooms jump to 1 Jan of the selected year. Today button returns to the current year.
- End-date label beside every bar in Half Year / Year (red when overdue).
- Zoom choice remembered per browser (`localStorage: veloxa_gantt_zoom`).
- Two-segment bars (green + orange/red) now join with no gap — app and PDF.
- `dueDate < startDate` items no longer stretch the timeline; flagged ⚠ and rejected on save.

**Subtasks**
- Third level: **sub-subtasks** (`tasks/{t}/subtasks/{s}/subtasks/{ss}`), with expand/collapse in Gantt and progress roll-up (sub-subtask → subtask → task).
- Gantt bar height by level: 28 / 18 / 11 px.
- Subtask panel: editable assignees (members + external), comments and Task Chat now work.
- Fixed: saving a subtask overwrote its assignee with the Add Task modal's dropdown value.
- Fixed: Save button stayed wired to the subtask handler after opening a main task.
- Deleting a subtask also deletes its sub-subtasks.

**PDF export**
- Includes all subtasks and sub-subtasks (indented, smaller bars), regardless of expand state.
- Adaptive date ticks (switch to month labels on long ranges).

**Budget / OT**
- OT overshoot remarks per person per month (`monthlyBudget.{y}.{m}.otRemarks.{NAME}`), saved with a targeted field-path write.

**UI**
- All UI text converted to English (labels, toasts, confirms, PDF, notifications).

## 2026-10-02

- Repo created. Site files moved into `public/` (Cloudflare Pages output dir) so `CLAUDE.md`, `worker/`, `docs/` and `firestore.rules` are not published.
- English UI: `admin.html`, `exec.html`, `index.html`, `budget-excel.html` (UI only — the embedded Python engine is unchanged), `veloxa-budget-excel.js`, `manifest.json`.
- admin.html: Users table column "Project" relabelled "Plant" (it shows `u.plant`).
- admin.html: Save Settings now merges into `settings/company` instead of overwriting it (previously wiped fields such as `otFilePassword`).
- `firestore.rules`: draft with the paths the app now uses (sub-subtasks, subtask comments, amendments, notifications, sticky notes, settings). Not published.

## 2026-10-02 (mobile)

**Mobile responsive (≤768px)**
- `index.html`: login card fits narrow screens (was fixed 400px, clipped); page scrolls when the keyboard is open.
- `admin.html`: compact topbar, 2-column stats, scrollable tab bar, tables scroll sideways inside their card, single-column forms, Settings and Edit modal fit the screen.
- `exec.html`: KPI cards 2 per row, all widgets single column (≤900px), topbar shows avatar only.
- `app.html`: task detail / subtask panel is full screen; Add Task fields stack; MOM modal header and fields stack; Dashboard and Budget Monitor no longer cut off on the right; floating 🤖/📝 buttons hide while a modal, detail panel, chat or sidebar is open.
- Inputs use 16px on phones so iOS Safari doesn't zoom in on focus.
- Fixes (desktop too): MOM modal Cancel button text was invisible; admin Settings Reset/Save buttons were unstyled.

## 2026-12-31 (merged from local copy)

Features from Sharul's local `app.html` / `budget-excel.html`, merged on top of the English + mobile versions:

**app.html**
- Time-based progress for In Progress tasks (elapsed / total days, capped at 100, never auto-completes); "Time elapsed" legend in Gantt.
- Progress/status roll-up sub-subtask → subtask → task (`rollupTask`, `rollupStatusUpd`).
- Deletion log: deleting a task/subtask/project writes to `projects/{pid}/activity` and notifies members (`logItemDeletion`).
- `deleteProj` rewritten: chunked task deletes (still scoped with `taskColFor(pid)`), logging, member notifications.
- Excel import: downloadable template, exact-column matching, WBS normalisation, re-import map.
- Gantt toolbar wraps to a second line on desktop instead of overflowing.
- Remaining Malay notification/toast text translated to English.

**budget-excel.html** (Python engine)
- PLAN uses the TOTAL PLAN column (I); rows with blank I are treated as removed and excluded.
- Warns when a section's sub-total ACTUAL cell (J) is empty; warnings are sent to VELOXA with the sync payload.

## 2026-12-31 (PWA)

- index/app/admin/exec now link `manifest.json`, set theme-color and Apple touch icon, and register `/sw.js`. Before this, nothing linked them, so the app could not be installed.
- `sw.js` rewritten: page navigations are network first (always the latest deploy), with a cached copy or an "offline" page as fallback. Handles the Cloudflare `/app.html` → `/app` redirect. CDN libraries and icons are cache first. Firebase, Worker and same-origin JS are never intercepted. Cache version `v2` clears the old caches.
- `manifest.json`: removed the fake screenshot (it was the icon), icons marked `any`, and the shortcut now opens `/app` (the old `?view=mytasks` was never handled).

## 2026-12-31 (Telegram reminder)

- New `scripts/telegram-reminder.mjs` and GitHub Actions workflow `telegram-reminder.yml`. Every morning it sends a Telegram message listing overdue tasks, tasks due today, and tasks due in the next 3 days (tasks and level-2 subtasks, grouped by project, with assignees). Setup: `docs/telegram-reminder.md`.

## 2026-12-31 (AI agent)

- **My Buddy is now an agent.** It can list and look up tasks in the open project, find people by name, and propose new tasks, subtasks and sub-subtasks, or changes (status, progress, dates, assignees, priority, title). Every write is shown on a Confirm / Cancel card first. There is no delete tool. Writes reuse the app's rules (Done = 100%, due ≥ start, roll-up to parents), log an amendment "(via AI agent)", and notify assignees.
- Sidekick messages are now HTML-escaped (before this, the user's text and the AI reply were inserted as raw HTML).
- `worker/worker.js` replaced with the live Worker code. It adds `POST /agent` (verifies the Firebase ID token, Gemini function calling) and allows `veloxa-manage.pages.dev` and its previews in CORS. Before this, email, R2 and AI calls from veloxa-manage were blocked by CORS.
- Until the new Worker is deployed, My Buddy keeps working in the old chat-only mode.

## 2026-12-31 (AI timeouts)

- Worker: every Gemini call (`/ai`, `/agent`) has a 45 s timeout and one retry on timeout, 429 or 5xx, then returns a JSON error. Before this, a slow Gemini answer hit Cloudflare's ~100 s limit and the browser got a plain-text `error code: 524`.
- app.html: `callAI` and the agent read Worker replies with `aiJson()`, so non-JSON errors show "The AI took too long to answer…" instead of "Unexpected token 'e'… is not valid JSON".

## 2026-12-31 (AI agent: all tabs)

- My Buddy can now read the Dashboard (task stats, budget allocated vs used per category, OT planned vs actual per person and remarks, for any month), Minutes (list meetings, one meeting with items and action items) and Docs (file names, sizes, dates, uploaders; not file contents). Table, Kanban and Timeline were already covered by the task tools.
- The tool list now lives in app.html (`AGENT_TOOL_DECLS`) and is sent with each request, so adding tools later needs no Worker redeploy. This change needs one more Worker redeploy.

## 2026-12-31 (AI agent: create project)

- My Buddy can create a project (`create_project`: name, colour, members, budget), shown on the Confirm card like task changes. The user becomes project admin, named members are added as `member` and notified, and the project appears in the sidebar without leaving the open project. Duplicate names and ambiguous member names are rejected. No Worker redeploy needed.

## 2026-12-31 (deletion notifications)

- Every deletion of a task, subtask, sub-subtask or meeting minutes is now logged to the project's `activity` and notified, whoever deletes it. Before, only deletions by a manager, admin or project owner were logged and engineers/technicians left no trace.
- Deletion notifications (including project deletion) now go to all members, the project creator and the person who deleted it (as their own record). Before, the deleter got nothing.

## 2026-12-31 (Docs: labels and search)

- Docs tab: each file can have a **title, category and note** ("🏷 Add label"). After an upload a label dialog opens for the new files (skippable, one tap sets the category for all). Labels are stored in Firestore `projects/{pid}/docMeta`.
- Search box (name, title, category, note, uploader, date), category filter chips with counts (incl. "Unlabelled"), sort by newest / oldest / name / category.
- Worker `/files` now asks R2 for custom metadata, so files show their original name (e.g. `LR LIFTING UNIT M133-V1.PDF` instead of `1789009357308_LR_20LIFTING_20UNIT_20M133-V1.PDF`) and the uploader. Works for files uploaded before this change too. Also pages through more than 1000 files. **Needs a Worker redeploy.**
- File names with quotes or HTML no longer break the buttons (escaped, handlers use list index).
- My Buddy `list_docs` returns title / category / note and can filter by search or category.

## 2026-12-31 (Docs labels: stored by the Worker)

- Saving a label failed with "Missing or insufficient permissions": the live Firestore rules reject the new `docMeta` collection. Labels are now stored by the Worker in R2 (`_labels/{projectId}.json`), returned with `GET /files` as `file.label` and saved with `POST /filemeta`, which requires a Firebase ID token. Deleting a file removes its label. **Needs a Worker redeploy.**
- Label save errors stay visible inside the dialog instead of a short toast.

# Upview Content Review & Publishing Pipeline

A small internal tool where creators draft campaign assets, reviewers approve them (or ask for changes), and the Brand Lead publishes. Every move goes through one server-side state machine, every write is version-checked, and every change is recorded in an audit timeline.

| Board                                | Item drawer                            | Edit conflict                              |
| ------------------------------------ | -------------------------------------- | ------------------------------------------ |
| ![Board](docs/screenshots/board.png) | ![Drawer](docs/screenshots/drawer.png) | ![Conflict](docs/screenshots/conflict.png) |

## Quick start

### Prerequisites

| Needed for               | What                                                                                                                                                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Everything               | **Node 22** (see `.nvmrc`; `engines` requires 22 or later) and the **npm 10** that ships with it. No Docker or database server: SQLite is a file under `data/`.                                                   |
| Install                  | `argon2` and `better-sqlite3` download prebuilt binaries for macOS, Linux and Windows. Only on an unusual platform do they compile, which needs Python 3 and a C++ toolchain (Xcode Command Line Tools on macOS). |
| `npm run test:e2e`       | **Google Chrome** installed (Playwright uses it via `channel: 'chrome'`, so no browser download).                                                                                                                 |
| `npm start` (production) | A Unix shell (macOS, Linux, or WSL / Git Bash on Windows), because the script sets `NODE_ENV=production` inline.                                                                                                  |
| Ports                    | 3000 and 4000 free for `npm run dev`; 3200 and 4100 for `npm run test:e2e`.                                                                                                                                       |

### Run it

```bash
npm install
npm run setup     # creates .env from .env.example, the database, the demo users and sample campaigns; saves the sign-ins in .env
npm run dev       # web http://localhost:3000, API http://localhost:4000
npm run test:all  # lint + typecheck + unit/API tests, then the Playwright flows
```

- **Where the passwords are:** `npm run setup` generates a **temporary password for each demo account**, prints them in the terminal, and also writes them to the **bottom of `.env`** in a commented "Demo accounts" block. `.env` is gitignored, so no password is ever in this repository, and the database keeps only argon2id hashes. Each user must choose a new password at first sign-in, after which the one in `.env` no longer works.
- **Reviewing quickly?** `npm run setup -- --demo` (or `npm run setup -- --reset --demo`) gives all five accounts **one shared generated password**, printed and saved in `.env` the same way, with no forced change at sign-in, so you can switch roles in seconds. The normal mode is the secure default; the first-sign-in change is covered by `tests/e2e/auth.spec.ts`.
- Running setup again stops with "Already set up, use `--reset`", so nothing is wiped silently. `npm run setup -- --reset` wipes the database and starts over, and replaces the passwords in `.env` with the new ones.
- `npm run test:e2e` starts its own API and web app on ports 4100 and 3200 with a separate database (`data/e2e.db`) and uses your installed **Google Chrome**. Next 16 allows one dev server per folder, so stop `npm run dev` before running it.
- Production mode: `npm run build && npm start` (Unix shell; `NODE_ENV=production` is set in the script). The web app proxies `/api` to `API_ORIGIN` **at build time** (default `http://localhost:4000`).

### Demo accounts (passwords: bottom of `.env` after setup)

| Role       | Name   | Email                 |
| ---------- | ------ | --------------------- |
| Brand Lead | Marcus | `marcus@upview.local` |
| Creator    | Samira | `samira@upview.local` |
| Creator    | Daniel | `daniel@upview.local` |
| Reviewer   | Alex   | `alex@upview.local`   |
| Reviewer   | Priya  | `priya@upview.local`  |

The sample data (CMP-101 to CMP-118) is replayed through the real services, so every campaign has a genuine audit trail.

## Tour by role

- **Creator** creates drafts (**New campaign**), edits them while they are Draft or Changes requested, submits to a reviewer, can withdraw from review, change the reviewer, resubmit after changes, and delete a draft. Drafts are private to their author.
- **Reviewer** sees campaigns in review, approves or requests changes (a comment is required for changes). Nobody can review their own campaign.
- **Brand Lead** can review like a reviewer, publishes approved campaigns, and manages users (**Users**: add, deactivate). The Lead is the only role that sees the Users page; everyone else gets a 403 page.

Buttons come from `allowedActions` on each item, computed by the server. The UI contains no permission logic of its own.

## Architecture

```mermaid
flowchart LR
  B[Browser<br/>Next.js, MUI, TanStack Query] -- "/api/* rewrite" --> N[Next server]
  N --> A[Express API<br/>routes → services → domain + repositories]
  A --> D[(SQLite<br/>Drizzle, WAL)]
  A -. "SSE /events" .-> B
```

**Layer rule:** `routes → services → domain + repositories → db`. Routes only parse and respond. Services own transactions and call the pure domain. The domain (`apps/api/src/domain`) has no I/O: the state machine is a data table (`MOVES`) plus pure functions `decide`, `allowedActions`, `computeReviewStatus`. Repositories are the only place SQL lives.

```
apps/
  api/      Express 5, Zod, Drizzle + better-sqlite3, argon2id, pino
    src/{routes,services,domain,repositories,db,middleware,auth}
    test/   API integration tests (fresh SQLite file per test file)
  web/      Next.js 16 App Router (client components), MUI, TanStack Query
    src/{app,components,lib,theme}
packages/shared/   Zod schemas, DTO types, search rule (used by both apps)
scripts/           setup + sample-data seeding (also called by the e2e global setup)
tests/e2e/         Playwright flows
```

**Frontend structure:** pages in `app/` only render a component. Every component has its own folder (`components/ItemCard/ItemCard.tsx`, `styles.ts` with all its `styled()` pieces, `index.ts`). All colours, for light and dark mode, live in one file, `src/theme/colors.ts`. The MUI theme exposes them as CSS variables, and styles read them through `app(theme)`, so switching mode updates every component at once. ESLint rejects colour values anywhere else, and rejects inline `style` / `sx` props.

## State machine

| Move              | From                                                       | To                | Who                               |
| ----------------- | ---------------------------------------------------------- | ----------------- | --------------------------------- |
| `submit`          | draft                                                      | in_review         | author                            |
| `approve`         | in_review, partially_approved, approved                    | computed          | reviewer or Lead (not the author) |
| `request_changes` | in_review, partially_approved, approved                    | changes_requested | reviewer or Lead (not the author) |
| `resubmit`        | changes_requested                                          | in_review         | author                            |
| `withdraw`        | in_review, partially_approved                              | draft             | author                            |
| `change_reviewer` | in_review, partially_approved, changes_requested, approved | computed          | author                            |
| `publish`         | approved                                                   | published         | Lead                              |
| `delete`          | draft                                                      | deleted (soft)    | author                            |

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> in_review: submit
  in_review --> partially_approved: approve
  partially_approved --> approved: approve
  in_review --> approved: approve
  in_review --> changes_requested: request_changes
  partially_approved --> changes_requested: request_changes
  approved --> changes_requested: request_changes
  changes_requested --> in_review: resubmit
  in_review --> draft: withdraw
  partially_approved --> draft: withdraw
  approved --> published: publish
  draft --> deleted: delete
```

**Computed status** (one pure function, used after `approve` and `change_reviewer`), using each reviewer's _latest_ verdict **on the current content revision**. A review records the revision it was made on, so once the content is edited and resubmitted (v2), every earlier approval and change request stops counting and the new content needs fresh approval. Withdrawing and resubmitting _without_ edits keeps them (same content):

1. The assigned reviewer approved **and** no open change request → **approved**.
2. Otherwise at least one approval → **partially approved**.
3. Otherwise → **in review**.

Status can only change through `POST /items/:id/actions`. `PATCH /items/:id` accepts only `title`, `description`, `assetUrls` (or the brief's single `assetUrl`) and `expectedVersion` (`.strict()`), so sending `status` is a 400.

**The database enforces it too** (migration `0004`). Triggers reject any status change the state machine does not allow, any write that does not move `version` by exactly one, content edits outside Draft and Changes requested, and any change to Published or Deleted items, and they keep `audit_entries` and `reviews` append-only. So even a raw SQL write cannot skip a step. Triggers are used because SQLite cannot add `CHECK` constraints to an existing table; covered in `apps/api/test/db.test.ts`.

**Order of checks on every write:** 400 invalid body → 401 / 403 `PASSWORD_CHANGE_REQUIRED` → 404 → 409 version conflict → 422 move not allowed from this status → 403 role or ownership. So `draft → published` is a 422 for whoever sends it. The update also runs `WHERE id = ? AND version = ?`, so two simultaneous requests give exactly one success and one 409.

## Key decisions and why

- **GitHub-style reviews, scoped to the content revision.** Reviews are append-only rows and only each reviewer's latest verdict on the current revision counts. Edited and resubmitted content (v2) needs fresh approval; withdrawing and resubmitting without edits keeps earlier approvals, so a reviewer is not asked to re-approve unchanged work. Changing the reviewer after the assigned one approved moves the campaign to Partially approved (the UI warns first).
- **Private drafts.** A draft is visible only to its author, enforced in the SQL (`status != 'deleted' AND (status != 'draft' OR author_id = :me)`), not in the UI. Someone else's draft returns 404, so its existence is not revealed. Live updates follow the same rule: another user's draft changes are never streamed.
- **Server-side sessions, not JWT.** An opaque random token in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production); only its SHA-256 hash is stored. Sessions can be revoked immediately (sign-out, password change, deactivation), which a stateless JWT cannot do without extra machinery. CSRF protection is a JSON content type plus an `Origin` check.
- **Express API, not Next API routes.** The brief asks for route → service → repository layers and a separately testable API. The web app talks to it through a same-origin `/api` rewrite, so the cookie is first-party and there is no CORS.
- **Board loading and client-side filtering.** All _active_ work (Draft to Approved) is loaded in full, because a hidden card could be work someone has to act on. Filters therefore run locally and are instant, with no round trip to the separate API. Only **Published** grows forever, so only Published is paged by the server (`useInfiniteQuery`, "Load more") and searched on the server. Search shows local matches immediately, then merges server hits for older Published items from a separate cache so paging offsets stay correct. Filters live in the URL. A safety cap of 500 active items shows a banner if hit.
- **`expectedVersion` + 409, not `If-Match` + 412.** Version is part of the JSON body for every write (edits and moves), so it is validated by the same Zod schema, appears in the audit trail, and a 409 carries the current item so the UI can show a conflict dialog with fresh data. `If-Match` would need ETag plumbing through the Next proxy for no extra safety here.
- **Optimistic UI with rollback.** Fixed moves (submit, withdraw, request changes, resubmit, publish, delete) update the board immediately and roll back from a snapshot on any error. Every card, table row and the open drawer show a pulsing "Saving…" while their request is in flight; moves whose result is _computed_ (approve, change reviewer) keep the card where it is instead of guessing. Live-update refetches are skipped while a change is in flight, so they cannot overwrite the optimistic state. A conflict opens a dialog; a network or server error shows a toast with Retry.
- **Two version numbers.** `version` is the conflict check: it moves on every write. The `v1`, `v2` people see is the content `revision`: the first submit is v1, and a later submit starts a new one only if the title, description or assets were edited since the previous submit. Reviews, publishing, withdrawing and reviewer changes never move it (`apps/api/src/domain/revision.ts`).
- **In-flight edits survive live updates.** If someone else changes a campaign while you are typing, your text is kept and Save is checked against the version you started from, so the conflict is reported instead of silently overwritten.
- **Campaign assets are uploaded files, 1 to 3 per campaign.** The brief's model has one `assetUrl`; reviewers need to see the actual creative, and a campaign often has more than one piece (banner, square, video), so a campaign stores `assetUrls` (a JSON list, 1–3). The API still accepts the brief's single `assetUrl` on create and edit (stored as a one-file list) and returns `assetUrl` as the first file (the cover shown on cards). In the UI there is no URL field: creators add images or videos (PNG, JPG, GIF, WebP up to 10 MB; MP4, WebM up to 50 MB), see previews, and can remove them while the campaign is editable. Each file is checked by its first bytes (not its name or `Content-Type`), saved under a random UUID name in `UPLOAD_DIR` (default `data/uploads`, git-ignored), and its path `/api/v1/uploads/<uuid>.<ext>` goes into the list. The API also accepts plain `http(s)` links, which the UI shows as a file name. The raw file is the request body (`express.raw`), so no multipart library is needed. Migration `0002` moves existing single assets into the list.
- **Events are published after the transaction commits**, from the routes, so a client never hears about a change that was rolled back.

## API summary

Prefix `/api/v1`. Errors are RFC 9457 `application/problem+json` with a stable `code`, and every response has an `X-Request-Id`.

| Area  | Endpoint                                                                              | Who                |
| ----- | ------------------------------------------------------------------------------------- | ------------------ |
| Auth  | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/change-password` | anyone / signed in |
| Users | `GET /users`, `POST /users`, `POST /users/:id/deactivate`                             | Lead               |
|       | `GET /reviewers` (active reviewers + Lead, for the picker)                            | signed in          |
| Items | `GET /items?scope=active`, `GET /items?status=published&page&pageSize&q`              | signed in          |
|       | `POST /items` (always Draft)                                                          | Creator            |
|       | `GET /items/:id` (item, reviewers, audit timeline)                                    | signed in          |
|       | `PATCH /items/:id` (edit)                                                             | author             |
|       | `POST /items/:id/actions` (every state-machine move)                                  | per action         |
|       | `POST /items/batch-actions` (all-or-nothing approve, API only)                        | reviewer / Lead    |
| Files | `POST /uploads` (raw file body, its own `Content-Type`) → `{ url }`                   | signed in          |
|       | `GET /uploads/:name` (supports range requests for video seeking)                      | public             |
| Live  | `GET /events` (server-sent events)                                                    | signed in          |
| Ops   | `GET /health`                                                                         | public             |

Error codes: `VALIDATION_FAILED` 400, `UNAUTHENTICATED` 401, `INVALID_CREDENTIALS` 401, `PASSWORD_CHANGE_REQUIRED` 403, `FORBIDDEN` 403 (with a `reason` such as `NOT_AUTHOR`, `SELF_REVIEW`, `NOT_LEAD`), `CSRF_FAILED` 403, `NOT_FOUND` 404, `VERSION_CONFLICT` 409 (with `current`), `EMAIL_TAKEN` 409, `INVALID_TRANSITION` 422, `INVALID_REVIEWER` 422, `RATE_LIMITED` 429 (with `Retry-After`), `INTERNAL` 500 (no stack trace).

## Testing

| Layer                       | Tool               | Covers                                                                                                                                                                                                         |
| --------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain unit                 | Vitest             | state machine as a status × action × role table, computed status, search rule, config                                                                                                                          |
| API integration (main body) | Vitest + Supertest | real Express app on a fresh SQLite file per test file: auth, permissions, filtering and paging, edits, every move, batch, events                                                                               |
| Client logic                | Vitest             | pure functions only: filter and URL mapping, merge of local and server search, optimistic snapshot and rollback                                                                                                |
| End to end                  | Playwright         | first sign-in, full review lifecycle, edit conflict across two sessions, stale-action 409 dialog, network failure, failed move rolls back with Retry, audit timeline, draft privacy, users and sign-out notice |

```bash
npm run check      # lint (0 warnings) + typecheck + unit and API tests with coverage (80% line threshold on domain and services)
npm run test:e2e   # Playwright; starts its own servers
npm run test:all   # both
```

**The brief's required test cases**, one test each:

| Case                                         | Test                                                                            |
| -------------------------------------------- | ------------------------------------------------------------------------------- |
| 1. draft → in_review increments the version  | `apps/api/test/required-cases.test.ts` › 1                                      |
| 2. draft → published is 400/422, descriptive | `required-cases.test.ts` › 2 (422 `INVALID_TRANSITION`; a sent `status` is 400) |
| 3. same version twice → one 200, one 409     | `required-cases.test.ts` › 3, and `concurrency.test.ts` for approves and edits  |
| 4. audit entry: time, actor, from, to, note  | `required-cases.test.ts` › 4                                                    |
| 5. client error rollback                     | `tests/e2e/rollback.spec.ts` (500) and `resilience.spec.ts` (network failure)   |

**What the 409 test proves** (`apps/api/test/concurrency.test.ts`): two simultaneous requests carrying the same `version` (two reviewers approving, or two browser tabs editing) produce exactly one 200 and one 409, and the 409 body carries the current item (version 2) so the UI can show fresh data. `items-write.test.ts` covers the stale-version `VERSION_CONFLICT` response on moves and edits, and the `WHERE id = ? AND version = ?` update is what makes the race safe.

**Rollback on a client error** (`tests/e2e/rollback.spec.ts`): the API call for a submit is intercepted and held. The test checks that the card has already jumped to In Review with "Saving…", then makes the server answer 500, and checks that the card is back in Draft, an error toast is shown, and Retry then succeeds.

There are no React component tests by design: client logic is pure and tested as functions, and Playwright covers the real UI.

## Standards followed

TypeScript strict with no `any` (lint error); Zod validation at every boundary; RFC 9457 errors; Conventional Commits; semantic HTML and keyboard-reachable controls (one tab stop per card, focus-visible outlines, labelled inputs, `aria-live` for counts); WCAG-minded contrast in light and dark; 12-factor config (everything from validated env vars, the app refuses to start on a bad config).

## Path to production

Built already: env validation (Zod) at startup, argon2id hashing, `httpOnly`/`SameSite`/`Secure` cookies, session expiry, login rate limiting (per email + IP, per IP across emails, and on change-password; the API trusts only a loopback proxy, so behind the Next rewrite the limits apply to the real client IP), `helmet`, body size limits, one central error handler without stack traces, structured logs with a request id (passwords and cookies never logged), real migrations with foreign keys and WAL, transactions around every multi-step write, page-size limits, a health endpoint, graceful shutdown on SIGTERM, and `npm run build && npm start`.

Not built, and what a real deployment needs:

- **HTTPS/TLS** in front of the app. Cookies are `Secure` in production, so the app must be served over HTTPS (browsers accept `Secure` cookies on `localhost` only).
- **SQLite → Postgres** once there is more than one API server.
- **In-memory event hub → Redis** (or similar) so live updates reach clients connected to other instances.
- **Password reset by email and invitations** instead of the Lead handing over a temporary password.
- **Metrics, alerts and error tracking** (for example Sentry), **backups**, and a **secrets manager**.
- **CI** on every push (lint, typecheck, tests, Playwright, `npm audit`), **Docker image** and a deploy pipeline.
- Cursor pagination and full-text search (FTS5 / `tsvector`) for Published; server-side filtering of active items if teams outgrow the 500-item cap.
- Dependency audit: `npm audit --omit=dev` reported 0 vulnerabilities at submission.

## Assumptions and trade-offs

- One API process: the live-update hub is in memory, and SQLite is a single file. Fine for the brief, documented above for scale.
- The Lead may also review (and appears in the reviewer picker). The Lead can never be created through the API; the setup script creates the only Lead.
- There is no password recovery in the app (no Lead reset, no email reset): a user who forgets their password needs `npm run setup -- --reset` in this demo; production would add an emailed reset link (see "Path to production").
- Someone signed out mid-session (session expired, or the Lead deactivated them) lands on the sign-in page with a "You were signed out" note instead of a silent jump.
- Deleting is a soft delete (status `deleted`, kept for the audit trail) and only drafts can be deleted.
- SQLite `lower()` is ASCII-only, so server search of older Published items is case-insensitive for ASCII titles only, while the client uses JavaScript's `toLowerCase()`.
- Batch approve is implemented and tested on the API; there is no multi-select UI for it.
- The sample campaigns come with placeholder creatives (generated banners, display sizes and short videos, 1.4 MB in `scripts/sample-assets/`). `npm run setup` copies them into `UPLOAD_DIR` and attaches 1–3 to each campaign; running it again reuses the same files.
- Uploaded files are public to anyone who has the link. The names are random UUIDs, so links cannot be guessed, but a draft's file is not access-checked like the draft itself. Files of deleted drafts or replaced assets are kept (no clean-up job); production would use object storage (S3 or similar) with signed URLs and a lifecycle rule.
- The sample data has 18 campaigns (CMP-101 to CMP-118) so the board, paging and search have something to show.
- Production `npm start` uses a POSIX `NODE_ENV=production` prefix; on Windows use WSL or set it yourself.

## Reviewer verification

### 1. How would this scale to external webhooks and heavy notifications?

Today a committed change is announced to an in-memory hub (`routes/items.ts` → `announce`) that feeds SSE. Calling Slack, email or partner webhooks from that request would make every approval as slow and as fragile as the slowest receiver, so I would never do it inline:

1. **Transactional outbox.** `applyInTx` already writes the status change and its audit row in one transaction; it would also insert an `outbox` row (`event_id`, `type`, `item_id`, `version`, payload). The event exists if and only if the change committed, with no dual-write gap.
2. **Separate worker.** A worker process claims outbox rows (`FOR UPDATE SKIP LOCKED` on Postgres) and pushes them to a durable queue (SQS, or BullMQ on Redis), then marks them sent. The API never waits on delivery.
3. **Fan-out per subscriber,** one job per endpoint, so one slow or broken receiver cannot hold up the others.
4. **Delivery rules:** short timeouts, retries with exponential backoff and jitter, a dead-letter queue after N attempts, a per-endpoint rate limit and circuit breaker, and HMAC-signed payloads.
5. **Idempotency:** the `event_id` goes with every delivery, so receivers can drop duplicates (delivery is at-least-once).
6. **Visibility:** a delivery log with status and replay from the outbox, plus metrics and alerts on queue depth and failure rate.

Live updates move from the in-memory hub to Redis pub/sub (or Postgres `LISTEN/NOTIFY`) at the same time, so every API instance can serve SSE.

### 2. How would you move from optimistic locking to pessimistic locking or event sourcing?

Today every write carries `expectedVersion`, and the update is a compare-and-set (`WHERE id = ? AND version = ?`, `repositories/items.ts`). A stale write gets a 409 carrying the current item. Every write runs in one transaction that starts in `loadForWrite`, so there is one place to change.

**Pessimistic locking** (needs Postgres; SQLite only locks the whole database):

- `loadForWrite` becomes `SELECT … FOR UPDATE NOWAIT` (or with a short `lock_timeout`), and the compare-and-set becomes a plain update. Two concurrent approvals then queue (or fail fast) instead of racing.
- Keep `expectedVersion` anyway. Row locks protect the few milliseconds of a transaction, not the minutes a person spends reading a stale screen, so the "someone changed this since you opened it" 409 is still needed.
- If the product wanted "only one editor at a time", that is a lease (`locked_by`, `locked_until`, heartbeat, Lead can break it), not a database lock held for a whole edit session.

**Event sourcing:** the audit trail is already most of an event log. Every transition, review, reviewer change and edit is an append-only row with its version (a database trigger now forbids updating it), and the content revision is already computed by replaying it (`domain/revision.ts`).

1. Make `(item_id, version)` unique on the event table. Appending the event for version N+1 is then the concurrency check, still optimistic, but at the stream level.
2. `decide()` is already a pure function from (state, actor, command) to the change. It would emit typed events (`Submitted`, `Approved`, `ChangesRequested`, `Published`…), and state comes from folding them.
3. `content_items` becomes a projection (read model) updated from the events, in the same transaction at first so the board stays consistent, and asynchronously later if needed.
4. Migration: backfill events from `audit_entries`, write events and the projection in parallel while comparing them, switch writes so that only events are written, then drop the direct updates.
5. Costs to accept: versioned event schemas, projection rebuilds, and eventual consistency for live updates if projections go async.

## Questions for the reviewers

1. Approvals now reset when the content changes (a new revision), so every reviewer approves the final version. Would you rather keep approvals for small edits (for example, typo fixes), with a "minor edit" flag?
2. Should the Lead be able to approve as a reviewer, or only publish? (Built: yes, as a reviewer who is not the author.)
3. Is a single assigned reviewer plus any number of extra reviewers the right model, or should an item require N named approvers?
4. Should drafts ever be visible to the Lead, for example for support or audit?
5. Is soft delete of drafts only enough, or should published items be retractable?

## AI usage

This project was planned and built with Claude Code (Anthropic). The specification, the decisions in this README, and the review of every change are mine; Claude wrote most of the code and tests from that specification under test-driven development, and a fresh reviewer pass checked the whole branch at the end. I ran and read the test results myself.

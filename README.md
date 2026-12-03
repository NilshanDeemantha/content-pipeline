# Interactive Content Review & Publishing Pipeline

At Upview, teams collaborate on multimedia digital campaigns that require rigorous multi-stage review before going live. In this assessment, you will build a full-stack Content Review & Publishing Dashboard using Next.js, Node.js, and TypeScript. The application enables creators to submit content items (e.g., promotional campaigns, interactive banners), assigns reviewers, enforces a strict state machine, and logs an immutable audit trail for every status transition.

A common issue in distributed review workflows is race conditions: two reviewers approving or rejecting an item simultaneously, or a creator editing content while it is being evaluated. Your solution must handle state consistency gracefully under concurrent user actions, provide optimistic UI feedback with reliable error rollbacks, and implement end-to-end type safety between the server and client.

You have multiple days to complete this assessment. We care about clean software architecture, predictable data validation, reliable edge-case handling, and robust automated tests rather than quick visual shortcuts.

## Requirements

- Requirement 1 — Core Workflow Engine & Data Model: Implement a backend service (Next.js Route Handlers or a dedicated Node.js/Express service) managing content items with fields: id, title, description, assetUrl, authorId, status ('draft', 'in_review', 'changes_requested', 'approved', 'published'), version (integer for optimistic concurrency control), and an audit log of all transitions.
- Requirement 2 — Strict Transition State Machine: Enforce valid state transitions (e.g., 'draft' -> 'in_review'; 'in_review' -> 'changes_requested' | 'approved'; 'approved' -> 'published'). Prevent illegal transitions with clear 400/422 responses. Concurrency conflict must be detected: if an action is performed with a stale version number, reject the request with HTTP 409 Conflict.
- Requirement 3 — Next.js Reviewer Dashboard: Build an interactive interface showing items grouped by status. Reviewers must be able to view details, leave transition comments, and trigger actions (Request Changes, Approve, Publish). The UI should implement optimistic updates when moving items between stages, reverting changes and notifying the user if the server rejects the transition.
- Requirement 4 — Filtering, Pagination & Audit History: Provide server-side filtering by status/author, cursor or offset pagination, and a collapsible timeline component rendering the audit trail for each selected item.
- Requirement 5 — Concurrency & Failure Resilience: Implement graceful error handling for network failure or 409 Conflict, automatically refreshing the item to display its current server state and prompting the reviewer to re-evaluate.

## Evaluation Criteria

### Functional Correctness & State Integrity (30 points)

- Excellent: State machine transitions are strictly enforced in both business logic and database layer. Concurrent edits correctly trigger 409 Conflict using optimistic locking. Audit logs are transactionally committed with the status update.
- Acceptable: State machine correctly blocks illegal transitions under normal conditions, but lacks concurrency protection or leaves audit logs partially out-of-sync on edge cases.
- Poor: Allows invalid status jumps (e.g., directly from 'draft' to 'published'), does not track audit history, or ignores concurrent updates.
- Must-have checks:
- Verifying that 'draft' cannot transition directly to 'approved' or 'published'
- Verifying that simultaneous conflicting transitions on the same entity version return a 409 Conflict
- Verifying that every valid transition appends a corresponding record to the audit trail

### Fullstack TypeScript Architecture & API Design (25 points)

- Excellent: Shared or strictly synchronized TypeScript schemas/types between client and API (e.g., Zod). Clean separation of concerns (controller/route -> service -> repository). RESTful or RPC endpoints with standardized response envelopes and error structures.
- Acceptable: Decent separation of code. Types are defined, but some duplicate type definitions or 'any' assertions exist in route handlers or client components.
- Poor: Massive monolithic route handler or UI component with embedded SQL/queries, untyped request bodies, and lack of input validation.
- Must-have checks:
- Zod or equivalent runtime validation applied to all mutation payloads
- Clear module separation between data access, business logic, and UI rendering

### Frontend Experience & Optimistic State Management (25 points)

- Excellent: High visual polish using clean modular CSS or styled components. Optimistic state updates provide instant UI feedback; in the event of an API rejection or 409 Conflict, the UI smoothly rolls back to the prior state and displays actionable error messages.
- Acceptable: UI is functional and displays proper loading and error states, but does not implement optimistic updates or fails to revert UI accurately when the request fails.
- Poor: UI gets stuck in perpetual loading spinners, displays desynchronized state after errors, or requires full page reload to reflect updates.
- Must-have checks:
- Optimistic UI state rollback tested and operational upon server error
- Clear user feedback indicating why an action failed (e.g., stale revision)

### Testing & Operational Readiness (20 points)

- Excellent: Comprehensive automated tests covering state machine transitions, concurrent updates, API error responses, and key UI interactions. Clear setup instructions with a seeded database script.
- Acceptable: Basic happy-path unit tests for the state machine or integration tests for the API, but lacks coverage for conflict/failure scenarios.
- Poor: No automated tests provided or tests fail when running the documented test command.
- Must-have checks:
- Automated test suite executes cleanly via `npm test`
- At least one test specifically asserting conflict rejection (HTTP 409)

## Required Test Cases

- State Machine: Transitioning from 'draft' to 'in_review' succeeds and increments the version number.
- State Machine Validation: Attempting to transition from 'draft' to 'published' returns HTTP 400/422 with a descriptive error.
- Optimistic Concurrency: Two concurrent status updates sent with the same initial version result in one success (version incremented) and one HTTP 409 Conflict.
- Audit Trail Integrity: A successful transition creates an audit log entry containing the timestamp, actor, prior status, new status, and optional review comment.
- Client Error Rollback: Simulated API failure during a transition reverts the client-side board/list view to its previous state without data corruption.

## Submission Requirements

- A self-contained Git repository containing all source code (frontend, backend, tests).
- README.md with straightforward setup, database initialization/seeding, and run commands (`npm install`, `npm run dev`, `npm test`).
- Architecture notes explaining your state machine implementation, concurrency approach, and optimistic UI rollback strategy.
- Reviewer verification section in README answering: 1) How would you scale this pipeline if review actions triggered external webhooks or heavy notifications? 2) How would you migrate from optimistic locking to pessimistic locking or event sourcing if the domain required it?

## Disqualifying Issues

- Application does not build or run following the README instructions.
- Bypassing the state machine by allowing arbitrary client-defined status updates.
- No automated tests, or broken/failing test suites.
- Extensive use of TypeScript `any` or disabling type checking to bypass compiler errors.
- Hardcoded API secrets or credentials committed to the repository.

## Bonus Criteria

- Implement real-time updates (e.g., Server-Sent Events or WebSockets) so other connected reviewers see state changes immediately.
- Batch status transitions (e.g., approve multiple eligible items simultaneously with atomic transaction rollback if any item fails).
- Comprehensive end-to-end test using Playwright or Cypress covering the full review lifecycle.

## Tech Constraints

Must use TypeScript, Next.js (App Router or Pages Router), and Node.js. Persistence can use SQLite (via Prisma/Drizzle/Kysely) or PostgreSQL; in-memory solutions are acceptable only if fully concurrent and transaction-safe, though a local file-based database (e.g., SQLite) is strongly preferred.

## Submission

Push your solution to the `main` branch of this repository when ready.

You have 5 days from the assessment creation time unless a different deadline is explicitly shared. This window is intentional so you can show your best work; first to finish is not a scoring criterion.

Covering the main assessment criteria establishes the baseline. Thoughtful implementation quality, UI polish where relevant, useful additional features, tests, and clear tradeoffs can strengthen your evaluation. Prioritize the core requirements first, then add depth where it genuinely improves the solution.

Your submission will be automatically reviewed after you push candidate implementation changes.

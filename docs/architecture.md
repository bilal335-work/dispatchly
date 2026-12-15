# Dispatchly Architecture

## Data Model

Dispatchly stores all operational records in SQLite via Prisma (`prisma/schema.prisma`):

- `User` and `Company`: One-to-one owner account and company profile with an IANA `timezone` and `isDemo` flag.
- `Technician`: Field staff belonging to a company (`specialty`, `vanNumber`, `phone`, `isActive`).
- `Customer`: Property and contact records with `serviceAddress` and `accessNotes` (gate codes, lockbox notes, parking).
- `Job`: Core dispatch record scoped by `companyId` with sequential `jobNumber` (`JOB-101`), `priority` (`NORMAL` | `URGENT`), lifecycle `status`, `scheduledStartAt`, `scheduledEndAt`, `etaWindowStart`, `etaWindowEnd`, lifecycle timestamps (`enRouteAt`, `arrivedAt`, `completedAt`), and an unguessable `statusToken`.
- `JobNote`: Internal chronological notes (`DISPATCHER` or `TECHNICIAN`) attached to a job.

## Server-Enforced Lifecycle State Machine

`src/lib/dispatch/state-machine.ts` defines the five allowed job statuses and valid transitions:

- `SCHEDULED` -> `EN_ROUTE`
- `EN_ROUTE` -> `ON_SITE`, `SCHEDULED`, `NEEDS_FOLLOW_UP`
- `ON_SITE` -> `COMPLETED`, `NEEDS_FOLLOW_UP`
- `NEEDS_FOLLOW_UP` -> `SCHEDULED`, `EN_ROUTE`
- `COMPLETED` -> terminal (no further transitions allowed)

`POST /api/jobs/[id]/transition` calls `validateJobTransition` and rejects illegal transitions with HTTP `422`. Valid transitions apply `buildTransitionUpdates` in a Prisma transaction, setting `enRouteAt`, `arrivedAt`, `completedAt`, and a default 30-minute ETA window when entering `EN_ROUTE` if none was set.

## Schedule Conflict Detection

`src/lib/dispatch/conflicts.ts` implements `findTechnicianConflicts`:

- Compares candidate `[scheduledStartAt, scheduledEndAt)` against non-completed jobs assigned to the same technician (`candStart < existEnd && candEnd > existStart`).
- Touching endpoints (for example `10:00 - 11:00` and `11:00 - 12:00`) do not conflict.
- Both `POST /api/jobs` and `PATCH /api/jobs/[id]` enforce conflict checks server-side, returning HTTP `409` with the conflicting job list and overlap minutes unless `acknowledgeConflicts: true` is sent.

## Realtime Updates (SSE + Fallback)

`src/lib/realtime.ts` maintains an in-memory event bus (`globalThis.__dispatchlyRealtime`) keyed by `companyId` and `statusToken`:

- `GET /api/realtime/board` requires a valid owner session cookie and streams `dispatch` events for that company.
- `GET /api/realtime/status/[token]` verifies the `statusToken` exists and streams lightweight `status` pings for that specific job only.
- Client views (`useDispatchRealtime`) reconnect automatically on disconnect and run a 15-second visibility-aware fallback poll so multi-tab updates stay reliable.

## Scoped Customer Status Link

`src/lib/dispatch/customer-link.ts` transforms database records through `toPublicCustomerJobView`, an explicit whitelist containing only job number, title, trade, status, service address, ETA window, timestamps, company name/phone/timezone, and assigned technician name/specialty/van number. Internal notes, customer contact details, and internal IDs are omitted.

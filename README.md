<img src="docs/logo.svg" alt="Dispatchly logo" width="56" height="56" />

# Dispatchly

Dispatchly is a realtime field-service dispatch app for small plumbing, HVAC, and maintenance crews (5 to 30 technicians). Dispatchers manage today's jobs by technician, assign calls with overlap conflict warnings, track internal job notes, share a scoped ETA status link with customers, and check daily completion and overdue reports. Technicians get a mobile-friendly route page with large one-handed status buttons, and updates stream live across browsers over Server-Sent Events (SSE).

## Screenshots

### Landing page and fictional demo snapshot
![Landing page](docs/screenshots/landing-page.png)

### Dispatcher board
![Dispatcher board](docs/screenshots/dispatch-board.png)

### Technician mobile route view
![Technician mobile view](docs/screenshots/tech-mobile.png)

### Scoped customer ETA link
![Customer status link](docs/screenshots/customer-status.png)

### Daily reports view
![Reports view](docs/screenshots/reports-view.png)

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Database**: SQLite with Prisma ORM
- **Styling**: Tailwind CSS v4
- **Validation & Timezones**: Zod and Luxon
- **Icons**: Lucide React
- **Testing**: Vitest

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment file:

   ```bash
   cp .env.example .env
   ```

3. Generate the Prisma client, push the schema to SQLite, and seed the fictional demo shop:

   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Demo Login & Fictional Data

Running `npm run db:seed` creates one fictional demo company, **Alder Creek Plumbing & HVAC**, with four fictional technicians (**Marco Bellini**, **Tanya Okafor**, **Greg Halvorsen**, and **Nadia Benali**), eight fictional customers, and a full day of sample jobs stored in SQLite.

- **Owner login page**: `/login` (includes a one-click demo login button)
- **Demo owner email**: `owner@demo.dispatchly.app`
- **Demo owner password**: `demo-dispatch-login`

You can also register a separate company account at `/signup`.

## Scripts

- `npm run dev` - start Next.js development server
- `npm run build` - build production bundle
- `npm run start` - run production server
- `npm run typecheck` - run `tsc --noEmit`
- `npm test` - run Vitest unit and integration tests
- `npm run db:push` - push Prisma schema to SQLite
- `npm run db:seed` - seed fictional demo company (pass `-- --reset` to reset demo data)

## Architecture Notes

See [docs/architecture.md](docs/architecture.md) for the Prisma schema overview, server-side status state machine, schedule conflict detector, SSE event hub, and customer status token scoping.

## Honest Limits & Roadmap

- **Single-node SSE and SQLite**: Realtime updates use an in-memory pub/sub hub (`src/lib/realtime.ts`) paired with SQLite. This fits a single Node server and small shops well; multi-instance hosting would require switching Prisma to PostgreSQL and backing the event bus with Redis or Postgres `LISTEN/NOTIFY`.
- **No fake GPS tracking**: The customer link (`/status/[token]`) displays live status changes, the arrival ETA window, and the technician's van number rather than simulated map pins. Real truck coordinates would require integrating an external fleet telematics API.
- **Owner-only auth**: Authentication currently models company owner accounts (`OWNER`). Separate per-technician mobile logins and SMS notifications for customer status links are natural next steps.
- **Demo sample data**: All names, addresses, phone numbers, and job records on Alder Creek Plumbing & HVAC are fictional demo data stored in SQLite.

## License

MIT. See [LICENSE](LICENSE).

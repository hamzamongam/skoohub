# Skoohub

School management system: students, classes, attendance, exams and billing,
with one workspace per school.

Built with Next.js 16 (App Router, Cache Components), oRPC, Better Auth,
Prisma 7 on Postgres, TanStack Query, Tailwind CSS 4 and shadcn/ui (Base UI).

## Run locally

```bash
bun install
cp .env.example .env.local   # then fill it in
# Set BETTER_AUTH_SECRET: openssl rand -base64 32
bun run db:setup             # start Postgres in Docker (localhost:5437), apply migrations, seed
bun run dev                  # http://localhost:3000
```

`DATABASE_URL` in `.env.local` must point at the Docker database:
`postgresql://postgres:postgres@localhost:5437/skoohub` (as in `.env.example`).
Stop it with `bun run db:down`; data is kept in a Docker volume.
`bun run db:reset` deletes the volume and starts from empty migrations.

Changing the schema: edit `prisma/schema.prisma`, then `bun run db:migrate`
to create a migration. Commit the migration; CI fails if the schema and
migrations differ.

A database built earlier with `db:push` (not migrations) makes
`migrate deploy` fail. Run `bun run db:adopt` against it once: it pushes the
schema (stopping rather than dropping data) and marks every migration as
applied, so `migrate deploy` works from then on.

### Docker

- `bun run docker:up` builds the production image, applies migrations and serves
  it on http://localhost:3000 with the Compose database (`.env.local` is loaded
  if present).
- Production: `docker build -t skoohub .` builds the app image; run it with the
  env vars from `.env.example`. Before each release, run the `migrate` target
  (`docker build --target migrate -t skoohub-migrate .`) with `DATABASE_URL`.
- `SHOW_COMING_SOON` is fixed at build time: `--build-arg SHOW_COMING_SOON=true`.
- Production needs `RESEND_API_KEY`. Without it, emails fail rather than
  printing their sign-in links to the log. Compose sets `EMAIL_LOG_ONLY=true`
  for local trials only; never set it in a real deployment.

### CI

`.github/workflows/ci.yml` runs on every pull request and push to `main`: it
applies migrations to an empty Postgres, checks they match the schema, then
type-checks, lints, tests, builds, and builds the Docker image.

Environment variables are validated at startup by `src/config/env.ts`; a
missing or malformed value stops the server with a clear message.

## Scripts

| Script | What it does |
| --- | --- |
| `dev` / `build` / `start` | Next.js dev server, production build, production server (each runs `prisma generate` first where needed) |
| `test` / `test:watch` | Vitest |
| `lint` / `format` / `check` | Biome |
| `db:generate` | Generate the Prisma client into `src/generated/prisma` |
| `db:up` / `db:down` / `db:logs` | Start, stop, or tail the local Postgres container (docker-compose.yml) |
| `db:setup` | `db:up`, then apply migrations and seed |
| `db:reset` | Delete the local database volume, recreate it and apply migrations |
| `db:deploy` | Apply pending migrations (`prisma migrate deploy`) |
| `db:adopt` | Move a database built with `db:push` onto migrations (once) |
| `db:push` / `db:migrate` / `db:studio` / `db:seed` | Prisma schema and data tools |
| `docker:up` / `docker:down` | Run the production image locally with its database |

## Project structure

```
src/
  app/                 Routes only: pages, layouts, error pages, API route handlers
    (auth)/            login, register, forgot-password (signed-in users are redirected)
    auth/              Email-link pages: verify-email, invite/accept
    dashboard/         Signed-in area (layout checks the session)
    api/rpc/[...rest]  oRPC endpoint used by the app
    api/auth/[...all]  Better Auth
    api/v1/[...rest]   Same procedures as REST (OpenAPI), spec at /api/v1/spec.json
  features/<name>/     One folder per business feature (see below)
  features/router.ts   Root oRPC router: every feature's router
  components/          Shared UI: ui/ (shadcn), base/ (form controls, tables), layouts/, common/
  config/              env.ts, app.ts, roles.ts, nav-config.ts
  server/              Server infrastructure: auth, orpc, rate-limit, logger, mail, r2, errors
  hooks/ lib/          Shared client hooks and helpers
  integrations/        TanStack Query client, provider and server <Prefetch>
  db.ts                Prisma client (server only)
  proxy.ts             Sends requests without a session cookie to /login
  instrumentation.ts   Validates env at boot, logs unhandled server errors
```

Shared code (`components`, `config`, `server`, `lib`, `hooks`) never imports
from `features`. Where a shared component needs feature UI (the dashboard
shell's sidebar menu and user menu), the app layout passes it in as a slot.

### Feature layout

```
features/student/
  domain/
    student.schema.ts     Zod schemas and types shared by client and server
    student.contract.ts   oRPC contract (inputs/outputs)
    student.repo.ts       Prisma queries (the only layer that touches the database)
    student.service.ts    Business rules; gets its repo through the constructor
    student.module.ts     Wires repo + service with the real Prisma client
    student.router.ts     oRPC procedures: middleware (auth, role, school) + service calls
    *.test.ts             Unit tests with fake repos
  ui/
    views/                Page-level components rendered by src/app pages
    components/ widgets/  Feature UI pieces, modals
    hooks/                Data hooks (TanStack Query + oRPC)
```

### Conventions

- Pages in `src/app` stay thin: metadata, `<Suspense>`, `RoleGuard`, then a feature view.
- Anything that reads request data (session, `params`, `searchParams`,
  `useSearchParams`, `usePathname` on dynamic routes) renders inside `<Suspense>`.
- Server-only modules start with `import "server-only"`.
- Every school-scoped query filters by the caller's `schoolId`; a record from
  another school is reported as "not found".

### Authentication

Better Auth with email + password and required email verification.
Every flow goes through the oRPC `auth` procedures, which validate input;
Better Auth's own HTTP routes that change accounts (sign-up, update-user,
…) and its admin routes are turned off in `src/server/auth/index.ts`.
`src/proxy.ts` only checks that a session cookie exists; the real checks are
`requireSession()` / `requireDashboardSession()` in pages and
`requiredAuthMiddleware` in the API. The dashboard layout sends accounts that
aren't ready to the next step: no school yet → `/link-school`, school admin
with onboarding pending → `/onboarding`.

### Roles

`user` (verified, no school yet), `student`, `teacher`, `schoolAdmin`,
`superAdmin`; groups such as `STAFF_ROLES` and `SCHOOL_ADMIN_ROLES` live in
`src/config/roles.ts`.

- API: `requireRole(...)` and `requireSchool` middleware in each feature router.
- Pages: `<RoleGuard roles={...}>` (server) shows "Access denied" to other roles.
- UI: `<RoleGate>` / `useHasRole()` hide buttons; the sidebar is filtered in `nav-config.ts`.

Hiding something in the UI is cosmetic; the API check is what protects data.

### Super admins (platform management)

A super admin runs the platform, not a school. Their dashboard shows
platform totals, and the sidebar has **Schools** (`/dashboard/schools`: list,
details, edit, a school's users) and **Users** (`/dashboard/users`: every
account; change role, ban, lift ban, sign out everywhere).

- API: `school.list/stats/getDetail/update` and the `user` router, behind
  `requireRole(...PLATFORM_ROLES)`. These are the only cross-school queries.
- Rules (`features/user/domain/user.policy.ts`, used by the API and the UI):
  nobody changes their own account here; school roles need a school; super
  admins can't be banned. Role changes and bans go through Better Auth's admin
  API and sign the user out.
- There's no sign-up for super admins. Promote an existing account:
  `bun run user:role you@example.com superAdmin`.

### Rate limiting

Database-backed (`rate_limit` table), shared by Better Auth's endpoints and
the oRPC auth procedures (login, sign-up, password reset, ...). On by default
in production; set `RATE_LIMIT=on|off` to override. Behind a proxy, set
`IP_ADDRESS_HEADERS` or `TRUSTED_PROXIES` so the real client IP is used
(see `.env.example`).

### Errors and logs

Services throw `AppError` subclasses from `src/server/errors.ts`; the global
oRPC interceptor maps them to API errors and logs anything unexpected with a
request id (echoed in the `x-request-id` response header). Server render
errors are logged from `instrumentation.ts`. Logs are JSON (pino).

## Verify

```bash
bunx tsc --noEmit
bun run test
bun run build
```

# El Aleph — Cottage Rental Calendar Management

A full-stack web application for managing "El Aleph" B&B cottage rental bookings, including availability calendar, booking lifecycle management, and guest registration.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at /api)
- `pnpm --filter @workspace/el-aleph run dev` — run the frontend (proxied at /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (auto-provisioned)
- Required env: `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` — Clerk auth (auto-provisioned)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Wouter routing, TanStack Query, shadcn/ui, Tailwind v4
- API: Express 5 with Clerk auth middleware
- DB: PostgreSQL + Drizzle ORM
- Auth: Clerk (Replit-managed, email/password + social)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/` — Drizzle schema: users.ts, rooms.ts, bookings.ts, minStayRules.ts, relations.ts
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/el-aleph/src/` — React frontend
- `lib/api-client-react/src/generated/` — generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — generated Zod schemas (do not edit)

## Architecture decisions

- **Clerk for auth**: Replit-managed Clerk with cookie-based browser auth. No Bearer tokens in browser — auth is session-cookie based.
- **Contract-first**: OpenAPI spec written first, then codegen produces hooks + Zod schemas. All frontend API calls use generated hooks.
- **Role system**: User roles (admin/guest) stored in `users` table, not in Clerk metadata. `isAdmin()` helper queries DB on each request.
- **Availability as derived state**: `/availability` endpoint computes availability per day per room from bookings — no separate availability table.
- **UTC-3 display**: All dates displayed in Argentina time (UTC-3).

## Product

- **Public**: View availability calendar (4 months on desktop, 1 month tablet, weekly mobile)
- **Guest**: Register (two-step: email verification → profile completion), request bookings, view own bookings and profile
- **Admin**: Full booking management (approve/reject/modify), user directory, payment status tracking, min-stay rules configuration, manual booking creation

## Rooms
- Room 1: Two single beds, capacity 2
- Room 2: One double bed, capacity 2

## Booking Lifecycle
Available → Requested (guest submits) → Booked (admin approves) or back to Available (admin rejects)

## Brand Colors
- Primary (deep brown): #663D22
- Accent (warm gold): #C8852A
- Background (warm white): #F9F7F4

## Supported Languages
English, Spanish, Portuguese, French, Italian, Swedish

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any OpenAPI spec change, always run `pnpm --filter @workspace/api-spec run codegen` before building
- Clerk 400 errors in browser console during dev are expected (dev key rate limits) — they don't break auth
- `publishableKeyFromHost` from `@clerk/react/internal` must be used in ClerkProvider (not the raw env var)
- Drizzle `db.query.*` uses the relations defined in `lib/db/src/schema/relations.ts`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `clerk-auth` skill for auth configuration details

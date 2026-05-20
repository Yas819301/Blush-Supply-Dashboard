# Blush Supply

Dashboard de gestión de proveedores de moda para boutiques y tiendas de accesorios.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/blush-supply run dev` — run the frontend (port 25559)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, Recharts, react-hook-form, wouter
- API: Express 5 + express-session + connect-pg-simple
- DB: PostgreSQL + Drizzle ORM
- Auth: Local email/password with bcryptjs + PostgreSQL sessions
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth)
- `lib/db/src/schema/index.ts` — Database schema (users, suppliers, orders, inventory)
- `artifacts/api-server/src/routes/` — Route handlers (auth, users, suppliers, orders, inventory, dashboard, reports)
- `artifacts/api-server/src/middlewares/auth.ts` — requireAuth middleware
- `artifacts/blush-supply/src/` — React frontend

## Architecture decisions

- Local auth: bcryptjs password hashing + express-session with PostgreSQL session store
- No email verification by design (per user request)
- User roles: admin, supervisor, employee — admin-only: user management page
- All amounts stored as numeric strings in DB, converted to float in API responses
- Session cookie: httpOnly, sameSite lax in dev / none in production

## Product

- Login & registration with email/password (no external auth)
- Dashboard with KPI cards and 4 chart types (line, pie, bar, area)
- Supplier management: full CRUD with status tracking
- Order management: full CRUD with status pipeline (pending → confirmed → shipped → delivered)
- Inventory tracking: SKU-based, low stock alerts, per-category view
- Reports: filterable by date range, supplier, category, status
- User management: admin-only, role assignment

## User preferences

- Design: minimal, elegant, feminine — nude pink, cream white, beige, light gray
- Language: Spanish (UI and data)
- No external integrations or third-party APIs

## Gotchas

- Session table (`"session"`) must exist in PostgreSQL — created manually during setup
- connect-pg-simple needs the session table pre-created (createTableIfMissing removed from config)
- All DB schema pushes go through `pnpm --filter @workspace/db run push`

## Default credentials (seed data)

- Admin: admin@blushsupply.com / admin123
- Supervisor: sofia@blushsupply.com / sofia123
- Employee: lucia@blushsupply.com / lucia123

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

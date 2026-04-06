# Backend Tests

Backend test suite for ticket workflow logic and ticket API behavior.

## Scope

- `ticket.service.test.ts` - unit tests for `TicketService` state transitions
- `ticket.api.test.ts` - integration tests for ticket CRUD over HTTP
- `ticket.isolation.test.ts` - multi-tenant isolation tests over HTTP
- `setup.ts` - test DB bootstrap, migrations, reseed
- `env.ts` - sets `NODE_ENV=test` before app initialization

## Run

From repository root:

```bash
docker compose up -d
cd backend
npm test -- --runInBand
```

Watch mode:

```bash
cd backend
npm run test:watch
```

Install dependencies if needed:

```bash
npm run install:all
```

## Requirements

The suite requires PostgreSQL.

- Docker Compose DB must be running
- PostgreSQL must be reachable on `localhost:5432`
- DB credentials must match `.env` or config fallbacks
- backend dependencies must be installed

Default values from `backend/src/config.ts`:

- host: `localhost`
- port: `5432`
- user: `postgres`
- password: `postgres`
- development DB: `mini_ticket_system`

Tests use a separate database: `mini_ticket_system_test`.

## Test DB lifecycle

Jest loads `env.ts` first, so `NODE_ENV=test` is set before DB initialization.

Then `setup.ts`:

1. connects to PostgreSQL system DB `postgres`
2. creates `${DATABASE_NAME}_test` if missing
3. runs migrations on the test DB
4. truncates tables before each test
5. reruns seeds before each test
6. closes the DB connection after the suite

Effects:

- no writes to the development DB
- deterministic seed state for each test
- no manual test DB creation required

## HTTP integration model

Integration tests import `backend/src/app.ts` directly and use `supertest`.

They execute real middleware, routes, controllers, services, and DB queries without opening an HTTP port.

`backend/src/index.ts` is only the runtime entrypoint that calls `app.listen(...)`.

## Seed users

Integration tests authenticate through the real auth endpoint and use seeded users:

- `alice@acme.com` / `password123`
- `bob@acme.com` / `password123`
- `charlie@globex.com` / `password123`
- `diana@globex.com` / `password123`

These accounts are used to verify tenant isolation between `Acme Corp` and `Globex Inc`.

## Troubleshooting

Common failure causes:

- PostgreSQL container is not running
- port `5432` is unavailable
- `.env` does not match the active Postgres instance
- seed or migration changes invalidated test assertions

Quick check:

```bash
docker compose ps
cd backend
npm test -- --runInBand
```
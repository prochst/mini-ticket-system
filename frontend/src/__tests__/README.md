# Frontend Tests

Frontend test suite for auth state, API client behavior, route guarding, and key UI flows.

## Scope

- `AuthContext.test.tsx` - auth bootstrap, login, logout, token persistence
- `apiClient.test.ts` - auth header injection, token refresh, failed refresh handling
- `App.test.tsx` - `ProtectedRoute` behavior for authenticated and unauthenticated users
- `LoginPage.test.tsx` - login submit flow and inline error rendering
- `TicketsPage.test.tsx` - empty state and API error rendering
- `../test/setup.ts` - Testing Library and localStorage cleanup after each test

## Run

From repository root:

```bash
cd frontend
npm test
```

Watch mode:

```bash
cd frontend
npm run test:watch
```

Install dependencies if needed:

```bash
npm run install:all
```

## Requirements

The suite requires Node.js and installed frontend dependencies.

- frontend dependencies must be installed
- the current environment must support Node 18+

The suite does not require:

- a running backend server
- a running database
- Docker Compose

## Test model

Tests run with `Vitest` in `jsdom`.

Configuration is defined in:

- `frontend/package.json` - test scripts
- `frontend/vite.config.ts` - Vitest environment and setup file
- `frontend/tsconfig.json` - test-related TypeScript types
- `frontend/src/test/setup.ts` - common cleanup hooks

## Mocking strategy

This suite is not an end-to-end frontend-to-backend connectivity check.

Current tests isolate frontend behavior by mocking:

- `apiClient` inside auth context tests
- `axios` inside API client tests
- `useAuth` inside route and page tests
- `ticketApi` inside tickets page tests

This keeps the suite fast and deterministic.

## What is verified

Current coverage focuses on client behavior:

- restoring auth state from `/auth/me`
- storing and clearing access and refresh tokens
- attaching `Authorization` headers to outgoing requests
- refreshing an expired access token after `401`
- clearing auth state when refresh fails
- redirecting unauthenticated users away from protected routes
- showing login errors in the UI
- rendering ticket empty and error states

## What is not verified

This suite does not verify:

- that the backend is running
- that the API is reachable over the network
- that backend responses match the real runtime contract end to end

Those checks belong to backend integration tests or a dedicated E2E/smoke suite.

## Troubleshooting

Common failure causes:

- missing frontend dependencies
- broken test mocks after refactoring imports
- component behavior changed but test expectations were not updated
- Node version is lower than the supported test runtime

Quick check:

```bash
cd frontend
npm test
```
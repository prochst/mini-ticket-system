# Mini Ticket System — Developer Assignment

Welcome! In this assignment you will build a **ticket management system** on top of a pre-configured monorepo. The application simulates a multi-tenant SaaS platform where users within the same organization can create, assign, and track support tickets.

**Expected time:** 3–4 hours. Focus on quality over quantity — clean architecture, proper multi-tenant isolation, and solid TypeScript are more important than extra features.

---

## Getting Started

```bash
# 1. Clone and install
git clone <your-fork-url>
cd mini-ticket-system
cp .env.example .env

# 2. Start database
docker compose up -d

# 3. Install dependencies
npm run install:all

# 4. Run migrations and seed data
cd backend && npm run migrate && npm run seed && cd ..

# 5. Start development servers
npm run dev
# Backend: http://localhost:3001
# Frontend: http://localhost:5173
```

---

## Login Credentials

The seed data creates two organizations, each with two users:

| Email               | Password      | Organization |
| ------------------- | ------------- | ------------ |
| alice@acme.com      | password123   | Acme Corp    |
| bob@acme.com        | password123   | Acme Corp    |
| charlie@globex.com  | password123   | Globex Inc   |
| diana@globex.com    | password123   | Globex Inc   |

Use these accounts to verify multi-tenant isolation — a user from Acme Corp must never see Globex Inc tickets and vice versa.

---

## What's Already Built

You don't need to start from scratch. The following is already implemented and working:

**Backend:**
- Express server with CORS and centralized error handling
- PostgreSQL database with Knex migrations and Objection.js ORM
- JWT authentication — login, refresh, and me endpoints
- Zod validation middleware
- `BaseRepository` with built-in multi-tenant filtering by `organizationId`
- `BaseModel` with a `$beforeUpdate` hook that automatically sets `updated_at`

**Frontend:**
- React 18 + Vite + TypeScript setup
- `AuthContext` with login, logout, and automatic token refresh
- Protected routes — unauthenticated users are redirected to login
- API client (`apiClient`) with Axios interceptors for token management
- Tailwind CSS styling
- Login page and basic layout with navigation

---

## Your Task

Implement a complete ticket management system — both backend API and frontend UI.

### Backend Requirements

#### 1. Database Migration

Create a migration for the `tickets` table with the following schema:

| Column          | Type         | Constraints                                                                |
| --------------- | ------------ | -------------------------------------------------------------------------- |
| id              | uuid         | PK, default `gen_random_uuid()`                                           |
| title           | varchar(255) | NOT NULL                                                                   |
| description     | text         | nullable                                                                   |
| status          | varchar(20)  | NOT NULL, default `'open'`. Values: `open`, `in_progress`, `resolved`, `closed` |
| priority        | varchar(20)  | NOT NULL, default `'medium'`. Values: `low`, `medium`, `high`, `critical`  |
| organization_id | uuid         | FK → organizations, NOT NULL                                               |
| created_by_id   | uuid         | FK → users, NOT NULL                                                       |
| assigned_to_id  | uuid         | FK → users, nullable. Must belong to the same organization                 |
| created_at      | timestamp    | default `now()`                                                            |
| updated_at      | timestamp    | default `now()`                                                            |

#### 2. Layered Architecture

Follow the existing pattern in the codebase:

```
Model → Repository → Service → Controller → Routes
```

- **Model** — Objection.js model with relations (creator, assignee)
- **Repository** — Data access, extends `BaseRepository`, all queries scoped by `organizationId`
- **Service** — Business logic, state machine enforcement, authorization checks
- **Controller** — Request handling, calls service methods, returns responses
- **Routes** — Express routes, applies auth middleware and Zod validation

#### 3. Multi-Tenant Isolation

**All database queries MUST filter by `organizationId`.** A user must never be able to read, update, or delete a ticket belonging to another organization.

#### 4. Zod Validation

Use Zod schemas for all request input validation (body, params, query).

### API Endpoints

| Method | Endpoint                  | Description                                      |
| ------ | ------------------------- | ------------------------------------------------ |
| GET    | `/api/tickets`            | List tickets (filter by status, priority)        |
| GET    | `/api/tickets/:id`        | Get ticket detail                                |
| POST   | `/api/tickets`            | Create a new ticket                              |
| PATCH  | `/api/tickets/:id`        | Update ticket (title, description, priority, assignedToId) |
| PATCH  | `/api/tickets/:id/status` | Change ticket status (state machine)             |
| DELETE | `/api/tickets/:id`        | Delete ticket (only the creator can delete)      |

### Response Format

All endpoints must use this consistent response format:

```json
// Success
{ "success": true, "data": { ... }, "message": "..." }

// Error
{ "success": false, "error": "ERROR_CODE", "message": "..." }
```

### Error Codes

| Code                        | Meaning                                                        |
| --------------------------- | -------------------------------------------------------------- |
| `TICKET_NOT_FOUND`          | Ticket does not exist or belongs to another organization       |
| `INVALID_STATUS_TRANSITION` | State machine violation (see below)                            |
| `VALIDATION_ERROR`          | Zod validation failure                                         |
| `FORBIDDEN`                 | User not authorized (e.g., deleting someone else's ticket)     |
| `INVALID_ASSIGNEE`          | Assigned user does not belong to the same organization         |

### Frontend Requirements

1. **Ticket list page** — Display all tickets for the user's organization with filtering by status and priority
2. **Ticket detail view** — Show full ticket information with status change controls
3. **New ticket form** — Create tickets using React Hook Form + Zod validation
4. **Responsive design** — The UI should be usable on both desktop and mobile

### Tests

Write at least **2–3 meaningful tests**. Good candidates include:
- Service unit tests for state machine transitions
- API integration tests for CRUD operations
- Multi-tenant isolation tests (verifying cross-org access is denied)

---

## Ticket State Machine

Tickets follow a strict state machine. Only these transitions are valid:

```
open ──→ in_progress ──→ resolved ──→ closed
              ↑               │
              └───────────────┘ (reopen)
```

| From          | To            | Description                    |
| ------------- | ------------- | ------------------------------ |
| open          | in_progress   | Start working on the ticket    |
| in_progress   | resolved      | Mark the ticket as fixed       |
| resolved      | closed        | Confirm the fix, close ticket  |
| resolved      | in_progress   | Reopen — the fix was insufficient |

There is intentionally **no shortcut** from `open` → `closed` or any other unlisted transition.

Enforcement must happen **server-side**. If a client attempts an invalid transition, respond with:

```json
{ "success": false, "error": "INVALID_STATUS_TRANSITION", "message": "Cannot transition from 'open' to 'closed'" }
```

---

## Objection.js Quick Reference

If you haven't used Objection.js before, here's a quick cheat sheet. The existing `BaseModel` already extends `objection.Model` with common configuration.

### Model Definition

```typescript
import { BaseModel } from './BaseModel';
import { RelationMappings } from 'objection';

export class Ticket extends BaseModel {
  static tableName = 'tickets';

  title!: string;
  status!: string;
  organization_id!: string;
  // ... other fields

  static get relationMappings(): RelationMappings {
    return {
      creator: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: User,
        join: { from: 'tickets.created_by_id', to: 'users.id' },
      },
    };
  }
}
```

### Common Queries

```typescript
// Find all with filter
const tickets = await Ticket.query()
  .where('organization_id', orgId)
  .where('status', 'open');

// Find by ID
const ticket = await Ticket.query().findById(id);

// Insert
const ticket = await Ticket.query().insert({ title, status: 'open', ... });

// Update
const updated = await Ticket.query().patchAndFetchById(id, { status: 'resolved' });

// Delete
const count = await Ticket.query().delete().where('id', id);

// With relations (eager loading)
const ticket = await Ticket.query()
  .findById(id)
  .withGraphFetched('[creator, assignee]');
```

### Docs

Full Objection.js documentation: [https://vincit.github.io/objection.js/](https://vincit.github.io/objection.js/)

---

## Evaluation Criteria

| Area                      | What we look for                                                            |
| ------------------------- | --------------------------------------------------------------------------- |
| **Architecture**          | Clean layering (Controller → Service → Repository), separation of concerns |
| **Multi-tenant security** | `organizationId` filtering in ALL queries, no data leakage between orgs    |
| **TypeScript**            | No `any` types, proper typing, Zod schemas for validation                  |
| **Frontend**              | Functional UI, forms with validation, error handling, responsive layout    |
| **Tests**                 | Meaningful tests covering key business logic                               |
| **Git workflow**          | Clean commits with descriptive messages, well-structured PR                |

---

## Time & Submission

- **Expected time:** 3–4 hours. Focus on the specified requirements — we value a clean, well-structured implementation over extra features.
- Fork this repository, implement the requirements, and **open a Pull Request**.
- Include a brief description of your approach and any architectural decisions in the PR description.

Good luck!

# Stubby: Event Ticket Booking System

Full-stack TDD kata: a REST API (Node, TypeScript, Express, SQLite) and a React + Tailwind single-page app.
Users register, browse and search upcoming events, book a chosen number of tickets and cancel before the event starts. Admins manage events and seats.

## Tech
| Layer | Choice |
|---|---|
| API | Node.js, TypeScript, Express |
| Database | SQLite file (`better-sqlite3`), with real transactions |
| Auth | JWT (8h) + bcrypt |
| Tests | Jest + Supertest (API), Vitest (frontend utils) |
| UI | React 18 (Vite), Tailwind CSS, React Router |

Architecture: `routes → services (business rules) → repositories (SQL)`. The app is wired in `src/app.ts` with an injectable clock, so time-based rules are testable.

## Run locally
Requires Node 18+.

```bash
# Backend
cd backend
cp .env.example .env        # set JWT_SECRET
npm install
npm run seed                # creates admin + sample events
npm run dev                 # http://localhost:4000

# Frontend (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :4000)
```

Admin login (from `.env`): `admin@example.com` / `Admin@123`. Change these.
Public registration always creates normal users.

## API
| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public |
| GET | `/api/events`, `/api/events/search`, `/api/events/:id` | user |
| POST/PUT/DELETE | `/api/events`, `/api/events/:id` | admin |
| POST | `/api/events/:id/add-seats` `{seats}` | admin |
| POST | `/api/events/:id/book` `{tickets}` | user |
| GET | `/api/bookings/me` | user |
| POST | `/api/bookings/:id/cancel` | owner |

Search query params: `name, venue, category, from, to, minPrice, maxPrice` (past events are hidden unless `includePast=true`).
Errors: `400` validation, `401` auth, `403` forbidden, `404` missing, `409` rule conflict (duplicate code, not enough seats, event started, already cancelled).

## Business rules (all covered by tests)
Unique event code · tickets must be a whole number ≥ 1 and ≤ seats available · no booking once the event has started · total = price at booking time × tickets · only the owner can cancel, only before the start, never twice · booking and cancelling change seats and booking inside one transaction, so a rejected request never changes seats.

Deleting an event also deletes its bookings (`ON DELETE CASCADE`).

## Tests
```bash
cd backend && npm run test:coverage
cd frontend && npm test
```
Paste your real output below before submitting.

```
<test report here>
```

## Screenshots
<add screenshots here>

## My AI Usage
<Write this yourself, honestly: which tools you used, how, and your reflection on how AI changed your workflow.>

## Deployment
Frontend: Vercel/Netlify (set `VITE_API_URL`). Backend: Render/Railway with a persistent disk for the SQLite file, or swap in PostgreSQL.

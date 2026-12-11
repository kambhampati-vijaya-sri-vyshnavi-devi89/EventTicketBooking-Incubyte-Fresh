<div align="center">

# 🎟️ Stubby: Event Ticket Booking System

**Find an event. Pick your tickets. You're in.**

![Node](https://img.shields.io/badge/Node.js-18+-339933?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-database-003B57?logo=sqlite&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)

![Backend tests](https://img.shields.io/badge/backend_tests-78_passed-brightgreen?logo=jest&logoColor=white)
![Frontend tests](https://img.shields.io/badge/frontend_tests-10_passed-brightgreen?logo=vitest&logoColor=white)
![Coverage](https://img.shields.io/badge/line_coverage-98.55%25-brightgreen)

</div>

---

## 📖 Project overview
A full-stack event ticket booking application built for the **Incubyte TDD kata**. Users register, browse and search upcoming events, book a chosen number of tickets, and cancel before the event starts. Admins add, edit and delete events and add seats.

## ✨ Features
| | Feature |
|---|---|
| 🔐 | Register and log in with **JWT** authentication; passwords hashed with **bcrypt** |
| 🛡️ | Role-based access: admin-only routes for managing events and seats |
| 🔎 | Upcoming events with search by name, venue, category, date range and price range |
| 🎫 | Book a chosen number of tickets; **Book** is disabled when an event is sold out or has started |
| 📋 | **My Bookings** page with a Cancel button for bookings that can still be cancelled |
| 🧑‍💼 | Admin UI to add, update and delete events and to add seats |
| 🔁 | Booking and cancellation run in **database transactions**, so a rejected request never changes seats |

### ✅ Business rules enforced and tested
- 🔑 Unique event code, on both create and update
- 🔢 Ticket count must be a whole number of at least 1 and no more than the seats available
- ⏰ No booking of events that have already started
- 💰 Total price = ticket price at booking time × number of tickets
- 🙋 Only the booking owner can cancel, only before the event starts, and never twice
- 💺 Seats are returned to the event on cancellation

## 🧰 Technologies used
| Layer | Technology |
|---|---|
| ⚙️ Backend | Node.js, TypeScript, Express |
| 🗄️ Database | SQLite (file-based, via better-sqlite3) |
| 🔐 Auth | JSON Web Tokens, bcryptjs |
| 🎨 Frontend | React 18, Vite, Tailwind CSS, React Router, HTML5, CSS3 |
| 🧪 Testing | Jest and Supertest (backend), Vitest (frontend) |

**Architecture:** `routes → services (business rules) → repositories (SQL)`, wired in `backend/src/app.ts` with an injectable clock so time-based rules are testable.

## 🗄️ Database setup
SQLite is a real on-disk database (not in-memory), so no installation is needed.
- 📁 The file is created automatically at the path in `DB_PATH` (default `./data/events.db`).
- 🏗️ Tables `users`, `events` and `bookings` are created on startup by `backend/src/db.ts`.
- 🌱 `npm run seed` creates an admin user and sample events (safe to run repeatedly).
- 🗑️ Deleting an event also deletes its bookings (`ON DELETE CASCADE`).

## 🚀 Getting started

### ⚙️ Backend
Requires Node.js 18+.
```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
# edit .env and set JWT_SECRET to a long random string
npm install
npm run seed
npm run dev                 # API on http://localhost:4000
```
> 🔑 Seeded admin (configurable in `.env`): `admin@example.com` / `Admin@123`

### 🎨 Frontend
```bash
cd frontend
npm install
npm run dev                 # App on http://localhost:5173 (proxies /api to :4000)
```
For a deployed API, set `VITE_API_URL` (see `frontend/.env.example`).

## 🔌 API summary
| Method | Path | Access |
|---|---|---|
| `POST` | `/api/auth/register`, `/api/auth/login` | 🌍 public |
| `GET` | `/api/events`, `/api/events/search`, `/api/events/:id` | 👤 user |
| `POST` `PUT` `DELETE` | `/api/events`, `/api/events/:id` | 🛡️ admin |
| `POST` | `/api/events/:id/add-seats` | 🛡️ admin |
| `POST` | `/api/events/:id/book` | 👤 user |
| `GET` | `/api/bookings/me`, `/api/bookings/:id` | 👤 owner |
| `POST` | `/api/bookings/:id/cancel` | 🙋 booking owner |

Search params: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`.
Status codes: `400` validation · `401` not logged in · `403` forbidden · `404` not found · `409` rule conflict (duplicate code, not enough seats, event started, already cancelled).

## 📸 Screenshots

<table>
  <tr>
    <td align="center"><b>🔐 Login</b><br><img src="screenshots/login.png" width="420"></td>
    <td align="center"><b>📝 Create account</b><br><img src="screenshots/create_account.png" width="420"></td>
  </tr>
  <tr>
    <td align="center"><b>🎟️ Events dashboard</b><br><img src="screenshots/events_dashboard.png" width="420"></td>
    <td align="center"><b>🔎 Search and filtering</b><br><img src="screenshots/event_filtering.png" width="420"></td>
  </tr>
  <tr>
    <td align="center"><b>📋 My bookings</b><br><img src="screenshots/my_bookings.png" width="420"></td>
    <td align="center"><b>🛠️ Manage events (admin)</b><br><img src="screenshots/manage_events.png" width="420"></td>
  </tr>
  <tr>
    <td align="center"><b>➕ Add event</b><br><img src="screenshots/Add_event.png" width="420"></td>
    <td align="center"><b>✏️ Edit event</b><br><img src="screenshots/Edit_event.png" width="420"></td>
  </tr>
  <tr>
    <td align="center"><b>💺 Add seats</b><br><img src="screenshots/add_seats.png" width="420"></td>
    <td></td>
  </tr>
</table>

## 🧪 Test report

| Suite | Tests | Result | Coverage |
|---|---|---|---|
| ⚙️ Backend (Jest + Supertest) | 78 | ✅ 78 passed | 98.3% statements · 93.13% branches · 97.53% functions · 98.55% lines |
| 🎨 Frontend (Vitest) | 10 | ✅ 10 passed | utility functions |

<details open>
<summary><b>⚙️ Backend output: <code>npm run test:coverage</code></b></summary>

```
> event-booking-backend@1.0.0 test:coverage
> jest --runInBand --coverage

PASS tests/events.test.ts (14.934 s)
PASS tests/bookings.test.ts (9.834 s)
PASS tests/auth.test.ts
-----------------------|---------|----------|---------|---------|-------------------
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-----------------------|---------|----------|---------|---------|-------------------
All files              |    98.3 |    93.13 |   97.53 |   98.55 |                   
 src                   |   97.59 |     90.9 |   86.66 |     100 |                   
  app.ts               |   93.75 |    66.66 |      50 |     100 | 24                
  db.ts                |     100 |      100 |     100 |     100 |                   
  errors.ts            |     100 |      100 |     100 |     100 |                   
  validation.ts        |     100 |    94.73 |     100 |     100 | 20                
 src/middleware        |    90.9 |      100 |     100 |    87.5 |                   
  auth.ts              |     100 |      100 |     100 |     100 |                   
  errorHandler.ts      |      75 |      100 |     100 |   66.66 | 7-8               
 src/repositories      |     100 |    84.61 |     100 |     100 |                   
  bookingRepository.ts |     100 |      100 |     100 |     100 |                   
  eventRepository.ts   |     100 |    91.66 |     100 |     100 | 57                
  userRepository.ts    |     100 |        0 |     100 |     100 | 8                 
 src/routes            |   98.55 |      100 |     100 |   97.95 |                   
  authRoutes.ts        |     100 |      100 |     100 |     100 |                   
  bookingRoutes.ts     |   94.73 |      100 |     100 |   94.73 | 19                
  eventRoutes.ts       |     100 |      100 |     100 |     100 |                   
 src/services          |   99.21 |       95 |     100 |   99.05 |                   
  authService.ts       |     100 |       90 |     100 |     100 | 19,33             
  bookingService.ts    |   97.61 |     90.9 |     100 |   97.29 | 39                
  eventService.ts      |     100 |      100 |     100 |     100 |                   
-----------------------|---------|----------|---------|---------|-------------------

Test Suites: 3 passed, 3 total
Tests:       78 passed, 78 total
Snapshots:   0 total
Time:        26.857 s, estimated 34 s
Ran all test suites.
```
</details>

<details open>
<summary><b>🎨 Frontend output: <code>npm test</code></b></summary>

```
> event-booking-frontend@1.0.0 test
> vitest run

 RUN  v2.1.9 E:/EventTicketBooking-Incubyte-Fresh/frontend

 ✓ src/utils.test.ts (10 tests) 11ms

 Test Files  1 passed (1)
      Tests  10 passed (10)
   Start at  14:00:29
   Duration  2.94s (transform 107ms, setup 0ms, collect 105ms, tests 11ms, environment 1ms, prepare 281ms)
```
</details>

## 🔴🟢🔵 TDD workflow and test evidence
The initial baseline (backend, frontend and the first 75 tests) was generated with AI assistance and committed in one step, so it was **not** developed test-first. From that point I added `GET /api/bookings/:id` test-first:

| Step | What I did |
|---|---|
| 🔴 **Red** | Committed a failing test for fetching a booking as its owner |
| 🟢 **Green** | Committed the minimal service method and route to make it pass |
| 🔴🟢 **Red / Green** | Added a failing test for "another user gets 403", then the ownership check |
| 🔵 **Refactor** | Extracted the shared ownership check used by `getForUser` and `cancel`, with the full suite still green |

The sequence is visible in `git log`. This work took the backend from 75 to 78 tests.



## 🤖 My AI Usage

**🛠️ Tools used:** ChatGPT (OpenAI) and Claude (Anthropic).

**💬 How I used them:**
- I used Claude mainly for code development, implementing backend features, writing tests, debugging errors, and improving the existing code.
- I used ChatGPT to understand the assessment requirements, organize the development process, plan the implementation, and understand the project structure and architecture.
- I used ChatGPT to understand the Red-Green-Refactor approach and break the development work into smaller steps.


**🙋 What I did myself:** I reviewed the generated code, implemented the changes, ran the application and tests, verified the functionality, investigated failures, and made corrections whenever needed. I also managed the Git repository and commits and checked that the implementation met the assessment requirements.

**💭 Reflection:** AI helped me save time and work in a more organized way, especially during implementation and debugging. However, I learned that generated code needs to be reviewed and tested rather than accepted blindly. Through this process, I improved my understanding of TDD, validation, error handling, code refactoring, and writing maintainable code.



📂 The complete, unedited chat history is in the [`prompts/`](prompts/) folder.

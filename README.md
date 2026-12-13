
# VIBE

VIBE is a full-stack event ticket booking platform with a retro, brutalist theme. Users can discover and filter upcoming events, book tickets with real-time seat availability, and view or cancel upcoming bookings (as long as the event hasn't started yet), while admins can create, update, delete events, and manage seat capacity through a dedicated console backed by a Node.js/Express REST API and PostgreSQL.

## Features

- User Authentication (Register/Login)
- Admin Event Management (Create, Edit, Delete Events & Add Seats)
- Ticket booking
- Search events using filters
- My Bookings page to view and cancel upcoming bookings

> **Note:** `GET /api/events` and `GET /api/events/search` are intentionally public so visitors can browse and search upcoming events on the homepage before signing in, all booking, cancellation, and admin management routes require JWT authentication.

## Tech Stack

**Client:** React 19, Vite, Tailwind CSS v4, React Router

**Server:** Node.js, Express 5, PostgreSQL (`pg`), JWT (`jsonwebtoken`), `bcryptjs`, Zod

**Testing:** Vitest, Supertest, React Testing Library, jsdom

## Local Setup & Installation
### Prerequisites
- **Node.js** (v18 or higher) & **npm**
- **PostgreSQL** (local installation, Docker, or a hosted Postgres like Supabase)
### 1. Clone the repository
```bash
git clone https://github.com/faizaanjum7/VIBE.git
cd VIBE
```
### 2. Backend Setup
```bash
cd backend
npm install
```
Create a `backend/.env` file with your local/dev database credentials:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/tickets_dev
JWT_SECRET=replace_with_a_random_secret_at_least_16_chars

# Optional (used by db/seed-admin.js; defaults to admin@example.com / Admin123! in local dev)
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChooseAStrongPassword123
```
Apply database migrations and seed the initial admin user:
```bash
node db/migrate.js
node db/seed-admin.js
```
Start the backend server:
```bash
npm start
```
The API will run at `http://localhost:5000` (health check: `GET /api/health`).

---
### 3. Frontend Setup
Open a new terminal from the project root:
```bash
cd frontend
npm install
npm run dev
```
The React app will run at `http://localhost:5173`.  

---
## Running Tests
### Backend Tests (Unit + Integration)
1. Start a dedicated test PostgreSQL database (for example with Docker on port `5433`):
   ```bash
   docker run --name tickets-test -e POSTGRES_PASSWORD=testpw -e POSTGRES_DB=tickets_test -p 5433:5432 -d postgres:16
   ```
2. Create `backend/.env.test`:
   ```env
   DATABASE_URL=postgresql://postgres:testpw@localhost:5433/tickets_test
   JWT_SECRET=test_jwt_secret_at_least_16_characters
   BCRYPT_ROUNDS=4
   ```
3. Run the backend test suite (migrations run automatically in test setup):
   ```bash
   cd backend
   npm test
   ```
### Frontend Tests
```bash
cd frontend
npm test
```


## Test Report

All automated tests are executed with **Vitest** (`Supertest` + PostgreSQL for backend integration tests, and `React Testing Library` + `jsdom` for frontend component/page tests).

### Summary

| Suite | Command | Test Files | Tests | Status |
| --- | --- | --- | --- | --- |
| Backend (Unit + Integration) | `cd backend && npm test` | 7 | `58` | Passed |
| Frontend (Component + Page) | `cd frontend && npm test` | 4 | `25` | Passed |

### Backend Output (`cd backend && npm test`)

```text
Skipping already applied migration: 001_init.sql

 ✓ tests/integration/events.test.js (15 tests) 2936ms
   ✓ Events API (15)
     ✓ POST /api/events (5)
       ✓ rejects unauthenticated requests with 401 635ms
stdout | tests/integration/cancel.test.js
Skipping already applied migration: 001_init.sql

 ✓ tests/integration/cancel.test.js (6 tests) 1141ms
stdout | tests/integration/booking.test.js
Skipping already applied migration: 001_init.sql

 ✓ tests/integration/booking.test.js (13 tests) 2261ms
stdout | tests/integration/auth.test.js
Skipping already applied migration: 001_init.sql

 ✓ tests/integration/auth.test.js (10 tests) 1898ms
   ✓ Auth API & Middleware (10)
     ✓ POST /api/auth/register (3)
       ✓ registers a new user with role forced to user and hashed password 594ms
stdout | tests/integration/search.test.js
Skipping already applied migration: 001_init.sql

 ✓ tests/integration/search.test.js (2 tests) 501ms
 ✓ tests/unit/seed-admin.test.js (7 tests) 63ms
 ✓ tests/unit/validators.test.js (5 tests) 26ms

 Test Files  7 passed (7)
      Tests  58 passed (58)
   Start at  17:27:36
   Duration  33.26s (import 63%, tests 30%, transform 6%, worker 1%)

```

### Frontend Output (`cd frontend && npm test`)

```text

 ✓ src/test/bookings.test.jsx (4 tests) 1143ms
   ✓ MyBookings & BookingItem (Red -> Green) (4)
     ✓ BookingItem cancel button visibility (1)
       ✓ shows an enabled Cancel button only for confirmed upcoming bookings 455ms
     ✓ MyBookings page (3)
       ✓ renders the user bookings and cancels a cancellable booking 492ms
 ✓ src/test/dashboard.test.jsx (8 tests) 2541ms
   ✓ Dashboard, EventCard, SearchFilters & BookingModal (Red -> Green) (8)
     ✓ Public Dashboard access (2)
       ✓ loads and displays upcoming events even when user is not logged in 348ms
       ✓ redirects unauthenticated user to /login when clicking Book Tickets 563ms
     ✓ Search & Filters (1)
       ✓ searches events with filters and resets back to all upcoming events 994ms
     ✓ BookingModal (2)
       ✓ opens from Dashboard when authenticated, calculates total price, and submits booking 481ms
 ✓ src/test/auth.test.jsx (9 tests) 3524ms
   ✓ Frontend Auth & Navigation (Red -> Green) (9)
     ✓ Header (2)
       ✓ shows SIGN IN and REGISTER links when logged out 364ms
       ✓ shows MY BOOKINGS and ADMIN EVENTS for admin and requires confirmation to sign out 453ms
     ✓ Login page (2)
       ✓ logs in user and redirects to home 660ms
       ✓ displays API error when login fails 568ms
     ✓ Register page (2)
       ✓ registers user and redirects to home 635ms
       ✓ shows duplicate email error from server 650ms
 ✓ src/test/admin-events.test.jsx (4 tests) 4760ms
   ✓ AdminEvents, EventForm & AddSeatsForm (Red -> Green) (4)
     ✓ creates a new event via EventForm 2363ms
     ✓ updates an existing event and adds seats 1284ms
     ✓ requires confirmation before deleting an event 376ms
     ✓ clears the Add New Event form when Cancel Add is clicked 728ms

 Test Files  4 passed (4)
      Tests  25 passed (25)
   Start at  17:30:46
   Duration  56.64s (environment 71%, setup 15%, import 7%, tests 6%, transform 1%)
```

## Live Demo

- **Frontend (Vercel):** https://vibe-event-booking.vercel.app/
- **Backend API (Render):** https://vibe-4sam.onrender.com/api/health
## Screenshots

### Home Page
![Home Page](screenshots/home_page.png)

### Upcoming Events
![Upcoming Events](screenshots/events.png)

### Search & Filter Events
![Events with Filters](screenshots/events_with_filter.png)

### Register Page
![Register Page](screenshots/registration_page.png)

### Sign In Page
![Sign In Page](screenshots/sign_in_page.png)

### My Bookings Page
![My Bookings Page](screenshots/mybookings_page.png)

### Admin Events Management
![Admin Events Page](screenshots/admin_events_page.png)
## My AI Usage

### AI Tools Used
- **Claude**
- **Lovable**
- **Antigravity**

### How I Used Them
- **Claude:** Used early on to plan the overall full-stack folder structure (`routes → controllers → services → models`), understand how to structure unit and integration tests for a Node.js/PostgreSQL app, and work through TDD implementation steps.
- **Lovable:** Used to explore and design the visual identity and layout for the retro-brutalist ticket booking UI (`VIBE.`).
- **Antigravity:** I used **Antigravity** (powered by **Gemini 4 Hydrogen**) as a pair-programming assistant throughout this project while keeping full control over architecture, requirements, and Git commits
### How I Directed & Used Antigravity
- **Architecture & Scaffolding:** Defined the project folder structure and separation of concerns upfront (SQL-only models, business rules in services, thin controllers, Zod validation, and React pages/components) and used Antigravity to scaffold the foundation (`env.js`, idempotent `seed-admin.js`, `AppError`, `errorHandler`, `app.js`, `server.js`, and test setup/helpers).
- **Strict Step-by-Step TDD (`Red -> Green`):** Instructed Antigravity to write failing tests first (`Vitest` + `Supertest` on the backend against Docker `tickets_test`, and `Vitest` + `React Testing Library` on the frontend), confirm the Red failures, and only then implement code to reach Green—pausing at each phase so I could review diffs and commit cleanly.
- **Database Concurrency & Integrity:** Paired with Antigravity to implement transactional ticket booking and cancellation in PostgreSQL using `SELECT ... FOR UPDATE` row locking, preventing overbooking under concurrent requests (`Promise.all` integration test) and restoring seats atomically on cancellation.
- **UI Design from Visual References:** Provided 4 visual reference screenshots of the `VIBE. TICKETS` neo-brutalist aesthetic so Antigravity could build a public event discovery homepage (`Dashboard`), search/filters, booking modal, `MyBookings`, and `AdminEvents` console in React + Tailwind CSS.
- **Asset & UX Customization:** Supplied 5 local movie/event posters (`frontend/src/assets/`) and directed Antigravity to match them by event name with a fallback default card style.
### Where I Corrected & Steered the AI
- **Scoped Testing & Workflow Control:** Stopped Antigravity from writing unnecessary tests for `env.js` and enforced strict Red-only commits before implementation starting from the Events module.
- **UX & Form Refinements:**
  - Initially kept `Category` as a text input to match tests, then directed switching it to a shared `<select>` dropdown (`Movie`, `Concert`, `Comedy`, `Conference`, `Theatre`, `Sports`) for faster admin entry.
  - Requested explicit confirmation dialogs (`ConfirmDialog`) for destructive or state-changing actions: **Sign Out**, **Add Seats**, **Update Event**, **Delete Event**, and **Cancel Booking**.
  - Added a **Cancel Add** button in `EventForm` so admins can clear inputs and start over without refreshing the page.
- **Verification & Commits:** Reviewed test outputs, ESLint/build checks, and committed each milestone manually (with `Co-authored-by` trailers where applicable).

### Reflection on How AI Impacted My Workflow
Using AI tools accelerated boilerplate setup and helped me adopt Test-Driven Development (`Red → Green`) for the first time on a full-stack project within a tight timeline. At the same time, treating AI as an assistant rather than blindly accepting outputs was essential, I still had to verify database migrations manually, test every business rule end-to-end in the live app, catch real UX gaps (such as adding confirmation dialogs for destructive or session actions), and understand why each layer (`env.js`, transactions, and test isolation) works the way it does.

> Complete, unedited chat histories and public share links for all AI sessions used on this project are included in the [`prompts/`](./prompts) directory.
# Copilot prompt: Angular frontend

> **Historical.** This is the brief that produced the first version of `frontend/`. The app has since gained staff login, roles, optimistic locking (`version`) and new circulation rules, so the API contract below is out of date. For current behaviour see `README.md` and `.github/copilot-instructions.md`.

## How to use

1. Start the backend first, so Copilot can test against it:
   ```powershell
   docker compose up -d
   cd backend; .\mvnw.cmd spring-boot:run
   ```
   Check that http://localhost:8080/api/dashboard returns JSON.
2. Open the repo root `C:\Hackathon\LNT` in VS Code.
3. Open Copilot Chat, switch to **Agent** mode, and pick the strongest model available (e.g. Claude Sonnet/Opus or GPT-5).
4. Paste **everything below the line** as one message.
5. `.github/copilot-instructions.md` is loaded automatically in every Copilot chat, so follow-ups like "fix the members page" keep the project context.

---

# Task: build the Angular frontend for the Library Catalog, Membership and Lending System

## 1. Context: what this project is

This repo is a project submission (project #13, *Library Catalog, Membership and Lending System*, domain Library / Knowledge Services). It is graded against a written brief. The brief requires an **Angular** frontend that calls a **Spring Boot REST API**, with data persisted in **MySQL**.

The problem it solves: libraries need to track book copies, members, loans and reservations. With manual registers it's hard to know which copies are available, spot overdue loans and handle reservations fairly. Users are librarians and library assistants. Members are records only; there is no login.

**The backend, database and API tests are finished and tested (51/51 Postman requests pass). Your job is only the frontend.**

Read these files before writing code:
- `README.md`: workflow, ER diagram, business rules, delete/status rules, API summary
- `PLAN.md`: the overall plan (phases 5–7 are your part)
- `backend/src/main/java/com/lnt/library/model/*.java` and `dto/*.java`: the exact JSON shapes (the contract is also in §4 below)

## 2. What already exists. Do not modify it.

| Path | What it is |
|---|---|
| `backend/` | Spring Boot 4.2 REST API on `http://localhost:8080` (controller → service → repository) |
| `db/` | MySQL schema + seed data, loaded by `docker-compose.yml` |
| `postman/` | API test collection |
| `README.md`, `PLAN.md` | docs. You may only *add* the Frontend section described in §8. |
| `.env` | database passwords. **Never open, print or commit it.** |

If you think the API is missing something you need, **stop and tell me** instead of changing backend code. The current API covers every page below.

## 3. Hard rules (the brief grades these)

- Angular only. **No React, no JSON Server, no mock/in-memory data, no localStorage as a data store.** Every list and form talks to the real API through Angular services that use `HttpClient`.
- Use Angular **components**, the **Router**, **Reactive Forms** with required/length/format/numeric/date validation and **field-level messages**, and typed **services**.
- Style with **CSS plus Bootstrap 5**, responsive layout, Router-based navigation.
- Build **reusable components** for navigation, forms, tables, status indicators and confirmation dialogs.
- No authentication or login (out of scope per brief).
- Use whatever Angular version `@angular/cli@latest` installs, with its current conventions: standalone components, `inject()`, the built-in control flow `@if`/`@for`, and signals where natural. Don't downgrade.
- The machine is Windows with PowerShell. Run long-running commands (`npm start`) in a separate terminal so they don't block you.
- Don't `git commit`. I'll review and commit.

## 4. API contract (exact; do not invent fields)

Base path `/api` (proxied to :8080). Dates are strings in `yyyy-MM-dd` format, and IDs are numbers.

### Models

```ts
export type MemberStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
export type CopyStatus = 'AVAILABLE' | 'ISSUED' | 'MAINTENANCE' | 'LOST';
export type LoanStatus = 'ACTIVE' | 'RETURNED';
export type ReservationStatus = 'ACTIVE' | 'FULFILLED' | 'CANCELLED' | 'EXPIRED';

export interface Book { bookId: number; isbn: string; title: string; authorName: string; publisher: string | null; category: string | null; publicationYear: number | null; }
export interface Member { memberId: number; membershipNumber: string; fullName: string; email: string; phone: string | null; joinDate: string; memberStatus: MemberStatus; }
export interface BookCopy { copyId: number; book: Book; accessionNumber: string; shelfLocation: string | null; copyStatus: CopyStatus; conditionNotes: string | null; }
export interface Loan { loanId: number; loanNumber: string; copy: BookCopy; member: Member; issueDate: string; dueDate: string; returnDate: string | null; loanStatus: LoanStatus; overdue: boolean; }
export interface Reservation { reservationId: number; book: Book; member: Member; reservationDate: string; expiryDate: string; reservationStatus: ReservationStatus; }
export interface DashboardStats { totalBooks: number; totalCopies: number; availableCopies: number; activeLoans: number; overdueLoans: number; activeMembers: number; activeReservations: number; }
export interface ApiError { timestamp: string; status: number; error: string; message: string; fieldErrors?: Record<string, string> | null; }
```

Responses nest related objects (a `Loan` contains its full `copy` with `copy.book`, and its `member`). Requests send **IDs** (`bookId`, `copyId`, `memberId`), not nested objects.

### Endpoints

| Method & path | Body / params | Result |
|---|---|---|
| `GET /api/dashboard` | | `DashboardStats` |
| `GET /api/books?q=` | `q` optional: searches title, author, ISBN, category | `Book[]` |
| `GET /api/books/{id}` | | `Book` / 404 |
| `POST /api/books` | `{ isbn, title, authorName, publisher?, category?, publicationYear? }` | 201 `Book`; 409 duplicate ISBN |
| `PUT /api/books/{id}` | same as POST | `Book` |
| `DELETE /api/books/{id}` | | 204; 409 if the book has copies |
| `GET /api/members?q=` | `q` optional: searches name, email, membership number | `Member[]` |
| `GET /api/members/{id}` | | `Member` |
| `POST /api/members` | `{ membershipNumber, fullName, email, phone?, joinDate?, memberStatus? }` (defaults: today, ACTIVE) | 201 `Member`; 409 duplicate number or email |
| `PUT /api/members/{id}` | same as POST | `Member` |
| `DELETE /api/members/{id}` | | **200 `Member` with status INACTIVE** (soft delete); 409 if the member has active loans |
| `GET /api/book-copies?bookId=&status=` | both optional | `BookCopy[]` |
| `GET /api/book-copies/{id}` | | `BookCopy` |
| `POST /api/book-copies` | `{ bookId, accessionNumber, shelfLocation?, copyStatus?, conditionNotes? }` | 201; 409 duplicate accession, or `copyStatus: ISSUED` |
| `PUT /api/book-copies/{id}` | same as POST | `BookCopy`; 409 if it tries to set or clear ISSUED |
| `DELETE /api/book-copies/{id}` | | 204; 409 if the copy has loan history (suggest marking it LOST/MAINTENANCE) |
| `GET /api/loans?memberId=&copyId=&status=&overdue=true` | all optional | `Loan[]`, newest first |
| `GET /api/loans/{id}` | | `Loan` |
| `POST /api/loans` | `{ copyId, memberId, dueDate? }` (issue; due defaults to today+14) | 201 `Loan`; 409 if the member isn't ACTIVE, the copy isn't AVAILABLE, or the copy is held for another member's reservation |
| `PUT /api/loans/{id}` | `{ dueDate }` (renew; today or later) | `Loan`; 409 if already returned |
| `PUT /api/loans/{id}/return?damaged=true\|false` | no body | `Loan`; the copy becomes AVAILABLE, or MAINTENANCE if damaged; 409 if already returned |
| `DELETE /api/loans/{id}` | | **405, by design.** Loans are closed by returning them, so the UI has no "delete loan". |
| `GET /api/reservations?memberId=&bookId=&status=` | all optional | `Reservation[]` |
| `GET /api/reservations/{id}` | | `Reservation` |
| `POST /api/reservations` | `{ bookId, memberId, expiryDate? }` (expiry defaults to today+7) | 201; 409 if a copy is available, the member already has an active reservation for the title, or the member isn't ACTIVE |
| `PUT /api/reservations/{id}` | `{ expiryDate, reservationStatus }` (both required) | `Reservation` |
| `DELETE /api/reservations/{id}` | | **200 `Reservation` with status CANCELLED**; 409 if not ACTIVE |

### Errors
Every error body is an `ApiError`. **400** means validation failed, and `fieldErrors` maps a field name to its message. **404** means not found. **409** means a business rule rejected the request, and `message` is human-readable (e.g. *"Copy ACC-0002 is ISSUED, not AVAILABLE"*); show it to the user as-is.

### Seed data (useful for testing)
Members M-1001 to M-1003 are ACTIVE, and **M-1004 Sneha Iyer is SUSPENDED** (issuing to her gives a 409). Copies are ACC-0001 to ACC-0007. Loan **LN-0002 is overdue**. *The Pragmatic Programmer* has no available copy and is **reserved by Priya Nair**.

## 5. Setup

1. From the repo root: `npx @angular/cli@latest new frontend --routing --style=css --ssr=false --skip-git`
2. `cd frontend; npm i bootstrap`, then add `node_modules/bootstrap/dist/css/bootstrap.min.css` to `styles` in `angular.json`. Use Bootstrap CSS only, no jQuery or Bootstrap JS; write modals as Angular components.
3. Create `frontend/proxy.conf.json` forwarding `/api` to `http://localhost:8080` (`"secure": false`), and set it as `proxyConfig` under `serve.options` in `angular.json`. All calls use relative `/api/...` URLs, with no hardcoded host and no CORS changes.
4. `provideHttpClient()` and `provideRouter(routes)` (with `withComponentInputBinding()`) in `app.config.ts`.

## 6. App structure

```
frontend/src/app/
  models/        the interfaces from §4 (one file is fine)
  services/      book, member, copy, loan, reservation, dashboard services + api-error helper
  shared/        navbar, status-badge, confirm-dialog, field-error, alert, page-header
  pages/         dashboard, books, copies, members, circulation, reservations
```

### Services
- One `@Injectable({ providedIn: 'root' })` service per resource. Centralise all `HttpClient` calls and expose typed methods: `list(filters)`, `get(id)`, `create(body)`, `update(id, body)`, `delete(id)`, plus `issue`, `renew` and `returnLoan(id, damaged)` on LoanService and `cancel` on ReservationService. Build query strings with `HttpParams` and skip empty filters.
- One helper turns an `HttpErrorResponse` into `{ message, fieldErrors }` from the `ApiError` body. If the server is unreachable (status 0), use the message "Cannot reach the server. Is the backend running on :8080?"
- Every page shows a loading indicator while requests are in flight, and a dismissible error alert with the server's `message`.

### Shared components (reuse them everywhere)
- **Navbar**: Bootstrap navbar with links Dashboard, Books, Copies, Members, Circulation, Reservations, an active-link highlight (`routerLinkActive`), and a collapse toggle on mobile (toggle with an Angular signal, not Bootstrap JS).
- **StatusBadge**: input `status`, rendered as a colored badge. ACTIVE/AVAILABLE/FULFILLED are green, ISSUED blue, MAINTENANCE/SUSPENDED yellow, LOST/INACTIVE/CANCELLED/EXPIRED grey, and an "OVERDUE" badge red.
- **ConfirmDialog**: modal with title, message, optional checkbox (used for "Returned damaged"), Confirm and Cancel. Used before every delete, deactivate, cancel and return.
- **FieldError**: shows the client-side validation message for a control, or the server's `fieldErrors[name]` after a 400.
- **Alert**: success, error and info messages, dismissible.

## 7. Pages and routes

Use lazy-loaded routes (`loadComponent`) with a `title` per route.

| Route | Page | Requirements |
|---|---|---|
| `/` | **Dashboard** | Stat cards from `GET /api/dashboard`: available copies, active loans, **overdue loans in red**, total books, total copies, active members, active reservations. Below them, a table of overdue loans (`GET /api/loans?overdue=true`) with loan number, member, title, accession, due date and days overdue. Quick links: Issue / Return, Add book, Register member. |
| `/books` | **Book catalogue** | Search box (debounced 300 ms → `?q=`). Table: ISBN, title, author, category, year, actions (View, Edit, Delete with confirm). "Add book" button. |
| `/books/new`, `/books/:id/edit` | **Book form** | One component for both modes. isbn: required, either 9 digits followed by a digit or X (ISBN-10) or exactly 13 digits (ISBN-13), no hyphens. title: required, max 200. authorName: required, max 150. publisher: max 150. category: max 80. publicationYear: optional integer 1450–2100. After saving, go to the detail page. |
| `/books/:id` | **Book detail** | Book fields. **Copies table** (`?bookId=`) with status badges and an "Add copy" button that opens `/copies/new?bookId=`. **Reservation history** (`/api/reservations?bookId=`). A "Reserve for member" action (member select, then POST; show the 409 message when copies are available). |
| `/copies` | **Copy inventory** | Filters: book (select) and status (select). Table: accession, title, shelf, status badge, condition notes, actions (Edit, Delete with confirm). "Add copy" button. |
| `/copies/new`, `/copies/:id/edit` | **Copy form** | bookId: select from `/api/books`, required. accessionNumber: required, max 30. shelfLocation: max 50. copyStatus: select offering only AVAILABLE, MAINTENANCE and LOST, **never ISSUED**; when editing an ISSUED copy, show the status read-only and don't send a change. conditionNotes: textarea, max 255. A `?bookId=` query parameter preselects the book. |
| `/members` | **Members** | Search (`?q=`). Table: number, name, email, phone, status badge, actions (View, Edit, Deactivate with confirm; hide Deactivate when already INACTIVE). "Register member" button. |
| `/members/new`, `/members/:id/edit` | **Member registration / edit** | membershipNumber: required, max 20. fullName: required, 2–120. email: required, valid email. phone: optional, exactly 10 digits. joinDate: date input, not in the future, defaults to today. memberStatus: select, edit mode only. |
| `/members/:id` | **Member profile** | Member details and status badge. **Loan history** (`/api/loans?memberId=`) with overdue rows highlighted. **Reservation history** (`/api/reservations?memberId=`). |
| `/circulation` | **Issue / return** | **Issue form**: member select (ACTIVE members only, shown as "M-1001 · Aarav Shah"); copy select (`/api/book-copies?status=AVAILABLE`, shown as "ACC-0001 · Clean Code"); optional due date (not before today). Submit → `POST /api/loans`, then show success with the loan number and refresh. **Active loans table** (`/api/loans?status=ACTIVE`): loan no., member, title, accession, issued, due (red with an OVERDUE badge when `overdue`). Actions: **Return** (confirm dialog with a "Returned damaged" checkbox → `PUT …/return?damaged=`) and **Renew** (date input → `PUT /api/loans/{id}`). Show 409 messages inline. |
| `/reservations` | **Reservation list** | Status filter (default ACTIVE, plus "All"). Table: title, member, reserved on, expires, status badge, actions (Cancel with confirm; Edit expiry). "New reservation" form: book select + member select → POST. |
| `**` | | Redirect to `/`. |

### Behaviour
- After every successful create, update, delete, issue, return or cancel, **reload the affected data from the server**. Never patch only local state, so the screen always shows what MySQL holds.
- On 400, show `fieldErrors` under the matching inputs. On 404 or 409, show `message` in the alert. Never swallow an error.
- Disable submit buttons while saving or while the form is invalid. On a submit attempt, mark all controls as touched so their messages appear.
- Tables go inside `.table-responsive`, and forms use Bootstrap grid columns. The pages must look clean, because they will be screenshotted for the submission.

## 8. Work in this order, and check each step before moving on

1. Setup (§5). `npm run build` passes.
2. Models, services and shared components. Build passes.
3. Dashboard. Run `npm start` and confirm the numbers match `GET /api/dashboard`.
4. Books (list/search, form, detail), then Copies, then Members (list, form, profile).
5. Circulation, then Reservations.
6. Walk through the acceptance scenario (§9) in the running app.
7. Add a **"Frontend"** section to `README.md` after section 2: a routes → page table, the list of shared components and services, and a one-line explanation of the proxy. Don't change the other README sections.

## 9. Done when

1. `npm run build` passes with no errors, and `npm start` serves the app on :4200 with live data.
2. This works end to end **in the UI**:
   1. Create a book and two copies, and register a member.
   2. Issue copy 1. Its status becomes ISSUED.
   3. Issue copy 1 again. The 409 message is shown.
   4. Return copy 1. It is AVAILABLE again.
   5. Issue copy 1 again and return it **damaged**, so it becomes MAINTENANCE.
   6. Issue copy 2, so no copy is available.
   7. Reserve the title for a second member. The reservation appears on the member profile and on the book detail page.
3. Seed checks: issuing to M-1004 shows the "only ACTIVE members" message, and the dashboard shows at least 1 overdue loan.
4. Every list has search or filters, every form shows field-level messages, and every destructive action asks for confirmation.
5. Nothing in `backend/`, `db/` or `postman/` changed.

When finished, reply with: the files you created, how to run the frontend, and anything you could not complete.

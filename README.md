# Library Catalog, Membership and Lending System

**Domain:** Library / Knowledge Services · **Stack:** Angular 22 · Spring Boot 4.2 (Java 21) · MySQL 8.4 (InnoDB)

A library operations system where staff catalogue books, track every physical copy, register members, issue and return copies, manage reservations, and see overdue loans at a glance. The Angular UI calls a Spring Boot REST API, and all data persists in MySQL. Staff sign in, and what they can do depends on their role.

**Live demo:** https://lnt-library-management.vercel.app (frontend on Vercel; API and MySQL on Railway; see [Deployment](#deployment)). Staff logins are shared privately by the project team.

---

## 1. Problem, objective and scope

**Problem.** Libraries need to keep track of book copies, member records, loans and reservations. With manual registers it is hard to know which copies are available, spot overdue loans, and handle reservations fairly.

**Objective.** Implement the catalogue and circulation workflows of a small library, end to end. Valid data persists in MySQL through REST APIs, and both successful and rejected operations can be shown in Postman and in the UI.

**Target users.** Librarians and library assistants, who sign in with their own role. Members are represented as records; they don't log in.

**In scope.** Book catalogue with author/publisher metadata, member registration and status management, copy-level inventory, issue and return processing, renewals, a reservation queue, and overdue/availability reporting.

**Out of scope (per brief).** E-book hosting, fine payment gateway, RFID. Author is a searchable text field on `book`, which keeps the model to five entities.

> The brief also listed security as out of scope. Staff login and role-based access were added anyway, because a lending system without them lets anyone issue, return or delete records. They add to the brief's requirements without changing any of them.

### Workflow

1. **Sign in:** a librarian or an assistant signs in. Assistants run the circulation desk; librarians can also maintain the catalogue and member status.
2. **Catalogue:** add a book (ISBN, title, author, publisher, category, year), then add its physical copies (accession number, shelf, condition).
3. **Register:** create a member (membership number, name, email, optional phone). New members are `ACTIVE`.
4. **Issue:** pick an `ACTIVE` member and an `AVAILABLE` copy. A loan `LN-0001`… is created (due in 14 days), the copy becomes `ISSUED`, and the loan records who issued it.
5. **Renew:** extend an active loan by up to 14 days from today, unless other members are waiting for the title.
6. **Return:** the loan becomes `RETURNED` and the copy goes back to `AVAILABLE`, or to `MAINTENANCE` if it came back damaged.
7. **Reserve:** when no copy of a title is free, a member joins its queue (valid 30 days). When a copy becomes free, the oldest hold gets a 7-day pickup window, and issuing to that member marks the reservation `FULFILLED`. Holds that pass their expiry are marked `EXPIRED` automatically.
8. **Monitor:** the dashboard shows available copies, active loans and the overdue count. The overdue list shows who is late.

---

## 2. Project structure

```
LNT/
├── backend/                                Spring Boot REST API
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/lnt/library/
│       │   ├── config/                     SecurityConfig: login, roles, CSRF, staff accounts
│       │   ├── controller/                 REST controllers + ApiExceptionHandler (JSON errors)
│       │   ├── service/                    business rules, locking, @Transactional workflows, hold expiry job
│       │   ├── repository/                 Spring Data JPA repositories (incl. row-lock queries)
│       │   ├── model/                      JPA entities (Book, Member, BookCopy, Loan, Reservation)
│       │   └── dto/                        request/response records
│       └── resources/
│           ├── application.properties
│           └── db/
│               ├── migration/              Flyway: V1 schema, V3 production hardening
│               └── seed/                   Flyway: V2 sample data (demo only)
├── frontend/                               Angular app (components, Router, Reactive Forms, HttpClient)
├── postman/library.postman_collection.json 92 requests, 144 assertions
├── docs/                                   ER diagram PNG, screenshots
├── docker-compose.yml                      MySQL 8.4 (localhost only)
└── .env.example                            copy to .env (gitignored): DB password and staff logins
```

---

## Frontend

The Angular frontend provides the following routes. Everything except `/login` requires a signed-in user.

| Route | Page | Who |
|---|---|---|
| `/login` | Staff sign-in | everyone |
| `/` | Dashboard with live statistics, four charts (loans over 30 days, members by status, copy status, loans by category) and overdue loans | both roles |
| `/books`, `/books/:id` | Searchable catalogue and book detail (copies, reservation history, reserve) | both roles |
| `/books/new`, `/books/:id/edit` | Create/edit form | librarian |
| `/copies` | Filterable copy inventory | both roles (edit/delete: librarian) |
| `/copies/new`, `/copies/:id/edit` | Copy form | librarian |
| `/members`, `/members/new`, `/members/:id`, `/members/:id/edit` | Searchable members, registration/edit form and profile | both roles (status and deactivate: librarian) |
| `/circulation` | Issue, renew and return loans | both roles |
| `/reservations` | Create, filter, cancel reservations; edit expiry | both roles (edit expiry: librarian) |

Reusable components include the navbar (with the signed-in user and Sign out), status badge, confirmation dialog, field errors, alerts and page header. Typed Angular services cover auth, dashboard, books, members, copies, loans and reservations. `services/auth.ts` holds the session state (signals), the `authGuard`/`librarianGuard` route guards and an interceptor that sends a 401 back to the login page. `frontend/proxy.conf.json` forwards `/api` requests to `http://localhost:8080`, so browser calls stay same-origin and use the Spring Boot API.

---

## 3. Setup and run

**Prerequisites:** Java 21+ · Docker Desktop · Node.js 22 or 24 · (optional) Postman, MySQL Workbench

```powershell
# 1. Secrets (once). Copy, then set your own DB password and the two staff logins.
Copy-Item .env.example .env

# 2. Database (MySQL, reachable only from this machine).
docker compose up -d

# 3. Backend on http://localhost:8080. Flyway creates/updates the schema on startup.
cd backend
.\mvnw.cmd spring-boot:run

# 4. Frontend on http://localhost:4200 (new terminal). Sign in with a login from .env.
cd frontend
npm install
npm start
```

Nothing secret lives in the source: the backend reads the DB password and the staff logins from the root `.env` and refuses to start if a login is missing.

| Task | Command |
|---|---|
| Run API tests | Load `.env` and pass the logins: see [Testing](#9-testing-and-results) |
| Run frontend unit tests | `cd frontend; npx ng test --watch=false` |
| Reset the database to seed data | `docker compose down -v`, `docker compose up -d`, then restart the backend |
| MySQL Workbench | host `127.0.0.1`, port `3306`, user `library`, password from `.env`, schema `library` |
| Health check | `GET http://localhost:8080/actuator/health` |
| Build a jar | `cd backend; .\mvnw.cmd package` gives `target/library-0.0.1-SNAPSHOT.jar` |

---

## 4. Database design

Five InnoDB tables with auto-increment primary keys, foreign keys for every relationship, UNIQUE constraints on business identifiers, NOT NULL on mandatory fields, `DATE` columns for dates, and `ENUM` columns for statuses. Every table also has a `version` column (optimistic locking) and `created_at` / `updated_at` audit timestamps maintained by MySQL.

**Migrations.** Flyway owns the schema and runs on backend startup:

| Version | File | Content |
|---|---|---|
| V1 | `db/migration/V1__schema.sql` | Tables, keys, constraints |
| V2 | `db/seed/V2__sample_data.sql` | Demo data. A production deployment sets `spring.flyway.locations=classpath:db/migration` to skip it. |
| V3 | `db/migration/V3__production_hardening.sql` | `version`, audit timestamps, `issued_by`/`returned_by`, indexes for overdue and expiry queries |

Hibernate only validates the mapping (`ddl-auto=validate`); it never changes the schema.

### ER diagram

The diagram below renders on GitHub. There is also a PNG export at [`docs/er-diagram.png`](docs/er-diagram.png) for the submission document.

```mermaid
erDiagram
    BOOK ||--o{ BOOK_COPY : "has"
    BOOK ||--o{ RESERVATION : "is reserved in"
    MEMBER ||--o{ LOAN : "borrows"
    MEMBER ||--o{ RESERVATION : "places"
    BOOK_COPY ||--o{ LOAN : "is issued in"

    BOOK {
        bigint book_id PK
        varchar isbn UK "NOT NULL"
        varchar title "NOT NULL"
        varchar author_name "NOT NULL"
        varchar publisher "optional"
        varchar category "optional"
        int publication_year "optional"
    }
    MEMBER {
        bigint member_id PK
        varchar membership_number UK "NOT NULL"
        varchar full_name "NOT NULL"
        varchar email UK "NOT NULL"
        varchar phone "optional"
        date join_date "NOT NULL"
        enum member_status "ACTIVE / SUSPENDED / INACTIVE"
    }
    BOOK_COPY {
        bigint copy_id PK
        bigint book_id FK "NOT NULL"
        varchar accession_number UK "NOT NULL"
        varchar shelf_location "optional"
        enum copy_status "AVAILABLE / ISSUED / MAINTENANCE / LOST"
        varchar condition_notes "optional"
    }
    LOAN {
        bigint loan_id PK
        varchar loan_number UK "NOT NULL"
        bigint copy_id FK "NOT NULL"
        bigint member_id FK "NOT NULL"
        date issue_date "NOT NULL"
        date due_date "NOT NULL"
        date return_date "optional - set on return"
        enum loan_status "ACTIVE / RETURNED"
        varchar issued_by "staff username"
        varchar returned_by "optional - staff username"
    }
    RESERVATION {
        bigint reservation_id PK
        bigint book_id FK "NOT NULL"
        bigint member_id FK "NOT NULL"
        date reservation_date "NOT NULL"
        date expiry_date "NOT NULL"
        enum reservation_status "ACTIVE / FULFILLED / CANCELLED / EXPIRED"
    }
```

**Reading the diagram:** `||` means *exactly one* (mandatory) and `o{` means *zero or many* (optional). Every relationship is one-to-many:

| Relationship | Cardinality | Optional side |
|---|---|---|
| Book → BookCopy | 1 : 0..N | A book may have no copies yet. Every copy must belong to one book. |
| Book → Reservation | 1 : 0..N | A book may have no reservations. |
| Member → Loan | 1 : 0..N | A member may have never borrowed. |
| Member → Reservation | 1 : 0..N | A member may have no reservations. |
| BookCopy → Loan | 1 : 0..N | A copy may never have been issued. |

Optional columns are marked `optional`. `loan.return_date` and `loan.returned_by` stay NULL until the copy is returned. The `version`, `created_at` and `updated_at` columns are left out of the diagram for readability.

### Constraints and indexes beyond PK/FK

| Constraint | Purpose |
|---|---|
| `uq_book_isbn`, `uq_member_number`, `uq_member_email`, `uq_copy_accession`, `uq_loan_number` | Business identifiers are unique |
| `uq_loan_active_copy` on generated column `active_copy_id = IF(loan_status='ACTIVE', copy_id, NULL)` | **At most one ACTIVE loan per copy**, enforced by the database even if application checks were bypassed |
| `uq_reservation_active` on generated column `active_key = IF(status='ACTIVE', CONCAT(book_id,'-',member_id), NULL)` | **No duplicate ACTIVE reservation** by the same member for the same title |
| `chk_loan_dates`, `chk_res_dates` | Due/return dates are not before the issue date, and expiry is not before the reservation date |
| FKs use the default `RESTRICT` | Referenced rows can't be deleted out from under their history |
| `ix_loan_status_due`, `ix_reservation_status_expiry` | Fast overdue counts (dashboard) and the nightly hold expiry |

"Overdue" is derived (`loan_status = 'ACTIVE' AND due_date < today`), not stored, so it never goes stale. "Today" is always the library's date (`Asia/Kolkata`, or the `LIBRARY_TIME_ZONE` environment variable), whatever time zone the server runs in.

---

## 5. Business rules

Each rule is checked in the service layer and returns **409 Conflict** with a readable message (400 for bad dates). Database constraints back up the rules marked ★.

| # | Rule |
|---|---|
| 1 | Issue only an `AVAILABLE` copy to an `ACTIVE` member. The copy becomes `ISSUED`, the due date defaults to today + 14 days, and the loan number is `LN-` plus its id. |
| 2 | ★ A copy can't have two active loans. Issuing an issued copy is rejected. |
| 3 | **Borrowing limit:** a member can hold at most 5 active loans. |
| 4 | **Overdue block:** a member with an overdue loan can't borrow until it is returned. |
| 5 | Return sets the loan to `RETURNED` with today's date and the returning staff member. The copy goes to `AVAILABLE`, or to `MAINTENANCE` if `damaged=true`. A returned loan can't be returned again. |
| 6 | **Renewal:** only `ACTIVE` loans, to at most 14 days from today (400 otherwise). Refused while other members' holds on the title outnumber its free copies. |
| 7 | Reserve only if the member is `ACTIVE` and no copy is free (available copies ≤ active holds). A hold is valid for 30 days by default. |
| 8 | ★ One active reservation per member per title. |
| 9 | **Fairness:** copies needed to cover other members' holds can't be issued to someone else. Issuing to the reserving member marks their reservation `FULFILLED`. |
| 10 | **Pickup window:** when a copy becomes `AVAILABLE` (return, new or repaired copy, expired hold), the oldest waiting holds get 7 days to collect it. |
| 11 | **Expiry:** holds past their expiry date become `EXPIRED` every night at 00:05 and at backend startup, which frees their copies for the next member. |
| 12 | `ISSUED` status is controlled only by issue/return. A copy edit can't set it or clear it. |
| 13 | **Member status:** only a librarian can change it. `INACTIVE` requires every loan returned. A member who leaves `ACTIVE` has their active holds cancelled, so they stop blocking copies. |

### Delete and status rules

| Entity | `DELETE` behaviour |
|---|---|
| Book | Hard delete only if it has **no copies** (and no reservations). Otherwise 409. |
| BookCopy | Hard delete only if it was **never loaned**. Otherwise 409; mark it `LOST`/`MAINTENANCE` instead. |
| Member | **Soft delete**: status becomes `INACTIVE` and history is kept. Rejected while the member has active loans. |
| Loan | **Not allowed (405)**. A loan is closed by returning it. |
| Reservation | **Soft delete**: status becomes `CANCELLED`. Only `ACTIVE` reservations can be cancelled. |

---

## 6. Security and roles

| Aspect | Implementation |
|---|---|
| Authentication | Session login (`POST /api/auth/login`, form-encoded `username`, `password`), Spring Security. Session cookie is `HttpOnly`, `SameSite=Lax`, 30-minute timeout; the session id changes at login (fixation protection). |
| Passwords | Staff logins come from `.env` (never committed) and are BCrypt-hashed in memory at startup. |
| CSRF | SPA pattern: the server sets a readable `XSRF-TOKEN` cookie; Angular's HttpClient sends it back as `X-XSRF-TOKEN` on every write. Writes without it get 403. |
| Authorization | URL rules in `SecurityConfig`, plus a service check for member status changes (the role matrix is below). Anything not listed is denied. |
| Errors | 401 `{"message":"Please sign in"}` and 403 `{"message":"Your role is not allowed to do this"}` in the same JSON shape as every other error. |
| Audit | `loan.issued_by` / `returned_by` record the staff account; every row has `created_at` / `updated_at`. |
| Database | MySQL port bound to `127.0.0.1` only; the app uses a non-root `library` account. |

| Action | Librarian | Assistant |
|---|---|---|
| View everything (dashboard, catalogue, copies, members, loans, reservations) | ✔ | ✔ |
| Register / edit member details | ✔ | ✔ |
| Change member status, deactivate | ✔ | ✘ |
| Issue, renew, return | ✔ | ✔ |
| Reserve, cancel reservation | ✔ | ✔ |
| Edit reservation expiry/status | ✔ | ✘ |
| Add / edit / delete books and copies | ✔ | ✘ |

---

## 7. Transactions and concurrency

Two librarians at two desks must not be able to break the rules by acting at the same moment.

| Risk | Protection |
|---|---|
| Two desks issue the same copy, or the last free copy of a held title | Every issue / return / renew / reserve **locks the title row first** (`SELECT … FOR UPDATE`), then the member row, and only then reads the counts its rules use. Lock order is always book, then member, so there are no deadlock cycles. |
| Reads after the lock seeing stale data | Connections use **READ COMMITTED** isolation, so reads after the lock see everything committed before it. MySQL's default REPEATABLE READ would keep reading the snapshot from before the lock. |
| Two librarians edit the same record (lost update) | **Optimistic locking**: every row has a `version`. The UI sends back the version it loaded; if someone saved in between, the API answers 409 "changed by someone else, reload". |
| Partial updates | Each workflow (issue, return, renew, reserve, status change) is one `@Transactional` unit: loan, copy status and reservation change commit together or not at all. |
| Lock timeout or deadlock victim | Mapped to 409 "another desk is updating this record, try again". |
| Anything the code misses | The database's unique keys on active loans and active reservations reject the duplicate anyway. |

Verified: six simultaneous `POST /api/loans` requests for the same copy produced exactly one 201 and five 409s, leaving one active loan.

---

## 8. REST API

Base URL `http://localhost:8080/api`. JSON in and out, dates as `yyyy-MM-dd`. Every endpoint except login requires a signed-in session.

| Resource | Endpoints |
|---|---|
| Auth | `POST /auth/login` (form: `username`, `password`) → 204 · `POST /auth/logout` → 204 · `GET /auth/me` → `{ username, role }` |
| Books | `GET /books?q=` (search title/author/ISBN/category) · `GET /books/{id}` · `POST /books` · `PUT /books/{id}` · `DELETE /books/{id}` |
| Members | `GET /members?q=` (search name/email/number) · `GET /members/{id}` · `POST /members` · `PUT /members/{id}` · `DELETE /members/{id}` → INACTIVE |
| Book copies | `GET /book-copies?bookId=&status=` · `GET /book-copies/{id}` · `POST /book-copies` · `PUT /book-copies/{id}` · `DELETE /book-copies/{id}` |
| Loans | `GET /loans?memberId=&copyId=&status=&overdue=true` · `GET /loans/{id}` · `POST /loans` (issue) · `PUT /loans/{id}` (renew) · `PUT /loans/{id}/return?damaged=` |
| Reservations | `GET /reservations?memberId=&bookId=&status=` · `GET /reservations/{id}` · `POST /reservations` · `PUT /reservations/{id}` · `DELETE /reservations/{id}` → CANCELLED |
| Dashboard | `GET /dashboard` gives `{ totalBooks, totalCopies, availableCopies, activeLoans, overdueLoans, activeMembers, activeReservations }` · `GET /dashboard/charts` gives `{ loanTrend: [{ date, onLoan, overdue }] (last 30 days), copyStatus: [{ label, count }], loansByCategory: [{ label, count }], memberStatus: [{ label, count }] }` |

**Request bodies.** On `PUT`, send back the `version` you received; a stale one gets 409.

| Call | Body |
|---|---|
| `POST/PUT /books` | `{ "isbn": "9780132350884", "title": "...", "authorName": "...", "publisher": "...", "category": "...", "publicationYear": 2008, "version": 0 }` |
| `POST/PUT /members` | `{ "membershipNumber": "M-1005", "fullName": "...", "email": "...", "phone": "9800000005", "joinDate": "2026-11-26", "memberStatus": "ACTIVE", "version": 0 }` (phone optional) |
| `POST/PUT /book-copies` | `{ "bookId": 1, "accessionNumber": "ACC-0008", "shelfLocation": "A1-01", "copyStatus": "AVAILABLE", "conditionNotes": "New", "version": 0 }` |
| `POST /loans` | `{ "copyId": 1, "memberId": 1, "dueDate": "2026-12-10" }` (dueDate optional) |
| `PUT /loans/{id}` | `{ "dueDate": "2026-12-08" }` (at most 14 days from today) |
| `POST /reservations` | `{ "bookId": 2, "memberId": 1, "expiryDate": "2026-12-26" }` (expiryDate optional, default 30 days) |
| `PUT /reservations/{id}` | `{ "expiryDate": "2026-12-05", "reservationStatus": "ACTIVE", "version": 0 }` |

**Status codes:** `200` OK · `201` Created · `204` deleted / signed in / signed out · `400` validation failed · `401` not signed in · `403` role not allowed or missing CSRF token · `404` not found · `405` method not allowed · `409` business rule, uniqueness or version conflict.

**Error body**

```json
{
  "timestamp": "2026-11-26T12:15:10.605Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "fieldErrors": { "email": "must be a well-formed email address" }
}
```

---

## 9. Testing and results

`postman/library.postman_collection.json` runs 92 requests in 7 folders with 144 assertions. It signs in as each role, creates its own data with unique values, and can be re-run at any time. The staff logins are not stored in the collection. In Postman, set the collection variables `librarianUsername`, `librarianPassword`, `assistantUsername` and `assistantPassword`. From PowerShell:

```powershell
Get-Content .env | Where-Object { $_ -match '^\w+=' } | ForEach-Object { $k, $v = $_ -split '=', 2; Set-Item "env:$k" $v }
npx newman run postman/library.postman_collection.json --env-var "librarianUsername=$env:LIBRARIAN_USERNAME" --env-var "librarianPassword=$env:LIBRARIAN_PASSWORD" --env-var "assistantUsername=$env:ASSISTANT_USERNAME" --env-var "assistantPassword=$env:ASSISTANT_PASSWORD"
```

**Latest run: 92/92 requests and 144/144 assertions passed.** Frontend unit tests: 4/4 passed.

| Folder | Covers |
|---|---|
| 0 Authentication | 401 without a session, wrong password, librarian login, `/auth/me` |
| 1 Catalogue | Book and copy CRUD, validation, duplicates, stale-version 409 |
| 2 Members | Registration (with and without phone), validation, update, stale-version 409 |
| 3 Circulation | Issue, double-issue 409, ISSUED-status guard, renew (and over-limit 400), 405 on delete, damaged return, audit fields, loan numbers |
| 4 Reservations | Queue rules, duplicate hold, renewal blocked by holds, pickup window on return, fairness, fulfilment |
| 5 Borrowing rules | 5-loan limit, overdue block, soft delete, permitted deletes |
| 6 Roles | Logout; assistant can read, register, issue and return, but gets 403 for catalogue edits, status changes and deactivation |

### Common tests

| Test case | Steps / input | Expected result | Actual result |
|---|---|---|---|
| Create/read | Create a book, search it, open by id | Record persists and is displayed | Pass |
| Update | Change a book's publisher and a member's phone | Updated value persists after re-reading | Pass |
| Delete/status | Delete an unused copy and book; deactivate a member; cancel a reservation | Record removed or status changed as designed | Pass |
| Invalid input | Bad ISBN, blank title, year 3000; bad email/phone; unknown status filter | 400 with field errors, no row saved | Pass |
| Business rule | Issue an issued copy; delete a book with copies; reserve while a copy is available; 6th loan | Operation rejected with 409 | Pass |

### Project scenarios (brief §9)

| Scenario | Requests | Result |
|---|---|---|
| Create a book and two copies; register a member | Create book, Create copy 1/2, Register member 1 | Pass |
| Issue a copy; its status changes to ISSUED | Issue copy 1, Copy 1 shows ISSUED | Pass |
| Issue the same copy again; rejected | Issue copy 1 again (409) | Pass (409 "Copy … is ISSUED, not AVAILABLE") |
| Return the copy; it is available again (or MAINTENANCE if damaged) | Return copy 1 as damaged, Return copy 2 | Pass |
| Create a reservation; it appears in member and title history | Reserve title, Reservation in member/title history | Pass |

---

## 10. Screenshots

Saved in [`docs/screenshots/`](docs/screenshots), taken from the running app on the clean sample data:

| # | Files | Shows |
|---|---|---|
| 1 | `1-project-setup.png` | Project structure and configuration files (rendered from the repository) |
| 2 | `2-dashboard.png`, `2b-dashboard-charts.png` | Dashboard and navigation, signed in as the librarian; the four dashboard charts |
| 3 | `3a-create-form.png`, `3b-created-record.png` | A valid create form and the saved record |
| 4 | `4a-search-list.png`, `4b-detail-page.png` | Searchable list and a detail page |
| 5 | `5a-edit-form.png`, `5b-updated-record.png` | Editing a record and the persisted values |
| 6 | `6a-deactivate-confirm.png`, `6b-after-deactivate.png` | Confirmation dialog and the list after a status change |
| 7 | `7a-api-get-post.png`, `7b-api-put-delete.png` | GET, POST, PUT, DELETE and a rejected rule, from the Postman collection run with Newman |
| 8 | `8a-database-tables.png`, `8b-database-relations.png` | MySQL tables, Flyway history, sample rows, foreign keys and a join across them |
| + | `0-login.png`, `9-circulation.png` | Staff sign-in and the issue/return page |

---

## 11. Known limits

| Limit | Upgrade path |
|---|---|
| Two fixed staff accounts from `.env` | A staff table with per-person accounts, or SSO/LDAP |
| No login lockout or rate limiting | Add a lockout after N failed logins (or put the app behind a gateway that rate-limits) |
| Lists are not paginated | Spring Data `Pageable` on the list endpoints once the catalogue reaches thousands of titles |
| A copy lost while on loan can't be recorded directly | Add a "lost" outcome to the return workflow |
| Deploys are manual (no auto-deploy on push) | Connect the GitHub repo in the Railway and Vercel dashboards |

---

## Deployment

Live at **https://lnt-library-management.vercel.app**.

```
Browser ──HTTPS──► Vercel (Angular static site)
                      │  /api/*  rewritten (server-side) to ▼
                      └──HTTPS──► Railway: backend service (Docker, Spring Boot)
                                        │ private network
                                        └──► Railway: MySQL (not exposed to the internet)
```

Because Vercel forwards `/api` itself, the browser only ever talks to one origin. The session and CSRF cookies work as they do locally, with no CORS configuration. In production they are `Secure`.

| Piece | Where | How it is configured |
|---|---|---|
| Frontend | Vercel project `lnt-library-management` | `frontend/vercel.json`: Angular build, `/api/*` rewrite to the Railway backend, `index.html` fallback for links to a page |
| API | Railway service `backend` | `backend/Dockerfile`; variables `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` (references to the MySQL service), `PORT=8080`, `SERVER_SERVLET_SESSION_COOKIE_SECURE=true`, `LIBRARY_TIME_ZONE`, and the four staff-login variables |
| Database | Railway service `MySQL` | Private network only; Flyway creates the schema and sample data on first start |

The production staff logins live only in Railway's variables and in a local, gitignored `.env.railway`. Share them privately, never in the repo or a group chat.

**Redeploy after changes** (Railway and Vercel CLIs, signed in):

```powershell
npx @railway/cli up backend --path-as-root --service backend --detach   # API
```
```powershell
cd frontend; vercel deploy --prod                                       # site
```

---

## 12. Troubleshooting

| Symptom | Fix |
|---|---|
| Backend: `Communications link failure` | MySQL isn't running. Start Docker Desktop, then `docker compose up -d`. |
| Backend: `Could not resolve placeholder 'LIBRARIAN_USERNAME'` | Add the staff logins to `.env` (see `.env.example`). |
| Sign-in or saving answers 403 | The CSRF cookie is missing (for example after clearing cookies). Reload the page and try again. |
| `mvnw` fails with "Access denied" while renaming `apache-maven-…` | Antivirus is locking the freshly unpacked files. Run the command again, or unpack the Maven 3.10.1 zip into `%USERPROFILE%\.m2\wrapper\dists\apache-maven-3.10.1\<hash>` yourself. |
| Port 3306 already in use | A local MySQL is running. Stop it, or change the host port in `docker-compose.yml` and the URL in `application.properties`. |

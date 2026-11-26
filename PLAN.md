# Execution Plan — Library Catalog, Membership and Lending System

Source: the 7 brief screenshots in `brief/` (project #13, Domain: Library / Knowledge Services).

**Status (2026-11-26):** Phases 0–7 done: backend, frontend (built with Copilot, then fixed), Postman suite (91 requests, 138 assertions, all passing). The app was then hardened beyond this plan: staff login and roles, Flyway migrations, row locking and optimistic locking, and new circulation rules (see README §5–7). Left: screenshots (phase 8) and submission documents (phase 9). This file is the original plan; parts of sections 2–5 below describe the pre-hardening design.
Stack is fixed by the brief: **Angular + Spring Boot REST + MySQL (InnoDB)**. No React, no JSON Server.

---

## 0. Environment (current machine)

| Tool | Status | Action |
|---|---|---|
| Java | 24 installed | Target Java 21 in pom (compiles fine on JDK 24) |
| Maven | missing | Not needed: use `mvnw` wrapper from Spring Initializr |
| Node / npm | 24 / 11 installed | OK |
| Angular CLI | missing | Use `npx @angular/cli@latest` (no global install) |
| MySQL | missing | Run `mysql:8.4` in Docker. **Start Docker Desktop first** (daemon is down) |
| MySQL Workbench | ? | Needed only for the DB screenshot; can connect to the container on 3306 |
| Postman | ? | Install if missing (needed for Screenshot 7) |
| Git | installed | `git init` at repo root |

## 1. Repo layout

```
LNT/
  backend/            Spring Boot (Web, Data JPA, Validation, MySQL driver) + mvnw
  frontend/           Angular (standalone components, Router, Reactive Forms, HttpClient, Bootstrap)
  db/01-schema.sql    DDL: tables, PK/FK, UNIQUE, NOT NULL
  db/02-data.sql      sample rows
  postman/library.postman_collection.json
  docs/screenshots/   evidence 1–8
  docker-compose.yml  MySQL; mounts db/ into /docker-entrypoint-initdb.d (runs once, data persists in a volume)
  .env.example        DB_PASSWORD=...  (real .env is gitignored, no secrets committed)
  README.md           setup, run, API summary, ER diagram (Mermaid), test results
```

`spring.jpa.hibernate.ddl-auto=validate`: `schema.sql` is the single source of truth and also a required deliverable.

## 2. Database (5 tables, no more)

| Table | Columns | Constraints |
|---|---|---|
| `book` | book_id, isbn, title, author_name, publisher, category, publication_year | PK AI; `isbn` UNIQUE NOT NULL; title/author NOT NULL |
| `member` | member_id, membership_number, full_name, email, phone, join_date DATE, member_status | `membership_number` UNIQUE, `email` UNIQUE; status ∈ ACTIVE/SUSPENDED/INACTIVE |
| `book_copy` | copy_id, book_id FK, accession_number, shelf_location, copy_status, condition_notes | `accession_number` UNIQUE; status ∈ AVAILABLE/ISSUED/MAINTENANCE/LOST |
| `loan` | loan_id, loan_number, copy_id FK, member_id FK, issue_date DATE, due_date DATE, return_date DATE NULL, loan_status | `loan_number` UNIQUE; status ∈ ACTIVE/RETURNED |
| `reservation` | reservation_id, book_id FK, member_id FK, reservation_date DATE, expiry_date DATE, reservation_status | status ∈ ACTIVE/FULFILLED/CANCELLED/EXPIRED |

Relationships (all 1-to-many): book→book_copy, book→reservation, member→loan, member→reservation, book_copy→loan.
`loan.return_date` is the optional field. A member or copy may have zero loans (optional side of each relationship).

DB-level guards for the two "no duplicates" rules (MySQL has no partial unique index, so a generated column does the job):
- `loan.active_copy_id AS (IF(loan_status='ACTIVE', copy_id, NULL)) UNIQUE`: one active loan per copy
- `reservation.active_key AS (IF(reservation_status='ACTIVE', CONCAT(book_id,'-',member_id), NULL)) UNIQUE`: one active reservation per member per title

"Overdue" is derived (`loan_status='ACTIVE' AND due_date < CURDATE()`), not stored. No scheduler needed.

## 3. Business rules (service layer, each returns 409 + JSON message when violated)

1. **Issue**: copy must be AVAILABLE, member must be ACTIVE. Copy becomes ISSUED, loan is ACTIVE, `due_date = issue_date + 14 days`, `loan_number` auto-generated.
2. **Issue the same copy twice**: rejected (service check plus the DB unique column as backstop).
3. **Return**: loan becomes RETURNED with `return_date = today`. Copy becomes AVAILABLE, or MAINTENANCE when `damaged=true`.
4. **Reserve**: member ACTIVE; no copy is free (AVAILABLE copies ≤ active holds on the title); no other ACTIVE reservation for the same member and title.
4b. **Fairness**: a copy can't be issued to someone else while it's needed to cover other members' holds. Issuing to the reserver marks their reservation FULFILLED.
5. **Delete rules (documented in README)**:
   - Book: delete only if it has no copies, otherwise 409.
   - Copy: delete only if it was never loaned, otherwise set status LOST/MAINTENANCE.
   - Member: `DELETE` sets status INACTIVE (soft delete, keeps history).
   - Loan: no delete (405). Use return instead.
   - Reservation: `DELETE` sets status CANCELLED.

## 4. REST API (`/api`, JSON, Spring Boot on :8080)

| Resource | Endpoints |
|---|---|
| `/books` | GET `?q=` (title/author/isbn/category), GET `/{id}`, POST, PUT `/{id}`, DELETE `/{id}` |
| `/members` | GET `?q=`, GET `/{id}`, POST, PUT, DELETE (deactivate) |
| `/book-copies` | GET `?bookId=&status=`, GET `/{id}`, POST, PUT, DELETE |
| `/loans` | GET `?memberId=&status=&overdue=true`, GET `/{id}`, POST (= issue `{copyId, memberId, dueDate?}`), PUT `/{id}` (renew `{dueDate}`), PUT `/{id}/return?damaged=true` |
| `/reservations` | GET `?memberId=&bookId=`, GET `/{id}`, POST, PUT, DELETE (cancel) |
| `/dashboard` | GET returns `{totalBooks, availableCopies, activeLoans, overdueLoans, activeMembers}` |

Status codes: 200 / 201 Created / 204 No Content / 400 validation / 404 not found / 409 rule conflict.
A single `@RestControllerAdvice` returns `{timestamp, status, error, message, fieldErrors}`.
Layers: Controller → Service (rules, `@Transactional`) → Spring Data JPA Repository. Bean Validation (`@NotBlank`, `@Email`, `@Pattern` for ISBN, `@Min/@Max` for year) on request bodies.

## 5. Angular frontend (:4200)

- Scaffold: `npx @angular/cli@latest new frontend --routing --style=css --ssr=false`, then `npm i bootstrap`.
- `proxy.conf.json` sends `/api` to `:8080`, so the backend needs no CORS config.
- **Services**: one typed service per resource (`BookService`, `MemberService`, `CopyService`, `LoanService`, `ReservationService`, `DashboardService`) on top of HttpClient. Errors surface the backend `message`. Each page shows a loading flag.
- **Reusable components**: navbar, data table, status badge, confirm dialog, field-error message.
- **Pages / routes**:

| Route | Page |
|---|---|
| `/` | Dashboard: available copies, active loans, overdue count, plus overdue list |
| `/books`, `/books/new`, `/books/:id`, `/books/:id/edit` | Catalogue search/list, form, detail (copies + reservation history) |
| `/copies`, `/copies/new`, `/copies/:id/edit` | Copy inventory (filter by status/book) |
| `/members`, `/members/new`, `/members/:id`, `/members/:id/edit` | Registration, list, profile (loan + reservation history) |
| `/circulation` | Issue form (member + available copy) and active-loans table with Return (damaged checkbox) |
| `/reservations` | Reservation list, create, cancel |

- Forms: Reactive Forms with required, length, email/ISBN pattern, numeric year, date validation, and field-level messages.

## 6. Execution order (each phase ends runnable)

| # | Phase | Done when |
|---|---|---|
| 0 | Start Docker Desktop. `git init`, `.gitignore`, `docker-compose.yml`, `.env` | `docker compose up -d` gives a running MySQL |
| 1 | Write `db/schema.sql` and `db/data.sql` | 5 tables plus seed rows visible in Workbench |
| 2 | Spring Initializr into `backend/`, entities, repositories, `application.properties` (env password) | App boots and `ddl-auto=validate` passes |
| 3 | Services with rules 1–5, controllers, error advice, dashboard endpoint | Every rule hit via curl/Postman with the right status |
| 4 | Postman collection: CRUD plus the 5 brief scenarios, including rejections | Collection runs green, exported to `postman/` |
| 5 | Angular scaffold, proxy, Bootstrap, services, shared components | Dashboard renders live numbers |
| 6 | Master pages: books, copies, members (list/search/form/detail/delete) | CRUD works from the UI, persists after backend restart |
| 7 | Transaction pages: circulation (issue/return) and reservations | Brief scenarios pass in the UI |
| 8 | Evidence: screenshots 1–8 into `docs/screenshots/` | All 8 captured |
| 9 | README: setup, run steps, API table, Mermaid ER diagram, delete rules, test table filled Pass/Fail | Checklist §8 all ticked |

## 7. Required test scenarios (brief §9)

| Scenario | Expected |
|---|---|
| Create a book with 2 copies, register a member | 201s, rows in DB |
| Issue copy 1 | loan ACTIVE, copy ISSUED |
| Issue copy 1 again | 409 "Copy is not available" |
| Return copy 1 | loan RETURNED, copy AVAILABLE |
| Reserve the title (issue copy 2 / mark it MAINTENANCE first so no copy is available) | reservation shows in member profile and book detail |
| Generic: create/read, update, delete/status, invalid input (400, nothing saved), business rule (409) | Pass |

## 8. Submission checklist (brief §8, §10)

- [ ] Problem, objective, users, scope, workflow explained (README)
- [ ] Angular: components, routing, forms, HttpClient services
- [ ] Spring Boot: controller / service / repository layers
- [ ] MySQL schema script, PK/FK, ER diagram
- [ ] CRUD for all 5 entities, status/deletion rules documented
- [ ] Postman tested **and** called from Angular
- [ ] Screenshots 1–8 (setup, dashboard, create, read, update, delete/status, Postman, DB)
- [ ] ZIP or GitHub repo with README, pom.xml, package.json, SQL scripts, Postman collection, no secrets
- [ ] Student details table filled (name, ID, batch, date): **you fill this in**

## Out of scope (per brief)

E-book hosting, fine payments, RFID, authentication/security. Author stays a text field on `book` (5-entity limit).

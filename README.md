# Library Catalog, Membership and Lending System

**Domain:** Library / Knowledge Services · **Stack:** Angular · Spring Boot 4.2 (Java 21) · MySQL 8.4 (InnoDB)

A library operations system where librarians catalogue books, track every physical copy, register members, issue and return copies, manage reservations, and see overdue loans at a glance. The Angular UI calls a Spring Boot REST API, and all data persists in MySQL.

---

## 1. Problem, objective and scope

**Problem.** Libraries need to keep track of book copies, member records, loans and reservations. With manual registers it is hard to know which copies are available, spot overdue loans, and handle reservations fairly.

**Objective.** Implement the catalogue and circulation workflows of a small library, end to end. Valid data persists in MySQL through REST APIs, and both successful and rejected operations can be shown in Postman and in the UI.

**Target users.** Librarians and library assistants. Members are represented as records; they don't log in.

**In scope.** Book catalogue with author/publisher metadata, member registration and status management, copy-level inventory, issue and return processing, reservations, and overdue/availability reporting.

**Out of scope (per brief).** E-book hosting, fine payment gateway, RFID, authentication/security. Author is a searchable text field on `book`, which keeps the model to five entities.

### Workflow

1. **Catalogue:** add a book (ISBN, title, author, publisher, category, year), then add its physical copies (accession number, shelf, condition).
2. **Register:** create a member (membership number, name, email, phone). New members are `ACTIVE`.
3. **Issue:** pick an `ACTIVE` member and an `AVAILABLE` copy. A loan is created (due in 14 days) and the copy becomes `ISSUED`.
4. **Return:** the loan becomes `RETURNED` and the copy goes back to `AVAILABLE`, or to `MAINTENANCE` if it was returned damaged.
5. **Reserve:** when no copy of a title is free, a member can reserve it. A returned copy is held for the earliest reservation, and issuing to that member marks the reservation `FULFILLED`.
6. **Monitor:** the dashboard shows available copies, active loans and the overdue count. The overdue list shows who is late.

---

## 2. Project structure

```
LNT/
├── backend/                       Spring Boot REST API
│   ├── pom.xml
│   └── src/main/java/com/lnt/library/
│       ├── controller/            REST controllers + ApiExceptionHandler (JSON errors)
│       ├── service/               business rules, @Transactional workflows
│       ├── repository/            Spring Data JPA repositories
│       ├── model/                 JPA entities (Book, Member, BookCopy, Loan, Reservation)
│       └── dto/                   request/response records
├── frontend/                      Angular app (components, Router, Reactive Forms, HttpClient)
├── db/
│   ├── 01-schema.sql              tables, PK/FK, UNIQUE, NOT NULL, CHECK
│   └── 02-data.sql                sample data
├── postman/library.postman_collection.json   51 requests, 81 assertions
├── docs/screenshots/              submission evidence
├── docker-compose.yml             MySQL 8.4
└── .env.example                   copy to .env (gitignored)
```

---

## 3. Setup and run

**Prerequisites:** Java 21+ · Docker Desktop · Node.js 22 or 24 · (optional) Postman, MySQL Workbench

```powershell
# 1. Credentials (once). Edit .env and set your own passwords.
Copy-Item .env.example .env

# 2. Database. On first start it runs db/01-schema.sql and db/02-data.sql.
docker compose up -d

# 3. Backend on http://localhost:8080
cd backend
.\mvnw.cmd spring-boot:run

# 4. Frontend on http://localhost:4200 (new terminal)
cd frontend
npm install
npm start
```

The backend reads `DB_PASSWORD` from the root `.env`, so no secrets live in the source.

| Task | Command |
|---|---|
| Run API tests | `npx newman run postman/library.postman_collection.json` (or import it into Postman and run the collection) |
| Reset the database to seed data | `docker compose down -v` then `docker compose up -d` |
| MySQL Workbench | host `127.0.0.1`, port `3306`, user `library`, password from `.env`, schema `library` |
| Build a jar | `cd backend; .\mvnw.cmd package` gives `target/library-0.0.1-SNAPSHOT.jar` |

---

## 4. Database design

Five InnoDB tables with auto-increment primary keys, foreign keys for every relationship, UNIQUE constraints on business identifiers, NOT NULL on mandatory fields, `DATE` columns for dates, and `ENUM` columns for statuses.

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

Optional columns are marked `optional`. `loan.return_date` stays NULL until the copy is returned.

### Constraints beyond PK/FK

| Constraint | Purpose |
|---|---|
| `uq_book_isbn`, `uq_member_number`, `uq_member_email`, `uq_copy_accession`, `uq_loan_number` | Business identifiers are unique |
| `uq_loan_active_copy` on generated column `active_copy_id = IF(loan_status='ACTIVE', copy_id, NULL)` | **At most one ACTIVE loan per copy**, enforced by the database even under concurrent requests |
| `uq_reservation_active` on generated column `active_key = IF(status='ACTIVE', CONCAT(book_id,'-',member_id), NULL)` | **No duplicate ACTIVE reservation** by the same member for the same title |
| `chk_loan_dates`, `chk_res_dates` | Due/return dates are not before the issue date, and expiry is not before the reservation date |
| FKs use the default `RESTRICT` | Referenced rows can't be deleted out from under their history |

"Overdue" is derived (`loan_status = 'ACTIVE' AND due_date < today`), not stored, so it never goes stale.

---

## 5. Business rules

Each rule is checked in the service layer and returns **409 Conflict** with a readable message. Database constraints back up the rules marked ★.

| # | Rule |
|---|---|
| 1 | Issue only an `AVAILABLE` copy to an `ACTIVE` member. The copy becomes `ISSUED`, and the due date defaults to today + 14 days. |
| 2 | ★ A copy can't have two active loans. Issuing an issued copy is rejected. |
| 3 | Return sets the loan to `RETURNED` with today's return date. The copy goes to `AVAILABLE`, or to `MAINTENANCE` if `damaged=true`. A returned loan can't be returned again. |
| 4 | Reserve only if the member is `ACTIVE` and no copy is free (available copies ≤ existing active holds). Expiry defaults to today + 7 days. |
| 5 | ★ One active reservation per member per title. |
| 6 | Copies needed to cover other members' reservations can't be issued to someone else. Issuing to the reserving member marks their reservation `FULFILLED`. |
| 7 | `ISSUED` status is controlled only by issue/return. A copy edit can't set it or clear it. |
| 8 | Only `ACTIVE` loans can be renewed (`PUT /api/loans/{id}` with a new due date). |

### Delete and status rules

| Entity | `DELETE` behaviour |
|---|---|
| Book | Hard delete only if it has **no copies** (and no reservations). Otherwise 409. |
| BookCopy | Hard delete only if it was **never loaned**. Otherwise 409; mark it `LOST`/`MAINTENANCE` instead. |
| Member | **Soft delete**: status becomes `INACTIVE` and history is kept. Rejected while the member has active loans. |
| Loan | **Not allowed (405)**. A loan is closed by returning it. |
| Reservation | **Soft delete**: status becomes `CANCELLED`. Only `ACTIVE` reservations can be cancelled. |

---

## 6. REST API

Base URL `http://localhost:8080/api`. JSON in and out, dates as `yyyy-MM-dd`.

| Resource | Endpoints |
|---|---|
| Books | `GET /books?q=` (search title/author/ISBN/category) · `GET /books/{id}` · `POST /books` · `PUT /books/{id}` · `DELETE /books/{id}` |
| Members | `GET /members?q=` (search name/email/number) · `GET /members/{id}` · `POST /members` · `PUT /members/{id}` · `DELETE /members/{id}` → INACTIVE |
| Book copies | `GET /book-copies?bookId=&status=` · `GET /book-copies/{id}` · `POST /book-copies` · `PUT /book-copies/{id}` · `DELETE /book-copies/{id}` |
| Loans | `GET /loans?memberId=&copyId=&status=&overdue=true` · `GET /loans/{id}` · `POST /loans` (issue) · `PUT /loans/{id}` (renew) · `PUT /loans/{id}/return?damaged=` |
| Reservations | `GET /reservations?memberId=&bookId=&status=` · `GET /reservations/{id}` · `POST /reservations` · `PUT /reservations/{id}` · `DELETE /reservations/{id}` → CANCELLED |
| Dashboard | `GET /dashboard` gives `{ totalBooks, totalCopies, availableCopies, activeLoans, overdueLoans, activeMembers, activeReservations }` |

**Request bodies**

| Call | Body |
|---|---|
| `POST/PUT /books` | `{ "isbn": "9780132350884", "title": "...", "authorName": "...", "publisher": "...", "category": "...", "publicationYear": 2008 }` |
| `POST/PUT /members` | `{ "membershipNumber": "M-1005", "fullName": "...", "email": "...", "phone": "9800000005", "joinDate": "2026-11-26", "memberStatus": "ACTIVE" }` |
| `POST/PUT /book-copies` | `{ "bookId": 1, "accessionNumber": "ACC-0008", "shelfLocation": "A1-01", "copyStatus": "AVAILABLE", "conditionNotes": "New" }` |
| `POST /loans` | `{ "copyId": 1, "memberId": 1, "dueDate": "2026-12-10" }` (dueDate optional) |
| `PUT /loans/{id}` | `{ "dueDate": "2026-12-20" }` |
| `POST /reservations` | `{ "bookId": 2, "memberId": 1, "expiryDate": "2026-12-03" }` (expiryDate optional) |
| `PUT /reservations/{id}` | `{ "expiryDate": "2026-12-05", "reservationStatus": "ACTIVE" }` |

**Status codes:** `200` OK · `201` Created · `204` deleted · `400` validation failed · `404` not found · `405` method not allowed · `409` business rule or uniqueness conflict.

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

## 7. Testing and results

`postman/library.postman_collection.json` runs 51 requests in order with 81 assertions. It creates its own data with unique values, so it can be re-run at any time.
**Latest run: 51/51 requests and 81/81 assertions passed.**

### Common tests

| Test case | Steps / input | Expected result | Actual result |
|---|---|---|---|
| Create/read | Create a book, search it, open by id (requests 02, 05, 07) | Record persists and is displayed | Pass |
| Update | Change a book's publisher and a member's phone (06, 15) | Updated value persists after re-reading | Pass |
| Delete/status | Delete an unused copy and book (47, 49); deactivate a member (44); cancel a reservation (34) | Record removed or status changed as designed | Pass |
| Invalid input | Bad ISBN, blank title, year 3000; bad email/phone (03, 14); unknown status filter (43) | 400 with field errors, no row saved | Pass |
| Business rule | Issue an issued copy (17); delete a book with copies (20); reserve while a copy is available (27) | Operation rejected with 409 | Pass |

### Project scenarios (brief §9)

| Scenario | Requests | Result |
|---|---|---|
| Create a book and two copies; register a member | 02, 09, 10, 12 | Pass |
| Issue a copy; its status changes to ISSUED | 16, 18 | Pass |
| Issue the same copy again; rejected | 17 | Pass (409 "Copy … is ISSUED, not AVAILABLE") |
| Return the copy; it is available again (or MAINTENANCE if damaged) | 24, 37 | Pass |
| Create a reservation; it appears in member and title history | 29, 31, 32 | Pass |

---

## 8. Screenshots

Saved in `docs/screenshots/`:

1. `1-project-setup.png`: Angular and Spring Boot project structure and config files
2. `2-dashboard.png`: dashboard and navigation
3. `3-create.png`: create form and the newly saved record
4. `4-read-list.png`: searchable list and detail page
5. `5-update.png`: editing a record and the persisted value
6. `6-delete-status.png`: permitted delete or status change, and the resulting list
7. `7-postman.png`: Postman GET, POST, PUT and DELETE requests with responses
8. `8-database.png`: MySQL tables, sample rows and foreign keys

---

## 9. Troubleshooting

| Symptom | Fix |
|---|---|
| Backend: `Communications link failure` | MySQL isn't running. Start Docker Desktop, then `docker compose up -d`. |
| `mvnw` fails with "Access denied" while renaming `apache-maven-…` | Antivirus is locking the freshly unpacked files. Run the command again, or unpack the Maven 3.10.1 zip into `%USERPROFILE%\.m2\wrapper\dists\apache-maven-3.10.1\<hash>` yourself. |
| Port 3306 already in use | A local MySQL is running. Stop it, or change the host port in `docker-compose.yml` and the URL in `application.properties`. |

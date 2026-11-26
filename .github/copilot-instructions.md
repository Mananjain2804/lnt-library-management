# Copilot instructions: Library Catalog, Membership and Lending System

This repo is a graded project submission. It is an Angular 22 frontend that calls a Spring Boot 4.2 REST API, with MySQL persistence. Staff (librarians and assistants) sign in and manage books, physical copies, members, loans (issue/renew/return) and reservations.

## State of the repo
- **Done and tested:** `backend/` (controller → service → repository, Spring Security, Flyway migrations in `backend/src/main/resources/db/`), `frontend/` (all pages, login, role-aware UI), `postman/` (91 requests, all passing).
- `README.md` is the source of truth: ER diagram, business rules, security and role matrix, concurrency design, API summary.

## Rules
- Don't modify `backend/` or `postman/` unless the user explicitly asks. If the frontend seems to need an API change, say so instead.
- Never open, print or commit `.env` (DB password and staff logins).
- Schema changes go in a **new** Flyway migration (`V4__...sql`); never edit an applied one.
- Frontend: Angular only (standalone components, Router, Reactive Forms, typed `HttpClient` services, Bootstrap 5 CSS, signals). **No React, no JSON Server, no mock data.** All data comes from `/api/...` (dev proxy to `http://localhost:8080`).
- **Angular 22 components are OnPush by default.** Template state that changes after an HTTP call must be a signal, or the view won't update.
- **Auth:** every page except `/login` is behind `authGuard`; catalogue edit pages also use `librarianGuard`. Hide actions the role can't perform with `auth.isLibrarian()` (`services/auth.ts`). The API enforces roles anyway.
- **CSRF** is automatic (HttpClient echoes the `XSRF-TOKEN` cookie). Don't add custom headers or disable it.
- **Optimistic locking:** every entity has a `version`. Edit forms must keep the version they loaded and send it back on PUT; a 409 "changed by someone else" means reload.
- Show backend error messages to the user: `ApiError.message` for 401/403/404/409, and `ApiError.fieldErrors` under form inputs for 400.
- Business rules are enforced by the backend (409 responses). The UI may hide impossible actions, but must not re-implement or bypass the rules.
- The machine is Windows with PowerShell. Don't commit unless asked.

## Run
```powershell
docker compose up -d                              # MySQL (localhost only)
cd backend; .\mvnw.cmd spring-boot:run            # API on :8080, Flyway migrates on start
cd frontend; npm start                            # UI on :4200, sign in with a login from .env
cd frontend; npx ng test --watch=false            # frontend unit tests
```
API tests need the staff logins from `.env`; the full Newman command is in README §9.

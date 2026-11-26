# Copilot instructions: Library Catalog, Membership and Lending System

This repo is a graded project submission. It is an Angular frontend that calls a Spring Boot REST API, with MySQL persistence. Users are librarians managing books, physical copies, members, loans (issue/return) and reservations.

## State of the repo
- **Done and tested:** `backend/` (Spring Boot 4.2, Java 21, controller → service → repository), `db/` (MySQL schema + seed, run by `docker-compose.yml`), `postman/` (51 requests, all passing).
- **In progress:** `frontend/` (Angular). The full spec is in `FRONTEND_PROMPT.md`.
- `README.md` holds the ER diagram, business rules, delete/status rules and the API summary. Treat it as the source of truth.

## Rules
- Don't modify `backend/`, `db/` or `postman/` unless the user explicitly asks. If the frontend seems to need an API change, say so instead of editing the backend.
- Never open, print or commit `.env` (it holds database passwords).
- Frontend: Angular only (standalone components, Router, Reactive Forms, typed `HttpClient` services, Bootstrap 5 CSS). **No React, no JSON Server, no mock or in-memory data.** All data comes from `/api/...`, which the dev-server proxy forwards to `http://localhost:8080`.
- Show backend error messages to the user: `ApiError.message` for 404/409, and `ApiError.fieldErrors` under form inputs for 400.
- Business rules are enforced by the backend (409 responses). The UI may disable impossible actions, but must not re-implement or bypass the rules.
- No authentication (out of scope).
- The machine is Windows with PowerShell. Don't commit unless asked.

## Run
```powershell
docker compose up -d                              # MySQL
cd backend; .\mvnw.cmd spring-boot:run            # API on :8080
cd frontend; npm start                            # UI on :4200
npx newman run postman/library.postman_collection.json   # API tests
```

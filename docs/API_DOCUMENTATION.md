# API Documentation (Architecture Specification) — FAMILY TREE BRANCH

**Base Path:** `/api/v1/`  
**Format:** JSON (`application/json; charset=utf-8`)  
**Schema Contract:** Auto-generated OpenAPI 3.1 via `drf-spectacular` (used to generate TypeScript types for Next.js and Dart models later)

---

## 1. Authentication Strategy

| Client | Mechanism | Why |
| --- | --- | --- |
| **Web (Next.js)** | Short-lived JWT Access Token (15 min) + Rotating Refresh Token (14 days) in `HttpOnly`, `Secure`, `SameSite=Lax` cookies + Django CSRF token on mutations | Protects tokens from XSS JavaScript theft |
| **Android (Flutter)** | Short-lived JWT Access Token in memory + Rotating Refresh Token stored in Android Keystore (`flutter_secure_storage`) | Native mobile apps don't rely on browser cookies |

Reuse of a revoked refresh token immediately **revokes the entire session family** and logs a security event.

---

## 2. Standard Conventions

- **Pagination:** Cursor pagination (`?cursor=...&page_size=25`, max 100) for large lists (`members`, `audit_logs`, `notifications`, `search`).
- **Filtering:** Query params (`?branch_id=`, `?is_living=`, `?birth_decade=1950`, `?native_place_id=`).
- **Idempotency:** Critical mutations (`invitations/accept`, `media/complete`, `exports`) accept an optional `Idempotency-Key` header.
- **Error Format (Consistent JSON Envelope):**
  ```json
  {
    "error": {
      "code": "PRIVACY_ACCESS_DENIED",
      "message": "You do not have permission to view this living member's profile.",
      "details": {},
      "request_id": "req_01J..."
    }
  }
  ```
- **Privacy Guarantee:** Every public endpoint uses an explicit **allowlist Public Serializer** — never exposes email, phone, DOB, address, living details, minors, or private notes.

---

## 3. Backend API Modules

### A. Auth & Account (`/api/v1/auth/`, `/api/v1/me/`)
- `POST /auth/register` — Create user account (rate limited)
- `POST /auth/verify-email` — Verify email token
- `POST /auth/login` — Issue access + rotating refresh session
- `POST /auth/refresh` — Rotate refresh token
- `POST /auth/logout` — Revoke current session
- `POST /auth/password-reset/request` & `/confirm`
- `GET /me` · `PATCH /me` — Current user profile & language preference
- `GET /me/sessions` · `DELETE /me/sessions/{id}` — Active devices
- `GET /me/consents` · `POST /me/consents` — Consent grant/withdrawal
- `POST /me/data-export` — Request full personal data export (DPDP)
- `POST /me/delete-account` — Trigger erasure/anonymization workflow

### B. Families & Branches (`/api/v1/families/`)
- `GET /families` · `POST /families` — List my families / create family
- `GET /families/{family_id}` · `PATCH /families/{family_id}` · `DELETE /families/{family_id}` (soft delete)
- `POST /families/{family_id}/transfer-ownership` — Owner succession
- `GET /families/{family_id}/branches` · `POST /families/{family_id}/branches`
- `PATCH /families/{family_id}/branches/{branch_id}` · `DELETE /...`
- `GET /families/{family_id}/memberships` · `PATCH /families/{family_id}/memberships/{id}` (role/branch/status)
- `GET /families/{family_id}/dashboard-stats` — Admin summary KPIs

### C. Members & Places (`/api/v1/families/{family_id}/members/`, `/api/v1/places/`)
- `GET /families/{family_id}/members` — List (privacy filtered)
- `POST /families/{family_id}/members` — Create member (living by default)
- `GET /families/{family_id}/members/{member_id}` — Detailed profile (field-level redacted by policy)
- `PATCH /families/{family_id}/members/{member_id}` — Edit profile
- `DELETE /families/{family_id}/members/{member_id}` — Soft delete (30-day trash)
- `POST /families/{family_id}/members/{member_id}/names` — Manage multi-script / maiden / alias names
- `POST /families/{family_id}/members/{member_id}/restore` — Restore from trash
- `POST /families/{family_id}/members/merge` — Human-approved merge (Admin/Owner only)
- `GET /places/search?q=...` — Ancestral place autocomplete

### D. Relationships & Tree Graph (`/api/v1/families/{family_id}/`)
- `GET /families/{family_id}/tree?root={member_id}&up=3&down=3&branch={id}` — Bounded safe subgraph JSON (Redis cached)
- `GET /families/{family_id}/relationship-path?from={a}&to={b}` — Shortest path + Indian/English relation hint
- `POST /families/{family_id}/relationships` — Create `PARENT_OF` / `PARTNER_OF` (transaction + cycle check)
- `PATCH /families/{family_id}/relationships/{id}` · `DELETE /...`
- `GET /families/{family_id}/relationships/{id}/evidence` · `POST /...`
- `GET /families/{family_id}/relationships/{id}/history` — Immutable edit trail

### E. Invitations, Claiming & Connected Networks
- `POST /families/{family_id}/invitations` — Create expiring invite (optionally bound to a `member_id` for claiming)
- `GET /families/{family_id}/invitations` · `DELETE /.../{id}` (revoke)
- `POST /invitations/preview` — Safe metadata preview using invite token
- `POST /invitations/accept` — Accept invite / submit join or claim request
- `GET /families/{family_id}/connections` · `POST /families/{family_id}/connections` — Propose cross-family link
- `POST /families/{family_id}/connections/{id}/approve` · `/reject` — Mutual admin decision

### F. Search (`/api/v1/search/`, `/api/v1/families/{family_id}/search/`)
- `GET /families/{family_id}/search?q=...&branch=&place=&status=&decade=` — Multi-script, fuzzy, phonetic search
- `GET /public/search?q=...` — Strictly published **deceased** public ancestors only (strict rate limit!)

### G. Stories, Events & Media Archive
- `GET/POST /families/{family_id}/stories` · `GET/PATCH/DELETE /.../{story_id}`
- `GET/POST /families/{family_id}/events` · `GET/PATCH/DELETE /.../{event_id}`
- `POST /families/{family_id}/events/{event_id}/rsvp`
- `POST /media/upload-request` — Validate quota/MIME & return Presigned S3 PUT URL
- `POST /media/{media_id}/complete` — Trigger Celery verify/EXIF-strip/thumbnail job
- `GET /media/{media_id}/download-url` — Short-lived authorized GET URL (never permanent public bucket URLs for private media!)
- `DELETE /media/{media_id}`

### H. Notifications, Governance, Exports, AI & Audit
- `GET /notifications` · `POST /notifications/{id}/read` · `POST /notifications/read-all`
- `GET/POST /families/{family_id}/verification-requests` · `POST /.../{id}/review`
- `POST /reports` · `GET /families/{family_id}/reports`
- `POST /families/{family_id}/exports` (GEDCOM / JSON / CSV / PDF job) · `GET /data-jobs/{job_id}`
- `POST /families/{family_id}/imports/preview` (dry-run conflict report) · `POST /imports/commit`
- `GET /families/{family_id}/ai-suggestions` (duplicate & bridge suggestions)
- `POST /families/{family_id}/ai-suggestions/{id}/approve` · `/dismiss` *(strictly human action!)*
- `GET /families/{family_id}/audit-logs` — Admin/Owner paginated viewer

### I. System Health
- `GET /health/live` — Liveness probe
- `GET /health/ready` — DB + Redis + Storage readiness check (no internal secrets returned)

---

## 4. Rate Limiting Tiers (Redis-Backed)

| Endpoint Tier | Limit (Initial Default) |
| --- | --- |
| Auth (`login`, `register`, `password-reset`) | `10 / min` per IP + progressive account backoff |
| Invitations (`preview`, `accept`) | `15 / min` per IP |
| Public Search | `20 / min` per IP |
| Authenticated Read APIs | `120 / min` per user |
| Tree & Authenticated Search | `60 / min` per user |
| Media Upload Requests | `30 / hour` per user (plus family storage quota) |
| Exports / Imports / AI triggers | `5 / hour` per family |

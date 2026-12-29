# Security, Privacy & Scalability Guidelines — FAMILY TREE BRANCH

---

## 1. Core Security & Privacy Principles

1. **Living People Are Private by Default:** Newly created members default to `is_living = true` and `default_visibility = FAMILY_ONLY` (never `PUBLIC`).
2. **Strict Minor Protection:** Any member under 18 (or flagged `is_minor = true`) cannot be set to `PUBLIC`, requires verified guardian authorization for media/public flags, and hides exact DOB & location outside guardian/authorized family roles.
3. **Centralized Allowlist Authorization:** Every view calls `VisibilityPolicyService` + object-level permission checks. Public endpoints use dedicated **allowlist** serializers so newly added sensitive fields can never leak accidentally.
4. **AI Never Auto-Approves:** AI suggestions live in `ai_suggestions` with `status = PENDING`. AI cannot create/edit `relationships`, merge `members`, or read private living profiles from unauthorized families.
5. **Sensitive Document Guardrail:** Warn users explicitly **not** to upload Aadhaar, PAN, Passport, voter IDs, or bank documents.
6. **Zero Secrets in Git:** All credentials live in environment variables / secret manager. Commit only `.env.example` with dummy placeholders.

---

## 2. Technical Security Controls

| Threat | Mitigation |
| --- | --- |
| **SQL Injection** | Django ORM parameterized queries everywhere; Recursive CTEs use strict parameter bindings (`%s` placeholders), never string concatenation. |
| **XSS (Cross-Site Scripting)** | React auto-escaping, sanitized Markdown rendering (DOMPurify / server allowlist), strict Content-Security-Policy (CSP), `HttpOnly` auth cookies. |
| **CSRF** | Django CSRF protection on cookie-authenticated mutations, `SameSite=Lax`, explicit allowed origins (`CORS_ALLOWED_ORIGINS`). |
| **Broken Object-Level Auth (IDOR)** | Every endpoint verifies `member.family` membership & role *on the target UUID*. Knowing a UUID never grants access. |
| **Password Attacks** | Argon2id password hashing (Django `Argon2PasswordHasher`), min length/breach checks, rate limits, exponential login backoff. |
| **Token Theft / Replay** | Short-lived JWT (15m), rotating refresh tokens hashed in DB, reuse detection revokes entire session family. |
| **Malicious Media Uploads** | Upload to quarantine S3 prefix via presigned URL → Celery verifies magic bytes (not just file extension!), size limit, strips EXIF/GPS metadata, generates safe re-encoded thumbnails, optional ClamAV scan hook before moving to private bucket. |
| **Abuse / Scraping** | Redis rate limits, cursor pagination caps, public search returns deceased-only summaries, never expose sequential integer IDs. |
| **Audit Tampering** | Append-only `audit_logs` capturing actor, action, target, IP, and timestamp (never log passwords, tokens, or raw private notes). |
| **Dependency Vulnerabilities** | `pip-audit` + `npm audit` + Dependabot/GitHub security alerts during CI. |

---

## 3. Compliance Readiness (India DPDP Act 2023 + Global Diaspora)

- **Purpose-Limited Consent (`consent_records`):** Clear, plain-language consent before storing personal details, sharing across connected families, or uploading photos of others.
- **Notice in Plain & Local Languages:** Privacy notice localized alongside UI languages.
- **Right to Access & Export:** Self-service JSON/data export via `/api/v1/me/data-export`.
- **Right to Erasure:** Self-service deletion/anonymization workflow that removes personal identifiers while keeping structural tree placeholders where needed for other living relatives.
- **Parental / Guardian Consent:** Explicit guardianship records (`guardianships`) for minors, aligning with DPDP verifiable parental consent requirements.
- **Data Residency Option:** Choose an Indian cloud region (e.g., Mumbai `ap-south-1`) for PostgreSQL & S3 storage when launching for India-first users.

---

## 4. Security, Privacy & Scalability Risk Register

| ID | Risk | Severity | Likelihood | Mitigation Strategy |
| --- | --- | :---: | :---: | --- |
| **R-01** | **Cross-family privacy leak** (living member joins Family A & B; private info in A leaks to B) | Critical | Medium | Separate canonical `members` from family-scoped `family_memberships`, stories, notes, and media. Enforce `family_id` scope in `VisibilityPolicyService`. |
| **R-02** | **Accidental public exposure of living/minor data** | Critical | Medium | Living-by-default flags, DB check blocking `PUBLIC` on minors, allowlist-only public serializers, automated leak tests in CI. |
| **R-03** | **Super-node / massive tree crashes browser or DB** (e.g., 50,000-member community tree) | High | High | Always fetch bounded viewport (max 150 nodes, depth 3), Redis versioned cache, lazy expansion on click. |
| **R-04** | **Relationship graph cycle** (corrupt data makes A ancestor of A, causing infinite loop) | High | Low-Med | Write-time transaction cycle check + `ARRAY[]` visited path guard inside every Recursive CTE. |
| **R-05** | **Sole Family Admin disappears / locks tree** | High | Medium | Prompt for co-admin or `successor_user_id` early; verified recovery policy in governance flow. |
| **R-06** | **Identity impersonation / fake claiming** | High | Medium | Profile claims require invite token OR Family Admin verification approval + `audit_logs` entry. |
| **R-07** | **Users upload Aadhaar/PAN/sensitive IDs as "evidence"** | High | High | Clear UI warning before upload, upload policy notice, moderation report button, admin deletion capability. |
| **R-08** | **EXIF GPS leaks home addresses from family photos** | High | High | Strip EXIF/GPS metadata inside Celery worker before making processed images viewable. |
| **R-09** | **Indian name search misses matches** (spelling & script variants) | Medium | High | Store multi-script `member_names` + normalized transliteration + PostgreSQL `pg_trgm` fuzzy search. |
| **R-10** | **Media storage & bandwidth cost spike** (large raw videos) | Medium | Medium | Strict per-family quotas, compressed thumbnails/previews, direct S3/CDN delivery (no bandwidth through Django), Cloudflare R2 option (zero egress fees). |
| **R-11** | **AI false-positive duplicate merges corrupt real families** | Critical | High (if automated) | Hard rule: AI **only** inserts `PENDING` suggestions with explanation; humans review & approve inside audited transaction. |
| **R-12** | **Phone/OTP abuse or SMS cost spike** (when OTP added) | Medium | Medium | Strict rate limits, captcha on abuse threshold, budget alerts on SMS provider. |
| **R-13** | **Python 3.13 wheel compatibility surprises** | Low | Low-Med | Verify Django/library versions during Phase 1; Docker pins an exact tested Python image (`3.12-slim` or `3.13-slim`). |

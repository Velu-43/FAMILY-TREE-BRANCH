# Changelog

All notable changes to **FAMILY TREE BRANCH** will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning.

## [2.5.0-roots-relics-ui-complete] - 2026-12-30

### Added & Polished
- Completed **ROOTS & RELICS** heritage styling on remaining inner web components:
  - `web/src/components/FamilyTreeCanvas.tsx` (forest-green/cream/gold node cards, dark-mode CSS vars, `Compass` focus icon replacing `Sparkles`, `#183B2D` parent edges, `#C9A45C` dashed spouse edges).
  - `web/src/components/FamilyAdminExtras.tsx` (serif headings, muted gold accents, dark-mode-safe dividers for Branches, RBAC Roles, Verification Queue, Trash, and Audit Logs).
- Rebranded **Flutter Android app** (`mobile/`) to **ROOTS & RELICS** (`theme.dart`, `main.dart`, `login_screen.dart`, `dashboard_screen.dart`, `test/smoke_test.dart`) with Deep Forest Green `#183B2D`, Warm Cream `#F7F0E3`, Limestone `#EAE3D3`, and Muted Gold `#C9A45C`.

### Verified
- `npm --prefix web run typecheck`: `0 errors`.
- `flutter analyze --no-fatal-infos`: `0 errors, 0 warnings` (10 Flutter 3.47+ info-level deprecation notices).
- `flutter test`: **`All tests passed!`** (`App launches on Login screen with privacy notice`).
- Zero `FAMILY TREE BRANCH` strings left in `mobile/lib/`.

## [2.4.0-roots-relics-full-web-redesign] - 2026-12-30

### Added & Redesigned
- Added shared `RootsShell` (`web/src/components/roots/RootsShell.tsx`), `RootsPublicHeader` (`web/src/components/roots/RootsPublicHeader.tsx`), and `usePathname()`-aware active navigation in `RootsSidebar.tsx`.
- Upgraded global `.card`, `.btn-primary`, `.btn-secondary`, and `.input-field` classes in `web/src/app/globals.css` to the ROOTS & RELICS heritage palette (Deep Forest Green `#183B2D`, Warm Cream `#F7F0E3`, Limestone `#EAE3D3`, Muted Gold `#C9A45C`, Light/Dark CSS variables).
- Redesigned **all remaining 11 Next.js pages** under the ROOTS & RELICS shell and branding: `/families/[familyId]`, `/tree`, `/search` (now reads `?q=` from top nav search bar), `/archive`, `/relationships`, `/network`, `/members/[memberId]`, `/notifications`, `/settings`, `/privacy` (updated Section 3 to Zero-AI Commitment), and `/terms`.
- Updated global HTML `<title>` in `web/src/app/layout.tsx` to `ROOTS & RELICS — Family Tree Management System`.

### Verified
- `manage.py check`: `0 issues (0 silenced)`.
- `manage.py makemigrations --check --dry-run`: `No changes detected`.
- `pytest`: **`15 passed in 2.69s`**.
- `ruff`: `All checks passed!`.
- `npm --prefix web run typecheck`: `0 errors`.
- `npm --prefix web run build`: **17/17 routes compiled cleanly** (36.2s).
- Live Next.js dev server HTTP probe: **16/16 routes returned `HTTP 200`** (`/`, `/login`, `/register`, `/forgot-password`, `/dashboard`, `/notifications`, `/settings`, `/privacy`, `/terms`, `/families/demo`, `/tree`, `/search`, `/archive`, `/relationships`, `/network`, `/members/demo`).

## [2.3.0-roots-relics-redesign-and-zero-ai-phase-a] - 2026-12-30

### Added & Redesigned
- Created the **ROOTS & RELICS — Family Tree Management System** heritage design system (`web/tailwind.config.ts`, `web/src/app/globals.css`) with Deep Forest Green `#183B2D`, Dark Moss `#263B30`, Warm Cream `#F7F0E3`, Limestone `#EAE3D3`, Muted Gold `#C9A45C`, Sage Green `#A4A88B`, and Text `#292D29`, including Light/Dark heritage mode toggle and offline-resilient serif/sans font stacks.
- Added reusable heritage UI components in `web/src/components/roots/`: `HeritageArtwork.tsx`, `RootsSidebar.tsx`, `RootsTopNav.tsx`, `TreePreviewCard.tsx`, and `FamilyCalendarCard.tsx`.
- Redesigned **Dashboard** (`/dashboard`), **Landing** (`/`), **Login** (`/login`), **Register** (`/register`), and **Forgot Password** (`/forgot-password`) with 100% real backend API wiring, 6-language support, and zero AI widgets.

### Changed (Phase A Safe AI Disable)
- Commented out `apps.ai_assist.urls` in `backend/config/urls.py` so AI suggestion endpoints return `404` without deleting existing database tables, migrations, or records.
- Removed the AI Duplicate Suggestions panel, AI scan/decision handlers, and `AI Pending Review` stat tile from `web/src/app/families/[familyId]/page.tsx` (replaced with real `Pending Invites` count).
- Updated `test_invitations_ai_human_approval_export_and_erasure` in `backend/tests/test_core_flows.py` to verify AI suggestion endpoints return `404`.

### Verified
- `npm --prefix web run typecheck`: `0 errors`.
- `backend\.venv\Scripts\pytest.exe backend\tests -c backend\pytest.ini`: **`15 passed`**.
- `backend\.venv\Scripts\ruff.exe check backend\apps backend\config backend\tests`: `All checks passed!`.
- Live Next.js dev server HTTP probes: `/`, `/login`, `/register`, `/forgot-password`, and `/dashboard` all returned `HTTP 200`.

## [2.2.0-android-apk-built] - 2026-12-30

### Verified
- Moved Gradle cache to `D:\.gradle` (`GRADLE_USER_HOME=D:\.gradle`) and cleared `Android\Sdk\.temp` after `C:` hit `0.02 GB` free.
- Set `JAVA_TOOL_OPTIONS=-Djava.net.preferIPv4Stack=true` to bypass IPv6 timeout downloading Gradle `9.5.0`.
- Successfully built real Android debug APK via `flutter build apk --debug`: `mobile\build\app\outputs\flutter-apk\app-debug.apk` (342.7s, exit code `0`).

## [2.1.0-docker-and-flutter-verified] - 2026-12-30

### Fixed & Verified
- Replaced restricted `minio/minio` Docker image with open-source **`rustfs/rustfs:latest`** (Apache 2.0 drop-in S3 replacement) in `infra/docker-compose.yml` & `scripts/setup-docker.ps1`.
- Started full live Docker stack (**PostgreSQL 16**, **Redis 7**, **RustFS S3**), migrated all 27 tables, seeded demo family, and verified `/api/v1/health/ready` returns `{"database":"ok","cache":"ok"}`.
- Verified **Flutter `3.50.4` (stable) / Dart `3.14.4`** at `C:\src\flutter` (added to User PATH): upgraded `intl` → `^0.20.3`, fixed `CardTheme` → `CardThemeData` and `DropdownButtonFormField.value` → `initialValue`.
- Generated official `mobile/android/` Gradle/Manifest platform project (`com.familytreebranch.family_tree_branch_mobile`) and removed template counter test.
- Verified **`flutter pub get`**, **`flutter analyze --no-fatal-infos`** (0 errors, 0 warnings), and **`flutter test`** (`All tests passed!`).
- Confirmed GitHub Actions **CI #3 (`47e290e`) passed green** across both `backend` (PostgreSQL 16) and `web`.

## [2.0.0-final-local] - 2026-12-30

### Added
- Built dedicated **Advanced Family Search & Path Finder Page** (`/families/[familyId]/search`) with multi-script search, Living/Deceased, Decade, and Branch filters, plus step-by-step **"How Are They Related?"** path visualization.
- Linked `/search` from the Family Dashboard header.
- Regenerated `backend/openapi-schema.yaml` covering all latest endpoints (`CSV` export, `trash`, `restore`, `guardianships`, `stories/<id>`, `events/<id>`) with **0 `operationId` collisions**.

### Verified
- `scripts\check-all.ps1`: `0 issues`, `No changes detected`, **`15 passed in 2.13s`**, `ruff: All checks passed!`, `tsc: 0 errors`, `next build: 17/17 routes compiled in 4.7s`.

## [1.4.0-flutter-complete-scaffold] - 2026-12-30

### Added
- Completed Flutter Android feature screens wired to `/api/v1/`: `members_screen.dart` (search + living/deceased filter), `stories_screen.dart`, `notifications_screen.dart`, and `settings_screen.dart` (6-language sync + logout), plus updated `dashboard_screen.dart` & `router.dart`.
- Added `mobile/analysis_options.yaml`, widget smoke test (`mobile/test/smoke_test.dart`), updated `mobile/README.md`, and one-click `scripts/setup-flutter.ps1` (runs `flutter doctor`, `pub get`, `analyze`, `test`, `build apk --debug`).

### Verification Note
- Detected Android SDK at `%LOCALAPPDATA%\Android\Sdk` and `winget.exe` available; Flutter SDK itself is **not installed yet**, so `flutter analyze`/`test`/`build` have NOT been run locally yet.

## [1.3.0-guardianship-and-inline-edit] - 2026-12-30

### Added
- Added **Minor Guardianship API** (`GET/POST /families/{id}/members/{member_id}/guardianships`, `DELETE /.../{guardianship_id}`) enforcing `is_minor=True`, active family-member check, admin-only mutations, and audit logging.
- Added **Minor Guardians** management panel on the Member Detail page (`/families/[familyId]/members/[memberId]`) shown when `is_minor=True`.
- Added **inline Edit forms** for **Stories** and **Events** on the Family Dashboard wired to `PATCH /stories/{id}` and `PATCH /events/{id}`.
- Added `test_minor_guardianship_controls_and_security` in `backend/tests/test_content_and_trash.py`.

### Verified
- `scripts\check-all.ps1`: `0 issues`, `No changes detected`, **`15 passed in 2.34s`**, `ruff: All checks passed!`, `tsc: 0 errors`, `next build: 16/16 routes compiled in 4.2s`.

## [1.2.0-content-crud-branch-trash] - 2026-12-30

### Added
- Added `FamilyStoryDetailView` & `FamilyEventDetailView` (`GET/PATCH/DELETE` soft-delete with author/admin permission checks and audit logging) + delete buttons in Family Dashboard Stories & Events tabs.
- Added recoverable deleted-members trash endpoints (`GET /families/{id}/members/trash`, `POST /families/{id}/members/{member_id}/restore`) + **Deleted Members Trash** panel in `FamilyAdminExtras.tsx`.
- Added **Branch filter dropdown** alongside name, Living/Deceased, and Birth Decade filters on the Members tab.
- Added `backend/tests/test_content_and_trash.py` covering story/event edit & soft-delete, cross-family isolation, and member soft-delete → trash → restore.

### Verified
- `scripts\check-all.ps1`: `0 issues`, `No changes detected`, **`14 passed in 2.67s`**, `ruff: All checks passed!`, `tsc: 0 errors`, `next build: 16/16 routes compiled in 4.3s`.

## [1.1.0-csv-evidence-and-filters] - 2026-12-30

### Added
- Added **CSV member export** (`POST /api/v1/families/{id}/exports`, `format="CSV"`) with Excel/Sheets **formula-injection protection** (neutralizes leading `=`, `+`, `-`, `@`, `\t`, `\r`) and wired **Export CSV** button in the Admin tab.
- Built **Relationship Evidence & History Page** (`/families/[familyId]/relationships`) with evidence citation attachment (`ORAL_HISTORY`, `FAMILY_RECORD`, `PHOTO`, `CERTIFICATE`, `PUBLIC_ARCHIVE`), admin verification requests, and immutable `RelationshipHistory` viewer.
- Added **advanced member filters** (Living/Deceased status + Birth Decade 1900s–2020s) on the Family Dashboard **Members** tab.
- Added `test_csv_export_formula_injection_safe_and_member_filters` in `backend/tests/test_media_gedcom_and_network.py`.

### Fixed
- Added autouse `cache.clear()` fixture (`backend/tests/conftest.py`) so real DRF throttles stay enabled while isolating rate-limit counters between tests.
- Hardened `scripts/check-all.ps1` with explicit `$LASTEXITCODE` checks after every step so PowerShell 5.1 never masks a failed native command.

### Verified
- `scripts\check-all.ps1`: `0 issues`, `No changes detected`, **`12 passed in 4.23s`**, `ruff: All checks passed!`, `tsc: 0 errors`, `next build: 16/16 routes compiled in 4.1s`.

## [1.0.2-launch-automation] - 2026-12-29

### Added
- Made DPDP Grievance Officer details on `/privacy` env-configurable (`NEXT_PUBLIC_GRIEVANCE_NAME`, `NEXT_PUBLIC_GRIEVANCE_EMAIL`, `NEXT_PUBLIC_GRIEVANCE_ADDRESS`) across `web/src/app/privacy/page.tsx`, `web/Dockerfile`, `infra/.env.example`, and `infra/docker-compose.prod.yml`.
- Added `scripts/setup-docker.ps1` (generates unique random `DJANGO_SECRET_KEY` into `backend/.env`, starts PostgreSQL 16/Redis 7/MinIO, migrates, and seeds).
- Added `scripts/prelaunch-check.ps1` (audits required prod env keys without printing secrets and checks `docker-compose.prod.yml`).

### Verified
- `npm --prefix web run typecheck`: `0 errors`.
- `npm --prefix web run build`: `Compiled successfully in 5.0s` (15/15 routes).
- Confirmed external blockers on this Windows host: Docker Desktop daemon stopped, no Git remote/`gh` CLI configured, Flutter SDK not installed.

## [1.0.1-openapi-polish] - 2026-12-29

### Changed
- Added `@extend_schema` annotations and explicit unique `operation_id`s across `accounts`, `core`, `families`, `members`, and `ai_assist` views.
- Regenerated `backend/openapi-schema.yaml` with **0 `operationId` collisions**.

### Verified
- `backend\.venv\Scripts\pytest.exe backend\tests -c backend\pytest.ini`: `11 passed in 2.19s`.
- `backend\.venv\Scripts\ruff.exe check backend\apps backend\config backend\tests`: `All checks passed!`.

## [1.0.0-rc1] - 2026-12-29

### Added
- Added DPDP Act 2023-aligned **Privacy Policy & Notice** (`/privacy`) and **Terms of Service** (`/terms`) pages linked from the landing footer and registration consent checkbox.
- Implemented real **Password Reset** flow (`/api/v1/auth/password-reset/request` & `/confirm` with generic anti-enumeration 200 OK, Django token validation, and full existing-session revocation on reset) + `/forgot-password` web page + `/login` link + `EMAIL_*` SMTP settings template.
- Added automated test `test_password_reset_flow_revokes_existing_sessions`.
- Added Playwright E2E smoke test spec (`web/e2e/smoke.spec.ts`, `web/playwright.config.ts`) — excluded from `tsconfig.json` until `@playwright/test` is installed.
- Added `http://localhost:3001` and `http://127.0.0.1:3001` to dev CORS/CSRF allowlist in `backend/config/settings/dev.py`.

### Verified
- `scripts\check-all.ps1`: `0 issues`, `No changes detected`, **`11 passed in 4.34s`**, `ruff: All checks passed!`, `tsc: 0 errors`, `next build: 15/15 routes compiled in 8.7s`.

## [0.9.0-launch-ready] - 2026-12-29

### Added
- Added one-click Windows PowerShell scripts: `scripts/start-dev.ps1` (migrates, seeds demo data, launches Django + Next.js) and `scripts/check-all.ps1` (runs system check, migration drift check, `pytest`, `ruff`, `tsc --noEmit`, and `next build`).
- Added Flutter `register_screen.dart` (6 languages + DPDP privacy consent) wired into `router.dart` and `login_screen.dart`.
- Initialized Git repository with verified `.gitignore` excluding secrets, `.venv/`, `node_modules/`, `.next/`, and SQLite files.

## [0.8.0-regional-i18n-and-verification] - 2026-12-29

### Added
- Expanded multilingual support to **6 languages**: English (`en`), Tamil (`ta`), Hindi (`hi`), Telugu (`te`), Malayalam (`ml`), and Kannada (`kn`) across `web/src/lib/i18n.ts`, `Navbar.tsx`, `register/page.tsx`, and backend `RegisterSerializer`.
- Added **Verification & Dispute Review Queue** UI in `web/src/components/FamilyAdminExtras.tsx` wired to `/families/{id}/verification-requests` and `/review` (`APPROVED` / `REJECTED`).

### Verified
- `backend\.venv\Scripts\pytest.exe backend\tests -c backend\pytest.ini`: `10 passed in 2.04s`.
- `backend\.venv\Scripts\ruff.exe check backend\apps backend\config backend\tests`: `All checks passed!`.
- `npm --prefix web run typecheck`: `0 errors`.
- `npm --prefix web run build`: `Compiled successfully in 8.1s` (12/12 routes on Next.js `15.5.31`).

## [0.7.0-multilingual-admin-print] - 2026-12-29

### Added
- Added **Hindi (`hi`)** translation pack alongside **English (`en`)** and **Tamil (`ta`)** in `web/src/lib/i18n.ts` and upgraded the navbar language selector to a clean 3-language dropdown (`EN` / `தமிழ்` / `हिन्दी`).
- Built modular `FamilyAdminExtras` component (`web/src/components/FamilyAdminExtras.tsx`) inside Family Dashboard Admin tab:
  - **Family Branches** list & creation UI (`POST /families/{id}/branches`).
  - **Member Roles (RBAC)** management UI (`PATCH /families/{id}/memberships/{id}`).
  - **Append-Only Audit Log Viewer** table (`GET /families/{id}/audit-logs`).
- Added **Print Tree** button on `/families/[familyId]/tree` with dedicated `@media print` CSS hiding navigation/sidebars for clean heritage tree printing.

### Verified
- `npm --prefix web run typecheck`: `0 errors`.
- `npm --prefix web run build`: `Compiled successfully in 4.6s` (12/12 routes on Next.js `15.5.31`).

## [0.6.0-prod-hardening-and-smoke-test] - 2026-12-29

### Added
- Upgraded backend production setup to `gunicorn` + `whitenoise` (Django 5.2 `STORAGES` config + `SECURE_PROXY_SSL_HEADER`) in `backend/requirements.txt`, `backend/Dockerfile`, and `backend/config/settings/prod.py`.
- Added full-stack production Docker Compose (`infra/docker-compose.prod.yml`) running PostgreSQL 16, Redis 7, Django (`gunicorn`), Celery worker, and Next.js web container.

### Fixed
- **Real bug caught by live HTTP smoke test:** `FamilyListCreateView` returned `member_count: 1` instead of `9` due to Django ORM JOIN filtering on `memberships__user=user`. Fixed in `backend/apps/families/views.py` with a separate grouped `Count("member_id", distinct=True)` lookup and added regression assertion in `test_seed_demo_family_command_and_public_tamil_search`.

### Verified
- Live HTTP WSGI smoke test against migrated + seeded DB (`127.0.0.1:8011`): `/health/live` `200`, Tamil & English public ancestor search `count=1`, living `Karthik` & minor `Aarav` blocked `count=0`, `/auth/login` `200`, `/families` `members=9`, `/tree` `nodes=7 edges=9`, `/ai-suggestions` `count=1 PENDING`.
- `backend\.venv\Scripts\pytest.exe backend\tests -c backend\pytest.ini`: `10 passed in 2.24s`.
- `backend\.venv\Scripts\ruff.exe check backend\apps backend\config backend\tests`: `All checks passed!`.

## [0.5.0-docker-ci-mobile] - 2026-12-29

### Added
- Added non-root production `Dockerfile`s for `backend/` (Python 3.12-slim) and `web/` (multi-stage Node 22-alpine).
- Added GitHub Actions CI workflow (`.github/workflows/ci.yml`) running `ruff`, `manage.py check`, migration drift check, `pytest` against a live **PostgreSQL 16** service container, and Next.js `typecheck` + `build`.
- Scaffolded Flutter Android application (`mobile/`) with Riverpod, `go_router`, `dio` auto-refresh interceptor, `flutter_secure_storage` (Android Keystore-backed EncryptedSharedPreferences), login, dashboard, and `InteractiveViewer` bounded tree screen + `mobile/README.md`.

### Verification Note
- Backend (`pytest`, `ruff`) and web (`typecheck`, `build`) verified in previous milestone `v0.4.0` (no changes made to Python or TS source files in this milestone).
- Flutter Android app is NOT compiled/analyzed locally because Flutter SDK is not installed on this Windows machine yet.

## [0.4.0-archive-notifications-demo] - 2026-12-29

### Added
- Created idempotent `seed_demo_family` management command (`apps/core/management/commands/seed_demo_family.py`, guarded against `DEBUG=False`) seeding a realistic 3-generation Indian family (*Ramanathan Ancestral Family — Madurai*) with Tamil/English names, public deceased grandparents, living private members, a protected minor, story, reunion event, notification, and 1 intentional `PENDING` duplicate suggestion.
- Built **Media Archive Page** (`/families/[familyId]/archive`) with presigned S3/MinIO upload flow, MIME/size validation, status/EXIF badges, and explicit Aadhaar/PAN/Passport guardrail warning.
- Built **Notifications Inbox Page** (`/notifications`) and added header bell icon in `Navbar.tsx` wired to live `/api/v1/notifications` endpoints.
- Added automated test verifying `seed_demo_family` idempotency, Tamil+English public search, living/minor hiding, and `PENDING` AI suggestion creation.

### Verified
- `backend\.venv\Scripts\pytest.exe backend\tests -c backend\pytest.ini`: `10 passed in 3.39s`.
- `backend\.venv\Scripts\ruff.exe check backend\apps backend\config backend\tests`: `All checks passed!`.
- `npm --prefix web run typecheck`: `0 errors`.
- `npm --prefix web run build`: `Compiled successfully` (12 routes on Next.js `15.5.31`).

## [0.3.0-media-gedcom-network] - 2026-12-29

### Added
- Added Celery media processing pipeline (`apps/media_archive/tasks.py`): magic-byte MIME verification, full EXIF/GPS metadata stripping via Pillow re-encoding, and 480px JPEG thumbnail generation.
- Wired `process_uploaded_media.delay(...)` into `MediaCompleteView` when S3 credentials are configured.
- Implemented safe GEDCOM 5.5.1 import engine (`apps/governance/gedcom_import.py`) with dry-run preview (`/imports/preview`), duplicate warnings, cycle checks, and transactional commit (`/imports/commit`) defaulting all imported members to `FAMILY_ONLY`.
- Built **Member Detail Page** (`/families/[familyId]/members/[memberId]`) supporting full profile editing, approximate date precision, calendar notes, living/minor privacy locks, soft delete, and multi-script alternate names (Tamil/Hindi/English/Maiden/Alias).
- Built **Connected Family Networks Page** (`/families/[familyId]/network`) for proposing and mutually approving cross-family links.
- Added GEDCOM dry-run preview & commit UI in Family Dashboard Admin tab, plus navigation links from member rows and the interactive tree inspector.
- Added 3 new test suites (`backend/tests/test_media_gedcom_and_network.py`): EXIF/GPS stripping + magic-byte spoofing rejection, GEDCOM preview/commit, and cross-family mutual approval privacy boundary.

### Verified
- `backend\.venv\Scripts\pytest.exe backend\tests -c backend\pytest.ini`: `9 passed in 3.66s`.
- `npm --prefix web run typecheck`: `0 errors`.
- `npm --prefix web run build`: `Compiled successfully` (10 routes built on Next.js `15.5.31`).

## [0.2.0-mvp-foundation] - 2026-12-29

### Added
- Created local infrastructure (`infra/docker-compose.yml`, `infra/.env.example`, `.gitignore`) for PostgreSQL 16, Redis 7, and MinIO.
- Built Django 5.2 + DRF modular monolith backend across 13 domain apps (`core`, `audit`, `accounts`, `roles`, `families`, `members`, `relationships`, `invitations`, `content`, `media_archive`, `notifications`, `governance`, `ai_assist`).
- Implemented UUID models, soft deletes, Argon2id hashing, rotating refresh tokens with reuse-detection revocation, DPDP consent/export/erasure, centralized `VisibilityPolicyService`, minor/living `PUBLIC` DB check constraints, cycle prevention, bounded tree viewport API, shortest relationship path finder, invitation token hashing, JSON & GEDCOM 5.5.1 exports, presigned S3 upload endpoint, and human-approved AI duplicate scanner.
- Generated initial Django migrations for all 12 model apps (`manage.py check` passed with 0 issues).
- Built Next.js 15 + React 19 + TypeScript + Tailwind CSS web application with English/Tamil switcher, landing page + public deceased search, auth, dashboard, family workspace (overview, members, stories, events, admin/invites/exports/AI review), interactive React Flow family tree canvas, and DPDP privacy settings.

### Fixed
- Fixed refresh-token reuse revocation rollback bug in `apps/accounts/services.py` caught by `test_auth_refresh_rotation_and_reuse_detection` (revocation + security audit log now commit before raising `ValueError`).
- Migrated `CheckConstraint(check=...)` to `CheckConstraint(condition=...)` for Django 6.0 compatibility (0 warnings).

### Verified
- `backend\.venv\Scripts\pytest.exe backend\tests -c backend\pytest.ini`: `6 passed in 2.12s`.
- `backend\.venv\Scripts\ruff.exe check backend\apps backend\config`: `All checks passed!`.

## [0.1.0-architecture] - 2026-12-29

### Added
- Completed initial Windows workspace and toolchain inspection (`Git 2.56.1`, `Python 3.13.5`, `Node v26.15.1`, `npm 11.21.3`, `Docker 29.10.2`; noted `Flutter`, `pnpm`, native `psql`, and `redis-server` are not installed).
- Created complete Phase 0 architecture and planning documentation under `docs/`, plus `README.md` and `CHANGELOG.md`.
- Defined full SRS including missing/India-specific requirements, modular monolith architecture, PostgreSQL schema + ER diagram, REST API modules, security/privacy/scalability risk register, and phased roadmap.
- No application code written yet — awaiting user approval on architecture and open decisions.

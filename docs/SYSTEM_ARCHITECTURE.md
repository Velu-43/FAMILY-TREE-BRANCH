# System Architecture — FAMILY TREE BRANCH

**Architecture Style:** Modular Monolith (avoiding premature microservices)  
**Clients:** Next.js Web App + Flutter Android App  
**Backend:** Django + Django REST Framework + Celery + Redis + PostgreSQL + S3-compatible Storage

---

## 1. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Client Layer"]
        Web["Web App (Next.js + React + TS)"]
        Android["Android App (Flutter)"]
    end

    subgraph Edge["Edge & Transport"]
        Proxy["Reverse Proxy / HTTPS (Nginx or Caddy / Cloud CDN)"]
    end

    subgraph Backend["Django Modular Monolith"]
        API["DRF REST API (/api/v1)"]
        Policy["Central Privacy & Permission Service"]
        Modules["Domain Apps: accounts, families, members, graph, media, content, search, ai_assist, audit"]
    end

    subgraph Async["Async Workers"]
        Celery["Celery Workers (Media, GEDCOM, Emails, AI Suggestions)"]
        Beat["Celery Beat (Reminders, Cleanup Jobs)"]
    end

    subgraph Data["Data & Storage Layer"]
        PG[("PostgreSQL (Primary Data + Recursive CTEs + Full-Text/Trigram)")]
        Redis[("Redis (Cache, Rate Limits, Celery Broker)")]
        S3[("S3-Compatible Object Storage (MinIO local / R2 or S3 prod)")]
    end

    Web --> Proxy
    Android --> Proxy
    Proxy --> API
    API --> Policy
    Policy --> Modules
    Modules --> PG
    Modules --> Redis
    Modules --> S3
    API -->|"Enqueue jobs"| Redis
    Redis --> Celery
    Beat --> Redis
    Celery --> PG
    Celery --> S3
    Web -.->|"Presigned Upload/Download"| S3
    Android -.->|"Presigned Upload/Download"| S3
```

### Why a Modular Monolith? (Beginner-Friendly Explanation)

Instead of splitting the backend into 10 separate tiny servers ("microservices"), everything lives inside **one well-organized Django project**, divided into clean folders ("modules" or "apps") that respect strict boundaries.

- **Pros now:** One codebase to run on your Windows laptop, one database transaction across tables (super important for relationship integrity!), faster development, much lower hosting cost.
- **Pros later:** Because each domain module (`members`, `graph`, `media`, `ai_assist`, etc.) has a clean service layer, if one feature (like AI matching or image processing) ever gets huge, it can be extracted into its own service without rewriting everything.

---

## 2. Technology Choices Explained

| Layer | Choice | Why This Is a Great Fit |
| --- | --- | --- |
| **Web Frontend** | Next.js + React + TypeScript + Tailwind + shadcn/ui | Fast, SEO-friendly for public landing/deceased pages, type-safe, accessible modern UI components, easy i18n (`next-intl`). |
| **Tree Canvas** | React Flow (`@xyflow/react`) + ELK.js layout *(proposed)* | Purpose-built interactive node-edge graph with smooth zoom/pan, custom React member cards, and automatic hierarchical layout. |
| **Backend API** | Python + Django + Django REST Framework | Mature security defaults (CSRF, SQLi, hashing), clean ORM + migrations, rapid API development, great Python ecosystem for future AI matching. |
| **Database** | PostgreSQL | Rock-solid ACID transactions, UUID support, JSONB for flexible metadata, **Recursive CTEs** for family trees, `pg_trgm` for fuzzy Indian name search. |
| **Cache & Broker** | Redis | Super-fast caching for tree subgraphs, rate limiting, and Celery job queuing. |
| **Background Jobs** | Celery + Celery Beat | Keeps slow work (thumbnails, EXIF stripping, GEDCOM import/export, emails, AI duplicate checks) out of web requests so the app stays snappy. |
| **Object Storage** | S3-compatible (MinIO locally; S3 / Cloudflare R2 in prod) | Never store photos/videos inside PostgreSQL! Private bucket + short-lived signed URLs protect family media. |
| **Android App** | Flutter | Smooth native-like UI, single clean codebase, strong offline caching (`Drift`/`SQLite`), great Indic font rendering. |
| **Containers** | Docker & Docker Compose | Runs PostgreSQL, Redis, and MinIO identically on your Windows laptop and in cloud production without messy local installs. |

---

## 3. Core Flows

### A. Interactive Family Tree Load (Bounded Viewport)

```mermaid
sequenceDiagram
    actor User
    participant Client as Web / Android
    participant API as Django API
    participant Policy as Privacy Policy Service
    participant Cache as Redis
    participant DB as PostgreSQL

    User->>Client: Open family tree (root = Member X, depth = 3)
    Client->>API: GET /api/v1/families/{id}/tree?root={X}&up=3&down=3
    API->>Policy: Verify membership + viewer tier
    Policy-->>API: Allowed (e.g., FAMILY_ONLY, user_id)
    API->>Cache: Lookup tree key (family, root, depth, tier, version)
    alt Cache Hit
        Cache-->>API: Serialized safe subgraph JSON
    else Cache Miss
        API->>DB: Recursive CTE (cycle-safe, max 150 nodes)
        DB-->>API: Raw nodes & edges
        API->>Policy: Redact private/minor fields per node
        API->>Cache: Store JSON (short TTL + version key)
    end
    API-->>Client: Nodes, edges, has_more_ancestors, has_more_descendants
    Client-->>User: Render smooth interactive graph
```

### B. Secure Media Upload Flow (Direct to S3 via Presigned URL)

```mermaid
sequenceDiagram
    actor User
    participant Client as Web / Android
    participant API as Django API
    participant S3 as MinIO / S3 Bucket
    participant Worker as Celery Worker
    participant DB as PostgreSQL

    User->>Client: Select family photo
    Client->>API: POST /api/v1/media/upload-request (filename, size, mime, family_id)
    API->>DB: Validate quota, role & create Media(status=PENDING)
    API-->>Client: Return short-lived Presigned PUT URL + media_id
    Client->>S3: Upload file directly to quarantine prefix
    Client->>API: POST /api/v1/media/{media_id}/complete
    API->>Worker: Enqueue process_media(media_id)
    Worker->>S3: Verify magic bytes, strip EXIF GPS, generate thumbnails, move to private prefix
    Worker->>DB: Update Media(status=READY, keys, dimensions)
    Client-->>User: Display verified photo via short-lived GET URL
```

---

## 4. Recommended Repository Folder Structure (Monorepo)

```text
FAMILY-TREE-BRANCH/
├── README.md
├── CHANGELOG.md
├── docs/                           # Complete engineering & product documentation
│   ├── PROJECT_OVERVIEW.md
│   ├── SOFTWARE_REQUIREMENTS.md
│   ├── SYSTEM_ARCHITECTURE.md
│   ├── DATABASE_DESIGN.md
│   ├── API_DOCUMENTATION.md
│   ├── SECURITY_GUIDELINES.md
│   ├── DEVELOPMENT_GUIDE.md
│   ├── TESTING_GUIDE.md
│   └── DEPLOYMENT_GUIDE.md
├── infra/                          # Docker Compose, Nginx/Caddy, scripts
│   ├── docker-compose.yml          # PostgreSQL, Redis, MinIO (local dev)
│   └── .env.example                # Template only (NEVER real secrets)
├── backend/                        # Django modular monolith
│   ├── manage.py
│   ├── pyproject.toml / requirements/
│   ├── config/                     # settings (base/dev/prod/test), urls, celery, wsgi
│   └── apps/
│       ├── core/                   # Base UUID model, pagination, exceptions, validators
│       ├── accounts/               # Users, auth, sessions, consent records
│       ├── roles/                  # Roles, permissions, centralized policy service
│       ├── families/               # Families, branches, memberships, connections
│       ├── members/                # Canonical Members, multi-script names, places, merging
│       ├── relationships/          # Relationships, evidence, history, cycle check, tree CTE
│       ├── invitations/            # Invites, join requests, profile claim tokens
│       ├── content/                # Stories, events, RSVPs
│       ├── media_archive/          # Presigned uploads, EXIF stripping, thumbnails, tags
│       ├── search/                 # Trigram/fuzzy/phonetic + transliteration search
│       ├── notifications/          # In-app notifications, email templates, digests
│       ├── governance/             # Verification requests, reports, disputes, moderation
│       ├── imports_exports/        # Async GEDCOM / JSON / CSV import & export jobs
│       ├── ai_assist/              # Human-approved duplicate & link suggestions
│       └── audit/                  # Immutable audit log recording & viewer
├── web/                            # Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
│   ├── src/
│   │   ├── app/                    # [locale]/ routes (public, auth, dashboard, families/[id]...)
│   │   ├── components/             # ui/ (shadcn), layout/, tree/, forms/, media/
│   │   ├── features/               # Domain slices (auth, family, tree, search, archive, admin)
│   │   ├── lib/                    # API client, Zod schemas, auth helpers, formatting
│   │   ├── messages/               # Translation JSON files (en.json, ta.json / hi.json...)
│   │   └── types/                  # Shared TS types generated from OpenAPI schema
│   └── public/
└── mobile/                         # Flutter Android app (added in Mobile Phase)
    ├── lib/
    │   ├── core/                   # Theme, secure storage, API client, l10n, router
    │   ├── features/               # Auth, Dashboard, Tree, Profile, Search, Stories, Events
    │   └── local_db/               # Offline cache (Drift/SQLite)
    └── android/
```

---

## 5. Backend Module Boundaries (Modular Monolith Rules)

1. **Views/Serializers** handle HTTP parsing, input validation, and output formatting only — **no raw SQL or business logic inside views**.
2. **Services (`services.py`)** hold business logic, transactions (`@transaction.atomic`), permission checks, and audit logging.
3. **Selectors (`selectors.py`)** hold read queries (like Recursive CTE tree queries and privacy-filtered member queries).
4. **Centralized Privacy Gate:** Every read of a `Member`, `Relationship`, `Story`, or `Media` passes through `roles.policies.VisibilityPolicyService` before serialization.
5. **Cross-module communication:** Call another app's `services.py` / `selectors.py` or emit domain signals/Celery tasks — avoid circular imports.

---

## 6. Frontend (Next.js) Architecture

- **App Router + Server/Client split:** Public landing page & published deceased-ancestor info use Server Components (great SEO & fast initial load); interactive tree canvas, modals, and forms use Client Components.
- **Data Fetching:** TanStack Query for caching, optimistic UI where safe, retry rules, and automatic invalidation.
- **Forms & Validation:** React Hook Form + Zod (matching backend constraints).
- **Type Safety:** Generate TypeScript API types directly from Django's OpenAPI schema (`drf-spectacular`) so frontend & backend never drift out of sync.
- **Design System (shadcn/ui + Tailwind):** Warm, trustworthy heritage palette (clean neutral canvas, deep forest/emerald or indigo primary, muted gold accents), generous spacing, readable elder-friendly typography (`Inter` + `Noto Sans Tamil` / `Noto Sans Devanagari` etc.), light + dark modes, full mobile responsiveness.
- **Key Routes:**
  - `/` Landing page · `/login` · `/register` · `/verify`
  - `/dashboard` (user's families, pending invites, upcoming events, recent activity)
  - `/families/[familyId]` (family dashboard & stats)
  - `/families/[familyId]/tree` (interactive zoomable tree canvas + side inspector drawer)
  - `/families/[familyId]/members/[memberId]` (full profile, relationships, stories, media, history)
  - `/families/[familyId]/network` (connected families & bridge requests)
  - `/families/[familyId]/search` (advanced filters & "How am I related?")
  - `/families/[familyId]/archive` (stories, photos, videos, documents)
  - `/families/[familyId]/events` (reunions, anniversaries, RSVPs)
  - `/families/[familyId]/admin` (requests, disputes, branch admins, AI suggestions, audit logs)
  - `/settings` (language, privacy defaults, consents, linked sessions, export/delete account)

---

## 7. Android (Flutter) Architecture

- **State Management:** Riverpod (clean, testable, scalable).
- **Navigation:** `go_router` with deep links for invite URLs (`https://.../invite/...`).
- **Networking:** `dio` with auth interceptor (automatic token refresh + single-flight lock).
- **Secure Storage:** `flutter_secure_storage` (backed by Android Keystore) for refresh tokens.
- **Offline Support:** `drift` (SQLite) caches viewed tree subgraphs and recent profiles so relatives can browse offline; edits clearly indicate pending/synced state.
- **Tree Canvas:** Custom `InteractiveViewer` + layered layout algorithm consuming the exact same bounded tree API as web.
- **Localization:** Flutter `gen-l10n` with `.arb` translation files matching the web keys.

---

## 8. Phased Development Roadmap

Each phase ends with working tests, updated docs, and **your approval** before moving forward.

| Phase | Milestone | Deliverable |
| --- | --- | --- |
| **Phase 0** | Architecture & Planning *(Current)* | Complete SRS, architecture, DB schema, API spec, security & risk plan |
| **Phase 1** | Foundation & Local Infra | Repo structure, Docker Compose (Postgres, Redis, MinIO), Django + DRF skeleton, Next.js skeleton, health checks, CI lint/test |
| **Phase 2** | Accounts, Roles & Privacy Core | Registration, login, rotating JWT/cookies, RBAC + central `VisibilityPolicyService`, `ConsentRecords`, `AuditLogs` |
| **Phase 3** | Families, Branches, Members & Places | Create family, branches, canonical members, multi-script names, approximate dates, ancestral places |
| **Phase 4** | Relationships & Interactive Tree | Parent/child/spouse CRUD, cycle prevention, evidence/history, Recursive CTE tree API, interactive Next.js tree UI |
| **Phase 5** | Invitations, Claiming & Family Admin | Shareable invites, join approvals, profile claiming, admin dashboard, search (`pg_trgm`), notifications |
| **Phase 6** | Connected Networks & Archive | Cross-family bridge links, stories, events & RSVPs, presigned S3 media archive + EXIF stripping + thumbnails |
| **Phase 7** | Multilingual, Export/Import & Hardening | First Indian language full pass, GEDCOM/JSON/PDF import-export, full security & DPDP deletion/export audit |
| **Phase 8** | Flutter Android App | Install Flutter, auth, dashboard, tree viewer, profiles, search, stories/events, offline cache |
| **Phase 9** | AI-Assisted Suggestions & Beta Launch | Background duplicate/bridge suggestion engine (human approval only!), performance load test, staging/prod deploy |

---

## 9. Scalability Strategy (Road to Millions of Profiles)

1. **Bounded Graph Queries:** Always query `k` hops from a root node (never fetch whole giant trees).
2. **Database Indexing:** Composite B-tree + GIN trigram + partial indexes on `(family_id, member_id)` and `is_deleted = false`.
3. **Versioned Tree Caching in Redis:** Increment a lightweight `family.tree_version` integer on mutations — instant O(1) cache invalidation!
4. **Media Offload:** Direct presigned uploads/downloads via S3/CDN keep Django servers lightweight.
5. **Async Offloading:** Heavy exports, imports, thumbnails, and AI matching never block HTTP workers.
6. **Future Growth Path (only when metrics demand it):** Read replicas for search/tree reads → table partitioning on `AuditLogs`/`Notifications` → dedicated OpenSearch index → extracted media/AI worker pool.

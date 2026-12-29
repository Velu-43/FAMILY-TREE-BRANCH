# Project Overview — FAMILY TREE BRANCH

## 1. Vision & Positioning

**FAMILY TREE BRANCH** is an **India-first, global** genealogy and connected family network platform.

Most global genealogy tools assume Western naming (First + Middle + Last name), English-only records, and isolated personal trees. Indian and diaspora families commonly have:

- Initials or patronymics instead of surnames (e.g., `S. Ramanathan`).
- Multiple scripts and spelling variations (Tamil, Hindi, Telugu, Malayalam, Kannada, Bengali, Marathi, Gujarati, Punjabi, Odia, English).
- Ancestral village / native place (*poorvigam* / *paitrik gaon*) as the true anchor of family history.
- Large extended families linked through marriages into **connected family networks**.
- Approximate historical dates, oral histories, and physical photo/paper archives.

This platform solves those realities first — while remaining completely natural for global families.

---

## 2. Primary User Personas

| Persona | Goal | Technical Comfort |
| --- | --- | --- |
| **Family Chronicler / Elder** | Preserves ancestral stories, villages, photos, and relatives in their native language | Beginner (prefers large text, clear labels, mobile-friendly) |
| **Family Admin / Organizer** | Builds the tree, approves join requests, resolves disputes, plans reunions | Intermediate |
| **Young / Diaspora Member** | Discovers relatives, learns heritage, explores "How am I related?" on web or Android | High |
| **Branch Admin** | Manages one sub-branch of a huge extended family (e.g., maternal side or one sibling's descendants) | Intermediate |
| **Guardian** | Manages privacy and visibility for children/minors in the family | Intermediate |
| **Platform Moderator / Admin** | Handles abuse reports, verification escalations, and system health | Advanced |

---

## 3. Core Product Goals

1. **Accurate Representation:** Support complex real-world relationships (biological, adoptive, step, foster, multiple marriages, unknown parents, non-surname names).
2. **Connected Networks Without Clutter:** Allow a person to exist in multiple family trees/networks via clean membership and bridge links rather than endless duplicate copies.
3. **Privacy-First Trust:** Living people are private by default; minors have guardian controls; private data never leaks to public APIs.
4. **Scalable Foundation:** Start simple (modular monolith) with clean data/query boundaries designed to grow toward millions of profiles.
5. **Multilingual & Accessible:** UI translations + multi-script name/place storage + responsive, accessible UX on both Next.js web and Flutter Android.
6. **Human-Controlled AI:** AI assists with duplicate detection and relationship suggestions, always requiring explicit human approval.

---

## 4. Non-Goals (For Initial Releases)

To avoid over-engineering early phases:

- No DNA sequencing/genomic analysis engine.
- No microservices, Kubernetes, or graph database cluster (Neo4j) on Day 1.
- No public social-media feed with ads, followers, or algorithmic virality.
- No storage of government ID numbers (Aadhaar, PAN, Passport) — explicitly discouraged.
- No automatic public scraping of external websites or social networks.

---

## 5. Assumptions & Decisions Requiring Your Approval

Please review and confirm these decisions before we begin Phase 1 implementation:

| # | Decision Area | Recommended Default | Alternative Options | Impact |
| --- | --- | --- | --- | --- |
| 1 | **Authentication Methods** | Email + password first (MVP), add Phone OTP (India-friendly) + Google OAuth in Phase 2/3 | Start with Phone OTP on Day 1 (requires SMS provider like MSG91/Twilio) | Phone OTP needs paid SMS gateway & DLT registration in India |
| 2 | **Initial Languages** | English + **1 Indian language** (e.g., Tamil or Hindi) for MVP architecture validation, then expand to 5–10 | Launch with English only first, or 3+ languages from Day 1 | Adding translation keys early is easy; testing 1 Indian script validates fonts & search |
| 3 | **Cultural Metadata Fields** | Strictly optional & private-by-default fields (Native Village, Kula/Clan, Gotra, Kuladevata, Community Notes) | Exclude Gotra/Community fields completely | Culturally valuable for many Indian users, sensitive for others |
| 4 | **Public Directory Policy** | No living person ever appears in public search; only explicitly published **deceased** ancestors (and public family summaries) | Keep entire platform invite-only during v1.0 | Invite-only simplifies launch compliance; selective deceased-only public pages enable SEO & discovery |
| 5 | **Package Manager (Frontend)** | `npm` (already installed, zero extra setup) | Install `pnpm` globally | Either works cleanly with Next.js |
| 6 | **Local Infrastructure** | Docker Compose for PostgreSQL + Redis + MinIO (S3-compatible) | Native Windows installs of Postgres/Redis | Docker keeps Windows clean and mirrors production |
| 7 | **Documentation Folder** | Keep `README.md` & `CHANGELOG.md` at root, other 9 docs in `docs/` | Put all 11 `.md` files at the root folder | Organizational preference only |
| 8 | **Monorepo vs. Multi-Repo** | Single monorepo (`backend/`, `web/`, `mobile/`, `docs/`, `infra/`) | Separate Git repos per app | Monorepo makes API contract & doc syncing much easier for a small team |
| 9 | **Python Version Note** | Local Python is `3.13.5` — verify Django & library compatibility at Phase 1 setup (or pin Python 3.12/3.13 in Docker) | Run backend strictly inside Docker (`python:3.12-slim` or `3.13-slim`) | Docker prevents host-vs-server version surprises |
| 10 | **Default Tree Visualization Library** | Evaluate **React Flow (`@xyflow/react`)** + **ELK.js / dagre** layout engine for interactive web tree | Custom D3.js / SVG engine | React Flow gives smooth pan/zoom, accessibility, and React card nodes faster |

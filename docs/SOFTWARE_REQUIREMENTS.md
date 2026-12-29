# Software Requirements Specification (SRS) — FAMILY TREE BRANCH

**Version:** 0.1.0 (Draft for Approval)  
**Status:** Architecture Planning

---

## 1. Purpose

This document defines the functional requirements, India-specific genealogy requirements, newly identified missing requirements, user roles, and non-functional requirements for **FAMILY TREE BRANCH**.

---

## 2. Core Functional Requirements (All 17 Requested Features)

| ID | Feature | Priority | Core Scope |
| --- | --- | --- | --- |
| **FR-01** | User Registration & Authentication | P0 (MVP) | Register, verify email (phone OTP later), login, logout, password reset, rotating sessions, optional 2FA (later), account deactivation & deletion |
| **FR-02** | Family Creation & Management | P0 (MVP) | Create family workspace, set visibility mode, manage `FamilyBranches`, assign co-admins, archive family, designate successor admin |
| **FR-03** | Member Profile Management | P0 (MVP) | Create/edit/archive `Member` profiles (living or deceased), profile photo, approximate dates, bio, native place, occupation, multi-script names, profile claiming |
| **FR-04** | Family Relationships | P0 (MVP) | Parent-child (biological, adoptive, foster, step), spouse/partner (current, former, widowed, date-bounded), derived siblings/extended relatives, cycle prevention, evidence & history |
| **FR-05** | Interactive Family Tree Visualization | P0 (MVP) | Bounded lazy-loading interactive graph (pan, zoom, collapse/expand, focus any person as root, highlight path to "Me", generation badges, branch color coding) |
| **FR-06** | Connected Family Networks | P1 | Explicit cross-family `FamilyConnections` (e.g., linked via marriage or shared ancestor), mutual admin approval, cross-network privacy boundaries |
| **FR-07** | Invitations & Membership Approval | P0 (MVP) | Email/shareable invite tokens (single-use or expiring), link invite to a specific `Member` profile for claiming, join request queue, admin approve/reject |
| **FR-08** | Family History & Stories | P1 | Rich text/markdown stories tagged to members, branches, places, or events; timeline view; visibility scoping; draft/published states |
| **FR-09** | Photos, Videos & Document Archives | P1 | Secure S3-compatible uploads, album/tag linking to members/events/stories, thumbnails, EXIF GPS stripping, download permissions, upload guardrails |
| **FR-10** | Family Events & Reunion Management | P2 | Create reunions, weddings, memorials, anniversaries; RSVP tracking; date/time/venue; linked photos; reminders (recurring birth/death memorials) |
| **FR-11** | Advanced Family Member Search | P0 (MVP) | Search within authorized scope by name (multi-script + phonetic/fuzzy), native village, branch, living/deceased status, birth decade, relationship tag |
| **FR-12** | Multilingual Support | P1 (Arch P0) | UI i18n framework ready from Day 1; English + initial Indian language first, extensible to Tamil, Hindi, Telugu, Malayalam, Kannada, Marathi, Bengali, Gujarati, etc. |
| **FR-13** | Notifications | P1 | In-app notification center + email digests (invites, approvals, relationship edits, event RSVPs, AI suggestions); granular mute preferences |
| **FR-14** | Family Administrator Dashboard | P0 (MVP) | Member stats, pending invites/requests, unverified relationships, dispute reports, storage usage, audit log viewer, branch admin delegation |
| **FR-15** | Privacy & Permission Management | P0 (MVP) | Per-family, per-branch, per-member, and per-field visibility (`PUBLIC`, `CONNECTED_FAMILIES`, `FAMILY_ONLY`, `BRANCH_ONLY`, `PRIVATE`); living-by-default & minor guardian locks |
| **FR-16** | Family Tree Export & Import | P2 | Async GEDCOM 5.5.1/7.0 import (with preview/dry-run & conflict check), lossless JSON export, CSV member list export, printable PDF/SVG tree export |
| **FR-17** | AI-Assisted Duplicate & Relationship Suggestions | P3 | Background similarity scoring for duplicate profiles & missing bridge links; shows confidence + matching reasons; **strictly requires human approval** |

---

## 3. Missing Requirements Identified (Added for Production Quality)

These were not explicitly listed in the prompt but are essential for a reliable, real-world India-first genealogy platform:

| ID | Missing Requirement | Why It Matters |
| --- | --- | --- |
| **MR-01** | **Multi-Script Names & Transliteration Search** | Searching `"Subramanian"` should find `"சுப்ரமணியன்"` and `"Subramaniyan"`. UI translation alone is not enough — *data* must be multilingual. |
| **MR-02** | **Non-Surname & Initial Naming Support** | Many Indian names use initials or patronymics (`R. Karthik`, `S/O Muthu`) without a Western family surname. Never require a `last_name`. |
| **MR-03** | **Structured Ancestral Places (`Places` table)** | Villages, taluks, districts, states, and countries change names over time (e.g., *Madras* → *Chennai*). Structured locations unlock search and family discovery. |
| **MR-04** | **Approximate & Historical Dates** | Ancestor records often only know `"circa 1905"`, `"before 1930"`, or `"unknown"`. Need `(precision, year, month, day, calendar_note)`. |
| **MR-05** | **Profile Claiming, Merging & Redirect History** | A member created by an admin must be safely claimable when the real person signs up. Merging duplicates must preserve audit history and old UUID redirects. |
| **MR-06** | **Succession / Co-Admin Policy** | Prevents a family tree from becoming permanently locked if the sole Family Owner loses access or passes away. |
| **MR-07** | **Erasure vs. Tree Integrity Strategy** | Under privacy laws (DPDP Act 2023 / GDPR), deleting a user account must erase/anonymize personal info *without* breaking the structural tree for other living relatives. |
| **MR-08** | **Relationship Path Finder ("How am I related?")** | Core delight feature: computes shortest safe path between two members within authorized scope (e.g., "Maternal Uncle's Son"). |
| **MR-09** | **Sensitive Document Warning & EXIF Stripping** | Prevents accidental leakage of Aadhaar/PAN/Passport scans and strips GPS location metadata from uploaded family photos. |
| **MR-10** | **Dispute & Edit Approval Workflow** | Large families disagree on spelling, dates, or parents. Evidence attachment + review queue prevents edit wars. |
| **MR-11** | **Consent Tracking & Minor Guardianship** | Records explicit consent for living profiles, public deceased flags, media uploads, and guardian approval for anyone under 18. |
| **MR-12** | **Offline-Ready Tree Viewing (Android)** | Essential for relatives visiting ancestral towns with weak 4G connectivity. |
| **MR-13** | **Soft Delete & Restore Trash** | Admins occasionally delete the wrong member/relationship; a 30-day recoverable trash prevents permanent disasters. |
| **MR-14** | **Abuse, Impersonation & Moderation Queue** | Needed before opening connected networks or public deceased profiles. |
| **MR-15** | **Optional Cultural Metadata** | Native village, Gotra, Kula, Kuladevata, ancestral house name — strictly optional and private-by-default. |
| **MR-16** | **Memorials & Lunar/Solar Calendar Notes** | Many Indian families observe annual memorials (*thithi* / *barsi*) or birth star (*nakshatra*) notes alongside Gregorian dates. |

---

## 4. Roles & Permissions Matrix (RBAC + Object-Level)

Permissions combine **role** + **object scope** (family / branch / own profile / guardian ward).

| Action | Platform Admin | Family Owner | Family Admin | Branch Admin | Editor | Contributor | Viewer | Guest (Public) |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| View public deceased profiles | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| View living family profiles | Audited* | Yes | Yes | Branch/Perm | Family | Family | Family | **No** |
| View `PRIVATE` field notes | **No** | Owner only | Admin-flag | No | Self only | Self only | Self only | **No** |
| Create/propose member | No | Yes | Yes | In branch | Yes | Draft/Propose | No | No |
| Edit member details | No | Yes | Yes | In branch | Yes | Own/Propose | No | No |
| Approve relationships / merges | No | Yes | Yes | Optional | No | No | No | No |
| Approve join requests / invites | No | Yes | Yes | Optional | No | No | No | No |
| Link to connected family | No | Yes | Yes | No | No | No | No | No |
| Manage minor's privacy | No | With guardian | With guardian | No | No | Guardian only | Guardian only | No |
| Delete family / transfer ownership | Suspend* | Owner only | No | No | No | No | No | No |
| View family audit logs | System* | Yes | Yes | Branch | No | No | No | No |
| Handle abuse reports | Yes | View own | View own | No | No | Report | Report | Report |

*\*Platform Admins cannot casually browse private family trees — access to content requires explicit audited support workflow.*

---

## 5. Non-Functional Requirements (NFRs)

| Category | Target |
| --- | --- |
| **Performance** | Tree viewport API (up to 150 nodes): `< 300ms` p95 (cached `< 80ms`). Search API: `< 400ms` p95. |
| **Scalability** | Architecture supports single families with 50,000+ nodes and platform growth toward 10M+ profiles via bounded queries, indexing, Redis caching, and read replicas later. |
| **Availability** | Target 99.5% (initial launch) → 99.9% (growth stage) with automated daily PostgreSQL backups & point-in-time recovery. |
| **Security** | Zero exposed secrets, OWASP Top 10 protections, strict object-level authorization, encrypted transport (TLS 1.2+) and encrypted storage at rest. |
| **Privacy** | Living-by-default privacy, minor protection, DPDP Act 2023-ready consent & deletion/export workflows. |
| **Accessibility** | WCAG 2.1 AA target (keyboard navigation, ARIA labels, high-contrast theme, scalable typography for elders). |
| **Localization** | UTF-8 end-to-end, Noto Sans regional fonts for crisp Indic script rendering, RTL-ready layout hooks (for Urdu). |
| **Observability** | Structured JSON logs, request correlation IDs, Celery task metrics, health/readiness endpoints. |
| **Compatibility** | Modern desktop/mobile browsers (last 2 versions Chrome, Edge, Firefox, Safari); Android 8.0+ (API 26+) via Flutter. |

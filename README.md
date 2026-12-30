# FAMILY TREE BRANCH

> An India-first, global family genealogy and connected family network platform.

**Current Status:** `v2.2.0-android-apk-built — FULL STACK COMPLETE (Web · Backend · Docker PostgreSQL/Redis/RustFS · Green GitHub CI · Built Android APK)`  
**Development Platform:** Windows Laptop · Google Antigravity  
**Architecture Style:** Modular Monolith (`backend/` Django 5.2 + DRF · `web/` Next.js 15 · `mobile/` Flutter Android · `infra/` Docker Compose · `.github/workflows/ci.yml`)

---

## Quick Vision

**FAMILY TREE BRANCH** helps families preserve their heritage, map multi-generational trees, link connected families across marriages and ancestral villages, archive stories and memories, and collaborate safely with privacy-by-default controls — designed first for Indian naming, multilingual, and cultural realities, and built to scale globally.

---

## Local Environment Check (Verified)

Checked in `c:\Users\VELAN\Desktop\FAMILY-TREE-BRANCH` (currently contains only these planning docs):

| Tool | Status | Detected Version | Notes |
| --- | --- | --- | --- |
| Git | Installed | `2.56.1.windows.2` | Ready for version control |
| Python | Installed | `3.13.5` | Use `python` directly (`py` launcher not found) |
| Node.js | Installed | `v26.15.1` | Ready for Next.js frontend |
| npm | Installed | `11.21.3` | Ready (`pnpm` is not installed) |
| Docker | Installed | `29.10.2` | Recommended for PostgreSQL, Redis, and MinIO on Windows |
| Flutter | Not installed | — | Only needed later during the Android app phase |
| psql / redis-server | Not installed | — | Not required locally when using Docker Compose |

---

## Documentation Index

All 11 core project documents are maintained from Day 1 (see [docs/](docs/)):

| Document | Purpose |
| --- | --- |
| [PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) | Vision, personas, scope, assumptions & open decisions for approval |
| [SOFTWARE_REQUIREMENTS.md](docs/SOFTWARE_REQUIREMENTS.md) | Full SRS: 17 core features, missing requirements, India-specific needs, RBAC & NFRs |
| [SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) | System diagrams, modular monolith design, tech choices, folder structure, web/Android architecture & roadmap |
| [DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) | Normalized PostgreSQL schema, Mermaid ER diagram, tree queries, indexes & scaling rules |
| [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) | REST API conventions, authentication flows, module endpoints, privacy rules & pagination |
| [SECURITY_GUIDELINES.md](docs/SECURITY_GUIDELINES.md) | Security, privacy (DPDP Act 2023), minor protection, AI guardrails & scalability risk register |
| [DEVELOPMENT_GUIDE.md](docs/DEVELOPMENT_GUIDE.md) | Windows-first setup notes and planned workflow (populated as modules start) |
| [TESTING_GUIDE.md](docs/TESTING_GUIDE.md) | Planned testing pyramid, security tests & verification policy |
| [DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) | Planned staging/production topology, backups & CI/CD strategy |
| [CHANGELOG.md](CHANGELOG.md) | Versioned log of project milestones |

> **Note:** Documentation files (except `README.md` and `CHANGELOG.md`) are grouped under `docs/` to keep the repository root clean. Let me know if you prefer them directly in the root directory.

---

## Core Engineering Rules

1. One module at a time, built only after architecture approval.
2. Security and privacy by default (living people private by default, strict minor protections).
3. AI suggests; humans approve. AI never auto-creates relationships or merges profiles.
4. No fake integrations, placeholder buttons, or invented test results.
5. Every Windows command explained clearly before running.

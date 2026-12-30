# Testing Guide — FAMILY TREE BRANCH

**Status:** Active — Backend & Web build verification passing

---

## 1. Latest Verified Results (`2026-12-29`)

| Check | Command | Actual Result |
| --- | --- | --- |
| Django system check | `backend\.venv\Scripts\python.exe backend\manage.py check` | `0 issues` |
| Backend migrations check | `backend\.venv\Scripts\python.exe backend\manage.py makemigrations --check --dry-run` | `No changes detected` |
| Backend test & security suite | `backend\.venv\Scripts\pytest.exe backend\tests -c backend\pytest.ini` | `15 passed in 2.34s` (0 warnings) |
| Backend lint | `backend\.venv\Scripts\ruff.exe check backend\apps backend\config backend\tests` | `All checks passed!` |
| Live HTTP WSGI smoke test | `smoke_test.py` (`127.0.0.1:8011`, temp migrated + seeded DB) | All 9 probes passed (`members=9`, Tamil/EN `1`, living/minor `0`, `PENDING` AI `1`) |
| Frontend typecheck | `npm --prefix web run typecheck` | `0 errors` |
| Frontend production build | `npm --prefix web run build` | `Compiled successfully in 4.2s` (Next.js `15.5.31`, 16 routes) |

*Covered in `backend/tests/test_core_flows.py`:* health probes, refresh-token rotation & reuse-detection family revocation, living/minor `PUBLIC` blocking, multi-script Tamil+English public deceased search, cross-family IDOR isolation, relationship cycle prevention, bounded tree viewport, `"How am I related?"` path finder, invitation token hashing & accept, AI duplicate suggestions remaining `PENDING` until human approval, JSON/GEDCOM export, and DPDP account erasure/anonymization.

---

## 1. Testing Integrity Rule

We never invent or fabricate test results. Every test report will include the exact command run and actual output summary.

---

## 2. Planned Testing Pyramid

| Layer | Tools | Focus Areas |
| --- | --- | --- |
| **Unit Tests** | `pytest`, `vitest` | Date precision logic, Indian name normalization, cycle detection helpers, canonical partner ordering |
| **Backend Integration / API Tests** | `pytest-django` + DRF `APIClient` | Auth flows, token rotation/reuse detection, DB constraints, Recursive CTE tree queries, merge rollback safety |
| **Security & Privacy Tests (Mandatory!)** | Dedicated `pytest` suite | Verify living members NEVER appear in public endpoints, minors cannot be public, IDOR fails across families, private notes don't leak across connected families |
| **Frontend Component Tests** | `vitest` + React Testing Library | Forms, validation errors, accessible controls, tree card rendering |
| **End-to-End (E2E) Tests** | Playwright | Critical journeys: register → create family → add relatives → view tree → invite → approve → search |
| **Android Tests** | `flutter test` | Unit, widget, and offline-cache tests (Phase 8) |
| **Performance / Load Sanity** | `locust` or `k6` (Phase 9) | Seed synthetic 100k-node tree and verify `< 300ms` p95 viewport queries |

---

## 3. Minimum Test Gate Per Phase

Before moving to the next phase:
1. All new unit, API, and privacy-leak tests pass.
2. Linting and type-checking pass (`ruff`, `eslint`, `tsc`).
3. No unverified buttons, fake data, or broken routes exist in the completed module.

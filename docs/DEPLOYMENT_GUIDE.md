# Deployment Guide — FAMILY TREE BRANCH

**Status:** Phase 0 (Target Architecture Only — not deployed yet)

---

## 1. Target Environments

| Environment | Purpose | Infrastructure |
| --- | --- | --- |
| **Local (Windows)** | Daily development | Docker Compose (PostgreSQL, Redis, MinIO) + Django + Next.js |
| **Staging** | Testing real HTTPS, emails, S3, migrations before users see them | Small managed VPS/PaaS + managed Postgres + Redis + S3/R2 bucket |
| **Production** | Live users | India region preferred (e.g., Mumbai `ap-south-1`), automated backups, CDN, monitoring |

---

## 2. Recommended Production Topology (Cost-Effective Start)

- **Web Frontend (Next.js):** Vercel or containerized behind Nginx/Caddy with CDN.
- **Backend API + Celery Workers:** Docker containers on a managed cloud VM/PaaS (AWS ECS/Lightsail, Railway, Render, DigitalOcean, or Fly.io) — keep modular monolith simple!
- **Database:** Managed PostgreSQL with automated daily backups, Point-in-Time Recovery (PITR), and SSL enforced.
- **Redis:** Managed Redis (cache + Celery broker).
- **Object Storage:** Cloudflare R2 (zero egress fees — great for family photos!) or AWS S3 (`ap-south-1` Mumbai).
- **Email:** Transactional email provider (Resend / Postmark / AWS SES) with SPF/DKIM/DMARC.
- **Monitoring:** Sentry (error tracking) + structured logs + uptime checks on `/api/v1/health/ready`.

---

## 3. Pre-Launch Checklist (Enforced in Phase 9)

- HTTPS enforced with HSTS and valid TLS certificates.
- `DEBUG = False`, strong random `SECRET_KEY`, explicit `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS`.
- Private S3 bucket verified (zero public read on private family media).
- Restore drill executed on a PostgreSQL backup (never trust untested backups!).
- Rate limits, upload limits, and monitoring alerts verified.
- Privacy policy, Terms of Service, and DPDP grievance contact published.

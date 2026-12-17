# Angul Wushu Association — Full-Stack Web Platform

Responsive public website and permission-controlled association CMS built from the Stitch dark/light design prototypes, project discovery docs, Task 2 data fields specification, and Software Development SOP.

## Run locally

Start the backend API server (port `4000`):

```powershell
cd C:\c\wushu-angul\server
npm run dev
```

Start the frontend Vite dev server (port `5173`, proxying `/api` and `/uploads` to port `4000`):

```powershell
cd C:\c\wushu-angul\client
npm run dev
```

Run the single CI verification command (lint + backend RBAC/API tests + production build) from `C:\c\wushu-angul`:

```powershell
npm run ci
```

## Folder structure

- `AGENTS.md` — Project governance rules read every session (permissions-only checks, settings-driven config, audit logging, vendor adapters).
- `docs/` — Discovery pack, Task 2 data fields, Permissions spec, `REQUIREMENTS_V1.md`, `ARCHITECTURE.md`, `MILESTONES.md`, and `FIELD_NOTES.md`.
- `prototype/` — Reference Stitch HTML prototypes (`dark theme/` and `light theme/`).
- `client/src/styles/` — Stitch design tokens and responsive dark/light CSS system.
- `client/src/components/` — Shared header, footer, SVG icon helper, and login modal.
- `client/src/pages/` — Public pages (`HomePage`, `AboutPage`, `NewsPage`, `EventsPage`, `GalleryPage`, `AchievementsPage`, `DojosPage`, `FaqPage`, `ContactPage`).
- `client/src/modules/admin/` — Permission-gated admin console (`ContentPanel`, `MessagesPanel`, `UsersRolesPanel`, `SettingsAuditPanel`).
- `client/src/services/` — Frontend HTTP API client (`credentials: 'include'`).
- `server/src/config/` — Environment config, MongoDB connection with local repository fallback, and canonical permission catalog.
- `server/src/data/` — Unified repository layer (`store.js`), clean production seed (`seedData.js`), and opt-in placeholder preview data (`demoSeed.js`).
- `server/src/models/` — Mongoose schemas for MongoDB Atlas.
- `server/src/services/` — Vendor-independent adapters (`auditService.js`, `storageService.js`, `emailService.js`).
- `server/src/middleware/` — `HttpOnly` cookie session auth, permission guard, rate limiter, validation, and error handler.
- `server/src/modules/` — Feature routers (`auth`, `public`, `content`, `admin`).
- `server/tests/` — Automated backend RBAC, auth, validation, rate-limit, and audit-log tests.

## Demo accounts (local development)

All seeded accounts share the local development password `Wushu@2026`:

- **Platform Admin:** `platform@angulwushu.org` (all permissions including look/theme, navbar, system settings, and roles matrix)
- **Association Admin:** `admin@angulwushu.org` (all district content, staff accounts, visitor messages, and audit logs; no look/navbar/role settings)
- **Coach:** `coach@angulwushu.org`
- **Media Volunteer:** `media@angulwushu.org`
- **Office Helper:** `office@angulwushu.org`

## Seed Data & `SEED_DEMO_CONTENT`

By default (`SEED_DEMO_CONTENT=false`), the server starts from the clean production seed (`server/src/data/seedData.js`), which keeps only application settings, navigation links, RBAC roles, staff login accounts, and contact enquiry options. All public content collections and text singletons start empty so unconfirmed stats, office-bearers, testimonials, medalists, affiliation claims, phone numbers, and social links are never displayed as real facts.

For local UI previewing with placeholder records (`DEMO` titles, `Sample Coach` / `Sample Parent`, `+91 00000 00000`, and empty links), set `SEED_DEMO_CONTENT=true` in `server/.env`:

- `SEED_DEMO_CONTENT=false` (recommended default) — Empty public content until verified details are added in the Admin Console.
- `SEED_DEMO_CONTENT=true` — Loads clearly labeled `DEMO` placeholder content from `server/src/data/demoSeed.js` on initial store bootstrap when `NODE_ENV` is **not** `production`. In production (`NODE_ENV=production`), `SEED_DEMO_CONTENT` is always ignored.

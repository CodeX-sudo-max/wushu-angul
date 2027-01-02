# Angul Wushu Association — Milestone Plan (SOP Phase 6)

## Completed Milestones

1. **Milestone 1 — Core Foundation & SOP Setup (Completed):**
   - Established repository structure, `AGENTS.md`, `ARCHITECTURE.md`, `FIELD_NOTES.md`, permission catalog (`permissions.js`), vendor adapters (`storageService.js`, `emailService.js`, `auditService.js`), `HttpOnly` cookie sessions, and clean seed separation (`seedData.js` vs. opt-in `demoSeed.js`).
2. **Milestone 2 — Stitch Public Website & UX Hardening (Completed):**
   - Built dark/light responsive React pages (`Home`, `About Us`, `News`, `Events`, `Gallery` + sub-views, `Achievements`, `Explore Dojos`, `FAQ`, `Contact Us`) with sticky curtain/parallax backgrounds and optimized WebP imagery under `400 KB`.
   - Added real-date calendar & `Upcoming`/`Past` calculation, timezone-safe `25 Dec 2026` public date formatting, chronological content ordering (`Announcements`, `Media Coverage`, `Events`, `Achievements`), fallback navigation when offline, friendly retry handling (`PageLoadError` + `ErrorBoundary`), lazy route/admin code splitting, and validated Contact, FAQ, and Explore Dojos forms.
3. **Milestone 3 — Permission-Gated Admin Console & CMS (Completed):**
   - Implemented dynamic RBAC roles matrix, multi-role permission union, hierarchy & self-lockout guards (`canManageUser`), forced temporary password reset flow (`mustChangePassword`), audit log filtering, and Platform Admin branding/theme/preview/navbar settings.
   - Unified singleton and collection schemas (`contentSchema.js`) with `/api/admin/content-schema`, modularized admin panels and hooks, `<input type="date" />` pickers, `galleryAlbums` dropdown relation validation, `VALID_PUBLIC_ROUTES` button dropdown validation, and `list` field editing.
4. **Milestone 4 — Backend Security, Persistence & Automated CI (Completed):**
   - Replaced single `StateSnapshot` persistence with `ContentItem` and `SiteSection` MongoDB models plus idempotent `migrateSnapshotToModels.js`.
   - Enforced fail-fast MongoDB startup and locked storage selection (restricting JSON fallback strictly to `development` and `test`, returning HTTP `500` on write failures).
   - Hardened `isValidHttpOrLocalUrl` against `//` and `/\` bypasses, scoped `100kb`/`35mb` JSON body limits, added `TRUST_PROXY` parsing, and implemented independent per-email and per-IP failed-login rate limiting.
   - Modularized oversized client pages and server repositories/modules under the `400`-line file guard, configured `.github/workflows/ci.yml`, Prettier + Oxlint, `mongodb-memory-server` integration tests, Vitest client tests, and production `vite build`.

## In Progress

- **Repository Governance & `main` Integration:** Consolidating repository-review fixes on `fix/repo-review-15-dec`, opening a pull request targeting `main`, and enabling GitHub branch protection rules on `main` (PR-required merges, passing CI checks, no direct/force pushes).

## Planned / Unresolved Scope

- **Multi-District Tenant Expansion:** Multi-association support across Odisha district associations as outlined in `docs/ARCHITECTURE.md`.
- **Direct Video File Hosting:** Currently gallery videos use external URLs and uploaded cover thumbnails; native video file storage remains unconfigured.
- **Distributed Rate-Limit & Cache Store:** Moving in-memory rate-limit sliding windows and read state to a shared store (e.g., Redis) if horizontally scaled across multiple Node.js instances.
- **Athlete Registration & Bracket Module:** Planned athlete registration and championship fixture module under `server/src/modules/`.

# Angul Wushu Association — Engineering & Agent Rules

This file is read at the start of every development and review session (SOP Phase 6).

## 1. Core Governance Rules

- **Verified facts only:** Only use confirmed and verified facts. Never invent statistics, claims, medal counts, office-bearers, links, or other unverified information. Keep unconfirmed sample records strictly inside `demoSeed.js` gated behind `SEED_DEMO_CONTENT=true` outside production.
- **Permission checks only (no role-name checks):** Every protected backend endpoint and frontend UI control must check a granular `page.action` permission key (e.g., `events.create`, `look.edit`, `messages.delete`). Code such as `if (role === 'admin')` or `role === 'Platform Admin'` is strictly forbidden.
- **Hierarchy & account protection:** A user must never manage, edit, disable, reset the password of, or modify an account with stronger privileges than their own (enforced via `canManageUser` permission-subset checks, self-lockout prevention, and last role-manager protection).
- **Settings-driven configuration:** Visual tokens (colors, default theme), section visibility toggles, pagination/preview limits, upload size limits, and audit log retention must live in `SiteSettings` and be editable from the admin settings UI—never hardcoded as immutable constants.
- **Append-only audit logging:** Every create, update, hide/show toggle, delete, login, failed login, logout, role/permission change, settings change, and enquiry status update must call the shared `auditService.record(...)`. Audit logs are strictly append-only (no edit or delete endpoints). Never log passwords, tokens, or secrets.
- **Vendor independence:** External services (storage/media, email, database repository) must sit behind adapters in `server/src/services/` and `server/src/data/`. Feature modules call adapter methods (`uploadFile`, `sendEmail`, `store.*`) rather than provider SDKs directly.

## 2. Security, Dates, Media & Validation Standards

- **Frontend and backend validation:** Validate every input field on both frontend and backend for appropriate data type, required status, format, and length constraints. Enforce URL safety (`isValidHttpOrLocalUrl`) rejecting `javascript:`, `//` protocol-relative, and `/\` backslash bypasses.
- **Real current dates:** Calculate dates, calendar defaults, and event status (`Upcoming` vs `Past`) relative to the actual current local date—never hardcode calendar starting months or hand-typed status labels. Format public dates cleanly (e.g., `25 Dec 2026`) without timezone shifts.
- **Optimized images (< 400 KB):** Keep every image file under `client/public/images/` below `400 KB` using WebP optimization and appropriate dimensions, with `loading="lazy"` below the fold.
- **No tracked credentials:** Never include passwords, secrets, API keys, or credentials in `README.md`, `AGENTS.md`, or any tracked documentation or source file. Keep `.env` untracked and use empty placeholders in `server/.env.example`.
- **Auth & session security:** Hash passwords with `bcryptjs` (cost >= 10), enforce `mustChangePassword` lockouts after admin password resets, and never return `passwordHash` in any response. Store auth sessions in `HttpOnly`, `SameSite=Lax` (`Secure` in production) cookies, keep frontend and backend same-origin in production, and invalidate sessions on password change or deactivation.
- **Rate limiting & proxy safety:** Apply rate limiting to failed login attempts (both per-email and per-IP), password recovery, public forms, and uploads. Configure `TRUST_PROXY` explicitly from the environment (disabled by default when unset) so clients cannot spoof `X-Forwarded-For`.
- **No silent JSON fallback in production:** Restrict JSON file storage (`db.json`) to `development` and `test`. Abort production startup if MongoDB is unavailable, lock the storage backend at startup, and return HTTP `500` (`"Couldn't save, please try again."`) without stack traces when database writes fail.

## 3. Code Organization & File Size Limits

- **400-line file limit:** Keep individual `.js`, `.jsx`, and `.css` source files in `client/src` and `server/src` at or below `400` lines (excluding seed data). Split oversized files into focused components, hooks, schemas, controllers, services, and repositories.
- `client/src/styles/` — Modular Stitch design tokens, base/layout rules, and page-specific styling (Light and Dark themes).
- `client/src/components/` — Shared navigation header, footer, icon paths, error boundary, page load fallback, and login modal.
- `client/src/pages/` — Feature-modularized public route components and validation helpers.
- `client/src/modules/admin/` — Permission-gated admin panels, hooks, and schema-driven CMS field controls.
- `client/src/services/` — Frontend API client (`fetch` with `credentials: 'include'`).
- `server/src/config/` — Environment (`TRUST_PROXY`, production guards), MongoDB connection, canonical permissions, and single-source content schemas.
- `server/src/data/` — Locked repository storage layer (`store.js`, `repositories/*`), clean production seed (`seedData.js`), and opt-in demo seed (`demoSeed.js`).
- `server/src/models/` — Mongoose `Role`, `User`, `ContentItem`, `SiteSection`, and `AuditLog` schemas.
- `server/src/services/` — Vendor adapters (`auditService.js`, `storageService.js`, `emailService.js`).
- `server/src/middleware/` — Auth cookie middleware, permission & hierarchy guards, rate limiters, input validator, and error handler.
- `server/src/modules/` — Feature modules (`auth`, `public`, `content`, `users`, `roles`, `settings`, `messages`, `audit`, `uploads`).
- `server/tests/` and `client/src/**/*.test.*` — Automated backend API/DB/security tests and Vitest frontend component tests.

## 4. Git Workflow, Verification & CI

- **Branch & PR discipline:** Use one dedicated branch and one pull request per fix targeting `main`. Never commit unrelated changes together or force-push shared history.
- **Conventional commits & clean checks:** Use conventional commit messages (e.g., `fix: ...`, `feat: ...`, `refactor: ...`, `docs: ...`, `test: ...`, `ci: ...`).
- **Required CI gate:** Run `npm run format:check` and `npm run ci` (`prettier --check`, `oxlint`, `node scripts/check-file-size.js`, `server` tests, `client` Vitest suite, and `vite build`) before merging or handing off. Never bypass failing checks.

# Angul Wushu Association — Engineering & Agent Rules

This file is read at the start of every development and review session (SOP Phase 6).

## 1. Core Governance Rules
- **Permission checks only (no role-name checks):** Every protected backend endpoint and frontend UI control must check a granular `page.action` permission key (e.g., `events.create`, `look.edit`, `messages.delete`). Code such as `if (role === 'admin')` or `role === 'Platform Admin'` is strictly forbidden.
- **Settings-driven configuration:** Visual tokens (colors, default theme), section visibility toggles, pagination/preview limits, upload size limits, and audit log retention must live in `SiteSettings` and be editable from the admin settings UI—never hardcoded as immutable constants.
- **Append-only audit logging:** Every create, update, hide/show toggle, delete, login, failed login, logout, role/permission change, settings change, and enquiry status update must call the shared `auditService.record(...)`. Audit logs are strictly append-only (no edit or delete endpoints). Never log passwords, tokens, or secrets.
- **Vendor independence:** External services (storage/media, email, database repository) must sit behind adapters in `server/src/services/` and `server/src/data/`. Feature modules call adapter methods (`uploadFile`, `sendEmail`, `store.*`) rather than provider SDKs directly.

## 2. Security & Validation Standards
- Validate and sanitize all request bodies and query parameters on the backend.
- Hash passwords with `bcryptjs` (cost >= 10) and never return `passwordHash` in any response.
- Store auth sessions in `HttpOnly`, `SameSite=Lax` (and `Secure` in production) cookies. Enforce inactivity timeout and invalidate active sessions when a user changes their password or is deactivated.
- Keep frontend and backend on the same origin in production (via `/api` rewrite or single service) so Safari on iPhone does not block session cookies as third-party.
- Apply rate limiting to login, public enquiry/question/newsletter forms, and file uploads.
- Keep secrets (`MONGODB_URI`, `JWT_SECRET`, `COOKIE_SECRET`, provider keys) in `.env` / environment variables only; never commit `.env` or hardcode secrets.
- Return clean, user-friendly error messages without stack traces or internal DB details.

## 3. Code & Folder Structure
- `client/src/styles/` — Stitch design tokens, layout, and component styling (supports both Light and Dark themes).
- `client/src/components/` — Shared navigation header, footer, icon, modal, and media components.
- `client/src/pages/` — One component per public route + login/admin modules.
- `client/src/modules/admin/` — Permission-gated admin panels (content editors, messages, users, roles matrix, settings, audit log).
- `client/src/services/` — Frontend API client (`fetch` with `credentials: 'include'`).
- `server/src/config/` — Environment, database connection, and canonical permission/role definitions.
- `server/src/data/` — Repository abstraction (`store.js`) and initial Stitch/Task-2 seed data (`seedData.js`).
- `server/src/models/` — Mongoose schemas for MongoDB Atlas.
- `server/src/services/` — Vendor adapters (`auditService.js`, `storageService.js`, `emailService.js`).
- `server/src/middleware/` — Auth cookie middleware, permission guard, rate limiter, input validator, error handler.
- `server/src/modules/` — Feature routers (`auth`, `public`, `content`, `admin`).
- `server/tests/` — Automated backend API & RBAC verification tests.

## 4. Verification & CI
- Run the single CI command from repository root (`npm run ci`) before any merge or handoff.
- Every milestone must verify linting (`oxlint`), automated tests (`node --test`), and the production build (`vite build`).
- Never leave unused files or dead code; preserve documentation integrity.

# Angul Wushu Association — Architecture Note (SOP Phase 5)

## 1. Future Scope (6–12 Months)
- Multi-district tenant expansion (~15 Odisha district associations) sharing the same codebase and permission engine.
- Cloudinary media CDN and Resend transactional email activation via environment variables (no feature-code edits).
- Athlete registration portal & championship fixture/bracket micro-module plugged into `server/src/modules/`.

## 2. Standards Summary
- **Permission-Key Governance:** Every backend route uses `requirePermission('key')`; frontend admin tabs/controls check `hasPermission(user, 'key')`. Zero role-name conditionals.
- **Settings-Driven:** `SiteSettings` stores `brandOrange`, `lightPrimary`, `darkPrimary`, `defaultTheme`, `sectionVisibility`, `limits` (`announcementsPreviewCount`, `faqsPreviewCount`, `maxUploadMb`, `auditRetentionDays`), and `navbarConfig`.
- **Vendor Adapters (`server/src/services/`):**
  - `storageService.js` — `uploadFile()`, `getFileUrl()`, `validateUpload()` (local `/uploads` default; Cloudinary-ready via env).
  - `emailService.js` — `sendEmail()` (safe local log default; Resend-ready via env).
  - `auditService.js` — `record()`, `query()` (append-only across all modules).
- **Data Layer (`server/src/data/store.js`):** Centralizes persistence with automatic Mongoose/MongoDB Atlas connection when `MONGODB_URI` is reachable, and deterministic JSON-backed repository mode for offline local runs and automated CI tests.

## 3. Roles × Permissions Matrix
| Permission Key | Visitor | Media Volunteer | Coach | Office Helper | Assoc. Admin | Platform Admin |
|---|---|---|---|---|---|---|
| `public.view` | Yes | Yes | Yes | Yes | Yes | Yes |
| `enquiry.submit` | Yes | Yes | Yes | Yes | Yes | Yes |
| `home.view` / `home.edit` | — | — | — | — | Yes | Yes |
| `buttons.*` | — | — | — | — | Yes | Yes |
| `about.view` / `about.edit` | — | — | — | — | Yes | Yes |
| `history.*` / `members.*` / `testimonials.*` / `affiliations.*` | — | — | — | — | Yes | Yes |
| `announcements.view/create/edit` | — | — | — | Yes | Yes | Yes |
| `announcements.hide/delete` | — | — | — | — | Yes | Yes |
| `media.view/create/edit/hide` | — | Yes | — | — | Yes | Yes |
| `media.delete` | — | — | — | — | Yes | Yes |
| `events.view/create/edit` | — | — | Yes | — | Yes | Yes |
| `events.hide/delete` | — | — | — | — | Yes | Yes |
| `gallery.view/create/edit/hide` | — | Yes | — | — | Yes | Yes |
| `gallery.delete` | — | — | — | — | Yes | Yes |
| `spotlight.view/edit` | — | — | Yes | — | Yes | Yes |
| `achievements.view/create/edit` | — | — | Yes | — | Yes | Yes |
| `achievements.hide/delete` | — | — | — | — | Yes | Yes |
| `dojos.view/edit` | — | — | Yes | — | Yes | Yes |
| `dojos.create/hide/delete` | — | — | — | — | Yes | Yes |
| `coaches.view/edit` | — | — | Yes | — | Yes | Yes |
| `coaches.create/hide/delete` | — | — | — | — | Yes | Yes |
| `pillars.*` | — | — | — | — | Yes | Yes |
| `faqs.view/create/edit` | — | — | — | Yes | Yes | Yes |
| `faqs.hide/delete` | — | — | — | — | Yes | Yes |
| `contact.view/edit` / `enquiries.*` / `footer.*` | — | — | — | — | Yes | Yes |
| `messages.view` | — | — | — | Yes | Yes | Yes |
| `messages.delete` | — | — | — | — | Yes | Yes |
| `users.manage` / `audit.view` | — | — | — | — | Yes | Yes |
| `navbar.edit` / `look.edit` / `settings.edit` / `roles.manage` | — | — | — | — | — | Yes |

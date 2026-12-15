# Angul Wushu Association — Requirements v1.0

## 1. Overview
- **Problem:** District Wushu associations across Odisha (piloting with Angul Wushu Association) lack a dedicated, self-updatable digital home. Parents and aspiring athletes struggle to find verified dojos, coaches, selection trial circulars, and championship archives, while custom static sites require developer intervention for every update.
- **Goal:** Deliver a responsive, light/dark-themed public website matching the Angul Wushu Association Stitch prototypes, backed by a permission-controlled CMS, visitor enquiry capture, settings-driven branding, append-only audit logging, and vendor-independent adapters.
- **Stakeholders:** Parents & aspiring athletes (Public Visitors), local media & sponsors, district office-bearers (Secretary, Coach, Media Volunteer, Office Helper / Association Admin), and the Platform Team (Platform Admin).

## 2. Users and Roles
- **Visitor (Public):** Unauthenticated public user browsing pages, toggling themes, searching/filtering news, events, dojos, achievements, FAQs, and submitting enquiries/questions/newsletter emails.
- **Platform Admin:** Top-level role holding all permissions; configures district theme, layout, logo, section visibility, navbar settings, roles/permissions matrix, and monitors audit logs.
- **Association Admin:** Manages district content (`home`, `buttons`, `about`, `history`, `members`, `testimonials`, `affiliations`, `announcements`, `media`, `events`, `gallery`, `spotlight`, `achievements`, `dojos`, `coaches`, `pillars`, `faqs`, `contact`, `enquiries`, `messages`, `footer`), district staff (`users.manage`), and own audit logs (`audit.view`). Does **not** have `navbar.edit`, `look.edit`, `roles.manage`, or `settings.edit`.
- **Optional District Staff Roles (customizable via `roles.manage`):**
  - **Media Volunteer:** `gallery.*`, `media.*` (no `members.edit/delete` or `dojos.delete`).
  - **Coach:** `events.*` (except delete), `achievements.*` (except delete), `spotlight.*`, `dojos.view/edit`, `coaches.view/edit` (no `affiliations.delete`, `footer.edit`, `contact.edit`).
  - **Office Helper:** `announcements.view/create/edit`, `faqs.view/create/edit`, `messages.view` (no `*.delete`).

## 3. Features by Module

| ID | Module & Description | Permissions Needed | Priority | How to Check It Works |
|---|---|---|---|---|
| HOME-01 | Full-bleed dark/light Hero section with headline, tagline, description, and configurable CTA buttons | `public.view` / `home.view`, `home.edit`, `buttons.*` | Must | Load `/`; toggle light/dark; verify hero text, theme background, and CTA navigation; edit in Admin and verify change persists. |
| ABOUT-01 | About Hero + 3 impact stats, Community 3-pillar card, scroll-reactive Our History timeline (`View Full Timeline`), 1-2-3 Leadership Org Chart, Testimonials carousel, 4 Affiliation cards | `about.view/edit`, `history.*`, `members.*`, `testimonials.*`, `affiliations.*` | Must | Navigate to `#/about`; expand timeline; cycle testimonials; verify org chart and logos; test CRUD in Admin. |
| NEWS-01 | Live search bar, Announcements list with `View More` toggle & optional circular PDF link, Media Coverage 4-card carousel with progress bar | `announcements.*`, `media.*` | Must | Navigate to `#/news`; filter via search; toggle `View More`; cycle carousel; verify CRUD & hide/show. |
| EVENTS-01 | Category filter pills (`All`, `Upcoming`, `Past Events`, `Seminars`), Interactive Calendar with `On Date`/`From–To`/`Year` filter dropdown, Selected Day card + Sub-Events details drawer, Spotlight Tournament card | `events.*` | Must | Navigate to `#/events`; click calendar dates; apply date filters; toggle `View Details` to see Sub-Events; toggle Spotlight details. |
| GALLERY-01 | Gallery Hub + 4 sub-pages: Albums Coverflow carousel, Photos 3×2 grid + Lightbox, Videos 3×2 grid + duration badge + preview modal, All Media aggregated grid | `gallery.*` | Must | Navigate `#/gallery` -> each sub-page; cycle Albums; open Lightbox & press Escape; create/hide item in Admin. |
| ACHIEVE-01 | Championship Hero, Spotlight card (medal breakdown & contingent), collapsible `Medals by Level` (International/National/State), filterable & expandable Championship Archive | `spotlight.*`, `achievements.*` | Must | Navigate `#/achievements`; collapse/expand level cards; filter archive by level; expand row details; verify totals update when archive changes. |
| DOJOS-01 | Dual intro sections, Training Centre Finder (Dojo Name + Locality filters), Directory cards with `View Details` & status banner, Coaches section, Why Train 4 pillars, inline `Submit a Dojo Enquiry` form | `dojos.*`, `coaches.*`, `pillars.*`, `enquiry.submit` | Must | Navigate `#/dojos`; filter by name/locality; expand details; submit Dojo enquiry and verify stored in Admin Messages. |
| FAQ-01 | Numbered FAQ accordion (`01–06` + `View More FAQs`), inline `Ask a Question` submission form | `faqs.*`, `enquiry.submit` | Must | Navigate `#/faq`; toggle accordions; click `View More FAQs`; submit question and verify stored in Admin Messages. |
| CONTACT-01 | Contact Details card (address, email, phone, hours, map preview & directions) + Enquiry Form with 10-option `Type of Query` dropdown | `contact.*`, `enquiries.*`, `enquiry.submit`, `messages.*` | Must | Navigate `#/contact`; submit enquiry; verify rate limit & validation; view and update status in Admin Messages. |
| FOOTER-01 | Affiliation subtitle, Quick Links, Newsletter subscription form, social links, copyright & District Sports Office recognition | `footer.*`, `enquiry.submit`, `messages.view` | Must | Submit email in footer Newsletter; verify validation and stored subscriber list in Admin. |
| AUTH-01 | Cookie-based login (`HttpOnly`, `SameSite=Lax`), logout, password change (invalidates sessions), inactivity timeout | Authenticated user | Must | Log in via Login modal; verify cookie set; refresh page stays authenticated; change password and verify old session fails. |
| RBAC-01 | Permission-gated Admin UI and backend endpoints; Platform Admin Roles & Permissions matrix + custom role creation | `roles.manage`, `users.manage` | Must | Test allowed and denied API requests across all 5 roles; create custom role and verify immediate enforcement. |
| SET-01 | Settings-driven look & behavior: brand colors, default theme, section visibility toggles, preview limits, audit retention | `look.edit`, `settings.edit`, `navbar.edit` | Must | Toggle section visibility or limit in Admin Settings; verify public site reflects change immediately. |
| AUDIT-01 | Shared append-only Audit Log recording mutations, auth events, and permission/settings changes with filters | `audit.view` | Must | Perform login, failed login, create/edit/delete; open Audit Log tab and verify immutable entries with before/after values. |

## 4. Business Rules & Edge Cases
- Hidden (`isVisible: false`) items are excluded from public API responses (`GET /api/public/bootstrap`) but remain editable in Admin.
- Contact, FAQ, Dojo Owner, and Newsletter forms enforce backend validation and rate limits; invalid emails or empty required fields return 400 with field-level messages.
- Audit log entries cannot be edited or deleted via any API route.
- Association Admin cannot access `look.edit`, `navbar.edit`, `roles.manage`, or `settings.edit` endpoints (returns `403 Forbidden`).

## 5. Non-Functional Requirements
- **Security:** `bcryptjs` password hashes, `HttpOnly` cookies, backend input validation, CORS restricted to configured origin, no secrets in repo, upload MIME/size validation.
- **Performance:** Lightweight CSS design system, lazy-loaded images, responsive layout across mobile (320px+) and desktop, tested on Safari/iPhone cookie compatibility (same-origin `/api` proxy).
- **Out of Scope (v1):** Live tournament brackets/scoring, student attendance/fee billing, district rankings, Ask AI chat.

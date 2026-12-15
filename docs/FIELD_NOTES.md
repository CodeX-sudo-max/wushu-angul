# Field Notes (SOP Phase 9)

| Area | What happens | What to do |
|---|---|---|
| Login cookies on Safari / iPhone | Separate frontend/backend domains (e.g., `app.onrender.com` and `api.onrender.com`) cause Safari ITP to treat cookies as third-party and block them. | Serve frontend and backend on one origin or forward `/api/*` via a same-site rewrite rule, using `HttpOnly` + `SameSite=Lax`. |
| Server `.env` MongoDB key typo | Existing `server/.env` used `MONDODB_URI` instead of `MONGODB_URI`. | Support `process.env.MONGODB_URI \|\| process.env.MONDODB_URI` in `server/src/config/env.js` and document `MONGODB_URI` in `.env.example`. |
| Offline / Stitch CDN image URLs | External `lh3.googleusercontent.com` prototype image URLs fail to load when offline or if Google Stitch links expire. | Bundle local images under `client/public/images/` (extracted crest & affiliation logos + local martial arts photography) and configure graceful `onError` fallback on `<img>` tags. |
| Offline MongoDB Atlas | Local tests or offline environments cannot connect to remote MongoDB Atlas. | Keep DB access behind `server/src/data/store.js` so Mongoose connects when reachable and falls back cleanly to a local persistent JSON/memory repository for offline dev & CI tests. |

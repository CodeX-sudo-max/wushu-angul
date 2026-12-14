# Angul Wushu Association website

The public website is a responsive React/Vite frontend built from the design
prototype and association project documents in this repository.

## Run locally

Start the backend in one terminal:

```powershell
cd C:\c\wushu-angul\server
npm run dev
```

Start the website in a second terminal:

```powershell
cd C:\c\wushu-angul\client
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The Vite
development server proxies `/api` requests to the backend on port `4000`. The
footer shows whether the local health endpoint can be reached.

## Website structure

- `client/src/pages/` contains one component per public page.
- `client/src/components/` contains shared navigation, footer and content
  components.
- `client/src/data/siteContent.js` contains the sample content used by pages.
- `client/src/styles/` contains the layout, shared components and page styles.
- `client/public/images/` contains optimized local images derived from the
  existing design-prototype assets.

To adjust page text or sample listings, start with `siteContent.js`. To change
the visual system, edit the CSS files under `client/src/styles/`. Source files
are kept below 4,000 lines each.

## Current backend boundary

The existing server exposes `/api/health` only. Contact enquiries and
newsletter subscriptions are not stored or sent yet; the contact form reports
this clearly rather than pretending to submit. Confirm sample names, results,
training-centre details and images with the association before publishing the
site publicly.

Build the frontend with `npm run build` from `client/`.

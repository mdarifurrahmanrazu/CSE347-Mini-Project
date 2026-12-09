# Campus Sync

A collaborative academic platform for the East West University CSE-347 project, Fall 2026.
https://campus-sync-ewu-eatv.arcada.app

The standalone coursework project contains the JavaScript React/Vite client, CSS3, Express backend, in-memory repositories, tests and reference PDFs. `node scripts/package-source.mjs` creates a private `artifacts/campus-sync-source.zip`; the published site does not offer source-code downloads. No database setup or SQL is included in the standalone project.

## Official coursework edition
See `PROJECT_GUIDE.md` for installation, exact module locations, REST endpoint contracts, demo credentials and the feature-testing checklist. `REQUIREMENTS.md` maps the proposal, scenario, class diagram/DFD and component diagram to the implementation. `TESTING.md` records the automated checks.

```
cd server && npm install && npm start
# Second terminal:
cd client && npm install && npm run dev
```

From `server/`, run `npm test` for integration tests. From `client/`, run `npm run build` for a standalone production frontend. Data resets when the local Express process restarts.

## Hosted preview only
The repository root supplies a thin deployment wrapper and private, isolated demonstration workspaces. Its managed persistence and private media adapters are deliberately excluded from the downloadable coursework project. The core domain services are shared by both modes; the local source never needs a cloud account, key or database.

At the root: `npm install`, `node scripts/package-source.mjs`, then `npm run build`. The hosted API routes live in `api/` and use the `hosting/` adapter. `npm run dev` at the root also supports an entirely local development API. `scripts/check-ui.py` is the optional browser smoke suite (Python Playwright + Chromium required).

## Demo limits
Payments, payouts and verification delivery are explicitly simulated. The app never requests wallet PINs or OTPs. Only use synthetic personal details. Remove demo accounts and development inboxes before any non-coursework use.

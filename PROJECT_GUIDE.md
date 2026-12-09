# Campus Sync — CSE 347, East West University

A collaborative academic workspace for Fall 2026. The downloadable coursework project is a JavaScript React/Vite client and Express server, using normal CSS3, React Router, Axios, Lucide icons, bcrypt password hashing, Express sessions, Multer and PDF-lib. No SQL, database installation or database implementation is required or included in the standalone project.

## Run locally
Use Node 22.12+ and npm. Extract `campus-sync-source.zip`.

Terminal 1:
```
cd server
npm install
npm start
```
The API listens on port 4000. An optional `.env` (copy `.env.example`) can set `PORT` and `SESSION_SECRET`. Without an explicit secret the server generates a strong random session secret. Keep secrets outside source control.

Terminal 2:
```
cd client
npm install
npm run dev
```
Open the address printed by Vite (normally localhost:5173). Vite proxies `/api` to the Express server. `npm run build` in `client/` creates a production bundle. For a static deployment, forward `/api` to the Express process on the same origin. Hash routing works without a server-side page-rewrite rule.

## Test accounts
Every new visit starts signed out. Choose **Continue as Arif Rahman (demo)** or enter your own **@std.ewubd.edu** address, with no password, code, or Google sign-in. Email ownership is not verified. A browser-bound student profile protects existing private libraries from someone merely entering the same email on another device. Use the same browser and email to return to your purchases; clearing site data removes the browser’s access key. Email-only entry never grants staff privileges or opens an existing password-protected account.

Existing password accounts remain available under **Staff or existing password account**. Test password: **CampusDemo26!**. Student: `2024-3-60-101@std.ewubd.edu`. Provider: `2024-3-60-102@std.ewubd.edu`. Administrator: `admin@campussync.test`. Moderator: `moderator@campussync.test`. These are synthetic demo identities. No public administrator signup is available.

## Project structure
- `client/src/main.jsx`, `App.jsx`: entry, router, private routes and role gates.
- `client/src/layouts/WorkspaceLayout.jsx`: responsive student/staff navigation, global search, account menu, notifications.
- `client/src/pages/`: Dashboard, Auth, Marketplace, Community, Personal, Payments, Admin and Help screens.
- `client/src/components/`: reusable forms, accessible dialogs, illustrated note covers, activity stream and UI components.
- `client/src/contexts/Workspace.jsx`: authenticated workspace state, polling, reads and post-mutation refresh.
- `client/src/lib/api.js`: same-origin Axios client and authorized binary downloads.
- `client/src/styles.css`, `client/public/`: ordinary CSS and local visual assets.
- `server/index.js`, `app.js`: HTTP server, security headers, session and error middleware.
- `server/routes/index.js`: REST resource routes, upload limits, auth gate, transaction wrapper.
- `server/controllers/`: separate authentication, academic, marketplace, profile, finance and restricted admin modules.
- `server/services/`: domain validation, one-time verification codes, PDF and preview generation, payment adapter, private workspace projections.
- `server/repositories/memory.js`: atomic in-memory repository and private media adapter. Replace these injected contracts in the future without rewriting controllers.
- `server/mock-data/`: reproducible campus seed data and original course study materials.
- `server/tests/`: end-to-end API workflow tests.
- `references/`: four supplied source PDFs; see REQUIREMENTS.md.

## REST API contract
All endpoints are same-origin under `/api`. Errors return `{error: message}` and an appropriate HTTP status. The local mode uses a signed HTTP-only session cookie. The iframe preview additionally supports a signed session header kept in sessionStorage. Users may not supply an identity, role, selling price or revenue credit through an API parameter.

| Resource | Operations |
| -- | -- |
| `GET /workspace` | Authorized resource projections; returns no user when signed out. Reading this endpoint never signs anyone in. |
| `PUT /workspace` | Mark owned notifications read; optional notification id. |
| `POST /auth` | visit (fresh anonymous session), demo (explicit Arif choice), email (passwordless student), login, logout, register, verify, resend, recover, reset, mobileVerify. |
| `PUT /profile` | Academic profile updates; password (current password required); verified mobile update. |
| `POST /notes` | Multipart upload: one unlocked PDF in `pdf` (up to 3.5 MB, 1–500 pages) or 1–8 JPEG/PNG `images` (2 MB each, 3.5 MB total). Do not mix formats. Save, review and report use JSON. |
| `PUT, DELETE /notes` | Owner-only metadata editing; soft removal preserves buyer downloads. |
| `GET /notes?id=…&action=pdf` | Server-authorized download: the original uploaded PDF or a combined image PDF. Free notes are immediately accessible to signed-in students. Paid notes require ownership or a verified, ready purchase. `action=page&page=0` reads one authorized page. |
| `POST, PUT /community` | create, respond, decision, close, comment, lend and return. |
| `POST /finance` | purchase, complete, refund and withdraw. |
| `GET, POST /admin` | Scoped staff overview, account decisions, moderation, verification, reversals, payouts, settings, PDF recovery and audit. |

## Development boundaries
This is an educational demo, not a real-money or verified identity system. Do not enter sensitive personal or wallet details. The standalone data and private file bytes live in process memory; restarting the local server resets the demo. The hosted site retains private browser workspaces while sharing newly published note listings across them. Only academic profile information and note metadata are public to other students. Purchases, account details, file keys, and personal contact details remain protected. Older private uploads are not published retroactively.

Email verification and password recovery codes appear in a labeled development inbox, not real email. Codes are hashed for storage. Registration codes last 5 minutes, recovery codes last 15 minutes, resend requires 60 seconds, and five wrong attempts lock verification for 15 minutes. Login has a separate five-attempt lock. Unverified accounts expire after 24 hours. Codes are single-use. Password changes invalidate existing sessions. Mobile changes require a fresh challenge. Student ID and university email are immutable.

Simulated bKash and manual TrxID submission are mutually exclusive. Never send real money. The server loads the canonical note price, snapshots the provider percentage, verifies the mock adapter result, and credits once. Paid PDFs show Processing before Ready after about four seconds (accelerated from the scenario's 10–20 minutes). No real SMS is sent. The confirmation is delivered in-app. Files are generated from private page images on authorized request; seed resources use original typeset study sheets. Manual checks, payouts and refunds are explicit administrator simulations. An approved refund revokes download and review eligibility and reverses the original revenue split. The shared application never collects bKash PINs, OTPs, or card details.

## Testing checklist
1. Run `npm test` inside `server/` for the integration suite. It uses an isolated app per test and affects no running workspace.
2. Open or reload the site and check that no account is selected. Try the Arif demo, then enter a university email without a password. A personal Gmail or lookalike domain must be rejected. Existing password registration and verification can still be tested from the password-account option.
3. Upload an unlocked PDF as free, and another as paid; confirm publishing permission. Use a different student/browser to find both uploads. Download the free PDF immediately. Check that the paid PDF stays locked until a verified simulated payment. Download it and compare its pages with the original. Image-to-PDF uploads continue to work. Removing the listing preserves access for prior buyers.
4. Submit a distinct simulated manual TrxID. Confirm the buyer cannot download before approval. Verify as admin, check the 80/20 allocation, refund within 24 hours and verify the ledger reversal. Submit a duplicate TrxID and verify rejection.
5. Review as a verified buyer. Edit that review and confirm there is still just one. Report it and moderate as a moderator. Confirm a moderator cannot access financial controls.
6. Create a study request, respond from another account and check that contact data is absent from the API response before acceptance. Accept it from My Requests and check both participants' contact information.
7. Post a capstone project, filter by skills, express interest and comment. Open the author profile. Accept the interest request from the owner account.
8. List a book; borrow as a second student. Add a third student to the waiting queue. Accept, mark lent, then returned. The next queued student receives a notification and becomes pending for owner approval.
9. Submit a withdrawal as a provider, approve then mark paid as administrator. Confirm a repeated payout is rejected. Settings changes apply to future sales only.
10. Browse at 375px and desktop widths, use the notification bell, keyboard search (Ctrl/Cmd+K), form validation, profile edits and sign out.

## Security and production considerations
Private media is never published as public image URLs. Multer validates counts, content type, individual and combined size; Sharp decodes and normalizes actual image bytes with pixel limits. The server checks authorization for every download and state change, strips private profile fields, restricts moderation roles, and snapshots immutable purchase amounts. Production use would require removing demo login/inboxes/accounts, connecting an actual institutional identity/mail service, an approved gateway and SMS provider, operational monitoring and a persistent repository. Nothing in the demo moves money.

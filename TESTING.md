# Verification record

The course project was exercised against the real Express controllers and in-memory repository, not mocked frontend responses.

## Automated server suite
Run `cd server && npm install && npm test`. The integration suite covers:

- authenticated and role-restricted requests, ownership checks, suspension and session invalidation;
- explicit per-visit account choice, strict university-email format, passwordless student access and browser-bound purchase ownership;
- native PDF upload validation, original-byte free downloads, gated paid downloads, single-page reading, and continued buyer access after removal;
- session rotation in cookie-restricted previews, including serverless JSON responses that bypass Express's standard response helper;
- matching student-ID registration, one-time codes, five-minute validity, cooldown, failed-attempt locks, password reset and verified mobile changes;
- file decoding, invalid upload rejection, server-side price limits, a real two-image PDF, private page access and immediate free downloads;
- gateway success, failure, cancellation, expiry and repeated callbacks; alternative manual TrxID verification and duplicate rejection;
- the original revenue split, exact share/fee, post-sale settings changes, reserved withdrawals and one-time settlement;
- refunds that reverse the sale and revoke access;
- a buyer's continued access after the provider removes a note;
- verified-buyer reviews, editing without duplication, capstone comments, content reports and moderation;
- initially private contacts, accepted connections, handover/return states and ordered book queues.

Tests create an isolated application instance and synthetic records for each case. They do not access live payment, email or SMS systems.

## Browser checks
Chromium exercised the built client against a temporary Express server. Checked at 1440px desktop and 375px mobile widths, with no uncaught browser exceptions or horizontal page overflow in the tested views.

Tested interactions: dashboard loading; global keyboard search; activity filtering; notifications and marking as read; posting and responding to a study request; switching test roles; accepting and revealing contacts; simulated checkout; PDF download; posting a verified rating; multi-image uploads; authorized page-by-page reading; student navigation; administrator settings and user listing; restricted moderator finance access; downloading the source archive; and the mobile navigation drawer.

## Manual demonstrations
Follow the numbered testing checklist in README.md. Use different test accounts in the same local instance (or the same hosted demo workspace). The source's client and server production/build checks also passed. The local project contains no SQL, schema, database adapter or database setup.

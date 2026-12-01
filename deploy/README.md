# Website release and integration

The public website uses `https://api.edmovinn.com/api/v1`; the owner portal is `https://app.edmovinn.com`. Only development builds accept `VITE_WEBSITE_API_ORIGIN`. Never copy local QA fixtures or `.env.local` into production.

## Implemented behavior

- Published inventory, room-owned images, contract prices, deposits, filters, pagination and availability come from the API. University filtering uses an explicit residence association, not an inferred distance.
- Owner portal **Site content > Website settings** controls branding, navigation, contact details, homepage copy, section visibility and university logos in English and Turkish. Blank Turkish values fall back to English; blank English values use the original website defaults.
- **Site content > Pages** manages About, Contact, FAQ, terms, privacy and footer content. Only published versions appear publicly. An unpublished translation can fall back only to published English.
- Student sessions, profiles, favorites and bookings use the API with HttpOnly cookies and CSRF validation. Private routes have `noindex`, `no-store` and a restrictive referrer policy.
- Students provide check-in only. `end_date=''` denotes an open request and conservatively holds capacity until the residence sets an actual end or cancels. The owner must set the end and final total before confirmation. Contract prices are not prorated or used to invent an end date.
- The API rechecks price, availability and current housing terms when submitting. An uncertain submission retries the same idempotency key and payload. The browser stores only validated selected room/price identifiers, never guest documents or payment data.
- Supabase accounts were confirmed by the user on 2026-12-01 to be test data. Active routes now use the API. Old Supabase records and migrations remain untouched.

## External activation requirements

- Google sign-in is hidden until the API has valid OAuth configuration and the provider callback is registered. Configure secrets on the API host; do not add them to Git or chat.
- Password recovery is hidden until SMTP is configured. Validate delivery and single-use reset links before enabling it.
- Kuveyt Türk payment remains disabled until merchant credentials and bank sandbox acceptance are complete. The integrated card form uses the server's confirmed TRY quote, verified callback workflow and payment reconciliation. Protocol tests do not count as bank acceptance. No live charge was made during development.
- FAQ and legal drafts require the owner's actual content and publication. The release does not silently publish drafts or invent legal terms.

## Deployment

1. Run API tests and deploy the API through its existing GitHub Actions workflow. The additive website migration creates UI settings without removing accounts, bookings or property data, and the API deployment keeps a database backup.
2. Run admin checks and deploy through its existing GitHub Actions workflow.
3. Commit and push the tested website to `main`. On the `edmov` host, run `bash deploy/deploy.sh <full-tested-sha>` from `/var/www/edmovinn-new`, using the script from that exact commit.

The website script requires a clean, fast-forwardable checkout and the current remote `main` SHA. It builds in a temporary directory using Node 22.23.1 and pinned Bun 1.4.5 through npm exec (without replacing the host's global Bun). The frozen text lockfile requires a modern Bun version; see [Bun lockfile documentation](https://bun.sh/docs/pm/lockfile). It runs TypeScript and unit checks, and smoke-tests a private preview before activation. It then reloads only PM2 `edmovinn-website` on port 8000 and verifies public pages, private-page indexing headers and built assets over HTTPS.

Keep the existing nginx `/__l5e/assets-v1/` proxy for original brand assets. `/var/www/edmovinn.com` is a separate older site; do not overwrite it.

## Recovery

The previous website `.output` is retained under `.releases/<timestamp>-<old-sha>`. A failed activation restores it automatically. If a later rollback is required, preserve the failed output, restore the chosen complete output directory, reload only `edmovinn-website`, then run `node deploy/check-release.mjs https://edmovinn.com`. Record the source/build mismatch and use a new forward commit for the code rollback; never rewrite published history.

Do not restore a database backup over newer production bookings as routine code rollback. The API's migration is additive, so inspect compatibility and preserve new business records first.

## Verification

Local verification includes TypeScript, website tests, admin localization/render checks, API integration/migration/tenant isolation/idempotency checks, and payment protocol tests in disabled mode. Browser QA uses an isolated PHP API/database and synthetic users to cover mobile login → selected room → check-in-only request → owner-defined end → confirmation → student status, plus admin settings reflected on the site. Production verification must use real published inventory read-only; do not create synthetic bookings in production.

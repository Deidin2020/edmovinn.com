<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Production website uses the residence API at https://api.edmovinn.com/api/v1. A development-only origin override allows isolated fixtures; never deploy test data or credentials.
- Student login, profiles, favorites and bookings use HttpOnly API sessions, CSRF headers and user-keyed queries. Private routes render in the browser; src/server.ts also sends noindex/no-store headers before hydration.
- Students select check-in only. The residence sets end_date before confirming. An empty end_date means an open request; the API conservatively holds beds until the owner dates or cancels it. Do not infer end dates or prorate a contract price.
- Only the server owns financial snapshots, accepted housing document versions, capacity, booking/payment status and final quotes. Retry uncertain submissions with the same idempotency key and payload.
- Keep guest edits in memory. Session storage may retain only validated room/offer identifiers; never identity documents, credentials or payment data.
- Card payment is offered only for a confirmed unpaid TRY booking, a final quote and an enabled gateway. Never enable live payments without bank sandbox acceptance. Do not persist or log card input.
- Supabase data was confirmed by the user on 2026-12-01 to be test-only. Keep the old schema and records untouched; legacy demo and Supabase helper modules are retired from active routes, not migration sources.
- Catalog cards and detail pages use published API inventory and actual prices/photos. Room galleries contain only room-owned media. Never invent availability, payment states or distances.
- University search uses the API's explicit university association. Do not infer campus proximity when verified coordinates are absent.
- Shared presentation retains the existing brand/layout. Homepage sections, navigation, contact, logos, translated copy and visibility come from admin website settings. About/contact/FAQ/legal/footer content must be published in admin; an unpublished legal draft must not be silently published.
- Interface copy lives in EN/TR locale JSON; render locale-sensitive country names only after hydration. Display currency defaults to TRY, may use validated expiring TCMB conversion, and must not alter contract/payment currency.
- Keep the district selector and official district catalog independent from residence data. URL filters are validated before building API requests.
- Preserve Vite's dependency-version protections. Only exact metadata-registered content-hashed chunks can bypass stale optimizer versions.
- Generated files and Lovable-managed migrations remain subject to the rules above.

## Release
- API and admin use their existing CI/deploy workflows. Release those compatible changes before the website.
- Run TypeScript and relevant tests. Website deploy/deploy.sh builds the exact main commit on Node 22.23.1 with the frozen Bun lock, runs tests and smoke checks, then reloads edmovinn-website on port 8000.
- Website production checkout is /var/www/edmovinn-new; /var/www/edmovinn.com is an older site and must not be overwritten. Existing nginx media proxy must remain in place.
- Retain previous output under .releases. A failed health check restores it automatically. Never rewrite pushed history or restore a database backup over newer production records as routine rollback.

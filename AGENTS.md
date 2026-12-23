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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules

- **Backend boundary.** UI code reaches data only through `getServices()` (`src/lib/services`). Add a capability to the `Services` interface and to both adapters (`local.ts`, `supabase.ts`); never import a backend SDK in a route or component. Why: the backend can be swapped or run in demo mode without touching screens.
- **Backend is the user's Supabase project**, configured by `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`. Do not enable Lovable Cloud or another backend without the user asking. Why: explicit user requirement.
- **Schema lives in `docs/supabase-schema.sql` as a proposal** until the project is connected; adapter column names must match it. Why: migrations are applied only through the Supabase workflow.
- **No invented results.** Anything needing an ephemeris, image analysis or a store is modelled as unavailable/not configured (`src/lib/astro/chart.ts`, `coffeeAnalysis`, `src/lib/platform.ts`), and sample copy carries `ExampleBadge`. Why: product honesty rule.
- **Gating in one place.** Free vs premium rules live in `src/lib/entitlements.ts`; premium is true only for a server-verified entitlement. Why: the client must never grant premium.
- **Roles** come from the `user_roles` table via `services.roles`, never from profile or auth metadata. Why: user-editable data is not trusted for authorization.
- **i18n.** Every user-facing string goes in `src/lib/i18n/tr.ts` (source of the `Dict` type) and `en.ts`; bilingual content data uses `L10n`. Why: Turkish default with complete English parity.
- **Session is browser-only.** Signed-in screens live under `src/routes/_authenticated/` and fetch with `useQuery` after the gate, not in SSR loaders. Why: no server session exists, and it keeps the app wrappable as a static bundle.
- **Guest demo.** Visitors without an account explore with a sample profile; while it is on, `getServices()` returns the on-device adapter, and sign-in state always goes through `getAccountServices()`. Why: sample data must never touch a real account's backend.
- **Native features** (purchases, push) go behind the provider interfaces in `src/lib/platform.ts`. Why: single integration point for Capacitor plugins.

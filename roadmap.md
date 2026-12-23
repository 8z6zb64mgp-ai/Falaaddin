# Roadmap

## Completed in codebase

- Real astronomical ephemeris (`astronomy-engine`) for natal chart, moon sign, retrogrades, Whole Sign houses, aspects, and live transits.
- Server-side Gemini endpoints (`/api/ai/chat`, `/api/ai/dream`, `/api/ai/coffee`) with honest `503 api_key_missing` handling.
- Server-side free daily quota enforcement (1/day per dream & coffee for free users) when Supabase server credentials are set.
- Authenticated account deletion endpoint (`POST /api/account/delete`) that removes `coffee-photos` files and deletes the auth user (cascading tables) when Supabase server credentials are set.
- Admin editorial content editor (`/admin`) with create, edit, publish/draft toggle, and delete via the `Services` layer.
- PWA manifest (`public/manifest.json`), PNG icons (`180/192/512` + maskable), `og-image.jpg`, `sitemap.xml`, `robots.txt`, safe static `sw.js`, and in-app install prompt (`PWAInstallButton`).

## Still waiting on external accounts / configuration

- Connect the Supabase project and set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
- Apply `docs/supabase-schema.sql`, create the private `coffee-photos` bucket, and verify RLS with two test users.
- Set `GEMINI_API_KEY` on the server for live Yıldızım AI, dream analysis, and coffee cup image analysis.
- Store purchases (Apple/Google) with server receipt verification — waits on developer accounts.
- Background push notifications (Web Push / APNs / FCM) — waits on credentials.
- Capacitor iOS/Android packaging — waits on decision to start mobile builds.
- Legal review of the privacy text (`/privacy`).

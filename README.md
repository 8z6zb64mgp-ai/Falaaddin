# Yıldızım

Bilingual (Turkish default / English) astrology, coffee fortune, tarot and dream
reflection app. Mobile-first web app built with React, TypeScript, Tailwind CSS v4,
shadcn/ui and TanStack Start.

> Interpretations are for entertainment and self-reflection. They are not
> predictions and not medical, legal or financial advice.

## Current state (read this first)

| Area                                                             | State                                                                                                              |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Screens, navigation, TR/EN                                       | Working                                                                                                            |
| Backend                                                          | **Demo mode**: data stays in the browser. The Supabase adapter is written but has never run against a real project |
| Database schema, RLS, storage bucket                             | **Proposed only** in `docs/supabase-schema.sql`. Not applied, not verified                                         |
| Sun sign                                                         | Calendar-date lookup (flagged near sign boundaries)                                                                |
| Moon phase                                                       | Approximate, from the mean lunar cycle (±1 day)                                                                    |
| Moon sign, ascendant, planets, houses, aspects, retrograde dates | **Not calculated.** Shown as pending/unavailable until a verified ephemeris service is integrated                  |
| Daily / weekly / monthly texts                                   | Sample editorial copy, labelled "Example content" in the UI                                                        |
| Tarot                                                            | 22 Major Arcana, real random draw, traditional meanings                                                            |
| Dream reading                                                    | Built-in symbol dictionary. No AI                                                                                  |
| Coffee fortune                                                   | Photo pick, validation, preview, upload path. **No image analysis**: nothing is ever "detected"                    |
| Premium                                                          | Gating rules + paywall UI. **No purchase is possible**; no payment code exists                                     |
| Push notifications                                               | Preferences are saved; nothing is sent                                                                             |
| Admin                                                            | Role-gated placeholder; no editing tools                                                                           |
| Native iOS/Android packages                                      | **Not built**                                                                                                      |

## Guest demo

Visitors can explore every screen without an account ("Demo olarak keşfet / Explore demo").
The demo uses a sample profile and sample history stored only in the browser; it never calls
the backend. While no Supabase project is connected, `/` opens the demo directly. In-app links
opened without a session also open the demo, until the visitor exits it to sign in.

## Run

```sh
bun install
bun run dev        # http://localhost:8080
bunx vitest run    # rule tests (chart honesty, gating, sign lookup)
```

## Architecture

- `src/lib/services/types.ts` — the backend boundary (`Services`). UI code only talks to this.
- `src/lib/services/local.ts` — on-device demo adapter (no passwords stored, nothing leaves the device).
- `src/lib/services/supabase.ts` — Supabase adapter (Auth, Postgres, Storage).
- `src/lib/services/index.ts` — picks Supabase when its env vars exist, otherwise demo mode.
- `src/lib/platform.ts` — native boundary: in-app purchase and push providers (both "not configured").
- `src/lib/entitlements.ts` — single source of free vs premium rules.
- `src/lib/astro/` — sign lookup, moon phase, and `chart.ts` which decides what may honestly be shown.
- `src/lib/i18n/` — `tr.ts` is the source dictionary; `en.ts` must satisfy the same type.
- `src/routes/_authenticated/` — signed-in screens behind the session gate.

## Connecting Supabase

1. Create a Supabase project (or connect one through the supported integration flow).
2. Set these environment variables (names only; never commit values):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` (the publishable/anon key)
     The service-role key must **never** be placed in a `VITE_` variable or client code.
3. Apply `docs/supabase-schema.sql` through the project's migration workflow.
4. Create a **private** storage bucket `coffee-photos` (JPEG/PNG/WebP, 8 MB), then the storage policies at the end of the schema file.
5. Auth settings: enable email/password; set the site URL and add `<origin>/reset-password` to redirect URLs.
6. Verify with two test users that neither can read the other's profile, readings, media rows or storage objects, and that `subscription_entitlements` and `user_roles` cannot be written from the client.

Once the variables are set the app leaves demo mode automatically.

### Server-side work still required

These need secrets and therefore server code (Supabase Edge Functions or this app's server functions). None exists yet:

- Coffee photo analysis (vision model) → writes `uploaded_media.status` and a `readings` row.
- AI-assisted dream/tarot interpretation (optional; current versions are dictionary-based).
- Ephemeris calculation for the birth chart, moon sign and retrograde dates.
- App Store / Google Play receipt verification → writes `subscription_entitlements`.
- Account deletion processor for `account_deletion_requests`.
- Server-side enforcement of free daily limits (currently client-side only).
- Push notification sender.

Expected server-only secret names when these are built: `SUPABASE_SERVICE_ROLE_KEY`,
`APPLE_SHARED_SECRET` / App Store Server API key, `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`,
`FCM_SERVER_KEY`, plus the AI provider key.

## Packaging for iOS and Android (Capacitor) — not done yet

The UI is client-rendered and uses safe-area insets, so it is ready to be wrapped, but:

- Capacitor needs a **static web bundle**. This project is server-rendered by default, so a
  static/SPA build target must be added first (all screens already work without server code).
- Then: `@capacitor/core`, `@capacitor/cli`, `@capacitor/ios`, `@capacitor/android`,
  `npx cap init` (app id e.g. `com.<company>.yildizim`), `npx cap add ios|android`, `npx cap sync`.
- Prerequisites: macOS + Xcode + CocoaPods for iOS; Android Studio + JDK 17 for Android.
- Accounts: Apple Developer Program (paid, yearly) and Google Play Console (one-time fee),
  with banking/tax agreements completed before subscriptions can be sold.
- Store requirements to plan for: privacy policy URL, data-safety / privacy-nutrition forms,
  in-app account deletion (request flow exists), age rating, and the entertainment disclaimer.

### In-app purchases

- Implement `IapProvider` in `src/lib/platform.ts` with a store plugin (e.g. RevenueCat or
  `cordova-plugin-purchase`). Product ids are in `PRODUCT_IDS`.
- Prices must come from the store (`loadProducts`), never be hard-coded.
- A purchase returns `pending_verification`; premium turns on only after the server verifies the
  receipt and writes `subscription_entitlements`. The client never grants premium itself.
- Do not add web checkout as a substitute for store purchases inside the mobile apps.

### Push notifications

- Implement `PushProvider` in `src/lib/platform.ts` with `@capacitor/push-notifications`.
- Needs an APNs key (Apple) and a Firebase project (Android), a device-token table, and a sender.

## Legal

The privacy text in the app is a draft and needs legal review (KVKK / GDPR) before release.

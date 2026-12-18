# Forge Gainz

iOS workout and nutrition tracker (SwiftUI, iOS 17+) with a Supabase backend.

## You need
- A Mac with a current Xcode (16.3 or newer)
- A free Supabase project (supabase.com)
- An Apple Developer account ($99/year) only when you want TestFlight or the App Store

## Setup
1. **Database:** Supabase > SQL Editor > paste `supabase/schema.sql` > Run.
2. **Keys:** Project Settings > API. Put the URL and the anon (publishable) key in `ForgeGains/Core/Config.swift`.
   Never put the service_role / secret key in the app.
3. **Auth settings** (Authentication):
   - Email provider on, **Confirm email** on
   - Minimum password length 12; require upper, lower and digits
   - Email templates: in **Confirm signup** and **Reset password**, include the code `{{ .Token }}`
     (the app asks for a code, not a link). Email OTP length 6 or more.
   - MFA: TOTP enabled
   - Keep rate limits on
4. **Email sending:** the built-in Supabase mailer is for testing only and is heavily limited.
   Add your own SMTP provider under Authentication before anyone else signs up.
5. **Run:** open `ForgeGains.xcodeproj`, wait for the Supabase package to download, change the bundle
   identifier from `com.example.forgegains`, choose your team under Signing, press Run.

## Make yourself the administrator
1. Create your account in the app.
2. Turn on two-step sign-in, then run `supabase/make_admin.sql` with your email (see `supabase/SETUP.md`).
3. In the app: Profile > Turn on two-factor sign-in. Then Profile > Manage accounts.

There is no hidden password or secret entrance. Admin rights need your account **and** your 2FA code,
are enforced by the database, and account listing and suspensions are written to `audit_log`.
The admin can see account emails and suspend accounts, not read anyone's food or workout logs.
Your Supabase dashboard login can see everything, so protect it with 2FA too.

## Security status
Built in: row level security on every table, 2FA enforced server-side for users who enable it,
suspension lockout, in-app account deletion, session stored in the iOS Keychain (library default).
`supabase/test_security.sql` attacks these rules on a scratch Postgres database (all checks passed).
Before a public launch: a privacy policy page, CAPTCHA on sign-up, custom SMTP, and an outside review.
No app can be promised unhackable.

## Not yet verified
The Swift code was syntax-checked but **not compiled or run** (no Mac or Swift compiler was available).
Expect to fix a few errors on the first build. Paste them to Claude.

## Ages
- Anyone can browse exercises and demonstrations without an account. Nothing is collected.
- Accounts start in the year a person turns 14. US law (COPPA) requires verifiable parental consent to collect
  data from children under 13, and that flow is not built. The sign-up age question is self-reported.
- Through the year they turn 18, users get no weight goal or calorie targets, and gentler sets and reps.
- Only the birth year is stored, so these rules round toward caution.
- Get legal advice on privacy rules for minors before launch.

## Demonstration videos
The bundled library has start and finish photos, which the app blends smoothly. It is not real video.
To use video, add `<exercise id>.mp4` files to `ForgeGains/Resources/Videos/`; the app plays them automatically.
Ids are in `exercises.json`. Check the license of any video you add.

## Exercise library
897 movements. 887 come from free-exercise-db (public domain) with start and finish photos that loop as
the demonstration; 10 more were written by hand and have steps but no photos yet. Only a sample was
checked by eye. Have the list reviewed by a qualified trainer, and confirm the photo licensing, before
selling the app.

## Website
Six static pages with no build step: home, exercise library, split builder, nutrition,
house rules and launch signup. Upload the whole `website/` folder to any static host.
Signups stay closed until you run `supabase/waitlist.sql` and fill in `website/config.js`
(see `website/README.md`).

### Added December 2026
New pages: Wall calendar (notes, heat map, .ics export, printable gym card), Iron Ledger (monthly quests, badges,
streak freezes, Foreman's weekly report, Year in Iron poster, rank-unlocked color themes), Toolbox (plate loader,
one-rep max, percentage chart, warm-up ramp, interval timer), Arena (Daily Hammer and Crews). The Log page gained
gym mode, warm-up ramp sets, voice logging, plateau detective and "this hurts" swaps. The Run page gained the Forge forecast.

Arena needs `supabase/arena.sql` (run after `schema.sql` and `pr_board.sql`). `supabase/test_arena.sql` holds its attack tests
(passed on a local Postgres-compatible engine, not on Supabase itself). Run `supabase/age_14.sql` once on a database that already ran `pr_board.sql`. The shared boards and crews are for ages 14 and up (the same minimum as accounts). Body photos, measurements and calorie tools stay hidden under 19.
Admin review of reported Daily Hammer scores, PR board entries and shared plans is one queue on the Admin page.
`arena.sql` now also holds training-partner crews (a crew capped at two, with `post_crew_day` and `crew_days_board`);
`test_arena.sql` has 79 checks, run on a local Postgres-compatible engine only.

### Added later in December 2026
Settings (light, dark or match-device page; your own button and accent colors with a readability guard; backup and import;
weekly goals; sound packs and clock faces unlocked by rank; water reminders; report a problem; what's new; training words),
Body (measurements and on-device progress photos, hidden for under 19 and for anyone who flagged an eating concern), Notebook.
Log: repeat last time, ghost sets, comeback mode. Home: resume tile, rest-day ideas, weekly goals. PRs: strength trend chart.
Ledger: best week and month, season challenge. Toolbox: run and walk timer with a couch-to-5K style ladder. Nutrition: saved
meals and protein per meal. Run forecast: what to wear. Calendar: week planner print. Glossary tooltips on static text.
New data (goals, measurements, notebook, meal templates, look settings) is included in account sync; photos never are.
Not verified: a real phone, real Supabase (including `arena.sql`), and https hosting.
Not built on purpose: strength standards and a readiness check, which need review by a qualified trainer.

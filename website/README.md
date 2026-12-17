# Forge Gainz website
Plain HTML, CSS and JavaScript. No build step. Upload this folder to any static host.

| Page | What it does |
|---|---|
| index.html | Crest, loadable barbell, links |
| myplan.html | Goal, age, days, experience, equipment and time give three weekly routines; swap or rule out exercises |
| log.html | Log sets and weights, rest timer (0:30 to 5:00), next-weight suggestions, progress chart |
| account.html | Backup and restore; email-code sign-in and sync once configured |
| exercises.html | Searchable library; add a movement to your split |
| splits.html | 11 starting splits, fixed week or rolling rotation, edit everything, calendar, saved splits |
| nutrition.html | Food and fast food search, photo and barcode logging, daily totals, quick re-logging, past days, body weight trend, diet planner (meals per day, fasting, foods to leave out, your own meals) |
| community.html | Members upload, browse, use and report workout plans |
| warmup.html | Timed stretches, then warm-up, both before lifting, 1 to 20 minutes each, matched to a day in your split |
| run.html | Run timer with optional GPS distance, race your own record, levels, badges, pace chart (`run.js`), leaderboard of posted times (`runboard.js`) |
| pr.html | Records for lifts, bodyweight reps and running, with history and dates (`pr.js`) |
| board.html | Public PR board: podium, cheers, reports, adults only (`board.js`) |
| privacy.html | Draft privacy and health data notice, needs legal review |
| about.html | What Forge Gainz is |
| join.html | Launch signup (closed until config.js is filled in) |

**Open sign-in and sync:** run `supabase/schema.sql` then `supabase/web_sync.sql`, enable email one-time codes (include `{{ .Token }}` in the email template) and set up custom SMTP, then fill in `config.js`.

**Open signups:** run `supabase/waitlist.sql`, then fill in `config.js`. Read addresses in the Supabase dashboard.
Before opening, turn on your host's bot protection or add a CAPTCHA; the form only has a simple trap field.

`data.js` comes from the app's exercise library. `figures.js` draws the animated demonstrations
(one hand-set pose per exercise used in plans), `variants.js` assigns other exercises by name to a
shared movement, `warmup-moves.js` draws the warm-up and stretch moves, `search.js` handles suggestions, and `sources.js` lists the pages checked. Menu nutrition values are approximate.

## Extra setup
- **PR board:** run `supabase/pr_board.sql` after `schema.sql`, then fill in `config.js`. `supabase/test_pr_board.sql` checks its rules on a local Postgres.
- **Add to home screen and offline:** `manifest.webmanifest`, `sw.js` and the icons work only over https. When you add a file, add it to the list in `sw.js`.
- **Community plans:** run `supabase/community.sql` after `schema.sql`, then fill in `config.js`.
- **Food photos on the hosted site:** run `supabase/photo_limit.sql`, then `supabase functions deploy analyze-food` and
  `supabase secrets set ANTHROPIC_API_KEY=... SITE_ORIGIN=https://your-site`. The key is billed per use and stays on the server.
- **Fast food menus:** `menus.js` is built by `tools/build_menus.py`; its header lists the sources and years.

# Forge Gains website
Plain HTML, CSS and JavaScript. No build step. Upload this folder to any static host.

| Page | What it does |
|---|---|
| index.html | Crest, loadable barbell, links |
| myplan.html | Goal, age, days, experience, equipment and time give three weekly routines; swap or rule out exercises |
| log.html | Log sets and weights, rest timer (0:30 to 5:00), next-weight suggestions, progress chart |
| account.html | Backup and restore; email-code sign-in and sync once configured |
| exercises.html | Searchable library; add a movement to your split |
| splits.html | 11 starting splits, fixed week or rolling rotation, edit everything, calendar, saved splits |
| warmup.html | Timed stretches, then warm-up, both before lifting, 1 to 20 minutes each, matched to a day in your split |
| nutrition.html | Daily food and water tally, kept in the browser |
| about.html | What Forge Gains is |
| join.html | Launch signup (closed until config.js is filled in) |

**Open sign-in and sync:** run `supabase/schema.sql` then `supabase/web_sync.sql`, enable email one-time codes (include `{{ .Token }}` in the email template) and set up custom SMTP, then fill in `config.js`.

**Open signups:** run `supabase/waitlist.sql`, then fill in `config.js`. Read addresses in the Supabase dashboard.
Before opening, turn on your host's bot protection or add a CAPTCHA; the form only has a simple trap field.

`data.js` comes from the app's exercise library. `figures.js` draws the animated demonstrations
(one hand-set pose per exercise used in plans), `variants.js` assigns other exercises by name to a
shared movement, `warmup-moves.js` draws the warm-up and stretch moves, `search.js` handles suggestions, and `sources.js` lists the pages checked. Menu nutrition values are approximate.

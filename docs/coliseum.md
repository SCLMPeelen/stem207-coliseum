# STEM Coliseum edition

What this copy adds to Matt Jones's STEM 207, and how to turn it on. Read before changing accounts, workshops, reports, the privacy page, or publishing.

## Going live (in order)
1. **Agreement.** STEM Coliseum's board and Matt settle ownership in writing.
2. **Database.** Make a Supabase project owned by STEM Coliseum. In its SQL Editor, run `supabase/schema.sql` once (it already includes every update). Never use the original site's project.
3. **First invite.** In the SQL Editor: `select public.make_first_invite('Luke');`. The code works once, for 14 days, and makes that person a site admin.
4. **Connect.** Done: `assets/js/config.js` has the `stem207-coliseum` project URL and **publishable** key. Never a secret or `service_role` key. The one-file preview ignores them and stays in local mode.
5. **Email links.** Supabase → Authentication → URL Configuration: set the Site URL and add the site's address to Redirect URLs, or password resets won't come back here. Supabase's built-in email is for testing; set up your own SMTP before real use.
6. **Nightly cleanup.** Done December 29, 2026 (`cron.job` `stem207-cleanup`, 07:15 UTC). To set it up on a new project: turn on `pg_cron` (Database → Extensions), then run `supabase/update-14-coliseum.sql` again. Without it, the 12-month rule on the privacy page isn't kept.
7. **Privacy.** Have the privacy page (`SE.views.privacy`) and COPPA, FERPA, and Maine student-data rules reviewed. Then set `privacyEmail` and `privacyReviewed: true` in `config.js`.
8. **Publish.** On since December 25, 2026, for testing: `PUBLISH` is `true`, and `main` goes to https://sclmpeelen.github.io/stem207-coliseum/ after every test passes.
9. **Open it up.** After steps 1, 5, 6, and 7, remove the `noindex` line in `index.html` so search engines can list the site.

## What's different
- **Class codes:** a word plus 5 random characters. The server pauses a connection after 40 wrong codes in 10 minutes. **New class code** on the class page replaces one.
- **Picture codes:** 5 wrong tries pause a student for 10 minutes; 20 in a day lock them until the teacher sets **New pictures**.
- **Teacher accounts:** invite-only, enforced by the sign-up trigger in the database. Site admins see **Invite a teacher** on Classes. After sign-up the teacher sees "Check your email"; the emailed link works once and returns to the site (`redirect_to`), so the site's address must be in Supabase's Redirect URLs.
- **Forgot password:** `#/forgot` and `#/reset` (cloud mode only).
- **Workshops:** Classes → **Start a workshop**. Made-up animal names, login cards, and a delete date counted from the workshop's last day (`classes.expires_at`).
- **Report (no names):** a CSV of totals per class and activity (`SE.report`). Confidence averages need 5 or more students. Workshops take their data with them, so download first.
- **Confidence:** asked before (`confidence_check`) and after (the debrief). Neither has a default answer.
- **Student activity page:** activity, launch, steps, answer; the rest is in **More about this activity**.
- **Harbor Circuits:** the ESP32 course, renamed so it isn't confused with MOXIE Public Schools. Ids, routes, and file names still say `moxie`, so saved work keeps its place.
- **Report a problem:** a footer button on teacher pages (`SE.reportProblem`). It saves the kind of page, the device, and what the teacher typed; never a class or a student. Site admins read reports at `#/teach/problems`. Cloud mode needs `supabase/update-16-problem-reports.sql`. 20 reports a day per teacher.
- **Class-day guide:** `#/teach/class-day`, one printed page: starting class, sign-in trouble, internet down. Update it when sign-in or workshops change.
- **Added activities:** everything STEM Coliseum added is kept apart from the original STEM 207 library: its own page (`#/activities/coliseum`, teachers only), its own Learning Plans section (`group: "coliseum"`), ids that start with `col-`, and a "Where this came from" note on every activity. All are pilots: students see one only when its plan is assigned, and none has been taught from this site yet. Sources are in `coliseum-sources.js` and listed in `docs/coliseum-sources.md`.
- **Grades 9–12:** a grade band, on six existing activities and five of the pilots.
- **Next classes:** `STEM.nextClasses` in `coliseum.js`. Grown-ups see them at `#/classes`; students never see a sign-up link.

Test: `tests/run.sh tests/site/test_coliseum.py` (the cloud part needs `tests/backend/setup-postgres.sh`, run once as root).

## What keeps it from breaking
- **Bad records:** `cleanEvent` and `repair` in `store.js` check every event and all saved browser data before a page uses them. A new event field that holds a list or an object must be added to `LISTS` there, or it's emptied. `level` and `step` are numbers (except the word in `confidence_check`).
- **Unsent answers:** in cloud mode, a student's events also wait in `localStorage` (`stem207:unsent`) until the server has them, and are sent the next time the site opens on that device.
- **Limits:** `supabase/update-15-limits.sql` caps what one student can save, corrects impossible times, and keeps 10 sign-ins per student.
- **Page errors:** `route()` in `main.js` shows "Something went wrong" with a way out, never a blank page.
- **Tests:** `tests/site/test_break.py` (bad addresses, damaged data, hostile text, random tapping) and `test_break_cloud.py` (lost internet, busy server, floods; needs the test Postgres).

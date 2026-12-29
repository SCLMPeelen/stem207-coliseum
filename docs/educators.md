# Educators: Dashboard, classes, and Learning Plans

The teacher side. Read before changing the Dashboard, classes, Learning Plans, templates, or the quick-task dialogs.

## Classes and the Dashboard
- `#/teach` (`SE.views.teach`) is the **Dashboard** for every class: quick actions, Checks waiting, your classes, current Learning Plans with progress (`planProgress`), and "Needs a check-in" (`attentionFor`). There's no per-class dropdown and no 14-day chart.
- `#/teach/classes` (`teachClasses`): class cards, **New class**, and Archived with Restore. Every card (active and archived) has **Delete**, set apart on the right.
- `#/teach/classes/<id>` (`teachClassPage`):
  - rename, archive, and **Delete class**;
  - **Deleting a class** happens in one dialog (`data-delete-class="<classId>"`, `SE.teachQuick.deleteClass(cls)`):
    - It lists what goes away (students and login cards, their XP and check history, assigned Learning Plans, student websites, messages). The plans themselves stay.
    - It offers **Archive instead** unless the class is already archived.
    - A class with students needs its name typed first. Case and extra spaces don't count, and Delete forever stays off until the name matches. An empty class deletes with no typing.
    - Afterward it lands on `#/teach/classes`. No SQL is needed: cloud tables cascade from `classes`.
  - KPIs, roster, Learning Plans, check-ins, class journey, labs, messages, add a student, sign-in steps, login cards, and the live log.
  - The page header shows the class code (`frame(..., { code: true })`).
- Store:
  - `renameClass`, `archiveClass(id, on)`, and `deleteClass` (removes the students and their work).
  - `classesFor` returns active classes only; `archivedClassesFor` returns archived ones.
  - `classByCode`/`findClass` skip archived classes.
  - Cloud mode needs `supabase/update-9-classes.sql` (`classes.archived_at`, and `class_roster`/`student_sign_in` skip archived classes).
- After sign-up, a new educator lands on their class page.
- **Student websites** (`views-websites.js`, `SE.teachWebsites.block/bind/open`, on the class page before Messages): the STEM 207 Website Builder saves each student's website for their teacher as they work. The section lists each student (website title, Website Builder activities done, handed in and "changed since", class gallery status, kind-feedback counts) with **Open**: the page with Desktop/Phone, the Human Touch answers once handed in, a 300-character note the student sees, and **Print a summary** (`body.web-printing` prints only the dialog). Requests to share come first ("N students ask to share with the class") with **Look first** (it shows the exact copy the student asked to share), **Approve**, and **Decline**; an approved website can be taken out of the gallery. Store: `websitesFor(classId)`, `kudosFor(studentId)`, `reviewWebsite(studentId, { gallery: "approved" | "none", teacherNote })`, `websitesReady()`. Cloud mode needs `supabase/update-13-student-websites.sql` (`student_websites`, `website_kudos`, row-level security by `owns_class`); until it's run, the section says so and websites stay on students' devices. The sample class has Priya's website in the gallery and Darius's asking to share. Test: `python3 tests/labs/test_website_class.py`.
- Build Your First Website keeps student code on the device. Review a finished page by looking at the student's screen (they can choose "will show you" when they send the activity) or from their printed project summary.
- Train the Machine (the Pattern Machine Lab) keeps training sets, notebook notes, and written reasons on the device. Review a student's work from their printed AI Research Report; the Responsible AI Explorer certificate is separate from Pass / Try again, which still awards Activity XP.
- Test: `python3 tests/site/test_classes.py`.

## Making and running a class (`views-run.js`)
- **New class** (`data-new-class`): one window with the name, students (typed names, made-up animal names, or later), and a Learning Plan. Nothing is made until every name is right. A template becomes the teacher's own copy, published and assigned (`SE.usePlan`; `SE.planOptions` lists only plans with no blockers). It ends on the login cards.
- **Run class** (`#/teach/classes/<id>/run`): each student's state today (needs help, answers to check, not signed in, quiet for 10 minutes, working) and today's activities. Every 15 seconds it calls `SE.store.refreshEvents()` and redraws only what changed. "Helped" is remembered on that device only.
- **Sign-in screen** (`#/teach/classes/<id>/show`): for a projector. Address, class code, and QR code. Never student names or pictures.
- **QR codes** (`SE.classQr`): open `#/signin/student/<class code>`, which fills in the code and goes to the names. The student still taps their secret pictures. Made on the device by `assets/js/vendor/qrcode.js` (MIT). Left out of the one-file preview. The code holds the site's address, so **print new cards if the address changes**.
- `SE.pullNewWork()`: the Dashboard, Checks, and class page get new student work once when they open, unless the teacher is typing.
- Test: `tests/run.sh tests/site/test_run_class.py`.

## Learning Plans
- A **Learning Plan** is an ordered list of activities assigned to a whole class. Internally it's still a "pathway" (store API, tables from `update-6`).
- Views and rules live in `assets/js/views-plans.js`:
  - `#/teach/plans` (`SE.views.teachPlans`): Current / Finished toggle, drafts, templates, and a one-time banner that moves a class's old single assignments into a plan (`SE.plans.migrateLegacy`).
  - `#/teach/plans/new[/<activityId>]`, `/<templateId>` (preview + Use this template), `/<id>[/students|checks]` (tabs Activities, Students, Checks), and `/<id>/edit`.
  - Plan page actions: Edit, Assign to a class, **Update for students** (`SE.store.updatePlanForStudents`: publishes and moves every assigned class), Duplicate, Finish/Reopen (`archivePathway`).
  - `SE.planPicker(user, a)` ("Add to a Learning Plan") on educator activity pages. There's no per-activity assign anymore; `#/teach/missions` redirects to `#/teach/plans`.
  - Students: `SE.views.myPlan` (`#/plans/<assignmentId>`; `#/my/pathways/<id>` redirects) and `SE.views.myPlans` (`#/plans`). Home's Up next card reads plans through `SE.plans.progress`.
  - Pure rules: `SE.plans.stepsOf`, `totals`, `warnings` (advice only), `blockers`, `unpublished`, `progress` (passed of required, and the next activity), `template`.
- Step shape: `{ id, kind: "mission", activityId, required, note }`. `stepsOf` drops old synthesis steps and reads an old `bridge` as the note.
- Status: `SE.store.planStatus(p)` → draft · current (assigned) · finished (archived). `SE.store.planFinished(asg)` uses `asg.finished` from `student_state` (`supabase/update-10-plan-status.sql`) or the plan in local mode.
- Rules: a required activity must be published and have a resource (`blockers`). Grade fit, accounts, cost, and supervision are shown as advice, never bypassed.
- Templates are in `assets/js/data/templates.js`. Copies are the educator's own; never edit a template through a copy.
- The Phase 4 step-evidence events (`pathway_*`) stay in the log but aren't shown or counted.
- "New Learning Plan" reopens the educator's blank draft (untitled, no activities, never edited) instead of making another (`isBlank`), so drafts never pile up. Plan, template, and editor pages use the plan's title as the h1. An activity with no time yet (Harbor Circuits) shows "Time pending" and is left out of plan totals.
- Test: `python3 tests/site/test_plans.py`.

## Educator QA round: modal, à la carte plans, workshops, dashboard, notes
- **Shared modal** (`SE.modal.open({ title, body, wide, onOpen(dlg), onClose })`, `SE.modal.close()` in `core.js`): a native `<dialog>` with a Dark Teal header. Esc, Close, or a backdrop click closes it, and focus returns to the opener. The router closes it on navigation. Use it only for quick tasks; full work stays on pages. Styles: `.modal`.
- **Quick tasks** (`views-teacher.js`, delegated clicks, any page): `data-add-students="<classId>"`, `data-message-class="<classId or empty>"`, `data-note-student="<studentId>"`, `data-delete-class="<classId>"`. Also `SE.teachQuick.addStudents / message / note / deleteClass`.
  - **Add students:** paste names, one per line, with a live check (`SE.roster.checkNames(text, existing)` → `[{ name, ok, reason }]`: email/number, too long (24), already in class, listed twice). One grade band for the batch. Afterward it shows the new login cards with Print these cards (`body.modal-printing`). The inline add form is gone.
  - **Send a note:** `teacher_note { note }` (up to 200 characters) via `SE.store.teacherLog`. The student sees the newest one from the last 14 days on Home as **Just for you** (`.home-note`); all notes are on Me (`.notes-list`); `prof.notes` is newest first. No other student sees it. No SQL needed.
- **Dashboard** (`SE.views.teach`): a greeting band (`.dash-hello`), palette KPI tiles (`.kpi--green` Checks, `.kpi--teal` Classes, `.kpi--blue` plans; `--brand-blue` only for borders and icons), class cards with Add students and Message, and a side column with **Recent activity** (last 8 sent, passed, try again, help, and note events) and Needs a check-in with a Note button.
- **À la carte picker** in the plan editor: category tabs (`.pk-tab`, `data-pick-area`, `aria-pressed`, 3D Printing included) list **every** activity in the category. Search (`#pw-q`) looks across every category; grade (`#pw-fgrade`) and time (`#pw-ftime`) filter. "Your mix" (`#pw-mix`) counts activities per category. The plan list offers **Build your own** and **Start from a template**.
- **Courses and workshops:** `group: "course"` (Harbor Circuits, listed first under Courses) or `group: "workshop"`, with `workshop: { format, sessions: [{ title, steps: [step numbers] }] }`, and `future: [text]` (content not ready yet; text only, never a step): `tpl-ws-sampler` (Maine Tech Sampler), `tpl-ws-robots` (Robots & Smart Machines), `tpl-ws-katahdin` (Coast to Katahdin Explorers). All `reviewed: false`. Copies keep `basedOn`, so a copied plan's page still shows the workshop format.
- 2.0 depth analysis: `planning/STEM207_2.0_Analysis.md`.
- Test: `python3 tests/site/test_educator_qa.py`.

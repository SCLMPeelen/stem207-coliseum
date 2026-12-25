/*
 * STEM 207 — STEM Coliseum edition.
 *   #/privacy    the privacy page (public)
 *   #/classes    classes grown-ups can sign up for (public; a student sees "ask a grown-up")
 *   Quick tasks for educators: Start a workshop, Download a report (no names), Invite a teacher.
 */
(function () {
  "use strict";
  const SE = window.SE, STEM = window.STEM;
  const { icon, esc, plural } = SE;
  const app = () => document.getElementById("app");
  const cfg = window.STEM207_CONFIG || {};
  const longDate = (t) => new Date(t).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  /* ───────── Privacy ─────────
     Keep this true: when the site starts or stops saving something, change this page in the same commit. */
  SE.views.privacy = function () {
    const mail = String(cfg.privacyEmail || "").trim();
    const contact = mail ? `<a href="mailto:${esc(mail)}">${esc(mail)}</a>` : "your child's teacher or instructor, or STEM Coliseum and Learning Center, 364 Maine Mall Rd #66, South Portland, Maine";
    app().innerHTML = `
      <section class="page-top"><div class="wrap page-top__inner">
        <div class="backbar">${SE.backLink("#/", "Back")}</div>
        <h1 tabindex="-1">Privacy</h1>
        <p class="page-top__lede">What STEM 207 saves about students, who can see it, and how long we keep it.</p>
      </div></section>
      <div class="wrap section prose-page">
        ${cfg.privacyReviewed ? "" : `<p class="notice"><strong>Draft.</strong> STEM Coliseum is still reviewing this page. It isn't a final policy yet.</p>`}
        <section class="block"><h2>What we save about a student</h2>
          <ul class="bullets">
            <li><span>A display name: a first name and last initial, or a made-up name in workshops.</span></li>
            <li><span>A grade band, like grades 4–5.</span></li>
            <li><span>Three secret pictures they use to sign in.</span></li>
            <li><span>Their work: activities opened and finished, lab levels, written answers, how sure they feel, and websites they build here.</span></li>
            <li><span>Their teacher's checks and notes.</span></li>
          </ul></section>
        <section class="block"><h2>What we don't ask for</h2>
          <p>We don't ask students for a last name, email, password, birthday, address, phone number, or photo. We remind students not to type these in their answers. If one slips in, the teacher can have that student's record removed.</p>
          <p>There are no ads, and we don't sell student information.</p></section>
        <section class="block"><h2>Who can see it</h2>
          <ul class="bullets">
            <li><span>The student's teacher, for their own classes only.</span></li>
            <li><span>Anyone who types a class code sees that class's display names, so they can pick theirs. Codes are long and random, and wrong guesses are limited.</span></li>
            <li><span>Classmates see a student's website or feedback card only if it's shared with the class.</span></li>
            <li><span>The few people who run the site for STEM Coliseum, when they need to fix a problem.</span></li>
            <li><span>Reports for grants use totals only, with no names.</span></li>
          </ul></section>
        <section class="block"><h2>How long we keep it</h2>
          <ul class="bullets">
            <li><span><strong>Workshop classes</strong> delete themselves on the date set when they start, with all the students' work.</span></li>
            <li><span><strong>Other classes</strong> are deleted after 12 months with no activity, or sooner if the teacher deletes them.</span></li>
            <li><span>If the internet drops, a student's unsent answers wait on that device. They're removed once they're saved.</span></li>
            <li><span>To slow down people guessing codes, we keep a scrambled record of the connection that sent a wrong class code, for up to one day.</span></li>
            <li><span>Backups can hold deleted information for a short time after that.</span></li>
          </ul></section>
        <section class="block"><h2>Other companies</h2>
          <p>Saved work is stored with Supabase, our database company. Google supplies the site's fonts, so your browser connects to Google when a page loads.</p>
          <p>Some activities open another website, like Scratch or Tinkercad, in a new tab. Those sites have their own privacy rules.</p></section>
        <section class="block"><h2>Parents and guardians</h2>
          <p>You can ask to see what we have about your child, fix it, or have it deleted. You can also ask us to stop collecting more. Contact ${contact}.</p></section>
      </div>`;
  };

  /* ───────── Classes at STEM Coliseum ───────── */
  const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const upcoming = () => {
    const today = isoDay(new Date());
    return (STEM.nextClasses || []).filter((c) => c.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  };
  SE.nextClasses = upcoming;
  const classLink = (c) => `<a class="btn btn--primary btn--small" href="${esc(c.url || STEM.classesUrl)}" target="_blank" rel="noopener">${c.url ? "See the class" : "See all classes"}<span class="visually-hidden"> for ${esc(c.title)} (opens in a new tab)</span>${icon("external")}</a>`;
  SE.views.publicClasses = function (user) {
    if (user && user.role === "student") return SE.views.notOpen({ title: "Want to do more of this?", text: "STEM Coliseum has classes in person. Ask a grown-up at home to look at this page with you.", ic: "users" });
    const list = upcoming();
    app().innerHTML = `
      <section class="page-top"><div class="wrap page-top__inner">
        <div class="backbar">${SE.backLink("#/", "Back")}</div>
        <h1 tabindex="-1">Classes at STEM Coliseum</h1>
        <p class="page-top__lede">In-person classes in South Portland that go with activities on this site.</p>
      </div></section>
      <section class="wrap section">
        ${list.length ? `<ul class="dash-classes">${list.map((c) => `<li class="block dash-class"><h2 class="next-class__title">${esc(c.title)}</h2><p>${longDate(`${c.date}T12:00:00`)}</p>${classLink(c)}</li>`).join("")}</ul>` : `<p>No classes are listed here right now.</p>`}
        <p><a href="${esc(STEM.classesUrl)}" target="_blank" rel="noopener">See every class and event on STEM Coliseum's site<span class="visually-hidden"> (opens in a new tab)</span></a></p>
      </section>`;
  };
  /* On an activity page, for educators only. */
  SE.nextClassBox = function (a) {
    const c = upcoming().find((x) => x.activities.includes(a.id));
    return c ? `<div class="block next-class"><h2>${icon("users")}Next class</h2><p><strong>${esc(c.title)}</strong><br>${longDate(`${c.date}T12:00:00`)}</p>${classLink(c)}<p class="muted small">Students don't see this.</p></div>` : "";
  };

  /* ───────── Start a workshop: made-up names, login cards, and an end date ───────── */
  const NAMES = ["Puffin", "Moose", "Loon", "Otter", "Osprey", "Beaver", "Heron", "Fox", "Owl", "Seal", "Bobcat", "Turtle", "Eagle", "Porcupine", "Marten", "Chickadee", "Whale", "Salmon", "Raccoon", "Hawk", "Lobster", "Starfish", "Sandpiper", "Trout", "Lynx", "Falcon", "Cricket", "Firefly", "Badger", "Dolphin"];
  SE.workshopNames = NAMES;
  function workshopModal(user) {
    let made = null;
    const options = STEM.activities.filter((a) => a.launch && a.launch.status === "lab" && SE.store.assignable(a)).sort((a, b) => a.title.localeCompare(b.title));
    SE.modal.open({
      title: "Start a workshop", wide: true,
      onClose: () => { if (made) location.hash = `#/teach/classes/${made.id}`; },
      body: `
        <form id="ws-form" class="form" novalidate>
          <p>Makes a class with made-up animal names, so no real names go into the site. It deletes itself, with all the work in it, on the date you choose.</p>
          <div class="form__field"><label for="ws-name">Workshop name</label><input id="ws-name" class="input" maxlength="80" placeholder="Intro to Coding, Feb 3" aria-describedby="ws-err"></div>
          <div class="form__field"><label for="ws-count">How many students?</label><input id="ws-count" class="input" type="number" min="1" max="${NAMES.length}" value="12" inputmode="numeric" aria-describedby="ws-err"></div>
          <div class="form__field"><label for="ws-grade">Grade band</label><select id="ws-grade" class="input">${STEM.gradeBands.map((g) => `<option value="${g.id}" ${g.id === "4-5" ? "selected" : ""}>${esc(g.name)}</option>`).join("")}</select></div>
          <div class="form__field"><label for="ws-act">First activity (optional)</label><select id="ws-act" class="input"><option value="">Choose later</option>${options.map((a) => `<option value="${a.id}">${esc(a.title)}</option>`).join("")}</select></div>
          <div class="form__field"><label for="ws-date">Last day of the workshop</label><input id="ws-date" class="input" type="date" min="${isoDay(new Date())}" value="${isoDay(new Date())}" aria-describedby="ws-err"></div>
          <div class="form__field"><label for="ws-days">Delete it how long after that day?</label><select id="ws-days" class="input"><option value="1">1 day</option><option value="7">7 days</option><option value="14" selected>14 days</option><option value="30">30 days</option></select></div>
          <p class="form__error" id="ws-err" role="alert"></p>
          <div class="modal__actions"><button type="button" class="btn btn--ghost" data-modal-close>Cancel</button><button type="submit" class="btn btn--primary">${icon("plus")}Start workshop</button></div>
        </form>`,
      onOpen(dlg) {
        const $ = (id) => dlg.querySelector(id);
        $("#ws-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const name = $("#ws-name").value.trim(), n = Number($("#ws-count").value), err = $("#ws-err");
          if (!name) { err.textContent = "Give the workshop a name."; $("#ws-name").focus(); return; }
          if (!Number.isInteger(n) || n < 1 || n > NAMES.length) { err.textContent = `Choose from 1 to ${NAMES.length} students.`; $("#ws-count").focus(); return; }
          // Counted from the workshop's last day, so setting it up weeks early never deletes it before it runs.
          const last = new Date(`${$("#ws-date").value}T23:59:59`);
          if (isNaN(last) || last < new Date()) { err.textContent = "Choose today or a later date."; $("#ws-date").focus(); return; }
          last.setDate(last.getDate() + Number($("#ws-days").value));
          made = SE.store.createClass(user.id, name, { expiresAt: last.getTime() });
          const added = NAMES.slice(0, n).map((x) => SE.store.addStudent(made.id, { displayName: x, gradeBand: $("#ws-grade").value }).student);
          if ($("#ws-act").value) SE.store.assign(made.id, $("#ws-act").value);
          const cards = () => {
            const body = $(".modal__body");
            body.innerHTML = `
              <p class="ms-done" tabindex="-1">${icon("check")}<span><strong>${esc(made.name)} is ready.</strong> Hand each student one card. Write down who has which animal on paper if you need to.</span></p>
              <p>It deletes itself after <strong>${longDate(made.expiresAt)}</strong>. Download the report before then.</p>
              <div class="login-cards ms-cards">${added.map((st) => SE.loginCard(st, made)).join("")}</div>
              <div class="modal__actions"><button type="button" class="btn btn--ghost" id="ws-print">${icon("print")}Print login cards</button><button type="button" class="btn btn--primary" data-modal-close>Go to the class</button></div>`;
            body.querySelector(".ms-done").focus();
            body.querySelector("#ws-print").addEventListener("click", () => { document.body.classList.add("modal-printing"); window.print(); document.body.classList.remove("modal-printing"); });
          };
          // In cloud mode, wait for the save: a taken class code is replaced, and the cards must show the final one.
          dlg.querySelectorAll("button").forEach((b) => { b.disabled = true; });
          Promise.resolve(SE.store.flush()).then(() => { if (SE.store.classById(made.id)) cards(); else { made = null; SE.modal.close(); } });
        });
      }
    });
  }

  /* ───────── Report for grants: totals only, never a name or a code ───────── */
  const LEVEL = { figuring: 1, "got-it": 2, teach: 3 };
  const FEW = 5;   // below this many students, an average could point to one child, so it isn't shown
  /* The activity an event starts. Start on Home opens a lab directly, so opening a lab counts as starting its activity. */
  const started = (e) => (e.type === "mission_opened" ? e.data.activityId : e.type === "lab_opened" ? labActivity(e.data.labId) : null);
  const labActivity = (id) => (STEM.activities.find((a) => a.launch && a.launch.labId === id) || {}).id || null;
  function reportRows(classes) {
    const head = ["Class", "Type", "Activity", "Students enrolled", "Students who took part", "Student visits (days)", "Activities started", "Activities sent", "Activities passed", "Lab levels finished",
      "Students with before and after confidence", "Average confidence before (1-3)", "Average confidence after (1-3)", "Students whose confidence went up"];
    const rows = [head];
    classes.forEach((c, i) => {
      const students = SE.store.studentsIn(c.id), ids = new Set(students.map((s) => s.id));
      const ev = SE.store.eventsForClass(c.id).filter((e) => ids.has(e.studentId) && !e.by);
      const all = SE.store.eventsForClass(c.id).filter((e) => ids.has(e.studentId));
      const label = `${c.isDemo ? "SAMPLE DATA: " : ""}${c.name}`, type = c.expiresAt ? "Workshop" : "Class";
      const uniq = (list, f) => new Set(list.map(f)).size;
      const line = (name, mine, passes, levels) => {
        // One pair per student and activity: the first "before", and the newest answer after it.
        const pairs = new Map();
        mine.filter((e) => e.type === "confidence_check" && LEVEL[e.data.level]).forEach((e) => { const k = `${e.studentId}|${e.data.activityId}`; if (!pairs.has(k)) pairs.set(k, { who: e.studentId, at: e.at, before: LEVEL[e.data.level] }); });
        mine.filter((e) => e.type === "mission_completed" && LEVEL[e.data.confidence]).forEach((e) => { const p = pairs.get(`${e.studentId}|${e.data.activityId}`); if (p && e.at >= p.at) p.after = LEVEL[e.data.confidence]; });
        // Average each student first, so a student with many activities doesn't count more than the others.
        const per = new Map();
        [...pairs.values()].filter((p) => p.after).forEach((p) => { const s = per.get(p.who) || { b: 0, a: 0, n: 0 }; s.b += p.before; s.a += p.after; s.n++; per.set(p.who, s); });
        const st = [...per.values()].map((s) => ({ b: s.b / s.n, a: s.a / s.n })), n = st.length;
        const avg = (k) => (st.reduce((t, s) => t + s[k], 0) / n).toFixed(2);
        const conf = !n ? [0, "", "", ""] : n < FEW ? [`fewer than ${FEW}`, "too few to show", "too few to show", "too few to show"] : [n, avg("b"), avg("a"), st.filter((s) => s.a > s.b).length];
        return [label, type, name, students.length, uniq(mine, (e) => e.studentId), uniq(mine, (e) => `${e.studentId}|${new Date(e.at).toDateString()}`),
          uniq(mine.filter(started), (e) => `${e.studentId}|${started(e)}`), uniq(mine.filter((e) => e.type === "mission_completed"), (e) => `${e.studentId}|${e.data.activityId}`),
          uniq(passes, (e) => `${e.studentId}|${e.data.activityId}`), uniq(levels, (e) => `${e.studentId}|${e.data.labId}|${e.data.level}`), ...conf];
      };
      const passes = all.filter((e) => e.type === "teacher_confirmed" && e.by), levels = ev.filter((e) => e.type === "lab_level_completed");
      rows.push(line("All activities", ev, passes, levels));
      const acts = [...new Set(ev.concat(passes).map((e) => e.data && (e.data.activityId || started(e))).filter((id) => SE.activityById[id]))];
      acts.map((id) => SE.activityById[id]).sort((a, b) => a.title.localeCompare(b.title)).forEach((a) => {
        const lab = a.launch && a.launch.labId;
        rows.push(line(a.title, ev.filter((e) => e.data && (e.data.activityId === a.id || started(e) === a.id)), passes.filter((e) => e.data.activityId === a.id), lab ? levels.filter((e) => e.data.labId === lab) : []));
      });
    });
    return rows;
  }
  // A cell that starts like a formula could run in a spreadsheet, so it gets a leading apostrophe.
  const cell = (v) => { let s = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  SE.report = { rows: reportRows, csv: (classes) => reportRows(classes).map((r) => r.map(cell).join(",")).join("\r\n") };
  function downloadReport(classes) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + SE.report.csv(classes)], { type: "text/csv" }));
    a.download = `stem207-report-${isoDay(new Date())}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    SE.toast("Report downloaded. It has totals only, no names.");
  }

  /* ───────── Invite a teacher (site admins, cloud mode) ───────── */
  function inviteModal() {
    SE.modal.open({
      title: "Invite a teacher",
      body: `
        <form id="iv-form" class="form" novalidate>
          <p>Makes a code that works once and lasts 14 days. The teacher types it on Create an educator account.</p>
          <div class="form__field"><label for="iv-note">Who is it for? (optional, only for your records)</label><input id="iv-note" class="input" maxlength="80"></div>
          <p class="form__error" id="iv-err" role="alert"></p>
          <div class="modal__actions"><button type="button" class="btn btn--ghost" data-modal-close>Close</button><button type="submit" class="btn btn--primary">Make a code</button></div>
        </form><p id="iv-out" role="status"></p>`,
      onOpen(dlg) {
        dlg.querySelector("#iv-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const b = e.target.querySelector("[type=submit]"); b.disabled = true;
          const code = await SE.store.createInvite(dlg.querySelector("#iv-note").value);
          b.disabled = false;
          if (code) dlg.querySelector("#iv-out").innerHTML = `Invite code: <b class="big-code">${esc(code)}</b>`;
          else dlg.querySelector("#iv-err").textContent = "Couldn't make a code. Try again.";
        });
      }
    });
  }

  /* The row of buttons on the Classes page. */
  SE.classesTools = () => `
    <div class="dash-actions">
      <button type="button" class="btn btn--primary" data-start-workshop>${icon("rocket")}Start a workshop</button>
      <button type="button" class="btn btn--ghost" data-report="">${icon("clipboard")}Download report (no names)</button>
      ${SE.store.isAdmin() ? `<button type="button" class="btn btn--ghost" data-invite>${icon("key")}Invite a teacher</button>` : ""}
    </div>`;
  /* The end-date banner on a workshop class. */
  SE.workshopBanner = (c) => {
    if (!c.expiresAt) return "";
    const days = Math.max(0, Math.ceil((c.expiresAt - Date.now()) / SE.DAY));
    return `<div class="pwk-banner workshop-banner">${icon("clock")}<span><strong>Workshop.</strong> This class and everything in it is deleted after ${longDate(c.expiresAt)} (${days <= 1 ? "today or tomorrow" : `${days} days`}). Download the report first if you need it.</span>
      <button type="button" class="btn btn--ghost btn--small" data-extend="${c.id}">Keep 7 more days</button></div>`;
  };
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-start-workshop], [data-report], [data-invite], [data-extend], [data-new-code]");
    const user = t && SE.store.currentUser();
    if (!user || user.role !== "educator") return;
    if (t.matches("[data-start-workshop]")) workshopModal(user);
    else if (t.matches("[data-invite]")) inviteModal();
    else if (t.matches("[data-extend]")) { SE.store.extendClass(t.dataset.extend, 7); SE.toast("Kept for 7 more days"); SE.route(true); }
    else if (t.matches("[data-new-code]")) { const code = SE.store.newCodeFor(t.dataset.newCode); SE.toast(`New class code: ${code}. The old one stopped working, so print new login cards.`); SE.route(true); }
    else {
      const one = t.dataset.report && SE.store.classById(t.dataset.report);
      // Every class, without the sample one unless it's all there is.
      const all = SE.store.classesFor(user.id).concat(SE.store.archivedClassesFor(user.id)), real = all.filter((c) => !c.isDemo);
      downloadReport(one ? [one] : real.length ? real : all);
    }
  });
})();

/*
 * STEM 207 — making and running a class.
 *   New class (data-new-class)       one window: name, students, activities, then login cards
 *   #/teach/classes/<id>/run         Run class: who is in, who needs help, what's waiting (updates by itself)
 *   #/teach/classes/<id>/show        the sign-in screen for a projector: QR code, address, class code; no student names
 *   SE.classQr(code)                 a QR code that opens student sign-in with the class code filled in
 */
(function () {
  "use strict";
  const SE = window.SE, STEM = window.STEM;
  const { icon, esc, plural } = SE;
  const app = () => document.getElementById("app");
  const EVERY = 15000;            // how often Run class asks for new work
  const QUIET = 10 * 60 * 1000;   // signed in, but nothing for this long

  /* ───────── QR codes ───────── */
  const siteUrl = () => location.href.split("#")[0].split("?")[0];
  SE.siteAddress = () => siteUrl().replace(/^https?:\/\//, "").replace(/\/(index\.html)?$/, "");
  const signInUrl = (code) => `${siteUrl()}#/signin/student/${encodeURIComponent(code)}`;
  /* Empty in the one-file preview: a phone can't open that file, so its QR code would go nowhere. */
  SE.classQr = function (code, label = "") {
    if (!/^https?:$/.test(location.protocol) || window.STEM207_TEST || typeof window.qrcode !== "function") return "";
    const q = window.qrcode(0, "M");
    q.addData(signInUrl(code)); q.make();
    const n = q.getModuleCount(), quiet = 4;
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
    const size = n + quiet * 2;
    return `<svg class="qr" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" ${label ? `role="img" aria-label="${esc(label)}"` : `aria-hidden="true"`}><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path fill="#000" d="${d}"/></svg>`;
  };

  /* ───────── Choosing what a class will do ───────── */
  const GROUPS = [["Added by STEM Coliseum", "coliseum"], ["Courses", "course"], ["Crews", "crew"], ["STEM 207 workshops", "workshop"], ["Classroom templates", undefined]];
  const ready = (p) => !SE.plans.blockers(p).length;
  SE.planOptions = function (user) {
    const mine = SE.store.pathwaysFor(user.id).filter((p) => SE.store.planStatus(p) !== "finished" && ready(p));
    const group = (label, items) => (items.length ? `<optgroup label="${esc(label)}">${items.join("")}</optgroup>` : "");
    return group("Your Learning Plans", mine.map((p) => `<option value="p:${p.id}">${esc(p.title)}</option>`))
      + GROUPS.map(([label, g]) => group(label, (STEM.pathwayTemplates || []).filter((t) => t.group === g && ready(t)).map((t) => `<option value="t:${t.id}">${esc(t.title)}</option>`))).join("");
  };
  /* "p:<id>" is one of the teacher's plans. "t:<id>" is a template: the class gets the teacher's own copy. */
  SE.usePlan = function (classId, value) {
    const kind = String(value).slice(0, 2), id = String(value).slice(2);
    let p = null;
    if (kind === "p:") p = SE.store.pathwayById(id);
    else if (kind === "t:") { const t = SE.plans.template(id); p = t && SE.store.duplicatePathway({ ...t, steps: SE.plans.stepsOf(t) }); }
    if (!p || !ready(p)) return null;
    if (!p.version) SE.store.publishPathway(p.id);
    return SE.store.assignPathway(classId, p.id) ? p : null;
  };

  /* ───────── New class: everything in one window ───────── */
  const printCards = () => { document.body.classList.add("modal-printing"); window.print(); document.body.classList.remove("modal-printing"); };
  function newClassModal(user) {
    let made = null, goTo = null;
    const names = SE.workshopNames;
    SE.modal.open({
      title: "New class", wide: true,
      onClose: () => { if (made) location.hash = goTo || `#/teach/classes/${made.id}`; },
      body: `
        <form id="nc-form" class="form" novalidate>
          <div class="form__field"><label for="nc-name">1. Class name</label><input id="nc-name" class="input" maxlength="80" placeholder="Tuesday Robotics" aria-describedby="nc-err"></div>
          <fieldset class="nc-who"><legend>2. Students</legend>
            <label class="check-row"><input type="radio" name="nc-who" value="names" checked> Type or paste names</label>
            <label class="check-row"><input type="radio" name="nc-who" value="animals"> Use made-up animal names</label>
            <label class="check-row"><input type="radio" name="nc-who" value="later"> Add them later</label>
          </fieldset>
          <div class="form__field" data-who="names"><label for="nc-list">Names, one per line</label>
            <textarea id="nc-list" class="input" rows="5" placeholder="Sam P.&#10;Maya R." aria-describedby="nc-list-help"></textarea>
            <p class="field-help" id="nc-list-help">First name and last initial only. No emails or birthdays.</p>
            <ul class="ms-check" id="nc-check" aria-live="polite"></ul></div>
          <div class="form__field" data-who="animals" hidden><label for="nc-count">How many students?</label><input id="nc-count" class="input" type="number" min="1" max="${names.length}" value="12" inputmode="numeric"></div>
          <div class="form__field" data-who="grade"><label for="nc-grade">Grades</label><select id="nc-grade" class="input">${STEM.gradeBands.map((g) => `<option value="${g.id}" ${g.id === "4-5" ? "selected" : ""}>${esc(g.name)}</option>`).join("")}</select></div>
          <div class="form__field"><label for="nc-plan">3. What will they do?</label><select id="nc-plan" class="input"><option value="">Choose later</option>${SE.planOptions(user)}</select></div>
          <p class="form__error" id="nc-err" role="alert"></p>
          <div class="modal__actions"><button type="button" class="btn btn--ghost" data-modal-close>Cancel</button><button type="submit" class="btn btn--primary">${icon("plus")}Make the class</button></div>
        </form>`,
      onOpen(dlg) {
        const $ = (s) => dlg.querySelector(s), err = $("#nc-err");
        const who = () => $("[name=nc-who]:checked").value;
        const problems = () => SE.roster.checkNames($("#nc-list").value, []).filter((r) => !r.ok);
        const paint = () => {
          dlg.querySelectorAll("[data-who]").forEach((el) => { el.hidden = el.dataset.who === "grade" ? who() === "later" : el.dataset.who !== who(); });
          $("#nc-check").innerHTML = problems().map((r) => `<li class="is-bad">${icon("alert")}<span><strong>${esc(r.name)}</strong> ${esc(r.reason)}</span></li>`).join("");
        };
        dlg.querySelectorAll("[name=nc-who]").forEach((r) => r.addEventListener("change", paint));
        $("#nc-list").addEventListener("input", paint);
        $("#nc-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const stop = (msg, el) => { err.textContent = msg; $(el).focus(); };
          const name = $("#nc-name").value.trim(), n = Number($("#nc-count").value);
          if (!name) return stop("Give the class a name.", "#nc-name");
          let list = [];
          if (who() === "animals") {
            if (!Number.isInteger(n) || n < 1 || n > names.length) return stop(`Choose from 1 to ${names.length} students.`, "#nc-count");
            list = names.slice(0, n);
          } else if (who() === "names") {
            // Nothing is made until every name is right, so no student is quietly left out.
            if (problems().length) return stop("Fix the names marked above, or remove them.", "#nc-list");
            list = SE.roster.checkNames($("#nc-list").value, []).map((r) => r.name);
            if (!list.length) return stop("Type at least one name, or choose “Add them later”.", "#nc-list");
          }
          made = SE.store.createClass(user.id, name);
          const added = list.map((x) => SE.store.addStudent(made.id, { displayName: x, gradeBand: $("#nc-grade").value })).filter((r) => r.ok).map((r) => r.student);
          const wanted = $("#nc-plan").value, plan = wanted ? SE.usePlan(made.id, wanted) : null;
          const done = () => {
            const body = $(".modal__body");
            body.innerHTML = `
              <p class="ms-done" tabindex="-1">${icon("check")}<span><strong>${esc(made.name)} is ready.</strong> ${added.length ? `${plural(added.length, "student", "students")}. ` : "Add students when you have their names. "}${plan ? `They'll do <strong>${esc(plan.title)}</strong>.` : "Choose activities on the Run class page."}</span></p>
              ${added.length ? `<p>Print the cards and give each student one.</p><div class="login-cards ms-cards">${added.map((st) => SE.loginCard(st, made)).join("")}</div>` : ""}
              <div class="modal__actions">${added.length ? `<button type="button" class="btn btn--ghost" id="nc-print">${icon("print")}Print login cards</button>` : ""}
                <button type="button" class="btn btn--ghost" data-modal-close>Go to the class</button><button type="button" class="btn btn--primary" id="nc-run">${icon("rocket")}Run class</button></div>`;
            body.querySelector(".ms-done").focus();
            if (added.length) body.querySelector("#nc-print").addEventListener("click", printCards);
            body.querySelector("#nc-run").addEventListener("click", () => { goTo = `#/teach/classes/${made.id}/run`; SE.modal.close(); });
          };
          // In cloud mode, wait for the save: a taken class code is replaced, and the cards must show the final one.
          dlg.querySelectorAll("button").forEach((b) => { b.disabled = true; });
          Promise.resolve(SE.store.flush()).then(() => { dlg.querySelectorAll("button").forEach((b) => { b.disabled = false; }); if (SE.store.classById(made.id)) done(); else { made = null; SE.modal.close(); } });
        });
      }
    });
  }

  /* ───────── The sign-in screen, for a projector ───────── */
  SE.views.showSignin = function (user, id) {
    const cls = SE.store.classById(id);
    if (!cls || cls.educatorId !== user.id) return SE.views.notFound();
    const qr = SE.classQr(cls.code, "QR code that opens student sign-in for this class");
    app().innerHTML = `
      <section class="show-in"><div class="wrap">
        <h1 tabindex="-1">Sign in to ${esc(cls.name)}</h1>
        <div class="show-in__grid">
          ${qr ? `<div class="show-in__qr">${qr}<p>Tablet or phone: point the camera here</p></div>` : ""}
          <ol class="show-in__steps">
            <li>Go to <strong>${esc(SE.siteAddress())}</strong></li>
            <li>Choose <strong>I'm a student</strong></li>
            <li>Type this class code <b class="show-in__code">${esc(cls.code)}</b></li>
            <li>Tap your name, then the 3 pictures on your card</li>
          </ol>
        </div>
        <p class="show-in__back"><a class="btn btn--ghost" href="#/teach/classes/${cls.id}/run">${icon("arrowLeft")}Back to Run class</a></p>
      </div></section>`;
  };

  /* ───────── Run class ───────── */
  const helped = new Set();   // help requests the teacher has marked done, on this device
  const isToday = (t) => t >= SE.startOfDay(Date.now());
  const labTitle = (id) => { const l = SE.labs.byId(id); return l ? l.title : ""; };
  function studentState({ student, prof }) {
    const events = SE.store.eventsFor(student.id), mine = events.filter((e) => !e.by && isToday(e.at));
    const last = mine.length ? mine[mine.length - 1].at : 0;
    const help = events.filter((e) => e.type === "help_requested" && isToday(e.at) && !helped.has(e.id)).pop();
    const answered = help && events.some((e) => e.at > help.at && (e.by || e.type === "mission_completed"));
    const waiting = SE.pendingChecks({ profiles: [{ student, prof }] });
    const now = mine.filter((e) => e.type === "mission_opened" || e.type === "lab_opened").pop();
    const title = (e) => (e ? (e.type === "lab_opened" ? labTitle(e.data.labId) : (SE.activityById[e.data.activityId] || {}).title) || "" : "");
    const base = { student, last, doing: title(now) };
    if (help && !answered) return { ...base, k: 0, cls: "help", ic: "question", say: "Needs help", more: (SE.activityById[help.data.activityId] || {}).title || "", help };
    if (waiting.length) return { ...base, k: 1, cls: "check", ic: "clipboard", say: plural(waiting.length, "answer to check", "answers to check"), more: waiting[0].c.activity.title, waiting };
    if (!last) return { ...base, k: 2, cls: "out", ic: "user", say: "Not signed in yet", more: "" };
    if (Date.now() - last > QUIET) return { ...base, k: 3, cls: "quiet", ic: "clock", say: `Quiet for ${Math.floor((Date.now() - last) / 60000)} min`, more: base.doing };
    return { ...base, k: 4, cls: "on", ic: "check", say: "Working", more: base.doing };
  }
  function liveHtml(cls) {
    const sum = SE.game.classSummary(cls.id);
    const rows = sum.profiles.map(studentState).sort((a, b) => a.k - b.k || a.student.displayName.localeCompare(b.student.displayName));
    const n = (f) => rows.filter(f).length;
    const plans = SE.store.pathwayAssignmentsFor(cls.id).filter((pa) => pa.snapshot && !SE.store.planFinished(pa));
    const single = SE.store.assignmentsFor(cls.id).map((x) => SE.activityById[x.activityId]).filter(Boolean);
    const total = sum.students.length;
    const act = (a) => {
      const sent = sum.profiles.filter(({ prof }) => prof.sentIds.has(a.id)).length;
      return `<li><a href="#/activity/${a.id}">${esc(a.title)}</a><span class="muted">${total ? `${sent} of ${total} sent` : ""}</span></li>`;
    };
    return {
      top: `<strong>${n((r) => r.last)}</strong> of ${total} signed in today · <strong>${n((r) => r.k === 0)}</strong> ${n((r) => r.k === 0) === 1 ? "needs" : "need"} help · <strong>${n((r) => r.waiting)}</strong> to check`,
      students: rows.length ? `<ul class="run-list">${rows.map((r) => `
        <li class="run-st run-st--${r.cls}"><span class="run-st__ic">${icon(r.ic)}</span>
          <span class="run-st__who"><a data-key="s-${r.student.id}" href="#/teach/student/${r.student.id}">${esc(r.student.displayName)}</a><strong>${esc(r.say)}</strong>${r.more ? `<small>${esc(r.more)}</small>` : ""}</span>
          ${r.help ? `<button type="button" class="btn btn--primary btn--small" data-key="h-${r.student.id}" data-helped="${r.help.id}">${icon("check")}Helped<span class="visually-hidden"> ${esc(r.student.displayName)}</span></button>` : r.waiting ? `<a class="btn btn--ghost btn--small" data-key="c-${r.student.id}" href="#/teach/checks">Check it<span class="visually-hidden"> for ${esc(r.student.displayName)}</span></a>` : ""}
        </li>`).join("")}</ul>`
        : `<div class="empty">${icon("users")}<h3>No students yet</h3><button type="button" class="btn btn--primary" data-key="add" data-add-students="${cls.id}">${icon("plus")}Add students</button></div>`,
      acts: plans.length || single.length
        ? plans.map((pa) => `<h3><a href="#/teach/plans/${pa.pathwayId}">${esc(pa.snapshot.title)}</a></h3><ol class="run-acts">${pa.snapshot.steps.map((s) => SE.activityById[s.activityId]).filter(Boolean).map(act).join("")}</ol>`).join("")
          + (single.length ? `<h3>Single activities</h3><ul class="run-acts">${single.map(act).join("")}</ul>` : "")
        : ""
    };
  }
  let timer = null;
  SE.views.runClass = function (user, id) {
    clearInterval(timer);
    const cls = SE.store.classById(id);
    if (!cls || cls.educatorId !== user.id) return SE.views.notFound();
    const here = location.hash, live = liveHtml(cls);
    app().innerHTML = `
      <section class="page-top page-top--teach"><div class="wrap page-top__inner"><div class="teach-head">
        <div><span class="eyebrow">Run class</span><h1 tabindex="-1">${esc(cls.name)}</h1></div>
        <span class="run-code">Class code <b>${esc(cls.code)}</b></span></div></div></section>
      <div class="wrap section run">
        <div class="backbar pw-back">${SE.backLink(`#/teach/classes/${cls.id}`, "Class page")}</div>
        ${cls.archivedAt ? `<p class="pwk-banner">${icon("alert")}<span><strong>Archived.</strong> Students in this class can't sign in. Restore it on the class page.</span></p>` : ""}
        <div class="dash-actions">
          <a class="btn btn--primary" href="#/teach/classes/${cls.id}/show" target="_blank" rel="noopener">${icon("external")}Show sign-in screen<span class="visually-hidden"> (opens in a new tab)</span></a>
          <button type="button" class="btn btn--ghost" data-print-cards="${cls.id}">${icon("print")}Print login cards</button>
          <button type="button" class="btn btn--ghost" data-message-class="${cls.id}">${icon("message")}Message the class</button>
          <a class="btn btn--ghost" href="#/teach/class-day">${icon("clipboard")}Class-day guide</a>
        </div>
        <div class="run-bar"><p id="run-top" role="status">${live.top}</p>
          <p class="run-bar__when"><span id="run-when">Updates by itself</span> <button type="button" class="btn btn--ghost btn--small" id="run-now">${icon("refresh")}Update now</button></p></div>
        <div class="run-cols">
          <section class="block" aria-labelledby="run-st-h"><h2 id="run-st-h">Students</h2><div id="run-students">${live.students}</div></section>
          <section class="block" aria-labelledby="run-act-h"><h2 id="run-act-h">Today's activities</h2><div id="run-acts">${live.acts || `<p class="muted">Nothing chosen yet.</p>`}</div>
            <form id="run-plan" class="form"><div class="form__field"><label for="run-pick">${live.acts ? "Add more" : "What will they do?"}</label><select id="run-pick" class="input"><option value="">Choose a Learning Plan</option>${SE.planOptions(user)}</select></div>
              <button class="btn ${live.acts ? "btn--ghost" : "btn--primary"} btn--small" type="submit">${icon("plus")}Give it to this class</button></form></section>
        </div>
      </div>`;
    const $ = (s) => document.getElementById(s);
    const put = (el, html) => {   // only when something changed, and the keyboard keeps its place
      if (el.dataset.html === html) return;
      const key = el.contains(document.activeElement) && document.activeElement.dataset.key;
      el.innerHTML = html; el.dataset.html = html;
      if (key) { const back = el.querySelector(`[data-key="${key}"]`) || $("run-now"); back.focus({ preventScroll: true }); }
    };
    ["run-top", "run-students"].forEach((k) => { $(k).dataset.html = k === "run-top" ? live.top : live.students; });
    $("run-acts").dataset.html = live.acts;
    const paint = () => { const h = liveHtml(cls); put($("run-top"), h.top); put($("run-students"), h.students); if (h.acts) put($("run-acts"), h.acts); };
    const onPage = () => location.hash === here && $("run-students");
    let busy = false;
    const update = async (byHand) => {
      if (busy || (!byHand && document.hidden)) return;
      busy = true;
      let ok = true;
      try { await SE.store.refreshEvents(); } catch (e) { ok = false; }
      busy = false;
      if (!onPage()) return;
      paint();
      $("run-when").textContent = ok ? `Updated ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "Can't update right now. Check the internet.";
    };
    timer = setInterval(() => { if (onPage()) update(); else clearInterval(timer); }, EVERY);
    update();
    $("run-now").addEventListener("click", () => update(true));
    $("run-students").addEventListener("click", (e) => { const b = e.target.closest("[data-helped]"); if (b) { helped.add(b.dataset.helped); paint(); } });
    $("run-plan").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!$("run-pick").value) return $("run-pick").focus();
      const p = SE.usePlan(cls.id, $("run-pick").value);
      if (p) { SE.toast(`${cls.name} now has “${p.title}”`); SE.route(true); }
    });
  };

  /* Dashboard, Checks, and a class page: get new student work when the page opens, and redraw only if there is some
     and the teacher hasn't started typing or opened a window. */
  let lastPull = 0;
  SE.pullNewWork = function () {
    if (SE.store.mode !== "cloud" || Date.now() - lastPull < 10000) return;
    lastPull = Date.now();
    const at = location.hash;
    SE.store.refreshEvents().then((fresh) => {
      const typing = [...app().querySelectorAll("input:not([type=checkbox]):not([type=radio]), textarea")].some((el) => el === document.activeElement || el.value !== el.defaultValue);
      if (fresh && location.hash === at && !typing && !document.querySelector("dialog[open]")) { const y = window.scrollY; SE.route(true); window.scrollTo({ top: y, behavior: "instant" }); }
    }).catch(() => {});
  };

  function cardsModal(cls) {
    const list = SE.store.studentsIn(cls.id);
    if (!list.length) return SE.toast("Add students first.");
    SE.modal.open({
      title: `Login cards for ${cls.name}`, wide: true,
      body: `<div class="login-cards ms-cards">${list.map((st) => SE.loginCard(st, cls)).join("")}</div>
        <div class="modal__actions"><button type="button" class="btn btn--ghost" data-modal-close>Close</button><button type="button" class="btn btn--primary" id="lc-print">${icon("print")}Print</button></div>`,
      onOpen: (dlg) => dlg.querySelector("#lc-print").addEventListener("click", printCards)
    });
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-new-class], [data-print-cards]"), user = t && SE.store.currentUser();
    if (!user || user.role !== "educator") return;
    if (t.matches("[data-new-class]")) newClassModal(user);
    else { const c = SE.store.classById(t.dataset.printCards); if (c && c.educatorId === user.id) cardsModal(c); }
  });
})();

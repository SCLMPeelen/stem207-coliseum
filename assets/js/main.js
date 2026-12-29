/*
 * STEM 207 — router, header, and app start-up.
 */
(function () {
  "use strict";
  const SE = window.SE;
  const { icon, esc } = SE;

  /* ───────── Header ───────── */
  function renderNav(user, navKey) {
    document.querySelectorAll(".teacher-link").forEach((x) => { x.hidden = !(user && user.role === "educator"); });
    const nav = document.getElementById("site-nav");
    const link = (href, key, label) => `<a href="${href}" ${navKey === key ? 'aria-current="page"' : ""}>${label}</a>`;
    let html = "";
    if (!user) {
      html = `<a href="#/signin" class="nav-signin">${icon("user")}Sign in</a>`;
    } else if (user.role === "student") {
      const prof = SE.game.profile(user.id);
      html = link("#/", "dashboard", "Home") + link("#/plans", "plans", "My Learning Plans") + link("#/activities", "activities", "Activities") + link("#/base", "base", "My harbor") +
        `<a href="#/me" class="user-chip" ${navKey === "me" ? 'aria-current="page"' : ""}>${SE.ownAvatar(user.id, 28)}<span><b>${esc(user.displayName)}</b><small>${SE.num(prof.xp)} XP · ${esc(prof.rank.name)}</small></span></a>` +
        `<button type="button" class="nav-out" data-signout>${icon("logout")}<span>Sign out</span></button>`;
    } else {
      const waiting = SE.teachChecksWaiting ? SE.teachChecksWaiting(user) : 0;
      html = link("#/teach", "teach", "Dashboard") + link("#/teach/plans", "plans", "Learning Plans") + link("#/activities", "activities", "Activities") +
        link("#/teach/classes", "classes", "Classes") + link("#/teach/checks", "checks", `Checks${waiting ? ` <span class="nav-badge" aria-label="${waiting} waiting">${waiting}</span>` : ""}`) +
        `<span class="user-chip user-chip--edu">${icon("clipboard")}<span><b>${esc(user.name)}</b><small>Educator</small></span></span>` +
        `<button type="button" class="nav-out" data-signout>${icon("logout")}<span>Sign out</span></button>`;
    }
    nav.innerHTML = html;
    nav.querySelectorAll("[data-signout]").forEach((b) => b.addEventListener("click", async (e) => {
      if (b.tagName === "BUTTON") e.preventDefault();
      b.disabled = true;
      if ((await SE.store.signOut()) === false) { b.disabled = false; return; }
      location.hash = "#/signin";
      route(true);
    }));
  }

  function setScrollPad() {
    const h = document.querySelector(".site-header").offsetHeight;
    document.documentElement.style.scrollPaddingTop = `${h + 12}px`;
  }

  /* ───────── Router ───────── */
  function parseRoute() {
    const raw = location.hash.replace(/^#/, "");
    const [path, anchor] = raw.split("#");
    const parts = path.split("/").filter(Boolean);
    return { parts, anchor: anchor || "" };
  }

  /* If a page can't be drawn, say so and offer a way out: never a blank or half-drawn page. */
  function route(force) {
    try { drawRoute(force); }
    catch (e) {
      console.error("STEM 207: this page couldn't be drawn", e);
      document.getElementById("app").innerHTML = `<div class="wrap section"><h1 tabindex="-1">Something went wrong on this page</h1>
        <p>Your saved work is safe. Try the page again, or go back to the start.</p>
        <p><button type="button" class="btn btn--primary" id="page-retry">${icon("refresh")}Try again</button> <a class="btn btn--ghost" href="#/">Go to the start</a></p></div>`;
      document.getElementById("page-retry").addEventListener("click", () => location.reload());
      try { renderNav(SE.store.currentUser(), ""); } catch (x) { document.getElementById("site-nav").innerHTML = ""; }
    }
  }

  let lastKey = null;
  function drawRoute(force) {
    const { parts, anchor } = parseRoute();
    const key = parts.join("/");
    if (!force && key === lastKey && anchor) { jumpTo(anchor); return; }
    // In-page jump links like #s-steps aren't routes.
    if (parts.length === 1 && /^s-/.test(parts[0])) return;
    lastKey = key;

    const user = SE.store.currentUser();
    const [a, b, c] = parts;
    const isAuthRoute = ["signin", "signup", "forgot", "reset"].includes(a);
    const isPublic = isAuthRoute || a === "privacy" || a === "classes";   // open to everyone, signed in or not
    let navKey = "";
    let title = "STEM 207";

    document.querySelectorAll(".overlay").forEach((o) => o.remove());
    if (SE.modal) SE.modal.close();
    if (SE.speech) SE.speech.stop();
    document.body.classList.remove("has-overlay");

    // Signed in, but the server didn't answer: keep the address and offer to try again.
    if (!user && !isPublic && SE.store.loadError && SE.store.session()) {
      document.title = "Can't connect · STEM 207";
      document.getElementById("app").innerHTML = `<div class="wrap section"><h1 tabindex="-1">We can't reach STEM 207 right now</h1>
        <p>You're still signed in, and your work is safe. Check the internet, then try again.</p>
        <p><button type="button" class="btn btn--primary" id="page-retry">${icon("refresh")}Try again</button> <a class="btn btn--ghost" href="#/signin">Go to sign in</a></p></div>`;
      document.getElementById("page-retry").addEventListener("click", () => location.reload());
      renderNav(null, "");
      return;
    }
    if (!user && !isPublic) { location.replace("#/signin"); return; }

    const MOVED = {
      __proto__: null,   // so an address like #/constructor is just a page that doesn't exist
      library: "#/activities", explore: "#/plans", "teach/missions": "#/teach/plans",
      "teach/pathways": "#/teach/plans", "teach/class": "#/teach/classes", "teach/reflections": "#/teach/checks"
    };
    const moved = MOVED[`${a}/${b}`] || (!b && MOVED[a]);
    if (moved) { location.replace(moved + (a === "teach" && b === "pathways" && c ? `/${parts.slice(2).join("/")}` : "")); return; }
    if (a === "area" && b) { location.replace(`#/activities/${b}`); return; }
    if (a === "my" && b === "pathways") { location.replace(c ? `#/plans/${c}` : "#/plans"); return; }
    // The coding pathway and the AI route are Learning Plan templates now.
    const tpl = { __proto__: null, pathway: "tpl-coding-foundations", "ai-route": "tpl-ai-route" }[a === "teach" && b === "pathway" ? "pathway" : a];
    if (tpl && (a !== "teach" || b === "pathway")) {
      location.replace(user.role === "educator" ? `#/teach/plans/${tpl}` : "#/plans");
      return;
    }

    /* A page for another role: send the person somewhere useful and say why (never to another role's sign-in
       while they're signed in, which also hid the menu). */
    const elsewhere = (to, why) => { location.replace(to); if (why && SE.toast) SE.toast(why); };
    const teachersOnly = () => user.role === "student" ? elsewhere("#/", "That page is for teachers.") : elsewhere("#/signin/educator");

    if (a === "signin" && !b) { SE.views.signin(); title = "Sign in · STEM 207"; }
    else if (a === "signin" && b === "student") { SE.views.signinStudent(c); title = "Student sign in · STEM 207"; }
    else if (a === "signin" && b === "educator") { SE.views.signinEducator(); title = "Educator sign in · STEM 207"; }
    else if (a === "signup") { SE.views.signup(); title = "Create account · STEM 207"; }
    else if (a === "forgot") { SE.views.forgot(); title = "Reset your password · STEM 207"; }
    else if (a === "reset") { SE.views.resetPassword(); title = "New password · STEM 207"; }
    else if (a === "privacy") { SE.views.privacy(); title = "Privacy · STEM 207"; }
    else if (a === "classes") { SE.views.publicClasses(user); title = "Classes at STEM Coliseum · STEM 207"; }
    else if (a === "teach") {
      if (user.role !== "educator") { teachersOnly(); return; }
      navKey = { plans: "plans", classes: "classes", checks: "checks" }[b] || "teach";
      if (!b) SE.views.teach(user);
      else if (b === "student") SE.views.teachStudent(user, c);
      else if (b === "checks") SE.views.teachChecks(user);
      else if (b === "classes" && c && parts[3] === "run") SE.views.runClass(user, c);
      else if (b === "classes" && c && parts[3] === "show") SE.views.showSignin(user, c);
      else if (b === "classes") (c ? SE.views.teachClassPage(user, c) : SE.views.teachClasses(user));
      else if (b === "plans") SE.views.teachPlans(user, parts.slice(2));
      else if (b === "class-day") { SE.views.classDay(); navKey = "classes"; }
      else if (b === "problems") { SE.views.teachProblems(); navKey = "classes"; }
      else SE.views.notFound();
      if (!b || b === "checks" || (b === "classes" && !parts[3])) SE.pullNewWork();
      const cls = b === "classes" && c && SE.store.classById(c), stu = b === "student" && c && SE.store.studentById && SE.store.studentById(c);
      title = `${cls ? cls.name : stu ? stu.displayName : { plans: "Learning Plans", classes: "Classes", checks: "Checks", student: "Student", "class-day": "Class-day guide", problems: "Problem reports" }[b] || "Dashboard"} · STEM 207`;
    }
    else if (!a && user.role === "student") { SE.views.today(user); navKey = "dashboard"; title = "Home · STEM 207"; }
    else if (a === "plans") {
      if (user.role === "educator") { location.replace("#/teach/plans"); return; }
      if (b) SE.views.myPlan(user, b); else SE.views.myPlans(user);
      navKey = "plans"; title = "My Learning Plans · STEM 207";
    }
    else if (!a) { location.replace("#/teach"); return; } // students are handled above, so this is an educator
    else if (a === "activities") {
      SE.views.activities(user, b); navKey = "activities";
      title = `${b && SE.areaById[b] ? SE.areaById[b].name : "Activities"} · STEM 207`;
    }
    else if (a === "me") {
      if (user.role !== "student") { elsewhere("#/"); return; }
      SE.views.me(user); navKey = "me"; title = "My profile · STEM 207";
    }
    else if (a === "base") {
      if (user.role !== "student") { elsewhere("#/"); return; }
      SE.views.base(user); navKey = "base"; title = "My harbor · STEM 207";
    }
    else if (a === "activity") { SE.views.activity(user, b); title = `${SE.activityById[b] ? SE.activityById[b].title : "Not found"} · STEM 207`; }
    else if (a === "lab") {
      SE.views.lab(user, b, c);
      const lab = SE.labs.byId(b);
      title = `${lab ? lab.title : "Lab"} · STEM 207`;
    }
    else if (a === "moxie" && !b) { SE.views.moxie(user); navKey = "activities"; title = "Harbor Circuits · STEM 207"; }
    else if (a === "moxie" && b === "teach") {
      if (user.role !== "educator") { teachersOnly(); return; }
      SE.views.moxieTeach(user); navKey = "teach"; title = "Teach Harbor Circuits · STEM 207";
    }
    else { SE.views.notFound(); title = "Page not found · STEM 207"; }

    document.title = title;
    document.body.dataset.role = user ? user.role : "none";
    document.querySelector(".site-footer__support").hidden = !SE.donateReady();
    document.body.classList.toggle("is-show", a === "teach" && b === "classes" && parts[3] === "show");
    renderNav(isAuthRoute ? null : user, navKey);
    if (isAuthRoute) document.getElementById("site-nav").innerHTML = "";

    if (anchor) {
      jumpTo(anchor);
    } else if (!force || isAuthRoute) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });   // a new page starts at the top right away (no smooth scroll)
      // A page with one thing to type (the class code) keeps the cursor there; others start at the heading.
      const h1 = document.querySelector("#app [data-first-focus]") || document.querySelector("#app h1");
      if (h1 && (booted || h1.matches("input"))) h1.focus({ preventScroll: true });
    }
    // A view can ask for one adjustment after the router's own scroll (labs on short screens, lab-shell.js).
    if (typeof SE.afterRoute === "function") { const fn = SE.afterRoute; SE.afterRoute = null; fn({ fresh: !anchor && (!force || isAuthRoute) }); }
  }
  SE.route = route;

  function jumpTo(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    const target = el.querySelector("h2") || el;
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }

  // Footer "Support STEM 207" (hidden for students by CSS): the donate card in the shared dialog.
  document.getElementById("donate-open").addEventListener("click", () => {
    if (document.body.dataset.role === "student") return;
    SE.modal.open({ title: "Support STEM 207", body: SE.donateCard() });
  });
  // A Venmo QR that won't load falls back to the "coming soon" frame.
  document.addEventListener("error", (e) => {
    const qr = e.target && e.target.closest && e.target.closest(".donate__qr");
    if (qr) qr.classList.add("is-missing");
  }, true);

  document.getElementById("app").addEventListener("click", (e) => {
    const j = e.target.closest("[data-jump]");
    if (!j) return;
    e.preventDefault();
    jumpTo(j.dataset.jump);
  });

  /* ───────── Start ───────── */
  let booted = false;
  /* Links Supabase emails come back with their result in the address, like #access_token=…&type=recovery.
     Read it once, then clear it from the address bar and the browser history. */
  (function readEmailLink() {
    const q = new URLSearchParams(location.hash.replace(/^#/, ""));
    if (!q.has("access_token") && !q.has("error_description")) return;
    const reset = q.get("type") === "recovery" && q.get("access_token");
    if (reset) SE.recovery = reset;
    history.replaceState(null, "", location.pathname + location.search + (reset ? "#/reset" : "#/signin/educator"));
    const say = q.has("error_description") ? "That email link was already used or has expired. Try signing in. If that doesn't work, ask for a new password link." : reset ? "" : "Email confirmed. Sign in to start.";
    if (say) SE.store.ready.then(() => setTimeout(() => SE.toast(say), 300));
  })();
  SE.paintBrand();
  document.getElementById("report-open").addEventListener("click", () => SE.reportProblem());
  window.addEventListener("hashchange", () => route(false));
  window.addEventListener("resize", setScrollPad);
  SE.store.ready.catch((e) => { console.error("STEM 207: start-up problem", e); SE.store.loadError = e; }).then(() => {
    const note = document.getElementById("storage-note");
    if (note && SE.store.mode === "cloud") note.textContent = "Data is saved in your school's STEM 207 database.";
    if (SE.store.loadError) SE.toast("We couldn't load your latest data. Check the internet connection, then refresh.");
    route(false);
    booted = true;
    setScrollPad();
  });
})();

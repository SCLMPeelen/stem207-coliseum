/*
 * STEM 207 — library views: exploration areas, activity pages, coding pathway.
 * These views adapt to who is signed in: students earn progress, educators see how
 * their class is doing.
 */
(function () {
  "use strict";
  const SE = window.SE;
  const STEM = window.STEM;
  const { areas, activities, levels, gradeBands, durations, formats, equipment, pathway } = STEM;
  const { icon, esc, plural } = SE;
  const app = () => document.getElementById("app");
  SE.views = SE.views || {};

  /* ───────── Shared pieces ───────── */
  function accessChips(a, prof) {
    const chips = [];
    if (prof && prof.completedIds.has(a.id)) {
      chips.push(`<span class="chip chip--done">${icon("check")}Completed</span>`);
    } else if (prof) {
      chips.push(`<span class="chip chip--xp">+${SE.game.baseXp(a)} XP</span>`);
    }
    if (a.launch.status === "lab") chips.push(`<span class="chip chip--lab">${icon("flask")}Interactive lab</span>`);
    else if (a.launch.status === "ready") chips.push(`<span class="chip">${icon("external")}Opens ${esc(a.launch.provider)}</span>`);
    else if (a.launch.status === "coming-soon") chips.push(`<span class="chip chip--soon">${icon("clock")}Resource coming soon</span>`);
    else chips.push(`<span class="chip chip--ok">${icon("check")}Hands-on, no link needed</span>`);
    if (a.access.account === "required") chips.push(`<span class="chip chip--warn">${icon("key")}Account required</span>`);
    if (a.access.account === "optional") chips.push(`<span class="chip">${icon("key")}Account optional</span>`);
    if (a.access.cost === "paid") chips.push(`<span class="chip chip--warn">${icon("coin")}Paid resource</span>`);
    if (a.delivery) chips.push(`<span class="chip">${icon("eye")}${esc(a.delivery)}</span>`);   // how it's actually delivered (category isn't delivery mode)
    else if (a.equipment.includes("vr")) chips.push(`<span class="chip chip--warn">${icon("headset")}VR headset optional</span>`);
    if (a.access.supervision) chips.push(`<span class="chip chip--warn">${icon("shield")}Teacher supervision</span>`);
    return chips.join("");
  }

  /* Skill names (STEM.skills, the vocabulary approved October 28, 2026). */
  SE.skillName = (id) => ((STEM.skills || []).find((s) => s.id === id) || { name: id }).name;

  SE.isMaine = (a) => (a.keywords || []).includes("maine");
  const maineTag = (a) => (SE.isMaine(a) ? `<span class="maine-tag">${SE.pine(14)}Made in Maine</span>` : "") + pilotTag(a);
  /* Pilot activities are only flagged for educators; students just see a normal activity. */
  const pilotTag = (a) => a.pilot && ((SE.store.currentUser && SE.store.currentUser()) || {}).role === "educator" ? `<span class="pilot-tag">${icon("flag")}Pilot</span>` : "";
  function activityCard(a, prof) {
    const area = SE.areaById[a.area];
    const done = prof && prof.completedIds.has(a.id);
    return `
      <article class="card ${done ? "card--done" : ""}">
        <div class="card__area"><span class="icon-badge">${icon(area.icon)}</span>${esc(area.short)}${maineTag(a)}</div>
        <h3><a href="#/activity/${a.id}">${esc(a.title)}</a></h3>
        <p class="card__summary">${esc(a.summary)}</p>
        <div class="meta">
          <span class="meta__item"><span class="visually-hidden">Experience level: </span>${SE.levelMarkup(a.level)}</span>
          <span class="meta__item">${SE.iconMark("grade")}${SE.gradesFor(a)}</span>
          <span class="meta__item">${SE.iconMark("clock")}${SE.timeText(a)}</span>
          <span class="meta__item">${SE.iconMark("users")}${esc(formats[a.format].name)}</span>
          <span class="meta__item meta__item--wide">${SE.iconMark("tools")}<span><span class="visually-hidden">Equipment: </span>${esc(SE.equipmentText(a.equipment))}</span></span>
        </div>
        <div class="card__foot">${accessChips(a, prof)}</div>
      </article>`;
  }
  SE.activityCard = activityCard;

  /* Standards (data/standards.js), for educators only: each code with its wording and official source. */
  SE.standardsList = (codes) => `<ul class="std-list">${codes.filter((c) => STEM.standards && STEM.standards[c]).map((c) => `<li><a href="${esc(STEM.standards[c].url)}" target="_blank" rel="noopener"><strong>${esc(c)}</strong><span class="visually-hidden"> (opens in a new tab)</span></a> <span class="muted small">${esc(STEM.standards[c].set)}</span><span class="std-text">${esc(STEM.standards[c].text)}</span></li>`).join("")}</ul>`;
  function standardsRow(a) {
    const u = SE.store.currentUser && SE.store.currentUser();
    if (!u || u.role !== "educator" || !Array.isArray(a.standards)) return "";
    return `<div class="facts__std"><dt>Standards</dt><dd>${a.standards.length ? SE.standardsList(a.standards) : '<span class="muted small">None tagged: no CSTA or NGSS standard is a strong fit.</span>'}</dd></div>`;
  }

  function factsList(a) {
    return `
      <dl class="facts">
        <div><dt>Topic</dt><dd>${esc(SE.areaById[a.area].name)}</dd></div>
        <div><dt>Level</dt><dd>${SE.levelMarkup(a.level)}</dd></div>
        <div><dt>Grades</dt><dd>${SE.gradesFor(a)}</dd></div>
        ${a.time ? `<div><dt>Student time</dt><dd>${SE.timeText(a)}${a.time.verified ? "" : ' <span class="muted small">(pilot estimate)</span>'}</dd></div>
        <div><dt>Teacher prep</dt><dd>${a.time.prep ? `About ${a.time.prep} min` : "None"}</dd></div>` : `<div><dt>Time</dt><dd>About ${a.duration} minutes</dd></div>`}
        <div><dt>Format</dt><dd>${esc(formats[a.format].name)}</dd></div>
        <div><dt>Equipment</dt><dd>${esc(SE.equipmentText(a.equipment))}</dd></div>
        ${a.delivery ? `<div><dt>Delivery</dt><dd>${esc(a.delivery)}</dd></div>` : ""}
        ${a.skills && a.skills.length ? `<div><dt>Skills</dt><dd>${esc(a.skills.map(SE.skillName).join(", "))}</dd></div>` : ""}
        ${standardsRow(a)}
        ${a.alsoIn && a.alsoIn.length ? `<div><dt>Also in</dt><dd>${a.alsoIn.filter((id) => SE.areaById[id]).map((id) => `<a href="#/activities/${id}">${esc(SE.areaById[id].name)}</a>`).join(", ")}</dd></div>` : ""}
      </dl>`;
  }

  const sortActivities = (list) =>
    list.slice().sort((x, y) =>
      areas.findIndex((a) => a.id === x.area) - areas.findIndex((a) => a.id === y.area) ||
      (x.pathwayStage || 99) - (y.pathwayStage || 99) ||
      SE.levelOrder[x.level] - SE.levelOrder[y.level] ||
      x.duration - y.duration);
  SE.sortActivities = sortActivities;

  /* What "home" (#/) is called for whoever is signed in: Home, or Dashboard for educators. */
  /* The donate card. Never call it on a student screen. */
  SE.donateCard = function ({ compact = false } = {}) {
    const d = (window.STEM207_CONFIG || {}).donate || {};
    const name = String(d.venmo || "").trim().replace(/^@/, "");
    const ok = /^[A-Za-z0-9_-]{1,30}$/.test(name);
    const qr = ok && d.qr ? `<img src="${esc(d.qr)}" alt="Venmo QR code for STEM 207" width="160" height="160">` : "";
    return `
      <div class="donate ${compact ? "donate--compact" : ""}">
        <div class="donate__qr ${qr ? "" : "is-missing"}">${qr}<span class="donate__soon">${icon("heart")}<small>QR coming soon</small></span></div>
        <div class="donate__body">
          <h2 class="donate__title">${icon("heart")}Support STEM 207</h2>
          <p>STEM 207 is free for every Maine student. Your support keeps it that way.</p>
          ${ok ? `<a class="btn btn--primary" href="https://venmo.com/u/${encodeURIComponent(name)}" target="_blank" rel="noopener">${icon("heart")}Donate with Venmo<span class="visually-hidden"> (opens in a new tab)</span></a>
          <p class="muted small">Or send to <strong>@${esc(name)}</strong> on Venmo. Thank you!</p>` : `<p class="muted small">A way to give is coming soon. Thank you for thinking of us!</p>`}
        </div>
      </div>`;
  };

  SE.homeLabel = () => { const u = SE.store.currentUser(); return !u || u.role === "student" ? "Home" : "Dashboard"; };
  const backLink = (href = "#/", label) => `<a class="back-link" href="${href}">${icon("arrowLeft")}${label || SE.homeLabel()}</a>`;
  SE.backLink = backLink;

  /* ───────── Library state ───────── */
  const defaultFilters = () => ({ q: "", area: "", level: "", grade: "", time: "", equip: "", skill: "", status: "", pilot: "" });
  let filters = defaultFilters();
  let filtersFor = null; // the user the filters were set up for

  /* Placeholders ("Resource coming soon") stay out of student lists until a resource is chosen. */
  SE.hiddenForUser = (a) => a.launch.status === "coming-soon" && ((SE.store.currentUser && SE.store.currentUser()) || {}).role === "student";
  function matches(a, f, prof) {
    if (SE.hiddenForUser(a)) return false;
    if (f.area && a.area !== f.area) return false;
    if (f.level && a.level !== f.level) return false;
    if (f.grade && !a.grades.includes(f.grade)) return false;
    if (f.time && SE.timeMax(a) > durations.find((d) => d.id === f.time).max) return false;
    if (f.pilot && !a.pilot) return false;
    if (f.equip && !a.equipment.includes(f.equip)) return false;
    if (f.skill && !(a.skills || []).includes(f.skill)) return false;
    if (f.status && prof) {
      const done = prof.completedIds.has(a.id);
      if (f.status === "todo" && done) return false;
      if (f.status === "done" && !done) return false;
    }
    if (f.q) {
      const hay = [a.title, a.summary, a.mission, SE.areaById[a.area].name, ...(a.keywords || []), ...(a.skills || []).map((s) => SE.skillName(s)), ...(a.standards || [])].join(" ").toLowerCase();
      if (!f.q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w))) return false;
    }
    return true;
  }

  function selectField(id, label, key, anyLabel, options) {
    return `
      <div class="field">
        <label for="${id}">${label}</label>
        <select id="${id}" data-key="${key}" class="${filters[key] ? "is-set" : ""}">
          <option value="">${anyLabel}</option>
          ${options.map(([v, t]) => `<option value="${esc(v)}" ${filters[key] === v ? "selected" : ""}>${esc(t)}</option>`).join("")}
        </select>
      </div>`;
  }

  function librarySection(user, prof) {
    return `
      <section class="section wrap" id="library" aria-labelledby="library-title">
        <div class="section__head">
          <div>
            <span class="eyebrow">Search</span>
            <h2 id="library-title" tabindex="-1">Find an activity</h2>
          </div>
          <p>Search by name or idea, or narrow by topic, level, grade, time, and equipment.</p>
        </div>
        <div class="library-panel">
          <div class="search">
            ${icon("search")}
            <label for="f-q" class="visually-hidden">Search activities</label>
            <input id="f-q" type="search" placeholder="Search activities, like maze, loops, or bridge" autocomplete="off" value="${esc(filters.q)}">
          </div>
          <div class="filters">
            ${selectField("f-area", "Topic", "area", "All topics", SE.liveAreas.map((a) => [a.id, a.name]))}
            ${selectField("f-level", "Experience", "level", "Any level", levels.map((l) => [l.id, l.name]))}
            ${selectField("f-grade", "Grade band", "grade", "Any grade", gradeBands.map((g) => [g.id, g.name]))}
            ${selectField("f-time", "Time", "time", "Any length", durations.map((d) => [d.id, d.name]))}
            ${selectField("f-equip", "Equipment", "equip", "Any equipment",
              Object.entries(equipment).filter(([, v]) => v.filter).map(([k, v]) => [k, v.name]))}
            ${selectField("f-skill", "Skill", "skill", "Any skill", (STEM.skills || []).map((s) => [s.id, s.name]))}
            ${prof ? selectField("f-status", "My progress", "status", "All activities", [["todo", "Not done yet"], ["done", "Completed"]]) : ""}
            ${user && user.role === "educator" ? selectField("f-pilot", "Collection", "pilot", "All activities", [["yes", "Pilot activities"]]) : ""}
          </div>
          <div class="results-bar">
            <p class="results-bar__count" id="results-count" aria-live="polite"></p>
            <button type="button" class="btn btn--ghost btn--small" id="reset-filters">Reset filters</button>
          </div>
        </div>
        <div id="results"></div>
      </section>`;
  }

  function bindLibrary(prof) {
    const q = document.getElementById("f-q");
    if (!q) return;
    q.addEventListener("input", () => { filters.q = q.value.trim(); renderResults(prof); });
    app().querySelectorAll(".filters select").forEach((sel) => {
      sel.addEventListener("change", () => {
        filters[sel.dataset.key] = sel.value;
        sel.classList.toggle("is-set", !!sel.value);
        if (sel.dataset.key === "time") syncTimeButtons();
        renderResults(prof);
      });
    });
    document.getElementById("reset-filters").addEventListener("click", () => resetFilters(prof));
    app().querySelectorAll(".time-picker button").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.time = filters.time === btn.dataset.time ? "" : btn.dataset.time;
        const sel = document.getElementById("f-time");
        sel.value = filters.time;
        sel.classList.toggle("is-set", !!filters.time);
        syncTimeButtons();
        renderResults(prof);
        if (filters.time) document.getElementById("library").scrollIntoView({ block: "start" });
      });
    });
    renderResults(prof);
  }

  function syncTimeButtons() {
    app().querySelectorAll(".time-picker button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.time === filters.time)));
  }

  function resetFilters(prof) {
    filters = defaultFilters();
    document.getElementById("f-q").value = "";
    app().querySelectorAll(".filters select").forEach((s) => { s.value = ""; s.classList.remove("is-set"); });
    syncTimeButtons();
    renderResults(prof);
    document.getElementById("f-q").focus();
  }

  function renderResults(prof) {
    const list = sortActivities(activities.filter((a) => matches(a, filters, prof)));
    const names = [];
    if (filters.q) names.push(`“${filters.q}”`);
    if (filters.area) names.push(SE.areaById[filters.area].name);
    if (filters.level) names.push(SE.levelById[filters.level].name);
    if (filters.grade) names.push(SE.gradeById[filters.grade].name);
    if (filters.time) names.push(durations.find((d) => d.id === filters.time).name);
    if (filters.equip) names.push(equipment[filters.equip].name);
    if (filters.skill) names.push(SE.skillName(filters.skill));
    if (filters.status) names.push(filters.status === "done" ? "Completed" : "Not done yet");

    document.getElementById("reset-filters").hidden = names.length === 0;
    document.getElementById("results-count").innerHTML = names.length
      ? `${plural(list.length, "activity", "activities")} <span>matching ${esc(names.join(" · "))}</span>`
      : `All ${activities.length} activities`;

    const results = document.getElementById("results");
    if (!list.length) {
      results.innerHTML = `
        <div class="empty" role="status">
          ${icon("mountain")}
          <h3>No activities match all of those filters</h3>
          <p>Try removing one filter, choosing a longer time, or searching for a broader word like “code” or “build.” You can also start fresh.</p>
          <button type="button" class="btn btn--primary" id="empty-reset">Reset filters</button>
        </div>`;
      document.getElementById("empty-reset").addEventListener("click", () => resetFilters(prof));
      return;
    }
    results.innerHTML = `<div class="cards">${list.map((a) => activityCard(a, prof)).join("")}</div>`;
  }

  function areasSection(prof, eyebrow = "Explore the lab") {
    return `
      <section class="section wrap" aria-labelledby="explore-title">
        <div class="section__head">
          <div><span class="eyebrow">${eyebrow}</span><h2 id="explore-title">Choose a category</h2></div>
          <p>${SE.liveAreas.length === areas.length ? `${areas.length} categories.` : `${SE.liveAreas.length} categories, and ${areas.filter((a) => a.status === "coming-soon").map((a) => a.name).join(" and ")} coming soon.`} Each has activities for different grades, time slots, and equipment.</p>
        </div>
        <div class="areas">
          ${areas.map((a) => {
            if (a.status === "coming-soon") return `
            <a class="area-card area-card--soon" href="#/activities/${a.id}">
              <div class="area-card__top"><span class="icon-badge">${icon(a.icon)}</span><h3>${esc(a.name)}</h3></div>
              <p>${esc(a.tagline)}</p>
              <span class="area-card__foot">Coming soon · 0 activities ${icon("arrowRight")}</span>
            </a>`;
            const total = activities.filter((x) => x.area === a.id && !SE.hiddenForUser(x)).length;
            const done = prof ? (prof.counts.areas[a.id] || 0) : null;
            return `
            <a class="area-card" href="#/activities/${a.id}">
              <div class="area-card__top"><span class="icon-badge">${icon(a.icon)}</span><h3>${esc(a.name)}</h3></div>
              <p>${esc(a.tagline)}</p>
              ${SE.labs && SE.labs.forArea(a.id).length ? `<span class="chip chip--lab">${icon("flask")}${SE.labs.forArea(a.id).length === 1 ? "Interactive lab" : `${SE.labs.forArea(a.id).length} interactive labs`}</span>` : ""}
              ${prof ? `<div class="mini-meter" aria-hidden="true"><span style="width:${(done / total) * 100}%"></span></div>` : ""}
              <span class="area-card__foot">${prof ? `${done} of ${total} passed` : plural(total, "activity", "activities")} ${icon("arrowRight")}</span>
            </a>`;
          }).join("")}
        </div>
      </section>`;
  }

  /* ───────── Activities: the categories, then search (students and educators share this page) ───────── */
  SE.views.activities = function (user, id) {
    if (id) return SE.views.area(user, id);
    const isStudent = user && user.role === "student";
    const prof = isStudent ? SE.game.profile(user.id) : null;
    if (filtersFor !== (user && user.id)) {
      filters = defaultFilters();
      if (isStudent && user.gradeBand) filters.grade = user.gradeBand;
      filtersFor = user && user.id;
    }
    app().innerHTML = `
      <section class="page-top">
        <div class="wrap page-top__inner">
          <div class="backbar">${backLink()}</div>
          <h1 tabindex="-1">Activities</h1>
          <p class="page-top__lede">${isStudent ? "Pick a category to explore, or search for something specific." : "Every activity, grouped by category. Open one to preview it, or search for something specific."}</p>
        </div>
      </section>
      ${areasSection(prof, "Categories")}
      ${librarySection(user, prof)}`;
    bindLibrary(prof);
  };

  /* ───────── Area ───────── */
  /* The Coding page in browsing groups (STEM.codingGroups, planning/CODING_PLAN.md). A group with nothing
     in it isn't shown. */
  function codingGroups(items, prof) {
    return (STEM.codingGroups || []).map((g) => {
      const inG = items.filter((a) => a.group === g.id);
      return inG.length ? `
        <div class="code-group" aria-labelledby="cg-${g.id}">
          <h3 id="cg-${g.id}" class="code-group__title">${esc(g.name)} <span class="muted small">${plural(inG.length, "activity", "activities")}</span></h3>
          <p class="muted">${esc(g.blurb)}</p>
          <div class="cards">${inG.map((a) => activityCard(a, prof)).join("")}</div>
        </div>` : "";
    }).join("");
  }

  SE.views.area = function (user, id) {
    const area = SE.areaById[id];
    if (!area) return SE.views.notFound();
    const prof = user && user.role === "student" ? SE.game.profile(user.id) : null;
    const list = sortActivities(activities.filter((a) => a.area === id && !SE.hiddenForUser(a)));
    const done = prof ? list.filter((a) => prof.completedIds.has(a.id)).length : 0;
    // Activities whose primary area is elsewhere but that also fit here (`alsoIn`). Each counts once, in its own area.
    const also = sortActivities(activities.filter((a) => a.area !== id && (a.alsoIn || []).includes(id) && !SE.hiddenForUser(a)));
    const unpublished = user && user.role === "educator" ? SE.content.draftsIn(id).filter((a) => !a.moxie) : [];
    const pilots = unpublished.filter((a) => a.pub === "pilot"), drafts = unpublished.filter((a) => a.pub !== "pilot");

    app().innerHTML = `
      <section class="page-top">
        <div class="wrap page-top__inner">
          <div class="backbar">${backLink("#/activities", "Activities")}</div>
          <div class="page-top__head">
            <span class="icon-badge">${icon(area.icon)}</span>
            <div><span class="eyebrow">Activities · Category</span><h1 tabindex="-1">${esc(area.name)}</h1></div>
          </div>
          <p class="page-top__lede">${esc(area.description)}</p>
          ${area.topics.length ? `<ul class="topic-list" aria-label="Topics in this area">${area.topics.map((t) => `<li class="chip">${esc(t)}</li>`).join("")}</ul>` : ""}
          ${prof ? `<p class="page-top__progress"><strong>${done} of ${list.length}</strong> passed in this category</p>` : ""}
        </div>
      </section>
      ${labsStrip(user, id)}
      ${user && user.role === "educator" && ({ coding: "tpl-coding-foundations", ai: "tpl-ai-route" })[id] ? `
        <section class="wrap section">
          <div class="notice notice--row">
            <p><strong>Want a ready-made sequence?</strong> ${id === "coding" ? "Coding Foundations puts the coding activities in seven steps, from clear instructions to a project of their own." : "The AI route puts these activities in six steps, from patterns to responsible use."}</p>
            <a class="btn btn--primary btn--small" href="#/teach/plans/${({ coding: "tpl-coding-foundations", ai: "tpl-ai-route" })[id]}">See the Learning Plan template ${icon("arrowRight")}</a>
            ${id === "coding" ? `<a class="btn btn--ghost btn--small" href="#/teach/plans/tpl-coding-foundations-23">Grades 2–3 version</a><a class="btn btn--ghost btn--small" href="#/teach/plans/tpl-crew-ai-engineer">AI Engineer crew</a><a class="btn btn--ghost btn--small" href="#/teach/plans/tpl-crew-game-dev">Game Dev crew</a><a class="btn btn--ghost btn--small" href="#/teach/plans/tpl-crew-cyber">Cyber Defender crew</a>` : ""}
          </div>
        </section>` : ""}
      ${id === "engineering" && SE.moxie.pathwayVisible(user) ? `
        <section class="wrap section">
          <div class="notice notice--row">
            <p><strong>Harbor Circuits: ${esc(STEM.moxie.tagline)}</strong> A 16-session course that ends with a device you build for someone.${STEM.moxie.pub === "published" ? "" : ` <span class="muted">(${esc(SE.moxie.PUB[STEM.moxie.pub])}: only educators see this.)</span>`}</p>
            <a class="btn btn--primary btn--small" href="#/moxie">Open Harbor Circuits ${icon("arrowRight")}</a>
          </div>
        </section>` : ""}
      ${area.status === "coming-soon" ? `
        <section class="wrap section">
          <div class="notice"><p><strong>Coming soon.</strong> There are no ${esc(area.name)} exercises to teach yet. They'll appear here once they're ready.</p></div>
        </section>` : `
      <section class="wrap section" aria-labelledby="area-acts">
        <div class="section__head">
          <div><span class="eyebrow">${user && user.role === "educator" ? "All activities" : "Choose your next adventure"}</span><h2 id="area-acts">${plural(list.length, "activity", "activities")}</h2></div>
        </div>
        ${id === "coding" ? codingGroups(list.concat(also.filter((a) => a.group)), prof) : `<div class="cards">${list.map((a) => activityCard(a, prof)).join("")}</div>`}
      </section>`}
      ${also.filter((a) => id !== "coding" || !a.group).length ? `
      <section class="wrap section" aria-labelledby="area-also">
        <div class="section__head"><div><span class="eyebrow">From other areas</span><h2 id="area-also">Also fits here</h2></div></div>
        <div class="cards">${also.filter((a) => id !== "coding" || !a.group).map((a) => activityCard(a, prof)).join("")}</div>
      </section>` : ""}
      ${pilots.length ? `
      <section class="wrap section" aria-labelledby="area-pilots">
        <div class="section__head"><div><span class="eyebrow">Educators only</span><h2 id="area-pilots">STEM Coliseum programs (pilot)</h2></div>
          <p>Not taught yet. Students see them when you assign the <a href="#/teach/plans/tpl-coliseum-robotics">STEM Coliseum Robotics</a> plan.</p></div>
        <div class="cards">${pilots.map((a) => activityCard(a, prof)).join("")}</div>
      </section>` : ""}
      ${drafts.length ? `
      <section class="wrap section" aria-labelledby="area-drafts">
        <div class="section__head"><div><span class="eyebrow">Educators only</span><h2 id="area-drafts">Drafts (${drafts.length})</h2></div>
          <p>Not published. Students can't see these, and they can't be assigned.</p></div>
        <ul class="draft-list">${drafts.map((a) => `<li><a href="#/activity/${a.id}">${esc(a.title)}</a> <span class="chip chip--soon">${a.placeholder ? "Placeholder" : esc(SE.moxie.PUB[a.pub] || "Draft")}</span></li>`).join("")}</ul>
      </section>` : ""}`;
  };

  /* A placeholder record (educators only): a title and nothing to teach yet. */
  function placeholderPage(a) {
    const area = SE.areaById[a.area];
    app().innerHTML = `
      <section class="page-top">
        <div class="wrap page-top__inner">
          <div class="backbar">${backLink(`#/activities/${area.id}`, area.name)}</div>
          <div class="page-top__head"><span class="icon-badge">${icon(area.icon)}</span>
            <div><span class="eyebrow">${esc(area.name)} · Draft</span><h1 tabindex="-1">${esc(a.title)}</h1></div></div>
        </div>
      </section>
      <section class="wrap section">
        <div class="notice"><p><strong>Placeholder.</strong> This exercise has no content yet. Students can't see it, it can't be assigned, and it isn't counted in the library.</p></div>
      </section>`;
  }

  /* Interactive labs for an area (or all areas), with this user's progress */
  function labsStrip(user, areaId, title) {
    const labs = areaId ? SE.labs.forArea(areaId) : SE.labs.all();
    if (!labs.length) return "";
    return `
      <section class="wrap section" aria-labelledby="labs-${areaId || "all"}">
        <div class="section__head">
          <div><span class="eyebrow">Interactive ${labs.length === 1 ? "lab" : "labs"}</span><h2 id="labs-${areaId || "all"}">${title || "Explore the lab"}</h2></div>
          <p>Hands-on, leveled practice that runs right here. Each level teaches one idea, then checks that you've got it.</p>
        </div>
        <div class="lab-cards ${areaId ? "lab-cards--area" : ""}">${labs.map((lab) => labCard(user, lab)).join("")}</div>
      </section>`;
  }
  function labCard(user, lab) {
    const area = SE.areaById[lab.area];
    const done = SE.labs.progressFor(user, lab.id);
    const pct = (done.size / lab.levels.length) * 100;
    const next = lab.levels.findIndex((_, i) => !done.has(i));
    return `
      <a class="lab-card" href="#/lab/${lab.id}">
        <span class="lab-card__top"><span class="icon-badge">${icon(area.icon)}</span><span class="lab-card__area">${esc(area.short)}</span></span>
        <strong>${esc(lab.title)}</strong>
        <span class="lab-card__tag">${esc(lab.tagline)}</span>
        <span class="lab-card__levels">${lab.levels.map((l, i) => `<i class="${done.has(i) ? "on" : ""}" title="${esc(l.title)}"></i>`).join("")}</span>
        <span class="lab-card__foot"><span>${done.size ? `${done.size} of ${lab.levels.length} levels` : `${lab.levels.length} levels`}</span><span class="lab-card__go">${done.size === lab.levels.length ? "Replay" : done.size ? `Continue: level ${next + 1}` : "Start"} ${icon("arrowRight")}</span></span>
        <span class="visually-hidden">${Math.round(pct)}% complete</span>
      </a>`;
  }
  SE.labsStrip = labsStrip;

  /* ───────── Activity ───────── */
  /* ───────── Go deeper: a grades 4–6 stretch, plus vetted outside resources ─────────
   * a.deeper = { challenge, links: [{ title, provider, url, grades, minutes, account, why, verified }] }.
   * Links open through the shared modal ("You're going to …, come back and tell your teacher"),
   * log deeper_opened for students, and a welcome-back line appears when the tab is visible again. */
  const ACCOUNT_TEXT = { none: "No account needed", teacher: "Your teacher sets up the account", student: "Needs an account" };
  function deeperSection(a, user) {
    const d = a.deeper || {};
    const challenge = d.challenge || a.extend;
    const links = d.links || [];
    if (!challenge && !links.length) return "";
    const isStudent = user && user.role === "student";
    return `
      <section class="block block--deeper" aria-labelledby="s-deeper" id="s-deeper-wrap">
        <span class="eyebrow">Grades 4–6 and up · optional</span>
        <h2 id="s-deeper">${icon("rocket")}Go deeper</h2>
        ${challenge ? `<p class="deeper__challenge"><strong>Try this:</strong> ${esc(challenge)}</p>` : ""}
        ${links.length ? `
        <h3 class="deeper__h">Explore more <span class="muted small">on other trusted sites</span></h3>
        <ul class="deeper__links">${links.map((l, i) => `
          <li><a class="deeper-card" href="${esc(l.url)}" target="_blank" rel="noopener" data-deeper="${i}" data-activity="${a.id}">
            <span class="deeper-card__provider">${icon("external")}${esc(l.provider)}</span>
            <strong>${esc(l.title)}</strong>
            <span class="deeper-card__why">${esc(l.why)}</span>
            <span class="deeper-card__meta">${l.minutes ? `${l.minutes} min · ` : ""}${esc(ACCOUNT_TEXT[l.account] || ACCOUNT_TEXT.none)}<span class="visually-hidden"> (opens in a new tab)</span></span>
          </a></li>`).join("")}</ul>` : ""}
        <p class="deeper__back" id="deeper-back" role="status" aria-live="polite"></p>
        ${isStudent ? `<p class="muted small">Tried it? Tell your teacher what you found in your answer below.</p>` : ""}
      </section>`;
  }
  SE.deeperSection = deeperSection;

  let deeperAway = null;   // { activityId, provider } while a student is on another site
  document.addEventListener("click", (e) => {
    const card = e.target.closest("a[data-deeper]");
    if (!card) return;
    const a = SE.activityById[card.dataset.activity];
    const l = a && a.deeper && a.deeper.links[Number(card.dataset.deeper)];
    if (!l) return;
    e.preventDefault();
    SE.modal.open({
      title: `Going to ${l.provider}`,
      body: `
        <p>You're leaving STEM 207 to explore <strong>${esc(l.title)}</strong> on ${esc(l.provider)}. It opens in a new tab.</p>
        <p>${l.account && l.account !== "none" ? `${esc(ACCOUNT_TEXT[l.account])}. ` : ""}When you're done, come back to this tab and tell your teacher what you found.</p>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" data-modal-close>Stay here</button>
          <a class="btn btn--primary" id="deeper-go" href="${esc(l.url)}" target="_blank" rel="noopener">${icon("external")}Go to ${esc(l.provider)}</a>
        </div>`,
      onOpen(dlg) {
        dlg.querySelector("#deeper-go").addEventListener("click", () => {
          SE.store.log("deeper_opened", { activityId: a.id, url: l.url, provider: l.provider });
          deeperAway = { activityId: a.id, provider: l.provider };
          SE.modal.close();
        });
      }
    });
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !deeperAway) return;
    const back = document.getElementById("deeper-back");
    if (back && location.hash.startsWith(`#/activity/${deeperAway.activityId}`)) {
      const student = (SE.store.currentUser() || {}).role === "student";
      back.innerHTML = `${icon("check")}<span>Welcome back from ${esc(deeperAway.provider)}!${student ? ` <a href="#s-debrief" data-jump="s-debrief">Tell your teacher what you found</a>.` : ""}</span>`;
    }
    deeperAway = null;
  });

  function launchPanel(a, id, user) {
    if (a.launch.status === "lab") {
      const lab = SE.labs.byId(a.launch.labId);
      const done = lab ? SE.labs.progressFor(user, lab.id) : new Set();
      return `
        <section class="launch-panel launch-panel--lab" aria-labelledby="${id}">
          <h2 id="${id}">Launch activity</h2>
          <p class="launch-panel__note">${esc(a.launch.note)}</p>
          ${lab ? `<div class="lab-progress"><span>${done.size} of ${lab.levels.length} levels complete</span><span class="meter"><span style="width:${(done.size / lab.levels.length) * 100}%"></span></span></div>` : ""}
          <a class="btn btn--launch" href="#/lab/${esc(a.launch.labId)}">${icon("rocket")}${done.size ? "Continue the lab" : esc(a.launch.label)}</a>
          <p class="launch-panel__small">The lab opens right here in STEM 207. Use the Dashboard button to come back anytime.</p>
        </section>`;
    }
    if (a.launch.status === "ready") {
      return `
        <section class="launch-panel" aria-labelledby="${id}">
          <h2 id="${id}">Launch activity</h2>
          <p class="launch-panel__note">${esc(a.launch.note)}</p>
          <a class="btn btn--launch" data-launch href="${esc(a.launch.url)}" target="_blank" rel="noopener noreferrer">
            ${icon("rocket")}${esc(a.launch.label)}<span class="visually-hidden"> (opens in a new tab)</span>${icon("external")}
          </a>
          <p class="launch-panel__small">Opens ${esc(a.launch.provider)} in a new tab, so this page stays open. ${a.access.accountNote ? esc(a.access.accountNote) : ""}</p>
        </section>`;
    }
    if (a.launch.status === "coming-soon") {
      return `
        <section class="launch-panel launch-panel--soon" aria-labelledby="${id}">
          <h2 id="${id}">Resource coming soon</h2>
          <p>${esc(a.launch.note)}</p>
          <p class="launch-panel__small">No link is shown until the program chooses and checks a resource.</p>
        </section>`;
    }
    if (a.launch.note) return `
      <section class="launch-panel launch-panel--handson" aria-labelledby="${id}">
        <h2 id="${id}">${esc(a.launch.label || "Hands-on activity")}</h2>
        <p>${esc(a.launch.note)}</p>
      </section>`;
    return `
      <section class="launch-panel launch-panel--handson" aria-labelledby="${id}">
        <h2 id="${id}">Hands-on activity</h2>
        <p>Everything you need is on this page. No website or account is needed. Gather the materials above and follow the steps.</p>
      </section>`;
  }

  function quickLaunch(a) {
    if (a.launch.status === "lab")
      return `<a class="btn btn--launch" href="#/lab/${esc(a.launch.labId)}">${icon("rocket")}Open the lab</a>`;
    if (a.launch.status === "ready")
      return `<a class="btn btn--launch" data-launch href="${esc(a.launch.url)}" target="_blank" rel="noopener noreferrer">${icon("rocket")}Launch activity<span class="visually-hidden">: ${esc(a.launch.label)} (opens in a new tab)</span></a>`;
    if (a.launch.status === "coming-soon")
      return `<a class="btn btn--ghost" href="#s-launch" data-jump="s-launch">${icon("clock")}Resource coming soon</a>`;
    return `<a class="btn btn--ghost" href="#s-steps" data-jump="s-steps">${icon("list")}Start with step 1</a>`;
  }

  function requirementsList(a, student) {
    const ok = (t, s) => `<li class="ok">${icon("check")}<span><strong>${esc(t)}</strong>${s ? `<small>${esc(s)}</small>` : ""}</span></li>`;
    const warn = (t, s) => `<li class="warn">${icon("alert")}<span><strong>${esc(t)}</strong>${s ? `<small>${esc(s)}</small>` : ""}</span></li>`;
    const rows = [];
    if (a.access.account === "none") rows.push(ok("No account needed", a.access.accountNote));
    else if (a.access.account === "optional") rows.push(ok("Account optional", a.access.accountNote));
    else rows.push(warn("Account required", a.access.accountNote));
    rows.push(a.access.cost === "paid" ? warn("Paid resource", "Check your program's license before class.") : ok("Free to use"));
    rows.push(a.access.hardware && a.access.hardware.length ? warn("Hardware", a.access.hardware.join(". ") + ".") : ok("No special hardware"));
    rows.push(a.access.supervision
      ? warn(student ? "An adult helps with this one" : "Teacher supervision", student ? (a.area === "ai" ? "Your teacher guides it. Never type your full name or other personal details." : "Work on it with your teacher nearby.") : a.area === "ai" ? "Run this as a teacher-guided activity. Students don't enter personal information." : "An adult should guide or monitor this activity.")
      : ok(student ? "You can do this on your own or with a partner" : "Students can work with light guidance"));
    rows.push(ok(formats[a.format].name, formats[a.format].hint));
    return `<ul class="reqs">${rows.join("")}</ul>`;
  }

  /* ───────── Block pictures: where blocks go, drawn Scratch-style, with a text version ───────── */
  const FIGURES = {
    "score-keeper-star": {
      title: "The star's script",
      caption: "Both if blocks go inside the forever loop, so the star checks them again and again. (The score still doesn't reset at the start. You'll find that bug in step 7.)",
      lines: [
        [0, "event", "when green flag clicked"],
        [0, "motion", "go to x: (pick random -200 to 200) y: 170"],
        [0, "control", "forever"],
        [1, "motion", "change y by -5"],
        [1, "control", "if < touching catcher? > then"],
        [2, "variables", "change score by 1"],
        [2, "motion", "go to x: (pick random -200 to 200) y: 170"],
        [1, "end", ""],
        [1, "control", "if < (y position) < -170 > then"],
        [2, "motion", "go to x: (pick random -200 to 200) y: 170"],
        [1, "end", ""],
        [0, "end", ""]
      ]
    }
  };
  const BLOCK_FILL = { event: "#ffbf00", motion: "#4c97ff", control: "#ffab19", variables: "#ff8c1a", end: "#ffab19" };
  function figureMarkup(key) {
    const f = FIGURES[key];
    if (!f) return "";
    const rowH = 34, indent = 26, x0 = 12;
    const rows = f.lines.map(([d, kind, text], i) => {
      const x = x0 + d * indent, y = 12 + i * rowH, w = kind === "end" ? 70 : Math.max(150, text.length * 7.4 + 28);
      return `<g><rect x="${x}" y="${y}" width="${w}" height="${kind === "end" ? 16 : 28}" rx="${kind === "event" ? 12 : 4}" fill="${BLOCK_FILL[kind]}" stroke="rgba(0,0,0,.25)"/>${text ? `<text x="${x + 10}" y="${y + 19}" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="${kind === "event" || kind === "control" || kind === "variables" ? "#01201e" : "#ffffff"}">${esc(text)}</text>` : ""}</g>`;
    }).join("");
    // The left arm of each C block (forever, if): from its row down to its matching end.
    const arms = f.lines.map(([d, kind], i) => {
      if (kind !== "control") return "";
      const j = f.lines.findIndex((l, k) => k > i && l[0] === d && l[1] === "end");
      if (j < 0) return "";
      return `<rect x="${x0 + d * indent}" y="${12 + i * rowH + 20}" width="${indent - 4}" height="${(j - i) * rowH - 12}" fill="${BLOCK_FILL.control}" stroke="rgba(0,0,0,.25)"/>`;
    }).join("");
    const h = 24 + f.lines.length * rowH, w = 520;
    return `
      <figure class="block-fig">
        <figcaption><strong>${esc(f.title)}</strong> ${esc(f.caption)}</figcaption>
        <div class="block-fig__art"><svg viewBox="0 0 ${w} ${h}" width="${w}" role="img" aria-label="${esc(f.title)}: ${esc(f.lines.filter((l) => l[2]).map((l) => l[2]).join("; "))}">${arms}${rows}</svg></div>
        <details class="block-fig__text"><summary>Read the script as text</summary><ol>${f.lines.filter((l) => l[2]).map(([d, , t]) => `<li style="margin-left:${d * 1.5}rem">${esc(t)}</li>`).join("")}</ol></details>
      </figure>`;
  }

  /* Students see background sections folded after their first visit, so the steps and the answer come
     sooner (Chromebooks have about 650px of page). Teachers always see them open. */
  const seenKey = (id) => `stem207.seen.${id}`;
  const firstVisit = (id) => { try { return !localStorage.getItem(seenKey(id)); } catch (e) { return true; } };
  const markSeen = (id) => { try { localStorage.setItem(seenKey(id), "1"); } catch (e) { /* private mode: always open */ } };
  const fold = (fold, open, id, ic, title, body, cls = "") => fold
    ? `<details class="block block--fold ${cls}" ${open ? "open" : ""}><summary><h2 id="${id}">${icon(ic)}${title}</h2><span class="toggle-hint" aria-hidden="true"></span></summary>${body}</details>`
    : `<section class="block ${cls}" aria-labelledby="${id}"><h2 id="${id}">${icon(ic)}${title}</h2>${body}</section>`;

  /* A student's page is short: what to do, the button, the steps, and the answer. Everything else (what you'll
     learn, why it matters, key words, careers, Go deeper, how checks work) moves into one folded section at the end.
     Safety notes always stay at the top. */
  function shortenForStudent(user, a) {
    const main = app().querySelector(".activity-main"), block = (id) => { const h = document.getElementById(id); return h && h.closest(".block, .launch-panel"); };
    const mission = block("s-mission"), steps = block("s-steps"), launch = block("s-launch"), bar = main.querySelector(".act-bar");
    let after = main.querySelector(".block--safety") || mission;
    const place = (el) => { if (el) { after.after(el); after = el; } };
    if (SE.confidenceBefore) place(SE.confidenceBefore(user, a));
    if (a.launch.status !== "none") place(launch);
    const before = block("s-before"), lab = a.launch.status === "lab";
    if (!lab) place(before);   // materials come before the steps; an in-site lab only needs its computer
    place(steps);
    const stuck = block("s-stuck");
    if (stuck) {   // one line until they need it
      const d = document.createElement("details");
      d.className = "block block--fold block--stuck";
      d.innerHTML = `<summary><h2 id="s-stuck">${icon("question")}Stuck? Try these</h2><span class="toggle-hint" aria-hidden="true"></span></summary>`;
      stuck.querySelector("h2").remove();
      d.append(...stuck.childNodes); stuck.replaceWith(d); place(d);
    }
    const more = document.createElement("details");
    more.className = "block block--fold more-about"; more.id = "more-about";
    more.innerHTML = `<summary><h2>${icon("bulb")}More about this activity</h2><span class="toggle-hint" aria-hidden="true"></span></summary><div class="more-about__body"></div>`;
    const body = more.lastElementChild;
    [main.querySelector(".bridge"), lab ? before : null, ...["s-learn", "s-why", "s-career", "s-primm", "s-deeper"].map(block), document.getElementById("checks-guide"), main.querySelector(".next-up")].forEach((el) => el && body.append(el));
    body.querySelectorAll("details.block--fold").forEach((d) => { d.open = true; });
    main.insertBefore(more, bar);
    // A link to something inside the folded section opens it first.
    app().querySelectorAll('[data-jump]').forEach((l) => l.addEventListener("click", () => { const t = document.getElementById(l.dataset.jump); if (t && more.contains(t)) more.open = true; }, true));
  }

  SE.views.activity = function (user, id) {
    const a = SE.activityById[id];
    if (a && a.moxie && !SE.content.visibleTo(a, user) && SE.moxieClosed) return SE.moxieClosed(user);
    if (!a || !SE.content.visibleTo(a, user)) return SE.views.notFound();
    if (a.moxie) return SE.views.moxieSession(user, a);   // Harbor Circuits sessions have their own layout (views-moxie.js)
    if (a.placeholder) return placeholderPage(a);
    const area = SE.areaById[a.area];
    const isStudent = user && user.role === "student";
    const prof = isStudent ? SE.game.profile(user.id) : null;
    const related = sortActivities(activities.filter((x) => x.area === a.area && x.id !== a.id && !SE.hiddenForUser(x))).slice(0, 3);
    const checked = prof ? (prof.steps[a.id] || new Set()) : new Set();
    const lastCompletion = prof ? prof.completions.filter((c) => c.activity.id === a.id).pop() : null;
    const openFolds = !isStudent || firstVisit(a.id);
    const st = isStudent ? SE.game.statusFor(prof, a) : null;
    const launchable = a.launch.status === "lab" || (a.launch.status === "ready" && a.launch.url);

    /* Simple words: a plainer mission and steps for grades 2–3 (a.simple). On by default for students
       in the 2–3 band; anyone can switch, and the choice is remembered on this device. */
    let simplePref = null;
    try { simplePref = localStorage.getItem("stem207.simple"); } catch (e) { /* private mode */ }
    const simple = !!a.simple && (simplePref ? simplePref === "1" : !!isStudent && user.gradeBand === "2-3");
    const missionText = simple ? a.simple.mission : a.mission;
    const stepText = (i) => (simple ? a.simple.steps[i] : a.steps[i]);
    const simpleToggle = a.simple ? `<button type="button" class="btn btn--ghost btn--small simple-toggle" id="simple-toggle" aria-pressed="${simple}">${icon("bulb")}Simple words</button>` : "";

    const stepsHtml = isStudent
      ? `<ol class="steps steps--check">${a.steps.map((x, i) => `
          <li><label class="step-check">
            <input type="checkbox" data-step="${i}" ${checked.has(i) ? "checked" : ""}>
            <span class="step-check__box" aria-hidden="true">${icon("check")}</span>
            <span class="step-check__num" aria-hidden="true">${i + 1}</span>
            <span class="step-check__text"><span class="visually-hidden">Step ${i + 1}: </span>${esc(stepText(i))}</span>
          </label></li>`).join("")}</ol>
         <p class="steps-progress" id="steps-progress" aria-live="polite"></p>`
      : `<ol class="steps">${a.steps.map((x, i) => `<li><span>${esc(stepText(i))}</span></li>`).join("")}</ol>`;
    /* The same steps in the sticky side column, so they stay in view while the page scrolls (wide screens only).
       A student's ticks here and in the main list stay in step. */
    const quickSteps = `
          <section class="block steps-quick" aria-label="Your steps (quick view)">
            <p class="steps-quick__title">${icon("list")}Your steps</p>
            <ol class="steps-quick__list">${a.steps.map((x, i) => `<li>${isStudent
              ? `<label class="steps-quick__item"><input type="checkbox" data-qstep="${i}" ${checked.has(i) ? "checked" : ""}><span>${esc(stepText(i))}</span></label>`
              : `<span class="steps-quick__item"><span>${esc(stepText(i))}</span></span>`}</li>`).join("")}</ol>
            <a class="steps-quick__jump" href="#s-steps" data-jump="s-steps">Jump to full steps</a>
          </section>`;

    app().innerHTML = `
      <section class="page-top">
        <div class="wrap page-top__inner">
          <div class="backbar">
            ${backLink()}
            <nav class="crumbs" aria-label="Breadcrumb"><a href="#/activities/${area.id}">${esc(area.name)}</a> / <span aria-current="page">${esc(a.title)}</span></nav>
          </div>
          <div class="page-top__head">
            <span class="icon-badge">${icon(area.icon)}</span>
            <div>
              <span class="eyebrow">${esc(area.name)}</span>
              <h1 tabindex="-1">${esc(a.title)}</h1>
            </div>
          </div>
          <p class="page-top__lede">${esc(a.summary)}</p>
          <div class="page-top__tags">
            ${a.source === "original" ? `<span class="label-original">${icon("flag")}Original STEM 207 lesson</span>` : a.source === "coliseum" ? `<span class="label-original label-coliseum">${icon("flag")}STEM Coliseum workshop${a.workshop ? ` ${a.workshop.number}` : ""}</span>` : ""}${maineTag(a)}${isStudent && SE.store.assignmentFor(user.classId, a.id) ? `<span class="assigned-tag">${icon("clipboard")}Assigned by your teacher${SE.store.assignmentFor(user.classId, a.id).dueDate ? ` · ${esc(SE.dueText(SE.store.assignmentFor(user.classId, a.id).dueDate))}` : ""}</span>` : ""}
            ${isStudent ? (lastCompletion
              ? `<span class="chip chip--done-dark">${icon("check")}${esc(SE.game.statusFor(prof, a).label === "Legacy" ? `Completed ${SE.dateShort(lastCompletion.event.at)}` : SE.game.statusFor(prof, a).label)}</span>`
              : `<span class="chip chip--xp-dark">Worth ${SE.game.baseXp(a)} XP</span>`) : ""}
          </div>
        </div>
      </section>

      <div class="wrap activity-layout">
        <div class="activity-main">
          <section class="block block--mission" aria-labelledby="s-mission">
            <div class="block__head-row"><h2 id="s-mission">${icon("target")}Your activity</h2><div class="read-tools">${simpleToggle}${SE.speech.button("mission")}</div></div>
            <p id="mission-text">${esc(missionText)}</p>
            ${a.board ? `<div class="board"><p class="board__title">${esc(a.board.title)}</p><ol class="${a.board.code ? "board--code" : ""}">${a.board.lines.map((x) => `<li>${a.board.code ? `<code>${esc(x)}</code>` : esc(x)}</li>`).join("")}</ol>${a.board.note ? `<p class="board__note">${esc(a.board.note)}</p>` : ""}</div>` : ""}
          </section>
          ${a.safety ? `
          <section class="block block--safety" aria-labelledby="s-safety">
            <h2 id="s-safety">${icon("alert")}Stay safe in VR</h2>
            <ul class="bullets">${a.safety.student.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul>
          </section>` : ""}
          ${a.bridge && SE.activityById[a.bridge.from] ? `<p class="bridge">${icon("arrowRight")}<span><strong>You've seen this idea before.</strong> ${esc(a.bridge.text)} <a href="#/activity/${a.bridge.from}">${esc(SE.activityById[a.bridge.from].title)}</a></span></p>` : ""}
          ${fold(isStudent, openFolds, "s-learn", "bulb", "What you’ll learn", `<ul class="bullets objectives">${a.learn.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul>`)}
          ${a.why ? fold(isStudent, openFolds, "s-why", "star", "Why it matters", `
            <p>${esc(a.why)}</p>
            ${a.realWorld ? `<p class="why-real"><strong>In the real world:</strong> ${esc(a.realWorld)}</p>` : ""}
            ${a.vocab ? `<h3>Key words</h3><dl class="vocab">${a.vocab.map((v) => `<div><dt>${esc(v.term)}</dt><dd>${esc(v.def)}</dd></div>`).join("")}</dl>` : ""}`, "block--why") : ""}
          ${a.career ? `
          <section class="block career" aria-labelledby="s-career">
            <h2 id="s-career">${icon("compass")}Who does this in Maine</h2>
            <p class="career__role"><strong>${esc(a.career.role)}</strong><span>${esc(a.career.industry)}</span></p>
            <p>${esc(a.career.what)}</p>
          </section>` : ""}
          ${fold(isStudent, openFolds, "s-before", "box", "Before you begin", `
            <div class="prep">
              <div><h3>Materials</h3><ul class="bullets">${a.before.materials.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul></div>
              ${isStudent ? "" : `<div><h3>Setup</h3><ul class="bullets">${a.before.setup.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul></div>`}
              <div class="prep__full"><h3>${isStudent ? "Good to know first" : "Prerequisites"}</h3><p>${esc(a.before.prerequisites)}</p></div>
            </div>`)}
          ${a.vr ? `
          <section class="block" aria-labelledby="s-vr">
            <h2 id="s-vr">${icon("headset")}VR setup for teachers</h2>
            <ul class="bullets">${a.vr.setup.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul>
            <h3>Taking part without a headset</h3><p>${esc(a.vr.nonHeadset)}</p>
            ${a.safety && !isStudent ? `
            <h3>Safety protocols (before every session)</h3>
            <ul class="bullets">${a.safety.teacher.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul>
            <h3>If a student feels sick</h3>
            <ol class="steps">${a.safety.sick.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ol>` : ""}
          </section>` : ""}
          ${a.schedule && !isStudent ? `
          <section class="block" aria-labelledby="s-plan">
            <h2 id="s-plan">${icon("clock")}Session plan (${esc(SE.timeText(a))})</h2>
            <p class="block__hint">All times are approximate. Adjust for pace and comfort, but never rush the safety briefing or the first headset session.</p>
            <div class="table-wrap"><table class="plan-table">
              <caption class="visually-hidden">Session plan, in order</caption>
              <thead><tr><th scope="col">Time</th><th scope="col">Activity</th><th scope="col">What happens</th></tr></thead>
              <tbody>${a.schedule.map((r) => `<tr><td class="plan-table__time">${esc(r.time)}</td><th scope="row">${esc(r.title)}</th><td>${esc(r.detail)}</td></tr>`).join("")}</tbody>
            </table></div>
          </section>` : ""}
          ${a.primm ? `
          <section class="block primm" aria-labelledby="s-primm">
            <h2 id="s-primm">${icon("bulb")}Think like a coder</h2>
            <ol class="primm__list">
              <li><strong>Predict</strong><span>${esc(a.primm.predict)}</span></li>
              <li><strong>Run</strong><span>Now try it, and compare what happens with your prediction.</span></li>
              <li><strong>Investigate</strong><span>${a.primm.investigate.map(esc).join(" ")}</span></li>
              <li><strong>Modify</strong><span>${esc(a.primm.modify)}</span></li>
              <li><strong>Make</strong><span>${esc(a.primm.make)}</span></li>
            </ol>
          </section>` : ""}
          <section class="block" aria-labelledby="s-steps">
            <div class="block__head-row"><h2 id="s-steps">${icon("list")}Your steps</h2><div class="read-tools">${SE.speech.button("steps")}</div></div>
            ${isStudent ? `<p class="block__hint">Check off each step as you finish it.</p>` : ""}
            ${a.starter ? `<div class="starter">${icon("box")}<span><strong>Starter project:</strong> ${esc(a.starter.how)}</span><a class="btn btn--primary btn--small" href="${esc(a.starter.file)}" download>${icon("arrowRight")}${esc(a.starter.label)}</a></div>` : ""}
            ${stepsHtml}
            ${a.figure ? figureMarkup(a.figure) : ""}
            ${a.stopAt ? `<p class="stop-at">${icon("flag")}<span><strong>You're done when:</strong> ${esc(a.stopAt)}</span></p>` : ""}
          </section>
          ${a.stuck ? `
          <section class="block block--stuck" aria-labelledby="s-stuck">
            <h2 id="s-stuck">${icon("question")}Stuck? Try these</h2>
            <ol class="stuck-list">${a.stuck.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
            <p class="muted">Still stuck? Ask a partner, then ask your teacher.</p>
          </section>` : ""}
          ${a.check && !isStudent ? `
          <section class="block block--check" aria-labelledby="s-check">
            <h2 id="s-check">${icon("target")}Show what you know</h2>
            <p>${esc(a.check)}</p>
            ${`<p class="muted">Students can show this out loud, by demonstrating it, or in writing. A quick listen while you walk the room is enough.</p>`}
          </section>` : ""}
          ${a.next && SE.activityById[a.next] ? `<p class="next-up">${icon("arrowRight")}<span><strong>Next up:</strong> <a href="#/activity/${a.next}">${esc(SE.activityById[a.next].title)}</a></span></p>` : ""}
          ${launchPanel(a, "s-launch", user)}
          ${deeperSection(a, user)}
          ${isStudent ? SE.views.debrief(user, a, prof) : `
          <section class="block block--reflect" aria-labelledby="s-reflect">
            <h2 id="s-reflect">${icon("question")}Think about it</h2><p>${esc(a.reflect)}</p>
          </section>`}
          ${!user || user.role !== "educator" ? "" : `
          <details class="block teacher-notes" open>
            <summary><h2>${icon("clipboard")}Teacher notes</h2><span class="toggle-hint" aria-hidden="true"></span></summary>
            <div class="teacher-notes__body">
              <ul class="bullets">${a.teacherNotes.map((x) => `<li><span>${esc(x)}</span></li>`).join("")}</ul>
            </div>
          </details>`}
          ${isStudent ? `
          <nav class="act-bar" aria-label="Jump to">
            ${launchable ? `<a class="btn btn--ghost btn--small" href="#s-launch" data-jump="s-launch">${icon("rocket")}${a.launch.status === "lab" ? "Open the lab" : "Launch"}</a>`
              : `<a class="btn btn--ghost btn--small" href="#s-steps" data-jump="s-steps">${icon("list")}Steps</a>`}
            ${st.state === "submitted" || st.state === "confirmed" ? `<span class="act-bar__state">${icon("check")}${esc(st.label)}</span>` : ""}
            <a class="btn btn--primary btn--small" href="#s-debrief" data-jump="s-debrief">${icon("flag")}${st.state === "tryagain" ? "Try it again" : st.state === "submitted" || st.state === "confirmed" ? "My answer" : "Show what you know"}</a>
          </nav>` : ""}
        </div>

        <aside class="aside" aria-label="Activity at a glance">
          ${quickSteps}
          <div class="block launch-mini">
            <h2>At a glance</h2>
            ${factsList(a)}
            ${quickLaunch(a)}
          </div>
          ${user && user.role === "educator" ? SE.views.activityClassBox(user, a) + SE.nextClassBox(a) : ""}
          <div class="block"><h2>Before you launch</h2>${requirementsList(a, isStudent)}</div>
        </aside>
      </div>

      ${related.length && !isStudent ? `
      <section class="wrap section" aria-labelledby="related-title">
        <div class="section__head">
          <div><span class="eyebrow">More in ${esc(area.short)}</span><h2 id="related-title">More activities like this</h2></div>
          <a class="btn btn--ghost btn--small" href="#/">${icon("arrowLeft")}Back to ${SE.homeLabel() === "Home" ? "home" : SE.homeLabel()}</a>
        </div>
        <div class="cards">${related.map((r) => activityCard(r, prof)).join("")}</div>
      </section>` : ""}`;

    if (isStudent) shortenForStudent(user, a);
    const st2 = document.getElementById("simple-toggle");
    if (st2) st2.addEventListener("click", () => {
      try { localStorage.setItem("stem207.simple", simple ? "0" : "1"); } catch (e) { /* private mode: this page only */ }
      const y = window.scrollY; SE.route(true); window.scrollTo(0, y);
      const t = document.getElementById("simple-toggle"); if (t) t.focus();
    });
    app().querySelectorAll("[data-read]").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.read === "mission") SE.speech.read(b, [{ text: missionText, el: document.getElementById("mission-text") }]);
      else SE.speech.read(b, [...app().querySelectorAll(".block:has(#s-steps) ol.steps > li")].map((li, i) => ({ text: `Step ${i + 1}. ${stepText(i)}`, el: li })));
    }));

    // Student tracking
    if (isStudent) {
      markSeen(a.id);
      SE.logOpen(user, a.id);
      const updateProgress = () => {
        const n = app().querySelectorAll("[data-step]:checked").length;
        document.getElementById("steps-progress").textContent = `${n} of ${a.steps.length} steps done${n === a.steps.length ? ". Nice work! Finish your debrief below." : ""}`;
      };
      app().querySelectorAll("[data-step]").forEach((cb) => {
        cb.addEventListener("change", () => {
          SE.store.log("step_checked", { activityId: a.id, step: Number(cb.dataset.step), checked: cb.checked });
          const q = app().querySelector(`[data-qstep="${cb.dataset.step}"]`);
          if (q) q.checked = cb.checked;
          updateProgress();
        });
      });
      app().querySelectorAll("[data-qstep]").forEach((q) => q.addEventListener("change", () => {
        const cb = app().querySelector(`[data-step="${q.dataset.qstep}"]`);
        if (cb && cb.checked !== q.checked) { cb.checked = q.checked; cb.dispatchEvent(new Event("change")); }
      }));
      updateProgress();
      SE.views.bindDebrief(user, a);
    }
    app().querySelectorAll("[data-launch]").forEach((l) => l.addEventListener("click", () => {
      if (isStudent) SE.store.log("launched", { activityId: a.id });
    }));
  };

  /* "How checks work": the same check for every activity. Who does what, where, and what it earns.
     kind "teacher" (Checks page, open) or "student" (each activity page, folded). */
  SE.checksGuide = function (kind) {
    const xp = STEM.progression.xp.mission;
    const step = (who, what, where) => `<li class="cg-step cg-step--${who === "Teacher" || (who === "You" && kind === "teacher") ? "teach" : "student"}"><span class="cg-who">${esc(who)}</span><span class="cg-what">${what}</span>${where ? `<span class="cg-where">${icon("map")}${where}</span>` : ""}</li>`;
    if (kind === "student") return `
      <details class="block cg cg--student" id="checks-guide">
        <summary><span>${icon("question")}How checks work</span></summary>
        <ol class="cg-flow">
          ${step("You", "Do the activity, then send your reflection: write it, or choose <strong>Show or tell my teacher</strong>.", "This page")}
          ${step("Teacher", "Reads it or listens, then chooses <strong>Pass</strong> or <strong>Try again</strong>.", "In class")}
          ${step("You", `Pass: you earn the XP (about ${xp}). Try again: read your teacher's note, fix it, and send it again.`, "Home · this page")}
        </ol>
      </details>`;
    // Open the first time a teacher sees it, folded after that (so the queue comes first on a Chromebook).
    let first = true;
    try { first = !localStorage.getItem("stem207.seen.checks-guide"); localStorage.setItem("stem207.seen.checks-guide", "1"); } catch (e) { /* private mode: open */ }
    return `
      <details class="block cg" id="checks-guide" ${first ? "open" : ""}>
        <summary><span>${icon("question")}How checks work</span><span class="muted cg-sub">One check for every activity. Students send, you decide.</span></summary>
        <ol class="cg-flow">
          ${step("Student", "Does the activity, then sends a reflection: a written answer, or “Show or tell my teacher.”", "Activity page")}
          ${step("You", "See it here under <strong>Checks</strong>. The count is in the top menu.", "Checks")}
          ${step("You", "Choose <strong>Pass</strong> (and how you checked: they said it, showed it, or their work) or <strong>Try again</strong> with a short note.", "Checks · student page")}
          ${step("Student", `Pass: the activity shows as Passed and they earn its XP (about ${xp}). Try again: it comes back on their Home with your note until they send it again.`, "Home · activity page")}
        </ol>
        <p class="cg-key">${icon("check")}<span><strong>Only your Pass earns XP.</strong> Sending, labs, and practice don't, so every point a student has is one you checked.</span></p>
      </details>`;
  };


  SE.views.notFound = function () {
    app().innerHTML = `
      <section class="wrap section">
        <div class="empty">
          ${icon("mountain")}
          <h1 tabindex="-1" class="empty__title">We couldn’t find that page</h1>
          <p>The page may have moved, or the link may be mistyped.</p>
          <a class="btn btn--primary" href="#/">${icon("arrowLeft")}Back to ${SE.homeLabel() === "Home" ? "home" : SE.homeLabel()}</a>
        </div>
      </section>`;
  };

  /* A page that exists but isn't open to this person yet (for example Harbor Circuits before a teacher assigns it).
     Says why and where to go instead of "not found". */
  SE.views.notOpen = function ({ title, text, href = "#/", label = `Back to ${SE.homeLabel() === "Home" ? "home" : SE.homeLabel()}`, ic = "lock" }) {
    app().innerHTML = `
      <section class="wrap section">
        <div class="empty">
          ${icon(ic)}
          <h1 tabindex="-1" class="empty__title">${esc(title)}</h1>
          <p>${esc(text)}</p>
          <a class="btn btn--primary" href="${href}">${icon("arrowLeft")}${esc(label)}</a>
        </div>
      </section>`;
  };
})();

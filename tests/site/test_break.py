# Tries to break the site: bad addresses, damaged saved data, hostile text and odd values in every record, blocked storage,
# double clicks, and random tapping. Nothing here may throw an error, run injected code, or leave a blank page.
#   python3 tests/site/test_break.py [local_url] [part]     part: routes, storage, hostile, double, monkey (default: all)
import asyncio, json, random, sys
from playwright.async_api import async_playwright
L = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8767/"
PART = sys.argv[2] if len(sys.argv) > 2 else "all"
R = []
def ok(n, c, x=""): R.append(bool(c)); print(("PASS " if c else "FAIL ") + n, "" if c else x, flush=True)
KEY, SKEY = "stem-explorers:v2", "stem-explorers:session"
BLANK = "(document.getElementById('app') || { textContent: '' }).textContent.trim().length < 15"

async def page(b, who=None, init=None):
    ctx = await b.new_context(viewport={"width": 1366, "height": 650})
    await ctx.route(lambda u: not u.startswith(L), lambda r: r.abort())   # no outside sites
    if init: await ctx.add_init_script(init)
    pg = await ctx.new_page(); pg.errs = []
    pg.on("pageerror", lambda e: pg.errs.append(str(e)[:200]))
    pg.on("console", lambda m: pg.errs.append("page error: " + m.text[:200]) if m.type == "error" and "STEM 207: this page" in m.text else None)
    pg.on("dialog", lambda d: asyncio.ensure_future(d.dismiss()))
    await pg.goto(L); await pg.wait_for_timeout(400)
    if who: await sign_in(pg, who)
    return pg
async def sign_in(pg, who):
    await pg.evaluate("""([k, who]) => { const db = JSON.parse(localStorage.getItem('stem-explorers:v2'));
        const id = who === 'student' ? db.students.find((s) => s.displayName === 'Ava R.').id : db.educators[0].id;
        localStorage.setItem(k, JSON.stringify({ role: who, id })); }""", [SKEY, who])
    await pg.reload(); await pg.wait_for_timeout(400)
async def visit(pg, hashes, bad, tag, wait=60):
    for h in hashes:
        n = len(pg.errs)
        await pg.evaluate("(h) => { location.hash = h; }", h); await pg.wait_for_timeout(wait); await pg.wait_for_load_state()
        if len(pg.errs) > n: bad.append((tag, h, pg.errs[n]))
        elif await pg.evaluate(BLANK): bad.append((tag, h, "blank page"))
        if await pg.evaluate("window.__x || 0"): bad.append((tag, h, "INJECTED CODE RAN")); await pg.evaluate("window.__x = 0")

async def all_routes(pg):
    return await pg.evaluate("""() => { const db = JSON.parse(localStorage.getItem('stem-explorers:v2')) || {}, ids = (k) => (db[k] || []).map((x) => x && x.id).filter(Boolean);
      const acts = Object.keys(SE.activityById), out = ['#/', '#/plans', '#/activities', '#/me', '#/base', '#/privacy', '#/classes', '#/moxie', '#/moxie/teach', '#/teach', '#/teach/plans', '#/teach/classes', '#/teach/checks'];
      STEM.areas.forEach((a) => out.push('#/activities/' + a.id)); acts.forEach((a) => out.push('#/activity/' + a));
      ids('classes').forEach((c) => out.push('#/teach/classes/' + c)); ids('students').forEach((s) => out.push('#/teach/student/' + s));
      ids('pathwayAssignments').forEach((p) => out.push('#/plans/' + p)); ids('pathways').forEach((p) => out.push('#/teach/plans/' + p));
      (STEM.templates || STEM.planTemplates || []).forEach((t) => out.push('#/teach/plans/' + t.id)); return out; }""")

async def routes(b):
    bad = []; seg = ["constructor", "__proto__", "toString", "hasOwnProperty", "%", "%E0%A4%A", "<img src=x onerror=__x=1>", "'\"`", "-1", "99999", "NaN", "a" * 4000, "../..", "null", "\u202e\U0001F600"]
    base = ["#/", "#/signin/", "#/activities/", "#/activity/", "#/lab/", "#/lab/captain-code/", "#/plans/", "#/teach/", "#/teach/classes/", "#/teach/student/", "#/teach/plans/", "#/teach/plans/tpl-coliseum-robotics/", "#/teach/checks/", "#/moxie/", "#/me/", "#/base/", "#/area/", "#/teach/pathways/"]
    hs = [x + s for x in base for s in seg] + ["#", "##", "#//", "#/#x", "#access_token=x", "#/activity/lab-captain-code#nope", "#s-steps", "#/lab/captain-code/1#s-x"]
    for who in (None, "student", "educator"):
        pg = await page(b, who); await visit(pg, hs, bad, who or "signed out", 25); await pg.context.close()
    ok(f"{len(hs) * 3} bad addresses: no errors or blank pages", not bad, json.dumps(bad[:12], indent=1))
    bad = []
    for who in ("student", "educator"):
        pg = await page(b, who); hs = await all_routes(pg); labs = await pg.evaluate("SE.labs.all ? SE.labs.all().flatMap((l) => l.levels.map((_, i) => '#/lab/' + l.id + '/' + (i + 1))) : []")
        await visit(pg, hs + labs, bad, who, 40); await pg.context.close()
    ok(f"every real page and lab level opens ({len(hs) + len(labs)} each for a student and a teacher)", not bad and labs, json.dumps(bad[:12], indent=1))

async def storage(b):
    bad = []; pg = await page(b, "student"); good = await pg.evaluate(f"localStorage.getItem('{KEY}')"); sess = await pg.evaluate(f"localStorage.getItem('{SKEY}')"); g = json.loads(good)
    cases = {"empty text": "", "not JSON": "{oops", "null": "null", "number": "7", "text": '"hi"', "list": "[]", "empty object": "{}", "only a version": '{"version":7}', "old version": '{"version":3,"classes":[1]}', "newer version": '{"version":99}'}
    for k in g:
        if isinstance(g[k], list):
            for name, v in (("missing", None), ("not a list", "x"), ("null inside", [None] + g[k]), ("empty record", g[k] + [{}]), ("empty", [])):
                d = {**g}; 
                if v is None: d.pop(k)
                else: d[k] = v
                cases[f"{k}: {name}"] = json.dumps(d)
    for name, v in cases.items():
        for who in ("student", "educator"):
            await pg.evaluate("([a, b, c, d]) => { localStorage.clear(); localStorage.setItem(a, b); localStorage.setItem(c, d); }", [KEY, v, SKEY, sess if who == "student" else json.dumps({"role": "educator", "id": g["educators"][0]["id"]})])
            n = len(pg.errs); await pg.goto(L + "#/"); await pg.reload(); await pg.wait_for_timeout(200)
            await visit(pg, ["#/", "#/teach", "#/teach/classes"] if who == "educator" else ["#/", "#/me"], bad, f"{name} ({who})", 60)
            if len(pg.errs) > n: bad.append((name, who, pg.errs[n]))
    for v in ["", "{", "null", "[]", "7", '"x"', '{"role":"student"}', '{"role":"educator","id":{}}', '{"role":"admin","id":"x"}', '{"role":"student","id":"gone"}']:
        await pg.evaluate("([a, b, c, d]) => { localStorage.clear(); localStorage.setItem(a, b); localStorage.setItem(c, d); }", [KEY, good, SKEY, v])
        n = len(pg.errs); await pg.goto(L + "#/"); await pg.reload(); await pg.wait_for_timeout(200)
        if len(pg.errs) > n or await pg.evaluate(BLANK): bad.append(("session " + v, pg.errs[n:n + 1]))
    await pg.context.close()
    ok(f"{len(cases) * 2 + 10} kinds of damaged saved data: the site still opens", not bad, json.dumps(bad[:14], indent=1))
    # Saved lab work: fill every key the labs use with junk, then open the labs again
    bad = []; pg = await page(b, "student"); labs = await pg.evaluate("SE.labs.all().map((l) => l.id)")
    await visit(pg, [f"#/lab/{l}/{i}" for l in labs for i in (1, 2, 3)], bad, "first visit", 60)
    keys = await pg.evaluate(f"Object.keys(localStorage).filter((k) => k !== '{KEY}' && k !== '{SKEY}')")
    ids = await pg.evaluate("Object.values(SE.store.currentUser()).filter((x) => typeof x === 'string')")
    for junk in ("{", "null", "[]", "{}", "7", '"x"', '{"v":null,"steps":7,"html":[],"levels":"x"}', '[null]'):
        await pg.evaluate("([ks, j]) => ks.forEach((k) => localStorage.setItem(k, j))", [keys, junk]); n = len(pg.errs)
        await pg.goto(L + "#/"); await pg.reload(); await pg.wait_for_timeout(200)
        await visit(pg, [f"#/lab/{l}/{i}" for l in labs for i in (1, 2)] + ["#/", "#/base", "#/me"], bad, "junk " + junk, 60)
    await pg.context.close(); ok(f"damaged saved lab work ({len(keys)} places): labs still open", not bad, json.dumps(bad[:14], indent=1))
    # Storage blocked or full
    for name, js in (("blocked", "Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); Object.defineProperty(window, 'sessionStorage', { get() { throw new DOMException('no', 'SecurityError'); } });"),
                     ("full", "Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };")):
        bad = []; pg = await page(b, None, js); await pg.goto(L + "#/signin/student"); await pg.wait_for_timeout(300)
        await pg.fill("#class-code", "MOOSE7"); await pg.click("#code-form button[type=submit]"); await pg.wait_for_timeout(300); await pg.click(".name-btn:has-text('Ava R.')"); await pg.wait_for_timeout(200)
        for p in ("pine", "lighthouse", "moon"): await pg.click(f"[data-pic={p}]")
        await pg.wait_for_timeout(500); await visit(pg, ["#/", "#/me", "#/base", "#/activity/paper-bridge"] + [f"#/lab/{l}/1" for l in labs], bad, name, 100)
        ok(f"browser storage {name}: a student can still sign in and work", not bad and not pg.errs, json.dumps(bad[:10] or pg.errs[:4], indent=1)); await pg.context.close()

XSS = "<img src=x onerror=\"window.__x=1\">\"'><svg onload=\"window.__x=1\">"
async def hostile(b):
    # As if a student's device sent made-up records: every text becomes code, then every value becomes the wrong kind.
    MUT = """([mode, X]) => { const db = JSON.parse(localStorage.getItem('stem-explorers:v2')); const odd = [null, -9e15, 1e300, {}, [], '', true, { a: 1 }, 'x'.repeat(3000)]; let i = 0;
      const KEEP = new Set(['id', 'studentId', 'classId', 'activityId', 'labId', 'type', 'code', 'email', 'salt', 'hash', 'educatorId', 'pathwayId', 'status', 'gallery', 'gradeBand', 'by', 'picCode', 'studentIds', 'kind', 'websiteId', 'toTeam']);
      const walk = (v, k) => { if (KEEP.has(k)) return mode === 'loose' && (k === 'activityId' || k === 'labId') ? (i++ % 2 ? X : 'constructor') : v;
        if (Array.isArray(v)) return v.map((x) => walk(x, k)); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([a, b]) => [a, walk(b, a)]));
        if (mode === 'odd') return odd[i++ % odd.length]; return typeof v === 'string' ? X : v; };
      const all = [...new Set(db.events.map((e) => e.type).concat(window.__types || []))];
      db.events = db.events.map((e) => ({ ...e, data: walk(e.data || {}, 'data') }));
      if (mode === 'odd') db.events.forEach((e, n) => { if (n % 7 === 0) e.data = {}; if (n % 11 === 0) e.at = [-9e15, 0, 9e15, null][n % 4]; });
      if (mode !== 'odd') { ['websites', 'messages'].forEach((k) => { db[k] = (db[k] || []).map((x) => walk(x, k)); }); db.assignments.forEach((a) => { a.note = X; }); db.students.forEach((s, n) => { if (s.displayName !== 'Ava R.') s.displayName = (X + n); }); db.classes.forEach((c) => { c.name = X; }); db.educators.forEach((e) => { e.name = X; }); }
      else db.websites = (db.websites || []).map((w) => ({ ...w, reflect: walk(w.reflect || {}, 'r') }));
      localStorage.setItem('stem-explorers:v2', JSON.stringify(db)); return all; }"""
    # Make one event of every kind the app writes, for a few activities and labs, so each kind of row is drawn.
    types = await kinds()
    MANY = """(types) => { const db = JSON.parse(localStorage.getItem('stem-explorers:v2')), st = db.students, acts = Object.keys(SE.activityById), labs = SE.labs.all().map((l) => l.id); let n = 0;
      types.forEach((type) => st.slice(0, 3).forEach((s, i) => { const L = 'x'; db.events.push({ id: 'z' + n++, studentId: s.id, classId: s.classId, type, at: Date.now() - n * 1000, isDemo: true,
        data: { activityId: acts[n % acts.length], labId: labs[n % labs.length], level: n % 3, step: 1, stepId: L, evidence: L, reflection: L, confidence: 'got-it', note: L, text: L, name: L, title: L, body: L, value: L, answer: L, answers: { a: L, b: [L] }, items: [L], tests: [{ name: L, result: L }], teamId: L, toTeam: L, from: L, to: L, module: 1, week: 1, kind: L, status: L, link: L, url: L, choice: L, rating: L, scores: { a: 1 }, id: L, custom: { a: L }, pathwayId: L, assignmentId: L, message: L, day: 1, session: 1, code: L, part: L, parts: [L], photo: L, image: L } }); }));
      localStorage.setItem('stem-explorers:v2', JSON.stringify(db)); }"""
    for mode, label in (("text", "code hidden in every text"), ("odd", "wrong kinds of values and impossible dates"), ("loose", "made-up activity and lab names")):
        bad = []
        for who in ("educator", "student"):
            pg = await page(b, who); await pg.evaluate(MANY, types); await pg.evaluate(MUT, [mode, XSS]); await pg.reload(); await pg.wait_for_timeout(500)
            if pg.errs: bad.append((who, "start", pg.errs[0]))
            hs = await all_routes(pg); await visit(pg, hs, bad, who, 60)
            if who == "educator":
                r = await pg.evaluate("(() => { try { return JSON.stringify(SE.report ? 1 : 0); } catch (e) { return 'ERR ' + e; } })()"); 
                if "ERR" in r: bad.append((who, "report", r))
            await pg.context.close()
        ok(f"{label}: pages open and no injected code runs", not bad, json.dumps(bad[:16], indent=1))

async def kinds():
    import re, glob
    t = set()
    for f in glob.glob("assets/js/**/*.js", recursive=True):
        s = open(f, encoding="utf-8").read(); t |= set(re.findall(r"""\.(?:log|teacherLog)\((?:[\w.]+, )?["'](\w+)["']""", s)); t |= set(re.findall(r"""case ["'](\w+_\w+)["']""", s)); t |= set(re.findall(r"""type === ["'](\w+)["']""", s))
    return sorted(t)

async def double(b):
    pg = await page(b, "educator"); await pg.goto(L + "#/teach/classes"); await pg.wait_for_timeout(300)
    n = await pg.evaluate("SE.store.classesFor(SE.store.currentUser().id).length")
    await pg.click("[data-start-workshop]"); await pg.fill("#ws-name", "Twice"); await pg.evaluate("(() => { const b = document.querySelector('#ws-form [type=submit]'); b.click(); b.click(); b.click(); })()"); await pg.wait_for_timeout(500)
    ok("Start workshop pressed 3 times fast makes 1 class", await pg.evaluate("SE.store.classesFor(SE.store.currentUser().id).length") == n + 1)
    ok("...and no errors", not pg.errs, pg.errs[:3]); await pg.context.close()
    pg = await page(b); await pg.goto(L + "#/signup"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("""async () => { const a = { name: 'A B', email: 'twice@x.example', password: 'longenough1', className: 'C' }; const x = await Promise.all([SE.store.createEducator(a), SE.store.createEducator(a)]); return x.filter((y) => y.ok).length; }""")
    ok("signing up twice at once makes 1 account", r == 1, r); await pg.context.close()

async def monkey(b):
    # Random tapping and typing on every lab and page, with a fixed seed so a failure can be repeated.
    TAP = """([seed, n, X]) => { let s = seed; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; const here = location.hash;
      for (let i = 0; i < n; i++) { const els = [...document.querySelectorAll('#app button, #app input, #app select, #app textarea, #app summary, #app [tabindex="0"], .modal button, .modal input, .modal select, .modal textarea')].filter((e) => e.offsetParent && !e.disabled); if (!els.length) break;
        const e = els[Math.floor(rnd() * els.length)], t = e.tagName;
        if (t === 'TEXTAREA' || (t === 'INPUT' && !/checkbox|radio|button|submit|file|range|color/.test(e.type))) { const v = ['', X, '-1', '1e999', '🦞'.repeat(50), 'x'.repeat(5000), '   ', '0'][Math.floor(rnd() * 8)]; try { e.value = v; } catch (x) {} e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
        else if (t === 'SELECT') { e.selectedIndex = Math.floor(rnd() * e.options.length); e.dispatchEvent(new Event('change', { bubbles: true })); }
        else if (t === 'INPUT' && e.type === 'range') { e.value = rnd() > .5 ? e.max : e.min; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
        else if (e.type !== 'file') { e.click(); }
        const k = ['ArrowLeft', 'Enter', 'Escape', ' ', 'Tab', 'a'][Math.floor(rnd() * 6)]; e.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
        if (location.hash !== here) break; } }"""
    async def run(who, pick, tag):
        bad = []; pg = await page(b, who, "window.print = () => {}; window.open = () => null;"); hs = await pick(pg)
        for j, h in enumerate(hs):
            await pg.evaluate("(h) => { location.hash = h; }", h); await pg.wait_for_timeout(120)
            for r in range(5):
                n = len(pg.errs); await pg.evaluate(TAP, [j * 97 + r * 13 + 5, 12, XSS]); await pg.wait_for_timeout(50)
                if len(pg.errs) > n: bad.append((h, f"round {r}", pg.errs[n])); break
                if await pg.evaluate("window.__x || 0"): bad.append((h, "INJECTED CODE RAN")); await pg.evaluate("window.__x = 0"); break
                if not await pg.evaluate("(h) => location.hash === h", h): await pg.evaluate("(h) => { location.hash = h; }", h); await pg.wait_for_timeout(80)
                if await pg.evaluate("!SE.store.currentUser()"): await sign_in(pg, who)
        await pg.context.close(); ok(f"random tapping, {tag} ({len(hs)} pages)", not bad, json.dumps(bad[:16], indent=1))
    async def labs(pg): return await pg.evaluate("SE.labs.all().flatMap((l) => l.levels.map((_, i) => '#/lab/' + l.id + '/' + (i + 1)))")
    await asyncio.gather(run("student", labs, "labs"), run("student", all_routes, "student pages"), run("educator", all_routes, "teacher pages"))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for n, f in (("routes", routes), ("storage", storage), ("hostile", hostile), ("double", double), ("monkey", monkey)):
            if PART in ("all", n): await f(b)
        await b.close()
    print(f"{sum(R)}/{len(R)} passed"); sys.exit(0 if all(R) else 1)
asyncio.run(main())

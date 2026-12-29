# STEM Coliseum edition: class codes, workshop classes, the no-names report, privacy and classes pages, the short
# student page, confidence before and after, grades 9-12, pilots, and (cloud) guess limits, invites, and password reset.
#   python3 tests/site/test_coliseum.py [local_url] [cloud_url|skip]     cloud needs the mock WITHOUT AUTO_INVITE (see run.sh)
import asyncio, json, re, subprocess, sys, time, urllib.request
from playwright.async_api import async_playwright
L = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8767/"
C = sys.argv[2] if len(sys.argv) > 2 else "skip"
R = []
def ok(n, c, x=""): R.append(bool(c)); print(("PASS " if c else "FAIL ") + n, "" if c else x)
def sql(q): return subprocess.run(["psql", "-X", "-q", "-At", "-h", "/tmp", "-p", "5433", "-U", "postgres", "-d", "s207", "-c", q], capture_output=True, text=True, check=True).stdout.strip()
CODE = re.compile(r"^[A-Z]{4,7}[2-9A-HJ-NP-Z]{5}$")
async def go(pg, u, ms=450): await pg.goto(u); await pg.wait_for_timeout(ms)
async def educator(pg):
    await go(pg, L + "#/signin/educator"); await pg.click("#fill-demo"); await pg.click("#edu-form button[type=submit]"); await pg.wait_for_timeout(800)
async def student(pg, S, code, name, pics):
    await go(pg, S + "#/signin/student"); await pg.fill("#class-code", code); await pg.click("#code-form button[type=submit]"); await pg.wait_for_timeout(500)
    await pg.click(f".name-btn:has-text('{name}')"); await pg.wait_for_timeout(250)
    for x in pics: await pg.click(f"[data-pic={x}]")
    await pg.wait_for_timeout(900)

async def local(b):
    errs = []; ctx = await b.new_context(viewport={"width": 1366, "height": 650}, accept_downloads=True); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    # Public pages
    await go(pg, L + "#/privacy"); t = await pg.inner_text("#app")
    ok("privacy opens signed out, marked as a draft", "What we save about a student" in t and "Draft." in t)
    ok("privacy states both retention rules", "12 months" in t and "delete themselves" in t)
    foot = await pg.evaluate("document.querySelector('.site-footer').textContent")
    ok("footer: a program of STEM Coliseum, no LLC", "is a program of STEM Coliseum" in foot and "LLC" not in foot, foot)
    await go(pg, L + "#/classes")
    ok("classes page opens signed out", "Classes at STEM Coliseum" in await pg.inner_text("#app"))
    # Local mode has no email, so no reset link
    await go(pg, L + "#/signin/educator"); ok("local mode: no forgot-password link", await pg.locator('a[href="#/forgot"]').count() == 0)

    await educator(pg); await go(pg, L + "#/teach/classes")
    # Report a problem and the class-day guide
    ok("teachers get the report button and the guide link", await pg.locator("#report-open").is_visible() and await pg.locator(".site-footer a[href='#/teach/class-day']").is_visible())
    await pg.click("#report-open"); await pg.click("#rp-form [type=submit]"); ok("an empty report isn't sent", bool((await pg.inner_text("#rp-err")).strip()))
    await pg.fill("#rp-body", "<img src=x onerror=boom()> The Start button is stuck"); await pg.click("#rp-form [type=submit]"); await pg.wait_for_timeout(300)
    await go(pg, L + "#/teach/problems"); t = await pg.inner_text("#prob-list")
    ok("the report is listed as plain text", "<img src=x" in t and await pg.locator("#prob-list img").count() == 0)
    await pg.click("[data-prob]"); await pg.wait_for_timeout(250); ok("and can be marked fixed", "Fixed" in await pg.inner_text("#prob-list"))
    await go(pg, L + "#/teach/class-day"); await pg.evaluate("document.body.classList.add('cday-printing')"); await pg.emulate_media(media="print")
    ok("the class-day guide prints, and nothing else does", await pg.evaluate("document.getElementById('cday').offsetHeight > 300 && !document.querySelector('.site-footer').offsetHeight"))
    pdf = await pg.pdf(prefer_css_page_size=True); ok("on one page", len(re.findall(rb"/Type\s*/Page\b(?!s)", pdf)) == 1)
    await pg.emulate_media(media="screen"); await pg.evaluate("document.body.classList.remove('cday-printing')"); await go(pg, L + "#/teach/classes")
    await pg.click("[data-start-workshop]"); await pg.wait_for_timeout(200)
    await pg.click("#ws-form [type=submit]"); ok("a workshop needs a name", "name" in await pg.inner_text("#ws-err"))
    await pg.fill("#ws-name", "Intro to Coding"); await pg.fill("#ws-count", "31"); await pg.click("#ws-form [type=submit]")
    ok("no more than 30 students", "1 to 30" in await pg.inner_text("#ws-err"))
    await pg.fill("#ws-count", "6"); await pg.fill("#ws-date", await pg.evaluate("(() => { const d = new Date(Date.now() + 40 * SE.DAY); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })()")); await pg.select_option("#ws-act", "lab-captain-code"); await pg.click("#ws-form [type=submit]"); await pg.wait_for_timeout(500)
    ok("a login card for each student", await pg.locator(".modal .login-card").count() == 6)
    await pg.click(".modal__actions [data-modal-close]"); await pg.wait_for_timeout(500)
    cls = await pg.evaluate("(() => { const c = SE.store.classById(location.hash.split('/').pop()); return { id: c.id, code: c.code, days: (c.expiresAt - Date.now()) / SE.DAY, students: SE.store.studentsIn(c.id).map((s) => ({ n: s.displayName, p: s.picCode })), act: SE.store.assignmentsFor(c.id).map((a) => a.activityId) }; })()")
    ok("the class code is a word plus 5 random characters", bool(CODE.match(cls["code"])), cls["code"])
    ok("it ends 14 days after the workshop, not after setup, with the activity assigned", 53.9 < cls["days"] < 55.1 and cls["act"] == ["lab-captain-code"], cls)
    ok("students have made-up names", all(re.match(r"^[A-Z][a-z]+$", s["n"]) for s in cls["students"]))
    ok("the class page shows the end date", "deleted after" in await pg.inner_text(".workshop-banner"))
    await pg.click("[data-extend]"); await pg.wait_for_timeout(400)
    ok("Keep 7 more days moves it", await pg.evaluate(f"(SE.store.classById('{cls['id']}').expiresAt - Date.now()) / SE.DAY > 60"))
    old = cls["code"]; await pg.click("[data-new-code]"); await pg.wait_for_timeout(400)
    code = await pg.evaluate(f"SE.store.classById('{cls['id']}').code")
    ok("New class code: the old one stops working", code != old and await pg.evaluate(f"SE.store.classByCode('{old}') === undefined"))
    ok("codes almost never repeat (at most 2 in 2,000 tries, by chance)", await pg.evaluate("(() => { const e = SE.store.currentUser().id, s = new Set(), ids = []; for (let i = 0; i < 2000; i++) { const c = SE.store.newCodeFor('" + cls["id"] + "'); s.add(c); } return s.size; })()") >= 1998)
    code = await pg.evaluate(f"SE.store.classById('{cls['id']}').code")

    # Educator activity pages: next class, pilots
    n = await pg.evaluate("SE.nextClasses().length")
    await go(pg, L + "#/activity/lab-captain-code"); ok("educators see the next class while one is coming up", (await pg.locator(".next-class").count() == 1) == (n > 0 and await pg.evaluate("SE.nextClasses().some((c) => c.activities.includes('lab-captain-code'))")))
    await go(pg, L + "#/activities/engineering"); ok("added activities are off the category page, behind one link", await pg.locator(".coliseum-link").count() == 1 and await pg.locator(".cards a[href^='#/activity/col-']").count() == 0)
    await go(pg, L + "#/activities/coliseum"); n_added = await pg.evaluate("STEM.coliseumActivities.length")
    ok("the STEM Coliseum page lists every added activity once, by course, with a source", await pg.locator(".cl-acts a").count() == n_added and await pg.get_by_text("Source:", exact=True).count() == await pg.evaluate("STEM.coliseumCourses.length"), n_added)
    ok("outside lesson sites are links, each with a rule for using it", await pg.locator(".cl-out li").count() == 5 and await pg.evaluate("STEM.outsideLessons.every((o) => o.rule && o.links.every(([, u]) => u.startsWith('https://')))"))
    ok("every added activity names its source, and no original does", await pg.evaluate("STEM.coliseumActivities.every((a) => SE.sourceNote(a).includes('Where this came from')) && STEM.activities.every((a) => !SE.sourceNote(a))"))
    ok("every added plan is in its own group and can be assigned", await pg.evaluate("(() => { const t = STEM.pathwayTemplates.filter((t) => t.group === 'coliseum'); return t.length === STEM.coliseumCourses.length && t.every((x) => SE.plans.stepsOf(x).every((s) => SE.store.assignable(SE.activityById[s.activityId]))); })()"))
    await go(pg, L + "#/activity/col-combat-weight"); t = await pg.inner_text("#app"); ok("a pilot opens with its parts table", "Chassis: 130 g" in t and "Teacher notes" in t)
    await go(pg, L + "#/teach/plans/tpl-coliseum-robotics"); ok("the STEM Coliseum Robotics plan can be used", "STEM Coliseum Robotics" in await pg.inner_text("#app"))
    ok("every step of that plan can be assigned", await pg.evaluate("SE.plans.stepsOf(SE.plans.template('tpl-coliseum-robotics')).every((s) => SE.store.assignable(SE.activityById[s.activityId]))"))

    # Student: short page, confidence, no sign-up links
    await pg.evaluate("SE.store.signOut()"); st = cls["students"][0]
    await go(pg, L + "#/activities/coliseum"); ok("the STEM Coliseum page is for teachers", await pg.locator(".cl-acts").count() == 0)
    await student(pg, L, code.lower()[:4] + " " + code[4:], st["n"], st["p"])
    ok("a code typed in lowercase with a space still works", await pg.evaluate("(SE.store.currentUser() || {}).role") == "student", pg.url)
    await go(pg, L + "#/activity/lab-captain-code", 700)
    h = await pg.evaluate("document.documentElement.scrollHeight"); ok("the student page is about half its old length (6,797 px)", h < 3600, h)
    order = await pg.evaluate("['s-mission','s-launch','s-steps','s-debrief','more-about'].map((i) => document.getElementById(i).getBoundingClientRect().top)")
    ok("order: activity, launch, steps, answer, then everything else", order == sorted(order), order)
    ok("background is folded at the end, and still there", not await pg.evaluate("document.getElementById('more-about').open") and await pg.locator("#more-about #s-learn").count() == 1)
    ok("students see no class sign-up link", await pg.locator(".next-class").count() == 0 and not await pg.is_visible(".grownup-link"))
    await pg.click('[data-conf="figuring"]'); await pg.wait_for_timeout(150)
    ok("confidence before is saved once", await pg.evaluate("SE.store.eventsFor(SE.store.currentUser().id).filter((e) => e.type === 'confidence_check' && e.data.level === 'figuring').length") == 1)
    ok("no answer is chosen for them at the end", await pg.locator("input[name=d-conf]:checked").count() == 0)
    await pg.fill("#d-reflect", "I planned first."); await pg.check('input[name=d-conf][value=teach]', force=True); await pg.click("#debrief-form [type=submit]"); await pg.wait_for_timeout(500)
    await go(pg, L + "#/activities"); await go(pg, L + "#/activity/lab-captain-code"); ok("it doesn't ask again", await pg.locator(".conf-before").count() == 0)
    await go(pg, L + "#/classes"); t = await pg.inner_text("#app"); ok("a student on #/classes is told to ask a grown-up", "Ask a grown-up" in t and await pg.locator("#app a[href*=odoo]").count() == 0)
    await go(pg, L + "#/activity/col-gear-ratio"); ok("a student can't open an unassigned pilot", "couldn’t find" in await pg.inner_text("#app"))

    # Report: right numbers, no names, small groups hidden, formulas defused
    await pg.evaluate("SE.store.signOut()"); await educator(pg)
    rows = await pg.evaluate(f"SE.report.rows([SE.store.classById('{cls['id']}')])")
    ok("report: 6 enrolled, 1 took part, 1 sent", rows[1][3] == 6 and rows[1][4] == 1 and rows[1][7] == 1, rows)
    ok("report: under 5 students, confidence isn't shown", rows[1][10] == "fewer than 5" and rows[1][11] == "too few to show", rows[1])
    fake = await pg.evaluate("""(() => { const S = SE.store, keep = [S.studentsIn, S.eventsForClass]; const c = { id: 'x', name: '=HYPERLINK("bad")', code: 'SECRETCODE' };
      const lv = ['figuring', 'got-it', 'teach'], after = ['got-it', 'got-it', 'teach', 'teach', 'teach'], before = [0, 1, 0, 1, 2];
      S.studentsIn = () => before.map((_, i) => ({ id: 's' + i, displayName: 'Zebulon' + i }));
      S.eventsForClass = () => before.flatMap((b, i) => [{ type: 'confidence_check', studentId: 's' + i, at: 1, data: { activityId: 'paper-bridge', level: lv[b] } }, { type: 'mission_completed', studentId: 's' + i, at: 2, data: { activityId: 'paper-bridge', confidence: after[i], reflection: 'private words' } }]);
      const out = { rows: SE.report.rows([c]), csv: SE.report.csv([c]) }; [S.studentsIn, S.eventsForClass] = keep; return out; })()""")
    ok("report: averages before 1.80 and after 2.60, 3 went up", fake["rows"][1][10:14] == [5, "1.80", "2.60", 3], fake["rows"][1])
    ok("report: no student names, answers, or class codes", not re.search("Zebulon|private words|SECRETCODE", fake["csv"]))
    ok("report: a class name can't run as a formula", '"\'=HYPERLINK' in fake["csv"], fake["csv"][-300:])
    await go(pg, L + "#/teach/classes")
    async with pg.expect_download() as d: await pg.click('[data-report=""]')
    ok("report downloads as a CSV", (await d.value).suggested_filename.endswith(".csv"))

    # Expiry: gone at the next load, with its students and work
    await pg.evaluate(f"SE.store.extendClass('{cls['id']}', -90)"); await pg.reload(); await pg.wait_for_timeout(600)
    ok("an expired workshop is deleted with its students and work", await pg.evaluate(f"!SE.store.classById('{cls['id']}') && !SE.store.studentsIn('{cls['id']}').length && !SE.store.eventsForClass('{cls['id']}').length"))
    ok("other classes stay", await pg.evaluate("!!SE.store.classByCode('MOOSE7')"))
    ok("grades 9-12 can be chosen and has activities", await pg.evaluate("STEM.gradeBands.some((g) => g.id === '9-12') && STEM.activities.filter((a) => a.grades.includes('9-12')).length") == 6)
    await go(pg, L + "#/moxie"); ok("the ESP32 course is called Harbor Circuits", "Harbor Circuits" in await pg.inner_text("#app") and "Moxie" not in await pg.inner_text("#app"))
    # Start on Home goes straight into a lab, so it asks the "before" question too; it must survive a reload and count as started
    await pg.evaluate("SE.store.signOut()"); await student(pg, L, "MOOSE7", "Ava R.", ["pine", "lighthouse", "moon"])
    c = await pg.evaluate("(() => { const u = SE.store.currentUser(); SE.store.unassign(u.classId, SE.store.assignmentsFor(u.classId).map((a) => a.activityId)); SE.store.assign(u.classId, ['lab-robot-chef', 'lab-captain-code'].filter((x) => SE.activityById[x]).slice(-1)); return u.classId; })()")
    await go(pg, L + "#/me"); await go(pg, L + "#/"); q = pg.locator(".conf-before--home [data-conf=got-it]")
    if await q.count():
        await q.click(); await pg.reload(); await pg.wait_for_timeout(500); ok("the answer on Home is kept, and isn't asked again", await pg.locator(".conf-before--home").count() == 0 and await pg.evaluate("SE.store.eventsFor(SE.store.currentUser().id).some((e) => e.type === 'confidence_check' && e.data.level === 'got-it')"))
    else: ok("Home asks how sure they are before a lab", False, await pg.inner_text("#app"))
    ok("local: no page errors", not errs, errs); await ctx.close()

async def cloud(b):
    errs = []; key = "test-anon-key"
    def rpc(fn, args, ip="9.9.9.9"):
        r = urllib.request.Request(C + "rest/v1/rpc/" + fn, json.dumps(args).encode(), {"apikey": key, "Content-Type": "application/json", "cf-connecting-ip": ip})
        try: return json.load(urllib.request.urlopen(r))
        except urllib.error.HTTPError as e: return {"http": e.code}
    sql("delete from public.code_guesses"); ctx = await b.new_context(); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    async def signup(pg, email, invite, name="Ms. Pine"):
        await go(pg, C + "#/signup"); await pg.fill("#su-invite", invite); await pg.fill("#su-name", name); await pg.fill("#su-class", "Room 1"); await pg.fill("#su-email", email); await pg.fill("#su-pw", "Harbor-Light-207"); await pg.fill("#su-pw2", "Harbor-Light-207")
        await pg.click("#su-form button[type=submit]"); await pg.wait_for_timeout(1500)
    stamp = int(time.time()); admin, teacher = f"admin{stamp}@school.test", f"teach{stamp}@school.test"
    # Invites
    await signup(pg, admin, ""); ok("sign-up needs an invite code", "invite code" in await pg.inner_text("#su-invite-err"))
    await signup(pg, admin, "WRONGWRONG12"); ok("a made-up invite is refused, and no account is made", "didn't work" in await pg.inner_text("#su-invite-err") and sql(f"select count(*) from auth.users where email='{admin}'") == "0")
    inv = sql("select public.make_first_invite('test')"); await signup(pg, admin, inv)
    ok("a real invite makes the account", "#/teach/classes/" in pg.url, pg.url)
    await go(pg, C + "#/teach/classes"); ok("the first invite makes a site admin", await pg.locator("[data-invite]").count() == 1)
    await pg.click("[data-invite]"); await pg.click("#iv-form [type=submit]"); await pg.wait_for_timeout(500); inv2 = (await pg.inner_text("#iv-out .big-code")).strip()
    c2 = await b.new_context(); p2 = await c2.new_page(); p2.on("pageerror", lambda e: errs.append(str(e)))
    await signup(p2, teacher, inv); ok("an invite works only once", "didn't work" in await p2.inner_text("#su-invite-err"))
    await signup(p2, teacher, inv2, "Mr. Oak"); ok("the admin's invite works", "#/teach/classes/" in p2.url, p2.url)
    await go(p2, C + "#/teach/classes"); ok("an invited teacher can't invite others", await p2.locator("[data-invite]").count() == 0 and await p2.evaluate("SE.cloud.rpc('create_invite', { p_note: 'x' }, true).then((r) => r.ok)") is False)
    ok("a teacher can't make themself an admin", await p2.evaluate("SE.cloud.rest('POST', '/site_admins', { user_id: SE.store.currentUser().id }).then(() => 'in', () => 'refused')") == "refused")
    ok("no one can read the invites or the admin list", await p2.evaluate("Promise.all(['educator_invites', 'site_admins', 'code_guesses'].map((t) => SE.cloud.rest('GET', '/' + t + '?select=*').then((r) => r.length ? 'read' : 'empty', () => 'refused')))") == ["refused"] * 3)
    ok("make_first_invite and purge_old_data can't be called from the site", all(rpc(f, a).get("http") for f, a in [("make_first_invite", {"p_note": "x"}), ("new_invite", {"p_note": "x", "p_admin": True}), ("purge_old_data", {})]))

    # Problem reports: a teacher sends, only an admin reads
    ok("a teacher's report is saved with no class or student", await p2.evaluate("SE.store.reportProblem({ page: 'A class page', body: 'The list is empty', device: 'Chrome' }).then((r) => r.ok)") and "A class page" == sql("select page from problem_reports order by created_at desc limit 1"))
    ok("a teacher can't read or close reports", await p2.evaluate("SE.cloud.rpc('problem_list', {}, true)") is None and await p2.evaluate("SE.cloud.rest('GET', '/problem_reports?select=*').then((r) => r.length ? 'read' : 'empty', () => 'refused')") == "refused")
    ok("the admin sees it", "The list is empty" in json.dumps(await pg.evaluate("SE.store.problems()")))
    ok("no one signed out can report", bool(rpc("report_problem", {"p_page": "x", "p_body": "hello there"}).get("http")))

    # Workshop in the cloud
    await pg.click("[data-modal-close]"); await pg.click("[data-start-workshop]"); await pg.fill("#ws-name", "Cloud workshop"); await pg.fill("#ws-count", "3"); await pg.select_option("#ws-grade", "9-12"); await pg.click("#ws-form [type=submit]"); await pg.wait_for_timeout(1500)
    await pg.click(".modal__actions [data-modal-close]"); await pg.wait_for_timeout(500)
    cls = await pg.evaluate("(() => { const c = SE.store.classById(location.hash.split('/').pop()); return { id: c.id, code: c.code, students: SE.store.studentsIn(c.id).map((s) => ({ id: s.id, n: s.displayName, p: s.picCode })) }; })()")
    ok("saved with its end date and grades 9-12", sql(f"select (expires_at > now())::text || (select count(*) from students where class_id=c.id and grade_band='9-12') from classes c where id='{cls['id']}'") == "true3")
    # Another teacher can't see or change it
    ok("another teacher can't see the class or its students", await p2.evaluate(f"Promise.all([SE.cloud.rest('GET', '/classes?select=*&id=eq.{cls['id']}'), SE.cloud.rest('GET', '/students?select=*&class_id=eq.{cls['id']}')]).then((r) => r.flat().length)") == 0)

    # Class-code guessing
    r = rpc("class_roster", {"p_code": cls["code"]}); ok("the right code shows display names and no pictures", len(r["students"]) == 3 and "pic" not in json.dumps(r).lower())
    for _ in range(40): last = rpc("class_roster", {"p_code": "MOOSE999"})
    ok("40 wrong codes: refused, then paused", last is None and rpc("class_roster", {"p_code": "MOOSE998"}) == {"error": "locked"})
    ok("paused means even a right code is refused", rpc("class_roster", {"p_code": cls["code"]}) == {"error": "locked"})
    ok("another connection isn't affected", rpc("class_roster", {"p_code": cls["code"]}, "8.8.8.8").get("id") == cls["id"])
    ok("the connection's address isn't stored", sql("select count(*) from public.code_guesses where who like '%9.9.9.9%'") == "0")

    # Picture-code guessing
    s, wrong = cls["students"][0], ["pine", "pine", "pine"]; sign = lambda p, sid=s["id"]: rpc("student_sign_in", {"p_student_id": sid, "p_code": p})
    ok("5 wrong pictures, then a 10-minute pause", [sign(wrong)["error"] for _ in range(6)] == ["wrong"] * 5 + ["locked"] and sign(s["p"])["error"] == "locked")
    sql(f"update sign_in_attempts set at = at - interval '1 hour' where student_id='{s['id']}'"); ok("after the pause, the right pictures work", sign(s["p"])["ok"])
    sql(f"insert into sign_in_attempts (student_id, ok, at) select '{s['id']}', false, now() - interval '3 hours' from generate_series(1, 15)")
    ok("20 wrong in a day: locked until the teacher helps", sign(s["p"])["error"] == "locked_day")
    await pg.evaluate(f"SE.store.newPictureCodeFor('{s['id']}')"); await pg.evaluate("SE.store.flush()"); np = await pg.evaluate(f"SE.store.studentById('{s['id']}').picCode")
    ok("new pictures from the teacher clear the lock and end old sign-ins", sql(f"select count(*) from student_sessions where student_id='{s['id']}'") == "0" and sign(np)["ok"])

    # Expiry
    sql(f"update classes set expires_at = now() - interval '1 minute' where id='{cls['id']}'")
    ok("an expired workshop refuses sign-in right away", rpc("class_roster", {"p_code": cls["code"]}, "7.7.7.7") is None and sign(np)["error"] == "missing")
    await pg.reload(); await pg.wait_for_timeout(1200); ok("and is deleted, with its students", sql(f"select (select count(*) from classes where id='{cls['id']}') + (select count(*) from students where class_id='{cls['id']}')") == "0")
    room = sql("select c.id from classes c join educators e on e.id=c.educator_id where e.email='%s'" % teacher)
    sql(f"update classes set created_at = now() - interval '13 months' where id='{room}'"); keep = sql("select count(*) from classes"); out = json.loads(sql("select public.purge_old_data()"))
    ok("cleanup deletes a class quiet for 12 months, and only that", out["quiet"] == 1 and int(sql("select count(*) from classes")) == int(keep) - 1, out)

    # Password reset
    await p2.evaluate("SE.store.signOut()"); await go(p2, C + "#/signin/educator"); await p2.click('a[href="#/forgot"]'); await p2.wait_for_timeout(300)
    await p2.fill("#fp-email", "nobody@school.test"); await p2.click("#fp-form button"); await p2.wait_for_timeout(500); a = await p2.inner_text("#fp-done")
    await p2.reload(); await p2.wait_for_timeout(400); await p2.fill("#fp-email", teacher); await p2.click("#fp-form button"); await p2.wait_for_timeout(500)
    ok("the reset page doesn't say whether an account exists", a and a == await p2.inner_text("#fp-done"))
    link = json.load(urllib.request.urlopen(C + "__mail?email=" + teacher))["link"]
    p3 = await c2.new_page(); p3.on("pageerror", lambda e: errs.append(str(e))); await go(p3, link, 900)
    ok("the emailed link opens the new-password page and clears its token", p3.url.endswith("#/reset") and "access_token" not in p3.url, p3.url)
    await p3.fill("#rp-pw", "New-Harbor-207"); await p3.click("#rp-form [type=submit]"); await p3.wait_for_timeout(700)
    await p3.fill("#edu-email", teacher); await p3.fill("#edu-pw", "Harbor-Light-207"); await p3.click("#edu-form button[type=submit]"); await p3.wait_for_timeout(700)
    ok("the old password stops working", "don't match" in await p3.inner_text("#edu-pw-err"))
    await p3.fill("#edu-pw", "New-Harbor-207"); await p3.click("#edu-form button[type=submit]"); await p3.wait_for_timeout(1200); ok("the new one works", "#/teach" in p3.url, p3.url)
    await go(p2, C + "#/reset"); ok("the new-password page needs a link", p2.url.endswith("#/forgot"), p2.url)
    ok("cloud: no page errors", not errs, errs)

async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(); await local(b)
    if C != "skip": await cloud(b)
    await b.close()
  print(f"\n{sum(R)}/{len(R)} passed"); sys.exit(0 if all(R) else 1)
asyncio.run(main())

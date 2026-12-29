# Making and running a class (views-run.js): New class in one window, QR sign-in, the projector screen, Run class.
# The cloud part checks that a student's work shows up on the teacher's page without a reload.
#   tests/run.sh tests/site/test_run_class.py
import asyncio, sys, time, os
from playwright.async_api import async_playwright
urls = [a for a in sys.argv[1:] if a.startswith("http")]
S = urls[0] if urls else "http://localhost:8767/"
C = urls[1] if len(urls) > 1 else ""
SHOTS = os.environ.get("SHOTS")
R = []
def ok(n, c, x=""): R.append(bool(c)); print(("PASS " if c else "FAIL ") + n, "" if c else x)
async def shot(pg, n, full=False):
    if SHOTS: await pg.screenshot(path=f"{SHOTS}/{n}.png", full_page=full)
async def newclass(pg, name, names, plan):
    await pg.click("[data-new-class] >> nth=0"); await pg.fill("#nc-name", name); await pg.fill("#nc-list", names)
    if plan: await pg.select_option("#nc-plan", plan)
    await pg.click("#nc-form button[type=submit]"); await pg.wait_for_selector(".modal .ms-done", timeout=15000)

async def local(p):
    b = await p.chromium.launch(); errs = []
    pg = await b.new_page(viewport={"width": 1366, "height": 650}); pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(S); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(300)
    await pg.evaluate("SE.store.signInEducator(SE.store.DEMO.email, SE.store.DEMO.password)"); await pg.goto(S + "#/teach/classes"); await pg.wait_for_timeout(400)
    await pg.click(".dash-actions [data-new-class]"); await pg.wait_for_timeout(200); await shot(pg, "newclass")
    before = await pg.evaluate("SE.store.classesFor(SE.store.currentUser().id).length")
    await pg.click("#nc-form button[type=submit]")
    ok("asks for a name first", "name" in await pg.inner_text("#nc-err"))
    await pg.fill("#nc-name", "Tuesday Robotics"); await pg.fill("#nc-list", "Sam P.\nkid@home.com\nMaya R."); await pg.click("#nc-form button[type=submit]")
    ok("a bad name stops it before anything is made", "Fix the names" in await pg.inner_text("#nc-err") and await pg.evaluate("SE.store.classesFor(SE.store.currentUser().id).length") == before)
    await pg.fill("#nc-list", "Sam P.\nMaya R."); await pg.select_option("#nc-plan", "t:tpl-coding-foundations"); await pg.click("#nc-form button[type=submit]"); await pg.wait_for_timeout(500)
    cid = await pg.evaluate("SE.store.classesFor(SE.store.currentUser().id).find(c => c.name === 'Tuesday Robotics').id")
    code = await pg.evaluate(f"SE.store.classById('{cid}').code")
    ok("one window makes the class, the students and the plan", await pg.evaluate(f"SE.store.studentsIn('{cid}').length") == 2 and await pg.evaluate(f"SE.store.pathwayAssignmentsFor('{cid}').length") == 1)
    ok("login cards have a QR code", await pg.locator(".modal .login-card svg.qr").count() == 2); await shot(pg, "cards")
    await pg.click("#nc-run"); await pg.wait_for_timeout(500)
    t = await pg.inner_text("#app")
    ok("Run class opens: nobody in yet, activities listed", pg.url.endswith(f"/{cid}/run") and "0 of 2 signed in today" in t and t.count("Not signed in yet") == 2 and await pg.locator(".run-acts li").count() > 0, t[:500])
    await pg.click("[data-print-cards]"); await pg.wait_for_timeout(200)
    ok("login cards open from Run class", await pg.locator(".modal .login-card").count() == 2); await pg.keyboard.press("Escape")
    # The projector screen
    await pg.goto(S + f"#/teach/classes/{cid}/show"); await pg.wait_for_timeout(400); await shot(pg, "show")
    t = await pg.inner_text("#app")
    ok("projector screen: code, address and QR, but no student names", code in t and await pg.locator(".show-in .qr").count() == 1 and "Sam P." not in t and "Maya" not in t)
    ok("projector screen fits a Chromebook without sideways scrolling", await pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    await pg.locator(".show-in .qr").screenshot(path="/tmp/run-qr.png")
    try:
        import cv2
        got = cv2.QRCodeDetector().detectAndDecode(cv2.imread("/tmp/run-qr.png"))[0]
        ok("the QR code reads as this class's sign-in address", got == S + "#/signin/student/" + code, got)
        await pg.goto(got)
    except ImportError:
        await pg.goto(S + "#/signin/student/" + code)
    await pg.wait_for_timeout(500)
    ok("scanning it goes straight to names", "Find your name" in await pg.inner_text("#app") and pg.url.endswith("#/signin/student"), pg.url)
    await pg.goto(S + "#/signin"); await pg.goto(S + "#/signin/student/NOPE123"); await pg.wait_for_timeout(500)
    ok("an old QR code says so and lets them type", "couldn't find" in await pg.inner_text("#code-err"))
    await pg.goto(S + "#/signin"); await pg.goto(S + "#/signin/student/%3Cimg%20src=x%3E"); await pg.wait_for_timeout(400)
    ok("odd text in the address is only text", await pg.locator("#app img[src=x]").count() == 0)
    await pg.evaluate("SE.store.signInEducator(SE.store.DEMO.email, SE.store.DEMO.password)")
    demo = await pg.evaluate("SE.store.classesFor(SE.store.currentUser().id).find(c => c.isDemo).id")
    await pg.goto(S + f"#/teach/classes/{demo}/run"); await pg.wait_for_timeout(500)
    ok("the sample class shows answers to check", "to check" in await pg.inner_text("#run-students")); await shot(pg, "run")
    n = await pg.locator("#run-pick option").count()
    ok("plans can be given from Run class", n > 20, n)
    await pg.select_option("#run-pick", "t:tpl-ai-route"); await pg.click("#run-plan button"); await pg.wait_for_timeout(400)
    ok("and show up right away", await pg.evaluate("SE.activityById && document.querySelectorAll('.run-acts').length") >= 1)
    await pg.goto(S + "#/teach/classes/not-a-class/run"); await pg.wait_for_timeout(300)
    ok("a class that isn't theirs is not found", "Run class" not in await pg.inner_text("#app h1"))
    ok("no page errors", not errs, errs); await b.close()

async def cloud(p):
    b = await p.chromium.launch(); errs = []
    t = await (await b.new_context(viewport={"width": 1366, "height": 650})).new_page(); s = await (await b.new_context()).new_page()
    for x in (t, s): x.on("pageerror", lambda e: errs.append(str(e)))
    await t.goto(C + "#/signup"); await t.wait_for_timeout(500)
    await t.fill("#su-invite", "ANY"); await t.fill("#su-name", "Ms. Run"); await t.fill("#su-email", f"run{int(time.time()*1000)}@school.org"); await t.fill("#su-pw", "Lighthouse207"); await t.fill("#su-pw2", "Lighthouse207")
    await t.click("#su-form button[type=submit]"); await t.wait_for_timeout(2500)
    await t.goto(C + "#/teach/classes"); await t.wait_for_timeout(500)
    await newclass(t, "Cloud Crew", "Sam P.\nMaya R.", "t:tpl-coding-foundations")
    cid = await t.evaluate("SE.store.classesFor(SE.store.currentUser().id).find(c => c.name === 'Cloud Crew').id")
    code = await t.evaluate(f"SE.store.classById('{cid}').code"); pics = await t.evaluate(f"SE.store.studentsIn('{cid}').find(x => x.displayName === 'Sam P.').picCode")
    act = await t.evaluate(f"SE.store.pathwayAssignmentsFor('{cid}')[0].snapshot.steps[0].activityId")
    await t.click("#nc-run"); await t.wait_for_timeout(1500)
    ok("cloud: Run class starts empty", "0 of 2 signed in" in await t.inner_text("#run-top"))
    await s.goto(C + "#/signin/student/" + code); await s.wait_for_timeout(1500)
    await s.click("text=Sam P."); await s.wait_for_timeout(300)
    for x in pics: await s.click(f"[data-pic={x}]"); await s.wait_for_timeout(100)
    await s.wait_for_timeout(2000)
    ok("cloud: a student signs in from the QR address", await s.evaluate("(SE.store.currentUser() || {}).role") == "student")
    await s.evaluate(f"SE.store.log('help_requested', {{ activityId: '{act}' }})"); await s.wait_for_timeout(1000)
    await t.wait_for_function("document.querySelector('#run-students').innerText.includes('Needs help')", timeout=20000)
    ok("cloud: sign-in and a call for help show up with no reload", "1 of 2 signed in" in await t.inner_text("#run-top")); await shot(t, "help")
    await t.focus("[data-helped]"); await t.click("[data-helped]"); await t.wait_for_timeout(200)
    ok("cloud: Helped clears it", "Needs help" not in await t.inner_text("#run-students") and "Working" in await t.inner_text("#run-students"))
    await t.context.set_offline(True); await t.click("#run-now"); await t.wait_for_timeout(1500)
    ok("cloud: no internet is said plainly", "Can't update" in await t.inner_text("#run-when")); await t.context.set_offline(False)
    await t.goto(C + "#/teach"); await t.wait_for_timeout(11000)
    await s.evaluate(f"SE.store.log('help_requested', {{ activityId: '{act}' }})"); await s.wait_for_timeout(800)
    await t.evaluate("document.querySelector('#site-nav a[href=\"#/teach/classes\"]').click()"); await t.wait_for_timeout(300)
    await t.evaluate("document.querySelector('#site-nav a[href=\"#/teach\"]').click()"); await t.wait_for_timeout(1500)
    ok("cloud: the Dashboard gets new work when it opens", "asked for help" in await t.inner_text(".dash-feed"))
    ok("cloud: no page errors", not errs, errs); await b.close()

async def main():
  async with async_playwright() as p:
    await local(p)
    if C: await cloud(p)
    print(f"\n{sum(R)}/{len(R)} passed")
asyncio.run(main())

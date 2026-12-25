# Tries to break the site in cloud mode: lost internet, a busy or stuck server, odd text, floods, and a student device
# that sends made-up records.   python3 tests/site/test_break_cloud.py [ignored] [cloud_url]   (needs the test Postgres; see run.sh)
import asyncio, json, subprocess, sys, time, urllib.request
from playwright.async_api import async_playwright
C = sys.argv[2] if len(sys.argv) > 2 else "skip"
R = []
def ok(n, c, x=""): R.append(bool(c)); print(("PASS " if c else "FAIL ") + n, "" if c else x, flush=True)
def sql(q): return subprocess.run(["psql", "-X", "-q", "-At", "-h", "/tmp", "-p", "5433", "-U", "postgres", "-d", "s207", "-c", q], capture_output=True, text=True, check=True).stdout.strip()
def rpc(fn, args):
    r = urllib.request.Request(C + "rest/v1/rpc/" + fn, json.dumps(args).encode(), {"apikey": "test-anon-key", "Content-Type": "application/json", "cf-connecting-ip": "5.5.5.5"})
    try: return json.load(urllib.request.urlopen(r))
    except urllib.error.HTTPError as e: return {"http": e.code}
async def go(pg, u, ms=500): await pg.goto(u); await pg.wait_for_timeout(ms)
async def student(pg, cls, i=0):
    s = cls["s"][i]; await go(pg, C + "#/signin/student"); await pg.keyboard.type(cls["code"]); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(700)   # no click: the cursor starts in the box
    await pg.click(f".name-btn:has-text('{s['n']}')"); await pg.wait_for_timeout(250)
    for x in s["p"]: await pg.click(f"[data-pic={x}]")
    await pg.wait_for_timeout(1200)
LOG = "([id, text]) => { const e = SE.store.log('mission_completed', { activityId: 'paper-bridge', evidence: 'written', reflection: text, confidence: 'got-it' }); return e && e.id; }"

async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(); errs = []
    async def tab():
        c = await b.new_context(viewport={"width": 1366, "height": 650}); g = await c.new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.on("dialog", lambda d: asyncio.ensure_future(d.accept())); return c, g
    tc, t = await tab(); inv = sql("select public.make_first_invite('t')"); mail = f"brk{int(time.time())}@school.test"
    sql("delete from public.code_guesses")
    await go(t, C + "#/signup"); 
    for k, v in (("invite", inv), ("name", "Ms. Reef"), ("class", "Break room"), ("email", mail), ("pw", "Harbor-Light-207"), ("pw2", "Harbor-Light-207")): await t.fill("#su-" + k, v)
    await t.click("#su-form button[type=submit]"); await t.wait_for_timeout(1500)
    cls = await t.evaluate("""async () => { const c = SE.store.classesFor(SE.store.currentUser().id)[0]; ['Crab', 'Seal', 'Gull'].forEach((n) => SE.store.addStudent(c.id, { displayName: n, gradeBand: '6-8' })); await SE.store.flush();
        return { id: c.id, code: c.code, s: SE.store.studentsIn(c.id).map((s) => ({ id: s.id, n: s.displayName, p: s.picCode })) }; }""")
    n = lambda sid=cls["s"][0]["id"]: int(sql(f"select count(*) from events where student_id='{sid}' and type='mission_completed'"))

    sc, s = await tab(); await student(s, cls); ok("a student signs in with only the keyboard at the class code", "Hi, Crab" in await s.inner_text("#app"))
    # Text the database refuses
    await s.evaluate(LOG, ["", "Half an emoji \ud83e and a hidden \u0000 character"]); await s.evaluate("SE.store.flush()")
    ok("an answer with half an emoji or a hidden character is still saved", n() == 1)

    # Lost internet, then closing the site before it's back
    await sc.set_offline(True); await s.evaluate(LOG, ["", "Written with no internet"]); await s.wait_for_timeout(2500); ok("offline: nothing is sent yet", n() == 1)
    await s.close(); await sc.set_offline(False); s = await sc.new_page(); s.on("pageerror", lambda e: errs.append(str(e))); await go(s, C, 2000)
    ok("closed while offline: the answer is sent the next time the site opens", n() == 2, n()); ok("...and the device's copy is then removed", await s.evaluate("localStorage.getItem('stem207:unsent')") is None)

    # Signing out with an answer waiting; the next student on the same Chromebook
    await sc.route("**/rpc/student_log", lambda r: r.abort()); await s.evaluate(LOG, ["", "Sent after sign-out"]); await s.click("[data-signout]"); await s.wait_for_timeout(5200)
    ok("signing out works with an answer waiting", "#/signin" in s.url, s.url); await sc.unroute("**/rpc/student_log"); await student(s, cls, 1); await s.evaluate("SE.store.flush()"); await s.wait_for_timeout(4500)
    ok("the first student's answer still arrives, under their own name", n() == 3 and n(cls["s"][1]["id"]) == 0, n()); ok("the second student is signed in", "Hi, Gull" in await s.inner_text("#app"))

    # One change that always fails can't hold up the rest
    async def broken(r):
        if "POISON" in (r.request.post_data or ""): await r.fulfill(status=500, content_type="application/json", body='{"message":"x"}')
        else: await r.continue_()
    await s.evaluate("window.setTimeout = ((f) => (g, t, ...a) => f(g, Math.min(t || 0, 3000) / 20, ...a))(window.setTimeout)"); await sc.route("**/rpc/student_log", broken)
    await s.evaluate(LOG, ["", "POISON"]); await s.evaluate(LOG, ["", "After it"]); await s.wait_for_timeout(5000); await sc.unroute("**/rpc/student_log")
    ok("a change the server can never save doesn't block the next one", n(cls["s"][1]["id"]) == 1)

    # The sign-in ends while a student is working
    sql(f"delete from student_sessions where student_id='{cls['s'][1]['id']}'"); await s.evaluate(LOG, ["", "x"]); await s.wait_for_timeout(1500)
    ok("an ended sign-in goes back to the sign-in page", "#/signin" in s.url, s.url)

    # A made-up device
    a = cls["s"][2]; tok = rpc("student_sign_in", {"p_student_id": a["id"], "p_code": a["p"]})["token"]; send = lambda i, ty="mission_opened", at=None, data=None: rpc("student_log", {"p_token": tok, "p_event": {"id": i, "type": ty, "at": at, "data": data}})
    k = str(int(time.time())); now = int(time.time() * 1000)
    for i, at in enumerate([-9e18, 9e18, "abc", None, 1e300]): send(f"t{k}{i}", at=at, data={"activityId": "paper-bridge"})
    ok("impossible times are put right", sql(f"select count(*) from events where student_id='{a['id']}' and at between {now - 90000000} and {now + 120000}") == "5", sql(f"select at from events where student_id='{a['id']}'"))
    ok("a list or text instead of a record is refused or emptied", all(send(f"d{k}{i}", data=d).get("ok") for i, d in enumerate([[1], "x", 7])) and sql(f"select count(*) from events where student_id='{a['id']}' and jsonb_typeof(data) <> 'object'") == "0")
    ok("a pass can't be faked, and huge or badly named records are refused", [send("f" + k, "teacher_confirmed").get("error"), send("g" + k, "<script>").get("error"), send("h<" + k).get("error"), send("i" + k, data={"x": [str(j) * 9 for j in range(9000)]}).get("error")] == ["teacher_only"] + ["bad_event"] * 3)
    sql(f"update student_usage set recent = 599 where student_id='{a['id']}'"); ok("600 saves in 10 minutes, then it must wait", [send("w1" + k).get("ok"), send("w2" + k).get("error")] == [True, "slow"])
    sql(f"update student_usage set recent = 0, total = 30000 where student_id='{a['id']}'"); ok("and there's a limit in all", send("w3" + k).get("error") == "full")
    b1 = cls["s"][0]; rpc_ok = [rpc("student_sign_in", {"p_student_id": b1["id"], "p_code": b1["p"]}).get("ok") for _ in range(14)]; ok("old sign-ins are trimmed to 10", all(rpc_ok) and sql(f"select count(*) from student_sessions where student_id='{b1['id']}'") == "10")
    X = "<img src=x onerror=window.__x=1>"
    sql(f"update student_usage set total = 0 where student_id='{a['id']}'")
    for i, (ty, d) in enumerate([("mission_completed", {"activityId": "constructor", "reflection": {"a": 1}}), ("mission_completed", {"activityId": "paper-bridge", "reflection": [X], "evidence": 7, "confidence": {}}), ("mission_completed", {"activityId": "paper-bridge", "reflection": X, "explain": X, "extensionNote": X}), ("lab_level_completed", {"labId": "constructor", "level": "x"}), ("lab_level_completed", {"labId": "captain-code", "level": 1e99, "result": X}), ("moxie_design", {"criteria": "x", "parts": [None, 7]}), ("profile_custom", {"look": 7, "boat": X}), ("help_requested", {"activityId": X})]): send(f"x{k}{i}", ty, now, d)
    await t.reload(); await t.wait_for_timeout(1500)
    for h in ("#/teach", "#/teach/checks", f"#/teach/classes/{cls['id']}", f"#/teach/student/{a['id']}", "#/teach/plans"):
        await t.evaluate("(h) => { location.hash = h; }", h); await t.wait_for_timeout(350)
        if "Something went wrong" in await t.inner_text("#app") or await t.evaluate("window.__x || 0"): ok(f"teacher page {h} survives made-up records", False)
    ok("the teacher's pages open with all of that in the class", not errs, errs[:4])

    # Teacher: a busy server while the sign-in renews must not sign them out
    await t.evaluate("(() => { const a = JSON.parse(localStorage.getItem('stem207:auth')); a.expires_at = 0; localStorage.setItem('stem207:auth', JSON.stringify(a)); })()")
    await tc.route("**/auth/v1/token**", lambda r: r.fulfill(status=503, body="busy")); await t.reload(); await t.wait_for_timeout(1200); ok("a busy server doesn't sign the teacher out for good", await t.evaluate("!!localStorage.getItem('stem207:auth')")); ok("...they see a Try again page, still signed in", "still signed in" in await t.inner_text("#app"))
    await tc.unroute("**/auth/v1/token**"); await t.reload(); await t.wait_for_timeout(1500); ok("...and it opens again when the server is back", "#/signin" not in t.url and await t.evaluate("!!SE.store.currentUser()"), t.url)
    # Teacher signs out with unsaved changes
    await tc.route("**/rest/v1/**", lambda r: r.abort()); await t.evaluate("SE.store.postMessage(SE.store.classesFor(SE.store.currentUser().id)[0].id, 'Bring goggles')"); await t.click("[data-signout]"); await t.wait_for_timeout(4600)
    ok("a teacher is warned before signing out with unsaved changes", await t.evaluate("!!SE.store.currentUser()") and "aren't saved" in await t.inner_text("#toast"))
    await tc.unroute("**/rest/v1/**"); await t.evaluate("SE.store.flush()"); await t.wait_for_timeout(500); ok("...and they save once it's back", sql(f"select count(*) from class_messages where class_id='{cls['id']}'") == "1")
    ok("no page errors anywhere", not errs, errs[:5]); await b.close()
  print(f"\n{sum(R)}/{len(R)} passed"); sys.exit(0 if all(R) else 1)
if C == "skip": print("0/0 passed (needs the cloud test server)")
else: asyncio.run(main())

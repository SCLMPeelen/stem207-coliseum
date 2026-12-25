/* Test accounts for the one-file preview only (tools/build_single_file.py adds this; the real site never loads it).
   Everything here is made up and is saved only in the browser that opens the preview. */
(function () {
  "use strict";
  const SE = window.SE;
  if (SE.store.mode !== "local") return;
  const T = window.STEM207_TEST = {
    name: "Test Teacher", email: "teacher@coliseum.example", password: "coliseum-test", classCode: "COLISEUM1",
    students: [{ name: "Puffin", pics: ["boat", "wave", "moon"] }, { name: "Moose", pics: ["pine", "mountain", "leaf"] }]
  };
  SE.store.ready = Promise.resolve(SE.store.ready).then(async () => {
    if (SE.store.classByCode(T.classCode)) return;
    const was = SE.store.session();
    const r = await SE.store.createEducator({ name: T.name, email: T.email, password: T.password, className: "STEM Coliseum Test Class" });
    if (r.ok) {
      r.cls.code = T.classCode;
      T.students.forEach((s) => SE.store.updateStudent(SE.store.addStudent(r.cls.id, { displayName: s.name, gradeBand: "4-5" }).student.id, { picCode: s.pics }));
      SE.store.assign(r.cls.id, ["lab-captain-code", "lab-build-your-first-website"]);
    }
    if (was) SE.store.restoreSession(was); else await SE.store.signOut();
  });
})();

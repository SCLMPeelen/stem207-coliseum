/*
 * STEM 207 — where every activity STEM Coliseum added came from. These are kept apart from Matt Jones's original
 * STEM 207 activities: their own page (#/activities/coliseum), their own Learning Plans section, and a source on each one.
 * kind: "guide"  adapted from a STEM Coliseum lesson document
 *       "new"    written for this copy of STEM 207, not taken from an existing lesson
 * prefix: activity ids that start with it belong to the course. links: outside pages used to check facts or that students open.
 */
window.STEM = window.STEM || {};
(function () {
  const added = "December 2026";
  window.STEM.coliseumCourses = [
    { id: "machines", title: "Simple Machines Sampler", prefix: "col-sm-", plan: "tpl-col-machines", kind: "guide", from: "STEM Coliseum's K–5 Simple Machines Sampler: the course plan and session guides" },
    { id: "lego", title: "LEGO Engineers", prefix: "col-lego-", plan: "tpl-col-lego", kind: "guide", from: "STEM Coliseum's LEGO Engineers Track A Student Handbook, 2025–2026" },
    { id: "cars", title: "Ramp Cars", prefix: "col-car-", plan: "tpl-col-cars", kind: "guide", from: "STEM Coliseum's 3D Printed Car Challenge (mentor guide and student handout) and its Ramp Car energy lesson plan" },
    { id: "bridges", title: "Bridge Breakers", prefix: "col-bb-", plan: "tpl-col-bridges", kind: "guide", from: "STEM Coliseum's Bridge Breakers instructor guide" },
    { id: "skills", title: "Skill Sessions", prefix: "col-ss-", plan: "tpl-col-skills", kind: "guide", from: "STEM Coliseum's Skill Sessions: the instructor guide and student sheet for each workshop" },
    { id: "esp32", title: "ESP32 Projects", prefix: "col-esp-", plan: "tpl-col-esp32", kind: "guide", from: "STEM Coliseum's ESP32 project handouts, and Bonus Session 10B of its Intro to Microcontrollers course" },
    { id: "mechatronics", title: "Design for Mechatronics", prefix: "col-dfm-", plan: "tpl-col-mechatronics", kind: "guide", from: "STEM Coliseum's Design for Mechatronics lesson plans. Session 9 is from its Mechanical Design Fundamentals lesson plan" },
    { id: "manufacturing", title: "Precision Manufacturing", prefix: "col-pm-", plan: "tpl-col-manufacturing", kind: "guide", from: "STEM Coliseum's Precision Manufacturing teacher guide" },
    { id: "ftc", title: "FTC Team Starter", prefix: "col-ftc-", plan: "tpl-col-ftc", kind: "new", from: "Written for this site. Facts about the robot and its software were checked in FIRST's official Blocks guide. No FIRST lessons were copied",
      links: [["FIRST Tech Challenge Blocks guide", "https://ftc-docs-cdn.ftclive.org/booklets/en/blocks.pdf"]] },
    { id: "vex", title: "VEX V5 Team Starter", prefix: "col-v5-", plan: "tpl-col-vex", kind: "new", from: "Written for this site. Each one links to a matching free lesson on VEX's site. No VEX lessons were copied",
      links: [["VEX V5 STEM Labs", "https://education.vex.com/stemlabs/v5"]] },
    { id: "seaperch", title: "SeaPerch Underwater Robots", prefix: "col-sp-", plan: "tpl-col-seaperch", kind: "new", from: "Written for this site. The frame limits and build facts were checked in MIT Sea Grant's build guide. No SeaPerch lessons were copied",
      links: [["MIT Sea Grant build guide", "https://seagrant.mit.edu/basic-seaperch-build-guide/"], ["SeaPerch", "https://seaperch.org/education/"]] },
    { id: "mate", title: "MATE ROV Team Starter", prefix: "col-mate-", plan: "tpl-col-mate", kind: "new", from: "Written for this site. Facts about the program were checked on MATE's site. No MATE lessons were copied",
      links: [["MATE ROV Competition", "https://materovcompetition.org/get-started"]] },
    { id: "vexiq", title: "VEX IQ Team Starter", prefix: "col-iq-", plan: "tpl-col-vexiq", kind: "new", from: "Written for this site. Each one links to a matching free lesson on VEX's site. No VEX lessons were copied",
      links: [["VEX IQ STEM Labs", "https://education.vex.com/stemlabs/iq"]] },
    { id: "robotics", title: "STEM Coliseum Robotics", prefix: "col-", plan: "tpl-coliseum-robotics", kind: "new", from: "Written for this site to match the programs STEM Coliseum runs" }
  ].map((c) => ({ ...c, added }));
  // The last course's prefix is the catch-all, so the first match wins.
  (window.STEM.coliseumActivities || []).forEach((a) => { a.course = window.STEM.coliseumCourses.find((c) => a.id.startsWith(c.prefix)).id; });
})();

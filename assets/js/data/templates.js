/*
 * STEM 207 — Learning Plan templates.
 *
 * A template is a ready-made Learning Plan an educator copies ("Use this template") and adapts. Copies are
 * the educator's own; editing one never changes the template, an activity, or anyone else's plan.
 *
 * Step: { id, kind: "mission", activityId, required, note }
 *   note   what students see next to the activity (optional). Each activity's own reflection is the
 *          deliverable, checked with Pass / Try again, so steps carry no separate evidence or synthesis.
 * group: "course" marks a multi-session course (Harbor Circuits); "workshop" marks a packaged STEM 207 workshop. Both can carry workshop: { format, sessions: [{ title, steps: [step numbers] }] };
 * group: "coliseum" marks a course STEM Coliseum added; those are listed in their own section.
 * future: [text] names content that isn't ready yet (shown as text, never as a step).
 * reviewed: true once an educator approved the wording (October 21, 2026). Maine Coast Explorers' notes
 * come from the brief's table; Coding Foundations is built from STEM.pathway; the AI route isn't reviewed.
 */
window.STEM = window.STEM || {};
(function () {
  const STEM = window.STEM;
  // One activity step. label/bridge/evidence are folded into the student note ("Observe. … Show: …").
  const m = (activityId, extra = {}) => {
    const note = [extra.label && !/^(Stage|Step) /.test(extra.label) ? `${extra.label}.` : null, extra.bridge, extra.evidence ? `Show: ${extra.evidence}` : null].filter(Boolean).join(" ");
    return { kind: "mission", activityId, required: extra.required !== false, note: note || null };
  };
  const syn = () => null;   // final-reflection steps are retired: each activity's reflection is the deliverable
  const ids = (t) => { t.steps = t.steps.filter(Boolean); t.steps.forEach((s, i) => { s.id = `${t.id}-s${i + 1}`; }); return t; };

  STEM.pathwayTemplates = [
    // ───── Harbor Circuits: the 16-session ESP32 course (pilot). Each step is one session sheet; the units are the sessions groups.
    ids({
      id: "tpl-moxie", group: "course", reviewed: false,
      title: "Harbor Circuits: ESP32 Physical Computing",
      essentialQuestion: "What could we build that helps someone?",
      goal: "Start with a blinking light and finish with a working device, built with a partner, that solves a real problem for someone.",
      audience: { grades: [], minutes: null, equipment: [], prior: "No experience needed. Students work in partner teams the teacher sets on the Harbor Circuits teacher page." },
      workshop: { format: "16 sessions in 4 units (session length set by the pilot)", sessions: [
        { title: "Unit 1: Outputs", steps: [1, 2, 3, 4] }, { title: "Unit 2: Inputs & Decisions", steps: [5, 6, 7, 8] },
        { title: "Unit 3: Displays, Time, Sensors & Motion", steps: [9, 10, 11, 12] }, { title: "Unit 4: Capstone", steps: [13, 14, 15, 16] }] },
      steps: Array.from({ length: 16 }, (_, i) => m(`moxie-${String(i + 1).padStart(2, "0")}`, { label: `Session ${i + 1}` }))
    }),
    // ───── STEM Coliseum's own programs (pilot activities in coliseum.js: students see them only through this plan).
    ids({
      id: "tpl-coliseum-robotics", group: "coliseum", reviewed: false,
      title: "STEM Coliseum Robotics",
      essentialQuestion: "How do robot teams plan, build, and tune a machine that works?",
      goal: "Plan, calculate, code, and design the way a robotics team does, from a virtual robot to real CAD.",
      audience: { grades: ["6-8", "9-12"], minutes: null, equipment: [], prior: "Some coding helps. The last two activities are for grades 9–12." },
      workshop: { format: "6 activities, 45 to 90 minutes each (pilot: not taught yet)", sessions: [
        { title: "Code and drive", steps: [1, 2] }, { title: "Plan and decide", steps: [3, 4] }, { title: "Grades 9–12", steps: [5, 6] }] },
      steps: [
        m("col-vex-grid"), m("col-xrp-square"), m("col-drone-plan"), m("col-combat-weight"),
        m("col-gear-ratio", { required: false }), m("col-onshape-plate", { required: false })
      ]
    }),
    // ───── STEM Coliseum's own courses (coliseum-makers.js, coliseum-shop.js, coliseum-robotics.js). Pilots: none reviewed yet.
    ...[
      { id: "tpl-col-machines", title: "Simple Machines Sampler", q: "How can a small push move something big?", goal: "Join the Machine Rescue Squad. Learn one simple machine each week, then combine them in a big rescue.",
        grades: ["2-3", "4-5"], prior: "No experience needed. Written for K–5; kindergarten and grade 1 need a grown-up to read the steps.", format: "5 sessions, 90 minutes each", acts: ["col-sm-levers", "col-sm-wheels", "col-sm-pulleys", "col-sm-ramps", "col-sm-rescue"] },
      { id: "tpl-col-lego", title: "LEGO Engineers", q: "How does a robot know what to do?", goal: "Build and program a robot, teach it to sense the world, and show your family what it can do.",
        grades: ["2-3", "4-5"], prior: "No experience needed. Uses LEGO SPIKE Prime.", format: "5-day camp, 8 units", acts: ["col-lego-robot", "col-lego-move", "col-lego-touch", "col-lego-color", "col-lego-gyro", "col-lego-combine", "col-lego-tools", "col-lego-showcase"],
        parts: [["Day 1", [1, 2]], ["Day 2", [3, 4]], ["Day 3", [5, 6]], ["Day 4", [7]], ["Day 5", [8]]] },
      { id: "tpl-col-cars", title: "Ramp Cars: One-Visit Activities", q: "Where does a rolling car get its energy?", goal: "Build a car, test it on a ramp, and use your numbers to explain what happened. Choose one for a field trip or event.",
        grades: ["2-3", "4-5"], prior: "No experience needed.", format: "One 45-minute visit each", acts: ["col-car-ramp", "col-car-energy"], optional: ["col-car-energy"] },
      { id: "tpl-col-bridges", title: "Bridge Breakers", q: "How much can 100 craft sticks hold?", goal: "Find out why things break, design a truss, build it, and load it until it fails. Then explain what broke first.",
        grades: ["6-8", "9-12"], prior: "No experience needed.", format: "4 sessions, 2 hours each", acts: ["col-bb-forces", "col-bb-design", "col-bb-build", "col-bb-break"] },
      { id: "tpl-col-skills", title: "Skill Sessions", q: "What can I do with my own hands and the right tool?", goal: "Learn one real shop or electronics skill at a time. Each session stands alone, so take them in any order.",
        grades: ["6-8", "9-12"], prior: "No experience needed. Written for grades 7–12.", format: "9 workshops, about 2 hours each (Riveting is 2 evenings)", acts: ["col-ss-measure", "col-ss-layout", "col-ss-drill-tap", "col-ss-rivet", "col-ss-fasteners", "col-ss-solder", "col-ss-crimp", "col-ss-multimeter", "col-ss-cad"],
        parts: [["Shop fundamentals", [1, 2, 3, 4, 5]], ["Electrical basics", [6, 7, 8]], ["Digital fabrication", [9]]] },
      { id: "tpl-col-esp32", title: "ESP32 Projects", q: "What could a tiny computer do for someone?", goal: "Warm up with a weather station. Then choose one 10-hour project and build it all the way to a demo.",
        grades: ["6-8", "9-12"], prior: "Harbor Circuits, or the same skills.", format: "1 bonus session, then 1 project of about 10 hours", acts: ["col-esp-weather", "col-esp-env", "col-esp-dashboard", "col-esp-call", "col-esp-lamp", "col-esp-night", "col-esp-tilt", "col-esp-distance", "col-esp-line", "col-esp-avoid", "col-esp-car"], optional: "rest",
        parts: [["Warm-up", [1]], ["Choose one: sense and connect", [2, 3, 4, 5, 6, 7, 8]], ["Choose one: robots", [9, 10, 11]]] },
      { id: "tpl-col-mechatronics", title: "Design for Mechatronics", q: "How do you design a part someone else can build?", goal: "Learn professional CAD in Onshape, from the first sketch to a design review of your own machine.",
        grades: ["9-12"], prior: "An Onshape Education account.", format: "12 blocks of 2 hours (block 7 has two parts)", acts: ["01", "02", "03", "04", "05", "06", "07a", "07b", "08", "09", "10", "11", "12"].map((n) => "col-dfm-" + n),
        parts: [["Model", [1, 2, 3, 4]], ["Assemble", [5, 6]], ["Document and review", [7, 8, 9, 10]], ["Capstone", [11, 12, 13]]] },
      { id: "tpl-col-manufacturing", title: "Precision Manufacturing", q: "How do you make a part that's right, and prove it?", goal: "Read drawings, make real parts on real machines, and inspect every one. Finish with a part you planned yourself.",
        grades: ["9-12"], prior: "Machine safety certifications, before Session 1.", format: "12 sessions, 2 hours each", acts: Array.from({ length: 12 }, (_, i) => "col-pm-" + String(i + 1).padStart(2, "0")),
        parts: [["Foundations", [1, 2]], ["Stock preparation", [3, 4]], ["Lathe", [5, 6, 7]], ["Mill and CNC", [8, 9, 10]], ["Assembly and capstone", [11, 12]]] },
      { id: "tpl-col-ftc", title: "FTC Team Starter", q: "How does a robot team get from a kit to a match?", goal: "Write your first robot programs, tune them with data, and think like a scout.",
        grades: ["6-8", "9-12"], prior: "FIRST Tech Challenge is for grades 7–12. Needs an FTC robot, except for the last activity.", format: "6 activities, 75 to 90 minutes each", acts: ["col-ftc-opmode", "col-ftc-drive", "col-ftc-servo", "col-ftc-sensor", "col-ftc-encoder", "col-ftc-strategy"] },
      { id: "tpl-col-vex", title: "VEX V5 Team Starter", q: "What makes a robot reliable?", goal: "Drive, code, gear, and balance a V5 robot, then plan an autonomous run you can count on.",
        grades: ["6-8", "9-12"], prior: "A built VEX V5 robot.", format: "6 activities, 75 to 90 minutes each", acts: ["col-v5-drive", "col-v5-square", "col-v5-bumper", "col-v5-gears", "col-v5-tip", "col-v5-auton"] },
      { id: "tpl-col-vexiq", title: "VEX IQ Team Starter", q: "How do you make a robot better, one change at a time?", goal: "Drive, code, sense, pull, and build with VEX IQ, and use numbers to prove each change worked.",
        grades: ["4-5", "6-8"], prior: "No experience needed. Uses VEX IQ kits.", format: "5 activities, 60 to 75 minutes each", acts: ["col-iq-drive", "col-iq-square", "col-iq-sensor", "col-iq-tug", "col-iq-tower"] },
      { id: "tpl-col-seaperch", title: "SeaPerch Underwater Robots", q: "How do you drive a robot you can hardly see?", goal: "Learn how things hover, build an underwater robot from pipe and motors, balance it, and fly it through a pool course.",
        grades: ["4-5", "6-8", "9-12"], prior: "No experience needed. Grades 4–5 can do the first activity alone.", format: "5 activities, 45 to 90 minutes each, plus pool time", acts: ["col-sp-float", "col-sp-frame", "col-sp-control", "col-sp-trim", "col-sp-pool"] },
      { id: "tpl-col-mate", title: "MATE ROV Team Starter", q: "What would make a client trust your robot?", goal: "Run an underwater robot team like a company: plan the work, build a tool, prove it's safe, and demo it.",
        grades: ["6-8", "9-12"], prior: "The last activity needs a working underwater robot, like the one from SeaPerch.", format: "4 activities, 60 to 90 minutes each", acts: ["col-mate-company", "col-mate-tool", "col-mate-docs", "col-mate-demo"] }
    ].map((c) => ids({
      id: c.id, group: "coliseum", reviewed: false, title: c.title, essentialQuestion: c.q, goal: c.goal,
      audience: { grades: c.grades, minutes: null, equipment: [], prior: c.prior },
      workshop: { format: `${c.format} (pilot)`, sessions: (c.parts || c.acts.map((_, i) => [`Session ${i + 1}`, [i + 1]])).map(([title, steps]) => ({ title, steps })) },
      steps: c.acts.map((id, i) => m(id, { required: c.optional === "rest" ? i === 0 : !(c.optional || []).includes(id) }))
    })),
    // ───── STEM 207 workshops: packaged plans for a workshop day or series (proposed, not yet reviewed).
    // workshop.sessions group the steps; future names content that isn't ready yet (text only, never a step).
    ids({
      id: "tpl-ws-sampler", group: "workshop", reviewed: false,
      title: "Maine Tech Sampler",
      essentialQuestion: "What can you make with code, AI, virtual reality, and engineering?",
      goal: "Try a different kind of STEM in each activity, one from every category, and say which you'd explore next.",
      audience: { grades: ["4-5"], minutes: null, equipment: [], prior: "No experience needed." },
      workshop: { format: "Half day, about 3 hours with breaks", sessions: [
        { title: "Code and AI", steps: [1, 3] }, { title: "Explore and build", steps: [2, 4] }, { title: "Create", steps: [5, 6] }, { title: "Add-on: 3D printing (90 min)", steps: [7] }] },
      steps: [
        m("lab-dance-party", { label: "Coding", bridge: "Warm up: program a robot dance." }),
        m("acadia-from-above", { label: "Virtual reality", bridge: "Look closely before you guess." }),
        m("how-ai-sorts", { label: "AI", bridge: "Teach a computer to sort, then catch its mistakes." }),
        m("paper-bridge", { label: "Engineering", bridge: "Test, change one thing, test again." }),
        m("pixel-art-code", { label: "Creative", bridge: "Code a picture with pixels." }),
        m("sink-or-float", { label: "Science", required: false, bridge: "If there's time: predict, test, explain." }),
        m("3d-buoy-charm", { label: "3D Printing", required: false, bridge: "Add-on with a 3D printer: design a buoy charm to take home." })
      ]
    }),
    ids({
      id: "tpl-ws-robots", group: "workshop", reviewed: false,
      title: "Robots & Smart Machines",
      essentialQuestion: "How do machines follow rules, and when do they learn instead?",
      goal: "Write precise instructions, program sensors and decisions, and explain when a person should check a machine.",
      audience: { grades: ["4-5", "6-8"], minutes: null, equipment: [], prior: "No coding experience needed." },
      workshop: { format: "Two sessions of about 90 minutes", sessions: [
        { title: "Machines that follow rules", steps: [1, 2, 3] }, { title: "Machines that decide and learn", steps: [4, 5, 6] }] },
      future: ["Next step: the Harbor Circuits course (in pilot), where partners build a working ESP32 device that helps someone."],
      steps: [
        m("lab-robot-chef", { label: "Session 1", bridge: "Robots do exactly what you say. Find the bugs." }),
        m("sense-think-act", { label: "Session 1", bridge: "Be the robot: sense, think, act." }),
        m("lab-line-follower", { label: "Session 1", bridge: "Give a snowplow robot rules for its two sensors." }),
        m("lab-moon-gate", { label: "Session 2", bridge: "If this, then that: test every case." }),
        m("lab-pattern-machine", { label: "Session 2", bridge: "Now the machine learns from examples instead of rules." }),
        m("ai-limits-detectives", { label: "Session 2", required: false, bridge: "Grades 6–8: when is the computer wrong?" })
      ]
    }),
    ids({
      id: "tpl-ws-katahdin", group: "workshop", reviewed: false,
      title: "Coast to Katahdin Explorers",
      essentialQuestion: "What can we notice, test, and build about Maine, from the coast to the mountains?",
      goal: "Observe Maine places, code a lobster boat, sort with a machine, and build a working lighthouse beam.",
      audience: { grades: ["2-3", "4-5"], minutes: null, equipment: [], prior: "No experience needed." },
      workshop: { format: "Four sessions of about 45 minutes", sessions: [
        { title: "Observe", steps: [1] }, { title: "Code", steps: [2] }, { title: "Sort and test", steps: [3, 4] }, { title: "Build", steps: [5, 6] }, { title: "Add-on: 3D printing (90 min)", steps: [7] }] },
      steps: [
        m("lab-field-station", { label: "Session 1", bridge: "Tide pools and the North Woods. What do you notice?" }),
        m("lab-rover", { label: "Session 2", bridge: "Steer a lobster boat with code. Do the first voyage." }),
        m("blueberry-sorter", { label: "Session 3", bridge: "Help a machine sort wild blueberries." }),
        m("melting-race", { label: "Session 3", bridge: "Predict which ice melts first, then test it." }),
        m("lighthouse-beam", { label: "Session 4", bridge: "Build a beam that reaches the far shore." }),
        m("animate-your-name", { label: "Session 4", required: false, bridge: "If there's time: make your initials move." }),
        m("3d-trail-marker", { label: "3D Printing", required: false, bridge: "Add-on for grades 4–5 with a 3D printer: design a trail marker." })
      ]
    }),
    ids({
      id: "tpl-ws-captain-code", group: "workshop", reviewed: false,
      title: "Captain Code Workshop",
      essentialQuestion: "How do programmers make a machine do exactly what they mean?",
      goal: "Program a lobster boat through Casco Bay: sequences, debugging, loops, if / else, a variable, and your own blocks, then see the code in Python.",
      audience: { grades: ["2-3", "4-5", "6-8"], minutes: 90, equipment: ["computer"], prior: "No experience needed." },
      workshop: { format: "One 90-minute session", sessions: [{ title: "Captain Code", steps: [1] }, { title: "Early finishers", steps: [2] }] },
      steps: [
        m("lab-captain-code", { label: "Workshop", bridge: "Finish Casco Bay, all 10 levels, and earn Casco Bay Certified Captain." }),
        m("lab-harbor-python", { required: false, bridge: "Done early? Type the same kind of program in real Python." })
      ]
    }),
    ids({
      id: "tpl-ws-first-website", group: "workshop", reviewed: false,
      title: "Build Your First Website Workshop",
      essentialQuestion: "How do web developers make a page that real people can understand and use?",
      goal: "Plan, code, test, and ship a web page for a made-up Maine business in real HTML and CSS.",
      audience: { grades: ["2-3", "4-5", "6-8"], minutes: 90, equipment: ["computer"], prior: "No experience needed. Comfortable typing helps." },
      workshop: { format: "One 90-minute session", sessions: [{ title: "Plan on paper", steps: [1] }, { title: "Build Your First Website", steps: [2] }, { title: "Early finishers", steps: [3] }] },
      steps: [
        m("wireframe-first", { required: false, bridge: "Optional warm-up: sketch and test a wireframe on paper. Stage 1 of the workshop covers this too." }),
        m("lab-build-your-first-website", { label: "Workshop", bridge: "Finish all 8 stages and ship your website." }),
        m("lab-web-builder", { required: false, bridge: "Done early? Practice HTML and CSS in the Web Builder Lab." })
      ]
    }),
    ids({
      id: "tpl-maine-coast", reviewed: true,
      title: "Maine Coast Explorers",
      essentialQuestion: "How does a working coast function, and how can we explain it?",
      goal: "Understand and explain a working coast.",
      finalProduct: "A small coastal exhibit: a field log, a tide graph, reflector prototype and test notes, an animated lighthouse signal, and an explanation connecting evidence to design choices.",
      audience: { grades: ["6-8"], minutes: null, equipment: [], prior: "Basic Scratch event experience." },
      steps: [
        m("lab-field-station", { label: "Observe", evidence: "A field log that separates observations from inferences, and questions about coastal conditions." }),
        m("tide-watchers", { label: "Investigate", evidence: "A tide graph and an explanation of why conditions differ across locations." }),
        m("lighthouse-beam", { label: "Engineer", evidence: "A prototype image or a teacher observation, plus before-and-after test notes." }),
        m("event-party", { label: "Readiness", required: false, bridge: "For students without Scratch event experience, before the Program step. Its time isn't in the pathway total." }),
        m("lighthouse-network", { label: "Program", evidence: "A Scratch project and an explanation of how events and messages coordinate it." }),
        m("maine-postcard", { label: "Communicate", bridge: "Reuse the lighthouse scene as the postcard base where practical.", evidence: "Explain one accurate observation and one creative choice." }),
        syn("Explain how observation, data, physical design, and code contributed to the exhibit.", [20, 30])
      ]
    }),
    ids({
      id: "tpl-machine-decisions", reviewed: true,
      title: "How Machines Make Decisions",
      essentialQuestion: "When should a computer's decision be checked by a person?",
      goal: "Distinguish explicit rules from learned patterns, and explain when human review matters.",
      finalProduct: "A story in which a character checks a computer's recommendation.",
      audience: { grades: ["6-8"], minutes: null, equipment: [], prior: "" },
      steps: [
        m("lab-moon-gate"),
        m("lab-pattern-machine"),
        m("ai-limits-detectives"),
        m("interactive-story"),
        syn("Create a story in which a character checks a computer's recommendation.", null)
      ]
    }),
    ids({
      id: "tpl-instructions-invention", reviewed: true,
      title: "From Instructions to Invention",
      essentialQuestion: "How do we make instructions another person can follow?",
      goal: "Communicate precise instructions, test them with another person, and improve an ambiguous step.",
      finalProduct: "Revised instruction cards and a peer-decoded picture.",
      audience: { grades: ["2-3", "4-5"], minutes: null, equipment: [], prior: "No coding experience or headset needed." },
      steps: [
        m("fix-the-recipe"),
        m("sense-think-act"),
        m("pixel-art-code"),
        syn("Share your revised instruction cards, and have a partner decode your picture.", null)
      ]
    }),
    // Built from the AI learning route (STEM.aiRoute): one step per activity, each step's idea as its bridge.
    // Not yet reviewed by an educator, so it shows "Proposed: review before teaching".
    ids({
      id: "tpl-ai-route", reviewed: false,
      title: "AI Learning Route",
      essentialQuestion: "How do computers learn from examples, and when should a person check their answers?",
      goal: "Six steps, from spotting patterns to deciding when AI should be trusted.",
      finalProduct: STEM.aiRoute[STEM.aiRoute.length - 1].idea,
      audience: { grades: [], minutes: null, equipment: [], prior: "" },
      steps: (() => {
        const seen = new Set();
        return STEM.aiRoute.flatMap((st) => st.activities.filter((id) => !seen.has(id) && seen.add(id)).map((id) => m(id, { label: `Step ${st.step}`, bridge: st.idea })));
      })()
    }),
    // Built from the seven-stage coding pathway: each stage's first mission is required, the others optional practice.
    ids({
      id: "tpl-coding-foundations", reviewed: true,
      title: "Coding Foundations",
      essentialQuestion: "How do we go from clear instructions to a project of our own?",
      goal: "Seven readiness-based stages, from first instructions to independent projects.",
      finalProduct: STEM.pathway[STEM.pathway.length - 1].project,
      audience: { grades: [], minutes: null, equipment: [], prior: "" },
      steps: STEM.pathway.flatMap((st) => st.activities.map((id, i) => m(id, {
        label: `Stage ${st.stage}`, required: i === 0,
        bridge: i === 0 ? `${st.title}. ${st.iCan}` : `More practice for stage ${st.stage}.`
      })))
    }),
    // Crews (planning/CODING_PLAN.md): a workforce track of activities, earning a crew patch. Proposed, not yet reviewed.
    ids({
      id: "tpl-crew-ai-engineer", group: "crew", reviewed: false,
      title: "AI Engineer Crew",
      essentialQuestion: "How do people who build with AI make sure it's right?",
      goal: "Learn how AI finds patterns, where it goes wrong, how to give it clear prompts, and how to test and fix the code it writes, then decide when a human must check its work.",
      finalProduct: "A bug report on AI-written code (the line, what's wrong, a test that proves it, the fix) and a class rule for when a person must review an AI's work.",
      audience: { grades: ["6-8"], minutes: null, equipment: ["computer"], prior: "Loops and functions in blocks. Harbor Python Lab chapters 1–3 before the Code Review lab." },
      steps: [
        m("lab-pattern-machine", { label: "How AI learns", bridge: "Train a model, then catch it learning the wrong lesson." }),
        m("ai-limits-detectives", { label: "When AI is wrong", bridge: "Trace AI mistakes back to their training data." }),
        m("prompt-precision", { label: "Clear prompts", bridge: "Play the AI: prompts are instructions it follows word for word." }),
        m("lab-harbor-python", { label: "Read and fix code", bridge: "Chapters 1–3: read Python, put it in order, fix bugs." }),
        m("lab-code-review", { label: "Review AI code", bridge: "Run, test, and fix code an AI wrote (a simulation)." }),
        m("trust-but-verify", { label: "Human review", bridge: "Decide when a person must check an AI's work." })
      ]
    }),
    ids({
      id: "tpl-crew-game-dev", group: "crew", reviewed: false,
      title: "Game Dev Crew",
      essentialQuestion: "What makes a game fun to play, and how do game developers find out?",
      goal: "Build games with scoring and choices, design and tune levels, playtest with real players, and ship a better version with release notes.",
      finalProduct: "An original game, version 2, with playtest notes and release notes that explain what changed and why.",
      audience: { grades: ["6-8"], minutes: null, equipment: ["computer"], prior: "Loops, events, and variables in Scratch or Harbor Code." },
      steps: [
        m("score-keeper", { label: "Scoring", bridge: "Variables keep score and make a game fair." }),
        m("interactive-story", { label: "Player choices", bridge: "If–else gives players choices that matter." }),
        m("lab-level-designer", { label: "Level design", bridge: "Design levels that are possible, interesting, and just hard enough." }),
        m("capstone-studio", { label: "Build", bridge: "Plan and build version 1 of an original game." }),
        m("playtest-lab", { label: "Playtest and ship", bridge: "Watch real players, fix the biggest problem, and ship version 2 with release notes." })
      ]
    }),
    ids({
      id: "tpl-crew-cyber", group: "crew", reviewed: false,
      title: "Cyber Defender Crew",
      essentialQuestion: "How do people keep information safe, and how do attackers try to trick them?",
      goal: "Encrypt and crack messages, build strong passphrases, spot phishing, judge what to trust, and plan a defense for a workplace.",
      finalProduct: "A security plan for a made-up Maine co-op, with ranked risks, defenses, and three rules people will follow.",
      audience: { grades: ["4-5", "6-8"], minutes: null, equipment: ["computer"], prior: "None. Students should read comfortably on their own." },
      steps: [
        m("lab-cyber-defender", { label: "Defend", bridge: "Ciphers, passphrases, phishing, and privacy, all in one lab." }),
        m("secret-substitution", { label: "Crack", bridge: "A cipher with a huge number of keys can still leak patterns." }),
        m("trust-but-verify", { label: "Verify", bridge: "Check before you trust, whether it's an email or an AI answer." }),
        m("defender-plan", { label: "Plan", bridge: "Put it together: find the risks and make a plan people will follow." })
      ]
    }),
    // Coding Foundations for grades 2–3 (planning/CODING_PLAN.md): every stage reachable with labs and
    // hands-on activities written for 2–3. Each activity appears once; notes name the levels for each stage.
    ids({
      id: "tpl-coding-foundations-23", reviewed: false,
      title: "Coding Foundations: Grades 2–3",
      essentialQuestion: "How do we go from clear instructions to a project of our own?",
      goal: "All seven coding stages for younger coders, from precise instructions to a program they design, using labs and hands-on activities.",
      finalProduct: "A Harbor Code program the student designs, with the fewest blocks they can, and an explanation of how it works.",
      audience: { grades: ["2-3"], minutes: null, equipment: [], prior: "No coding experience needed." },
      steps: [
        m("lab-robot-chef", { label: "Stage 1", bridge: "Clear instructions: fix the robot chef's sandwich steps." }),
        m("robot-maze-mission", { label: "Stage 1", required: false, bridge: "More practice: walk the maze, then code it." }),
        m("lab-dance-party", { label: "Stages 1 and 3", bridge: "Levels 1–4 for sequence; level 5 adds a Repeat loop." }),
        m("animate-your-name", { label: "Stage 2", bridge: "Events: each letter moves when it's clicked." }),
        m("lab-moon-gate", { label: "Stage 4", bridge: "Choices: write an IF / ELSE rule and test every badge." }),
        m("lobster-trap-logic", { label: "Stage 4", required: false, bridge: "More practice: keep-or-release rules as a flowchart." }),
        m("lab-space-blob", { label: "Stage 5", bridge: "Variables: count the snacks, and start from a known value." }),
        m("lab-rover", { label: "Stages 6 and 7", bridge: "Harbor Code Voyage 1: level 11 is functions (your own block); level 12 is a free build with the fewest blocks." })
      ]
    })
  ];
})();

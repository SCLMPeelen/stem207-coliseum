/*
 * STEM 207 — Harbor Circuits, a physical computing pathway (16 ESP32 sessions in 4 units).
 *
 * Planning brief: planning/MOXIE_PLAN.md. Validation backlog: planning/MOXIE_VALIDATION.md.
 *
 * Course material comes from the 16 Harbor Circuits student sheets (Session_01…16.docx), imported by
 * tools/import_moxie_sheets.py into data/moxie-content.js (STEM.moxieContent, loaded before
 * this file) and merged onto each session below. Reuse permission for the text, diagrams,
 * and code was confirmed by Program on October 22, 2026 (MOXIE_VALIDATION.md, item 12).
 * The sheets' blanks stay blanks: answer keys never go in this public repo. Grades and
 * minutes stay null until a pilot sets them; never guess them.
 *
 * pub (publication state, per session and for the pathway):
 *   "draft" → "review" → "hardware" → "pilot" → "published"
 *   Educators see every state. "pilot" sessions also reach students whose class has them
 *   assigned. Only "published" sessions join STEM.activities (the library, counts, and
 *   suggestions). `version` is the content version and is saved with each piece of work.
 */
window.STEM = window.STEM || {};

window.STEM.moxie = {
  id: "moxie",
  name: "Harbor Circuits",
  tagline: "Code it. Build it. Make it matter.",
  promise: "A STEM 207 pathway where students turn code into working devices that help people.",
  intro:
    "Start with a blinking light. Finish with something that matters. In Harbor Circuits, students learn to code, connect circuits, and bring their ideas to life with lights, buttons, displays, sensors, and movement. Working with a partner, they test ideas, track down bugs, and build a device for a real person's problem. Every project tells a story: who it helps, how it works, and what changed along the way.",
  pub: "pilot",
  version: "1.0",
  units: [
    { n: 1, title: "Outputs", question: "How can code change something in the physical world?",
      progress: "Explain and intentionally change an output pattern.", sessions: ["moxie-01", "moxie-02", "moxie-03", "moxie-04"] },
    { n: 2, title: "Inputs & Decisions", question: "How can a device respond to a person?",
      progress: "Show the Smart Crosswalk and explain how it remembers a request.", sessions: ["moxie-05", "moxie-06", "moxie-07", "moxie-08"] },
    { n: 3, title: "Displays, Time, Sensors & Motion", question: "How can a device sense, communicate, and move?",
      progress: "Demonstrate the parts your capstone idea needs.", sessions: ["moxie-09", "moxie-10", "moxie-11", "moxie-12"] },
    { n: 4, title: "Capstone", question: "What could we build that helps someone?",
      progress: "Design approval, working subsystems, a tested improvement, and the showcase.", sessions: ["moxie-13", "moxie-14", "moxie-15", "moxie-16"] }
  ],
  partner: {
    summary: "Partners share one circuit and take turns. The Driver types the code. The Builder handles the hardware. Switch every challenge.",
    individual: "A shared circuit doesn't mean both partners understand it. Each student explains the work on their own."
  },
  // From the 16 lessons together. Exact models, quantities, and spares come after the kit is reconciled.
  kit: {
    status: "Pending: reconcile with the kit you own before buying anything.",
    core: ["ESP32 board (exact board pending validation)", "Data-capable USB cable", "Computer with the Arduino IDE", "Breadboard and jumper wires",
      "Colored LEDs", "220 Ω and 10 kΩ resistors", "Push buttons", "10 kΩ potentiometer (knob)", "Passive buzzer",
      "128×64 OLED display (Adafruit libraries named in the lessons)", "HC-SR04 distance sensor", "1 kΩ and 2 kΩ resistors (voltage divider)", "SG90 servo", "Ruler"],
    optional: ["RGB LED", "Light and temperature sensors with matching resistors", "Instructor-managed power module"]
  },
  capstone: {
    requirements: [
      "Solves a real problem for someone at home, at school, or at the Coliseum.",
      "At least one input.",
      "At least two outputs of different types.",
      "Code with a variable, an if/else, and comments.",
      "Only parts from the kit, with a circuit plan your teacher approved.",
      "Three measurable criteria, with test results.",
      "Peer feedback and at least one improvement.",
      "A one-minute pitch and demo, with both partners taking part."
    ],
    schedule: "Session 13 plans build time in Sessions 14, 15, and part of 16. Don't plan Session 16 as all presentations."
  },
  // The source rubric describes only "Meets" (3 of 4). Give feedback per dimension; no scores until the other levels are written.
  rubric: ["Function", "Code & comments", "Circuit", "Design process", "Communication", "Teamwork"],
  pending: {
    grades: "Grade range: pending a pilot.",
    minutes: "Minutes per session: pending a classroom pilot.",
    board: "Supported board: pending. Session 1 assumes a USB-C ESP32 Dev Module with a built-in LED on pin 2.",
    software: "Software: pending a tested Arduino IDE, ESP32 board package, and library set."
  }
};

(function () {
  const STEM = window.STEM;
  const UNIT_OF = (n) => Math.ceil(n / 4);
  const COMMON_NOTES = [
    "Answer sketches and teacher solutions are in the private Harbor Circuits teacher kit, never on this site. The blanks students fill in aren't graded on screen: check them at checkoff.",
    "Check each student's own explanation. A shared circuit doesn't mean both partners understand it."
  ];
  const kitBasics = ["ESP32 board", "Data-capable USB cable", "Computer with the Arduino IDE"];

  /* Diagram alt text, written by looking at each sheet's picture. The text version comes from the wiring table. */
  const ALT = {
    1: "Diagram of the ESP32 board: the antenna at the top, pins down both sides (EN to VIN on the left, D23 to 3V3 on the right), the red power LED, the blue built-in LED on D2, the EN and BOOT buttons, and the USB-C port at the bottom.",
    2: "Breadboard diagram: the ESP32 with a red LED on pin D25 and a green LED on pin D26, each through a 220 Ω resistor, and both LEDs to the GND rail.",
    3: "Breadboard diagram: the ESP32 with red, yellow, and green LEDs, each through a 220 Ω resistor, on pins D25, D26, and D27, and all to GND.",
    4: "Breadboard diagram: the ESP32 with one blue LED on pin D25 through a 220 Ω resistor, and the LED to the GND rail.",
    5: "Breadboard diagram: the ESP32 with three button-and-LED sets. Yellow: button on D16, LED on D25. Green: button on D17, LED on D26. Blue: button on D18, LED on D27. Each button goes from 3V3 with a 10 kΩ pull-down to GND; each LED has a 220 Ω resistor.",
    6: "Breadboard diagram: the ESP32 with red, yellow, and green LEDs on D25, D26, and D27, and two buttons, S1 on D16 and S2 on D17, each with a 10 kΩ pull-down.",
    7: "Breadboard diagram: the ESP32 with a knob (potentiometer): outer legs to 3V3 and GND, middle leg to D34. A blue LED on D25 through a 220 Ω resistor.",
    8: "Breadboard diagram of the Smart Crosswalk: WALK (white) on D32, DON'T WALK (red) on D33, car red on D25, car yellow on D26, car green on D27, a passive buzzer with its + leg on D23, and a WALK button on D16 (RX2) with a pull-down.",
    9: "Breadboard diagram: the ESP32 with a 128×64 OLED display (GND, VCC to 3V3, SCL to D22, SDA to D21) and a knob whose middle leg goes to D34.",
    10: "Breadboard diagram: the ESP32 with the OLED display (SCL to D22, SDA to D21) and one button from 3V3 to D16 with a 10 kΩ pull-down to GND.",
    11: "Breadboard diagram: the ESP32 with an HC-SR04 distance sensor (VCC to VIN 5 V, Trig to D5, Echo through a 1 kΩ and 2 kΩ voltage divider to D4), green, yellow, and red LEDs on D25, D26, and D27, and a buzzer on D23.",
    12: "Breadboard diagram: the ESP32 with an SG90 servo (signal to D13, power to VIN 5 V, ground to GND) and a knob whose middle leg goes to D34."
  };
  const BOARD_TEXT = "Left side, top to bottom: EN, VP, VN, D34, D35, D32, D33, D25, D26, D27, D14, D12, D13, GND, VIN. Right side, top to bottom: D23, D22, TX0, RX0, D21, D19, D18, D5, TX2, RX2, D4, D2, D15, GND, 3V3. D-numbers are the pins you use in code (D25 = pin 25). GND is ground (−). VIN is 5 V from USB, for servo and sensor power only. 3V3 is 3.3 V power. The red LED means power is on. The blue LED is the built-in LED on D2. EN restarts the board; hold BOOT if an upload is stuck at \"Connecting...\". USB-C gives power and uploads code.";
  /* A wiring table as text, row by row: "Header: cell. Header: cell." */
  const tableText = (t) => t.rows.map((r) => r.map((c, i) => (c ? `${t.head[i] || ""}: ${c}` : "")).filter(Boolean).join(", ")).filter(Boolean).join(". ") + ".";

  /* One session record. Shared fields match activities.js so a published session works everywhere. */
  function session(n, title, kind, focus, evidence, check, extra = {}) {
    const id = `moxie-${String(n).padStart(2, "0")}`;
    const C = (STEM.moxieContent || {})[id] || null;   // the sheet's content
    const u = STEM.moxie.units[UNIT_OF(n) - 1];
    const prev = n > 1 ? `moxie-${String(n - 1).padStart(2, "0")}` : null;
    const rec = {
      id, title, area: "engineering",
      summary: `Harbor Circuits session ${n} of 16. ${focus}.`,
      // Readiness within Harbor Circuits by unit (a proposal until the pilot): outputs, then decisions and sensing, then the capstone.
      level: u.n === 1 ? "beginner" : u.n === 4 ? "advanced" : "intermediate",
      grades: [],
      duration: null,
      format: "collaborative",
      equipment: ["computer", "electronics"],
      source: "adapted",
      keywords: ["moxie", "esp32", "arduino", "electronics", "physical computing", "coding"],
      access: { account: "none", cost: "free", supervision: true, hardware: ["ESP32 kit (exact board pending validation)", "Computer with the Arduino IDE"] },
      launch: { status: "none" },
      pub: "pilot",
      version: "1.0",
      moxie: Object.assign({ session: n, unit: u.n, kind, focus, evidence, gates: [], plan: null,
        sourceFile: extra.sourceFile }, extra.moxie || {}),
      mission: `Learning focus: ${focus}.`,
      learn: focus.split("; ").map((x) => x.charAt(0).toUpperCase() + x.slice(1) + "."),
      before: {
        materials: kitBasics.concat(extra.materials || []),
        setup: ["Setup steps are in review with the teacher guide."],
        prerequisites: prev ? `Harbor Circuits session ${n - 1}, or a demonstration of the same skills to your teacher.` : "None. This is the first Harbor Circuits session."
      },
      steps: [],
      stopAt: evidence,
      check,
      reflect: check,
      extend: "The stretch challenge is in review.",
      // Lesson content: empty in the outline edition.
      wiring: null,     // [[part, pin, note], ...]
      diagram: null,    // { src, alt, text }
      code: null,       // { lines: [...], file } — keep the blanks in student code
      tests: null,      // [check, ...]
      stretch: null,
      notice: null,     // an urgent correction students and teachers must see
      teacherNotes: (extra.notes || []).concat(COMMON_NOTES)
    };
    return C ? withSheet(rec, C) : rec;
  }

  /* Put the sheet's content on a session record. Everything students read comes from the sheet. */
  function withSheet(rec, C) {
    const M = rec.moxie;
    M.sheet = C;                                   // the full sheet, for capstone pages and print
    M.based = C.based || "";
    M.unitLabel = C.unitLabel || "";
    rec.mission = (C.mission || []).join(" ") || rec.mission;
    rec.summary = `Harbor Circuits session ${M.session} of 16. ${(C.mission || [])[0] || M.focus}`;
    if (C.need) rec.before.materials = C.need;
    if (C.before || C.howWeWork) rec.before.setup = C.before || C.howWeWork;
    M.setupTitle = C.howWeWork ? "How we work" : "Before you wire";
    if (C.meet) M.meet = { text: C.meet.text };
    if (C.connect) rec.steps = C.connect;
    if (C.build && C.build.tables.length) {
      const [head, ...rows] = C.build.tables[0];
      rec.wiring = { head, rows: rows.filter((r) => r.some(Boolean)) };
      M.buildNotes = C.build.notes;
    }
    const img = C.images || {};
    if (img.board) M.board = { src: img.board, alt: ALT[1], text: BOARD_TEXT };
    if (img.wiring) rec.diagram = { src: img.wiring, alt: ALT[M.session] || `Wiring diagram for ${rec.title}.`, text: rec.wiring ? tableText(rec.wiring) : "" };
    if (C.concept) M.concept = { title: C.concept.heading, text: C.concept.text, tables: C.concept.tables };
    if (C.plan) M.planSheet = { title: C.plan.heading, text: C.plan.text, tables: C.plan.tables };
    if (C.code) rec.code = { intro: C.code.intro, lines: C.code.lines, remember: C.code.remember, file: null };
    if (C.test) rec.tests = C.test;
    if (C.stuck) rec.stuck = C.stuck;
    if (C.stretch) { rec.stretch = C.stretch.text; M.stretchHint = C.stretch.hint; rec.extend = C.stretch.text; }
    if (C.think) { M.think = C.think; rec.reflect = C.think; }
    if (C.checkoff && C.checkoff.length) M.checkoff = C.checkoff;
    if (C.explain) rec.check = C.explain;
    M.signoffs = C.signoffs || [];
    if (M.signoffs.includes("Stretch goal") && !M.gates.includes("stretch")) M.gates = M.gates.concat("stretch");
    return rec;
  }

  const S = (n, ...args) => session(n, ...args);
  STEM.moxieSessions = [
    S(1, "Hello, ESP32!", "build", "Upload a program; setup and loop; a heartbeat LED; the Serial Monitor",
      "A working heartbeat, a saved sketch, and an explanation of setup and loop.",
      "Explain what setup() does and what loop() does in your heartbeat program.",
      { sourceFile: "Session_01_Hello_ESP32.docx", notes: [
        "Validate first: the lesson assumes a USB-C ESP32 Dev Module with a built-in LED on pin 2. Later sheets use D, RX2, and TX2 labels. Match the diagrams to your boards.",
        "Validate first: board package, drivers, and device restrictions. Record a known-working setup in the teacher guide."] }),
    S(2, "Double Blink", "build", "External LEDs; resistors; alternating outputs; a timing variable",
      "Two LEDs blinking in opposite patterns, and an explanation of a timing change.",
      "Change your timing variable. Explain what changed and why.",
      { sourceFile: "Session_02_Double_Blink.docx", materials: ["LEDs", "220 Ω resistors", "Breadboard and jumper wires"] }),
    S(3, "Traffic Light", "build", "Pseudocode; an ordered sequence; timing variables",
      "A finished plan, a working light cycle, and a timing observation.",
      "Explain how your plan matches the order of your traffic light.",
      { sourceFile: "Session_03_Traffic_Light.docx", materials: ["Red, yellow, and green LEDs", "220 Ω resistors"], moxie: { plan: "pseudocode" } }),
    S(4, "Fading & Color Mixing", "build", "PWM; counted loops; gradual output changes",
      "A working single-LED fade and an explanation. RGB mixing stays an optional stretch.",
      "Explain how your code makes the LED fade.",
      { sourceFile: "Session_04_Fading_Color_Mixing.docx", materials: ["LED", "220 Ω resistor", "RGB LED (optional stretch)"], notes: [
        "Validate first: run the fade sketch with the selected ESP32 board package.",
        "Validate first: the RGB stretch guesses wiring from brightness. Replace it with instructions for your RGB part and test both."] }),
    S(5, "I Control the Lights", "build", "Digital inputs; pull-down resistors; if/else",
      "Three button and LED behaviors, and an explanation of a pull-down.",
      "Explain what the pull-down resistor does for your button.",
      { sourceFile: "Session_05_I_Control_the_Lights.docx", materials: ["Push buttons", "10 kΩ resistors", "LEDs"] }),
    S(6, "Too Many Switches", "build", "Four input cases; AND; else-if; a helper function",
      "Truth-table checks and an explanation of the order of the cases.",
      "Explain why the order of your if and else-if cases matters.",
      { sourceFile: "Session_06_Too_Many_Switches.docx", materials: ["Two push buttons", "LEDs"], moxie: { plan: "truth-table" }, notes: [
        "Before publishing: the stretch asks for press-and-release, but the hint only sets an armed flag on press. Add release handling to the teacher solution and test it."] }),
    S(7, "Knobs & Numbers", "build", "Analog input; mapping; serial values",
      "Brightness controlled by the knob, and an explanation of map().",
      "Explain what map() does with the knob's number.",
      { sourceFile: "Session_07_Knobs_Numbers.docx", materials: ["10 kΩ potentiometer", "LED"], notes: [
        "Review the simplified analog voltage example against your board's real limits."] }),
    S(8, "Smart Crosswalk", "build", "Combine outputs, a remembered request, and sound",
      "Approved pseudocode, a working crosswalk, and an explanation of how it remembers a request.",
      "Explain how your crosswalk remembers a button press.",
      { sourceFile: "Session_08_Smart_Crosswalk.docx", materials: ["LEDs", "Push button", "Passive buzzer"], moxie: { plan: "pseudocode", gates: ["plan"] }, notes: [
        "Before publishing: the code checks the button during some waits but uses plain delays during chirps. Decide what happens to a press during green, yellow, red, and WALK, and test each one.",
        "Validate first: tone() on your ESP32 board package."] }),
    S(9, "Talking Displays", "build", "Libraries; drawing on an OLED; live values",
      "A live knob value on the OLED, and an explanation of the display steps.",
      "Explain the steps your code takes to show a number on the display.",
      { sourceFile: "Session_09_Talking_Displays.docx", materials: ["128×64 OLED display", "10 kΩ potentiometer"], notes: [
        "Validate first: install and run the named Adafruit libraries. Check the OLED address troubleshooting with your display."] }),
    S(10, "Stopwatch", "build", "Elapsed time; state; button-edge detection",
      "A start/stop demonstration, a comparison with a phone timer, and an explanation of the timing.",
      "Explain how your stopwatch measures time.",
      { sourceFile: "Session_10_Stopwatch.docx", materials: ["Push button", "128×64 OLED display"], notes: [
        "Before publishing: test with real buttons. The troubleshooting blames double counts on lastButton; edge detection and debounce are different ideas. Add a tested debounce explanation if needed."] }),
    S(11, "Parking Assistant", "build", "Distance sensing; thresholds; calibration",
      "A teacher wiring check, three distance readings, and the zone behavior.",
      "Explain how your device decides which distance zone you're in.",
      { sourceFile: "Session_11_Parking_Assistant.docx", materials: ["HC-SR04 distance sensor", "1 kΩ and 2 kΩ resistors", "LEDs", "Passive buzzer", "Ruler"], moxie: { gates: ["wiring"] }, notes: [
        "Safety gate: check every Echo voltage divider before a pair powers the circuit. Mark it on the Harbor Circuits teacher page.",
        "Before publishing: document what happens at exactly 10 cm and 30 cm, and when there's no echo (the code uses 999). No measurement is not the same as a safe distance."] }),
    S(12, "Making Things Move", "build", "Servo positions; map(); brainstorming problems",
      "Controlled servo movement and three capstone problem ideas.",
      "Explain how your code sets the servo's position.",
      { sourceFile: "Session_12_Making_Things_Move.docx", materials: ["SG90 servo", "10 kΩ potentiometer", "Power module (teacher-managed fallback)"], notes: [
        "Validate first: servo power, including the power-module fallback. Check the expected servo travel with your servos."] }),
    S(13, "Capstone: Define & Design", "design", "A user's need; measurable criteria; parts and pins; a circuit and code plan",
      "A design your teacher approved, with three measurable criteria.",
      "Explain who your device helps and how you'll know it works.",
      { sourceFile: "Session_13_Capstone_Define_Design.docx", moxie: { gates: ["design"] }, notes: [
        "Approve each team's design on the Harbor Circuits teacher page before they build.",
        "Before publishing: the capstone pin list leaves out pin 2, which Session 1 uses for the built-in LED. Explain the difference to students.",
        "Build time is Sessions 14, 15, and part of 16."] }),
    S(14, "Capstone: Build Sprint", "buildlog", "Testing subsystems; putting them together; debugging",
      "A working subsystem, the build checklist, a bug log, and any changes to the plan.",
      "Explain one bug you found and how you fixed it.",
      { sourceFile: "Session_14_Capstone_Build_Sprint.docx", moxie: { gates: ["subsystem"] } }),
    S(15, "Capstone: Test & Improve", "testimprove", "Testing against criteria; feedback; revision",
      "Three test results, peer feedback, an improvement, a showcase card, and a pitch plan.",
      "Explain one change you made after testing or feedback, and why.",
      { sourceFile: "Session_15_Capstone_Test_Improve.docx", moxie: { gates: ["card"] } }),
    S(16, "Capstone Showcase", "showcase", "Demonstration; explanation; reflection",
      "A one-minute pitch, a device demo, feedback, and your own reflection and self-rating.",
      "Explain what you would improve next, and why.",
      { sourceFile: "Session_16_Capstone_Showcase.docx", moxie: { gates: ["pitch"] }, notes: [
        "Mark each team's pitch on the Harbor Circuits teacher page once both partners have taken part.",
        "Part of this session is still build time. Keep the showcase private to the class unless you decide otherwise."] })
  ];

  // Only published sessions join the shared library. The rest are drafts (STEM.drafts), reached through the Harbor Circuits pages.
  STEM.moxieSessions.forEach((s) => (s.pub === "published" ? STEM.activities : STEM.drafts).push(s));
})();

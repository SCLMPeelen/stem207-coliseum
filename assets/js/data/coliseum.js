/*
 * STEM 207 — STEM Coliseum's own programs: XRP, VEX, drones, combat robots, Onshape, and robot drives,
 * plus the class links shown to grown-ups.
 *
 * The activities are pub: "pilot": educators can open them, and students see one only when its Learning Plan
 * ("STEM Coliseum Robotics", templates.js) is assigned to their class. Nothing here has been taught yet. Before
 * publishing one, teach it, fix what didn't work, set time.verified, and remove `pub`.
 * Outside tools checked December 25, 2026 (XRP user guide, VEX VR docs, Onshape Education pages).
 */
window.STEM = window.STEM || {};
(function () {
  const STEM = window.STEM;
  const base = { pub: "pilot", version: "0.1", source: "coliseum", area: "engineering", format: "collaborative" };
  const activity = (a) => ({ ...base, ...a, time: { ...a.time, verified: false } });

  STEM.coliseumActivities = [
    activity({
      id: "col-vex-grid", title: "VEX VR: Grid Driver", level: "beginner", grades: ["4-5", "6-8"], duration: 45, time: { prep: 10, core: [35, 45] },
      standards: ["1B-AP-10"], skills: ["sequencing", "debugging", "loops"], equipment: ["computer"],
      keywords: ["vex", "vexcode", "virtual robot", "robotics", "drivetrain", "grid"],
      summary: "Drive a virtual VEX robot across a 10 × 10 grid, measure your moves, and shorten your code with a loop.",
      mission: "Your robot starts in one corner of a grid. Program it to visit all four corners and stop where it started. Use math, not guessing.",
      why: "Robots go exactly as far as you tell them. Working out the distance first saves a lot of tries.",
      realWorld: "Robotics teams test drive code on a virtual robot so they can practice when the real robot is being fixed.",
      vocab: [{ term: "Drivetrain", def: "The motors and wheels that move a robot." }, { term: "Millimeter (mm)", def: "A tenth of a centimeter. VEX VR measures in millimeters." }, { term: "Loop", def: "Code that repeats steps for you." }],
      learn: ["Work out a drive distance from a grid.", "Test one move at a time.", "Replace repeated steps with a loop."],
      access: { account: "none", accountNote: "VEXcode VR runs in the browser with no sign-in.", cost: "free", supervision: false, hardware: [] },
      launch: { status: "ready", label: "Open VEXcode VR", url: "https://vr.vex.com/", provider: "VEX Robotics", note: "Free, with no account. Choose the Grid Map playground." },
      before: { materials: ["A computer with Chrome", "Paper and pencil"], setup: ["Open vr.vex.com on the class computers and check that the Grid Map playground loads."], prerequisites: "None." },
      steps: [
        "Open VEXcode VR. Open the Playground window and choose Grid Map.",
        "Each square is 200 mm wide. Count the squares from your corner to the next corner and multiply. Write the distance down.",
        "Code one drive forward with your distance. Run it. Did the robot stop in the corner square?",
        "Add a 90 degree turn. Run it again before you add anything else.",
        "Finish the trip around all four corners.",
        "Find the steps that repeat. Put them in a repeat block, then check that the robot still does the same thing."
      ],
      stopAt: "Your robot visits all four corners and ends where it started, using a loop.",
      check: "How did you work out the distance? Show which steps your loop repeats.",
      stuck: ["The robot starts in the corner square, so count the moves between squares, not the squares.", "Turning the wrong way? Swap left and right.", "Reset the playground before each run."],
      reflect: "What was different between your first program and your last one?",
      extend: "Make the robot drive a staircase from one corner to the opposite corner with the fewest blocks you can.",
      teacherNotes: [
        "Answer: the robot starts in a corner square of a 10 × 10 grid, so it's 9 moves of 200 mm, or 1,800 mm, to the next corner. The common mistake is 2,000.",
        "Look for: students testing one move at a time instead of writing the whole program first.",
        "Check before class: that the free version still includes Grid Map and needs no sign-in.",
        "Leads into VEX Classroom and LEGO Robo Track Meet."
      ], next: "col-xrp-square"
    }),
    activity({
      id: "col-xrp-square", title: "XRP: Drive a Square", level: "intermediate", grades: ["6-8", "9-12"], duration: 90, time: { prep: 20, core: [60, 90] },
      standards: ["2-AP-17", "MS-ETS1-3"], skills: ["sequencing", "loops", "fair-testing", "debugging"], equipment: ["computer"],
      keywords: ["xrp", "robotics", "blockly", "python", "micropython", "drivetrain", "first"],
      summary: "Program a real XRP robot to drive a square, measure how far off it lands, and tune it until it comes home.",
      mission: "Make your XRP drive a square 50 cm on each side and stop on its starting mark. Real robots slip and drift, so measure the miss and improve it.",
      why: "Code that is perfect on screen still misses on a real floor. Engineers measure the error, change one thing, and test again.",
      realWorld: "Robots in a warehouse have to stop at the right shelf every time. Their engineers tune distance and turning the same way.",
      vocab: [{ term: "Error", def: "How far the robot ends from where it should." }, { term: "Tuning", def: "Changing a number a little at a time to get a better result." }, { term: "Wheel slip", def: "When a wheel turns but doesn't grip." }],
      learn: ["Connect to a robot and run code on it.", "Measure error over several runs.", "Change one number at a time and explain what it did."],
      access: { account: "none", accountNote: "XRPCode opens in Chrome or Edge.", cost: "free", supervision: true, hardware: ["XRP robot, one per pair", "USB data cable"] },
      launch: { status: "ready", label: "Open XRPCode", url: "https://xrpcode.wpi.edu/", provider: "WPI", note: "Runs in Chrome or Edge. Connect the robot with a USB data cable." },
      before: {
        materials: ["XRP robot with fresh batteries", "USB data cable", "Masking tape", "Tape measure"],
        setup: ["Charge or replace batteries. Weak batteries change how far a robot drives.", "Connect each robot once and accept any update XRPCode asks for.", "Tape a starting corner on the floor for each pair. Never run robots on a table."],
        prerequisites: "Drive code with a loop, like VEX VR: Grid Driver."
      },
      steps: [
        "Put the robot on the floor behind your tape mark. Open XRPCode and connect with the USB cable.",
        "Write code to drive straight 50 cm. Unplug the cable if it pulls on the robot, then run it.",
        "Measure how far it really went. Do 3 runs and write down all 3.",
        "Add a 90 degree turn. Check the turn before you go on.",
        "Use a loop to drive all four sides. Mark where the robot stops.",
        "Measure the error from the start mark. Change one number, run it 3 times, and see if the error got smaller.",
        "Keep going until the error is under 5 cm, or until you can explain what is stopping you."
      ],
      stopAt: "You have at least two sets of 3 runs, and the second set has a smaller average error.",
      check: "Show your error before and after. Which number did you change, and why?",
      stuck: ["Can't connect? Try another USB cable. Some cables only charge.", "Drifts to one side? Check for a loose wheel or something stuck in it.", "Different every run? Start from exactly the same spot and angle."],
      reflect: "If you ran the same code on a carpet, what would change? Why?",
      extend: "Drive a triangle or a hexagon. What rule connects the number of sides to the turn angle?",
      teacherNotes: [
        "Extension answer: the turn is 360 divided by the number of sides, so 120 degrees for a triangle and 60 for a hexagon.",
        "Turn error adds up: a turn that is 3 degrees off is 12 degrees off after four turns. Tune the turn first.",
        "Safety: robots run on the floor, hair and sleeves stay clear of wheels, and one partner is ready to pick the robot up.",
        "Check before class: XRPCode menu names, and that each computer sees the robot over USB.",
        "Leads into Intro to Python with the XRP and Down East Delivery."
      ], next: "col-gear-ratio"
    }),
    activity({
      id: "col-drone-plan", title: "Drone Flight Plan", level: "intermediate", grades: ["6-8", "9-12"], duration: 45, time: { prep: 15, core: [35, 45] },
      standards: ["MS-ETS1-1"], skills: ["sequencing", "communication", "responsible-use"], equipment: ["unplugged"],
      keywords: ["drone", "drone soccer", "flight plan", "checklist", "safety"],
      summary: "Plan a drone flight on paper, then find out if another team can follow it exactly.",
      mission: "Write a flight plan for a scale map of the flying area. Another team will walk it with a paper drone. If they end up in the wrong place, your plan needs work.",
      why: "Pilots plan and check on the ground, where a mistake costs nothing.",
      realWorld: "Drone crews inspect roofs, bridges, and towers. Before takeoff they agree on the route, who watches the drone, and what would make them stop.",
      vocab: [{ term: "Preflight checklist", def: "Things you check, in order, before every flight." }, { term: "Spotter", def: "The person who watches the drone and the space around it." }, { term: "Abort", def: "Stop the flight early because something isn't right." }],
      learn: ["Turn a route into clear, ordered instructions.", "Work with a scale map.", "Decide ahead of time when to stop."],
      access: { account: "none", accountNote: "", cost: "free", supervision: false, hardware: [] },
      launch: { status: "none", label: "Paper activity", note: "No drone needed. Your class may fly the best plans later with an instructor." },
      before: { materials: ["Grid paper", "A small paper drone per team", "Ruler"], setup: ["Draw one flying area on the board with a takeoff pad, two gates, and one no-fly zone. Give the scale: 1 square is 50 cm."], prerequisites: "None." },
      steps: [
        "Copy the flying area onto grid paper. Mark takeoff, both gates, the no-fly zone, and landing.",
        "Write a preflight checklist with at least 5 checks. Put them in the order you would do them.",
        "Write the flight as numbered moves. Give a direction, a distance in centimeters, and a height for each one.",
        "Write 2 abort rules: what would make you land right away?",
        "Swap plans with another team. Follow theirs exactly with a paper drone. Don't fix their mistakes.",
        "Tell them where the drone ended up. Fix your own plan and swap again."
      ],
      stopAt: "Another team follows your plan through both gates to the landing spot, without asking you anything.",
      check: "Which move did the other team get wrong the first time? What did you change?",
      stuck: ["Left or right of what? Say which way the drone is facing.", "Use the scale to turn squares into centimeters.", "Read your plan out loud, one move at a time."],
      reflect: "Which item on your checklist matters most? Why that one?",
      extend: "Add a second drone. Change the plan so the two are never within 1 meter of each other.",
      teacherNotes: [
        "This is a paper activity. It doesn't prepare anyone to fly without an instructor.",
        "If you fly afterward: use your program's own rules for eye protection, netting, and prop guards, with an instructor at every flight.",
        "Look for: moves that depend on which way the drone faces. That's the most common bug.",
        "Leads into Drone Soccer."
      ], next: "col-combat-weight"
    }),
    activity({
      id: "col-combat-weight", title: "Combat Robot: Make Weight", level: "intermediate", grades: ["6-8", "9-12"], duration: 45, time: { prep: 10, core: [35, 45] },
      standards: ["MS-ETS1-2", "HS-ETS1-3"], skills: ["data", "design-iteration", "communication"], equipment: ["unplugged"],
      keywords: ["combat robot", "antweight", "weight budget", "trade-off", "engineering"],
      summary: "This 1 lb robot is 6 grams too heavy. Choose what to cut, and defend your choice.",
      mission: "A 1 lb combat robot can't weigh more than 454 grams. Your robot weighs 460. Change the design so it makes weight and still does its job.",
      why: "Every gram you spend on one part is a gram you can't spend on another. That's a trade-off.",
      realWorld: "Aircraft, race car, and robot teams all keep a weight budget and update it every time a part changes.",
      vocab: [{ term: "Weight budget", def: "A list of every part and what it is allowed to weigh." }, { term: "Trade-off", def: "Giving up some of one thing to get more of another." }, { term: "Margin", def: "Room left over in case something goes up." }],
      learn: ["Build and use a weight budget.", "Compare design changes with numbers.", "Defend a choice with evidence."],
      access: { account: "none", accountNote: "", cost: "free", supervision: false, hardware: [] },
      launch: { status: "none", label: "Paper activity", note: "A design activity. Nothing is built or run." },
      before: { materials: ["Calculator", "Paper, or a spreadsheet"], setup: ["Write the parts table on the board, or project this page."], prerequisites: "Adding and comparing percents helps." },
      board: { title: "Your robot today", lines: ["Chassis: 130 g", "Weapon and weapon motor: 110 g", "Drive motors: 80 g", "Battery: 45 g", "Wheels: 40 g", "Electronics: 30 g", "Screws and wires: 25 g"], note: "Limit: 454 g. These are example numbers." },
      steps: [
        "Add up the parts. How far over the limit is the robot?",
        "Work out what percent of the total each part is. Which one is the biggest?",
        "List 3 ways to save weight. For each one, write what the robot loses.",
        "Choose your changes. Aim for 440 g or less, so you have some margin.",
        "Make a new parts table that shows the new weights and total.",
        "Trade with another team. Try to talk them out of one of their changes. Then decide if you still agree with yours."
      ],
      stopAt: "Your new table adds up to 440 g or less, and you can defend each change.",
      check: "What did you cut, and what did it cost you? Why was that worth it?",
      stuck: ["Small savings on several parts can beat one big cut.", "Percent is the part divided by the total, times 100.", "Every part has a job. What happens if it breaks?"],
      reflect: "Why aim for 440 grams when the limit is 454?",
      extend: "Design a second version for a different strategy, like all speed or all armor. Which would you take to an event?",
      teacherNotes: [
        "Answers: the total is 460 g, 6 g over. The chassis is the biggest part at about 28%.",
        "Margin matters because real parts, glue, and repairs weigh more than the plan.",
        "Many answers are right. Look for a reason tied to a number.",
        "Safety: this page has no building steps on purpose. Building and running weapons happens only in an instructor-led class.",
        "Leads into Build Your Own Combat Robot and CAD for Combat Robotics."
      ], next: "col-onshape-plate"
    }),
    activity({
      id: "col-gear-ratio", title: "Robot Drive: Speed or Push?", level: "advanced", grades: ["9-12"], duration: 45, time: { prep: 10, core: [40, 45] },
      standards: ["HS-ETS1-2", "HS-ETS1-3"], skills: ["data", "design-iteration"], equipment: ["unplugged"],
      keywords: ["frc", "gear ratio", "drivetrain", "torque", "speed", "first"],
      summary: "Calculate how fast a competition robot can drive at three gear ratios, then pick one for a strategy.",
      mission: "Your team has one motor and three gear ratios to choose from. Work out what each one does, then recommend one for your game plan.",
      why: "Gears trade speed for pushing force. There is no best ratio, only a best one for the job.",
      realWorld: "Bikes, trucks, and competition robots all choose gears by asking what the machine has to do most often.",
      vocab: [{ term: "Gear ratio", def: "Motor turns for each turn of the wheel. 6.75:1 means 6.75 motor turns." }, { term: "Torque", def: "Turning force." }, { term: "Free speed", def: "How fast a motor spins with nothing to push." }],
      learn: ["Calculate robot speed from motor speed, ratio, and wheel size.", "Explain why more speed means less torque.", "Recommend a design using numbers."],
      access: { account: "none", accountNote: "", cost: "free", supervision: false, hardware: [] },
      launch: { status: "none", label: "Paper activity", note: "Use a calculator or build a small spreadsheet." },
      before: { materials: ["Calculator or spreadsheet"], setup: ["Have a real gearbox on hand if you can. Count turns together."], prerequisites: "Comfortable with rates and unit conversions." },
      board: { title: "Your numbers", lines: ["Motor free speed: 6,000 turns per minute", "Wheel diameter: 4 inches", "Ratios: 5.5:1, 6.75:1, 8.5:1"], note: "Speed (ft/s) = motor speed ÷ ratio × wheel distance in feet ÷ 60" },
      steps: [
        "Find how far the robot rolls in one wheel turn, in feet.",
        "For 6.75:1, find the wheel's turns per minute. Then find the robot's top speed in feet per second.",
        "Do the same for the other two ratios. Put all three in a table.",
        "Compare torque. How much more does 8.5:1 give than 5.5:1?",
        "Choose a game plan: fast trips across the field, or pushing and defending.",
        "Write a recommendation in 3 sentences. Use at least 2 of your numbers."
      ],
      stopAt: "You have a table for all three ratios and a recommendation backed by numbers.",
      check: "Which ratio did you choose? What does your robot give up?",
      stuck: ["One wheel turn rolls the distance around the wheel: pi × diameter.", "Divide inches by 12 to get feet.", "A bigger ratio number means a slower wheel."],
      reflect: "A real robot never reaches these speeds. What slows it down?",
      extend: "How long would each ratio take to cross 54 feet at top speed? Why is the real answer longer?",
      teacherNotes: [
        "Answers: one wheel turn is about 1.05 ft. Speeds are about 19.0 ft/s at 5.5:1, 15.5 ft/s at 6.75:1, and 12.3 ft/s at 8.5:1.",
        "Torque: 8.5 ÷ 5.5 is about 1.55, so about 55% more at the wheel, ignoring losses.",
        "Extension: about 2.8, 3.5, and 4.4 seconds. Real robots have to speed up, and friction and wheel slip cost time.",
        "The motor speed is a round example number. Swap in your team's own motor and ratios."
      ], next: "col-onshape-plate"
    }),
    activity({
      id: "col-onshape-plate", title: "Onshape: Design a Motor Plate", level: "intermediate", grades: ["9-12"], duration: 90, time: { prep: 20, core: [75, 90] }, format: "independent",
      standards: ["HS-ETS1-2"], skills: ["design-iteration", "data"], equipment: ["computer"],
      keywords: ["onshape", "cad", "sketch", "extrude", "constraints", "robotics", "3d printing"],
      summary: "Model a mounting plate in real CAD, with dimensions that update when the motor changes.",
      mission: "Design a plate that holds a motor to a robot frame. Then the motor changes, and your model has to change with it in under a minute.",
      why: "A good CAD model isn't just the right shape. It's built so the next change is easy.",
      realWorld: "Machine shops and robotics teams send models like this straight to a mill, laser cutter, or 3D printer.",
      vocab: [{ term: "Sketch", def: "A flat drawing that a 3D part is made from." }, { term: "Constraint", def: "A rule in a sketch, like \"these holes stay centered.\"" }, { term: "Extrude", def: "Pull a flat sketch into a solid shape." }],
      learn: ["Draw a fully defined sketch.", "Use constraints so a part can change without breaking.", "Check a model against its requirements."],
      access: { account: "required", accountNote: "Students need an Onshape Education account and must be 13 or older to make their own. It's free for schoolwork.", cost: "free", supervision: false, hardware: [] },
      launch: { status: "ready", label: "Open Onshape", url: "https://www.onshape.com/en/education/", provider: "Onshape (PTC)", note: "Free for education. Sign in with the account your instructor set up." },
      before: { materials: ["A computer with a mouse"], setup: ["Set up accounts before class. Sign-up can take a whole session.", "Build the plate yourself once."], prerequisites: "Some 3D design, like the Tinkercad activities." },
      board: { title: "Requirements", lines: ["Plate: 80 mm × 60 mm × 5 mm", "Center hole: 22 mm, for the motor's round front", "4 motor holes: 4 mm, in a 30 mm square around the center", "4 frame holes: 5 mm, each 8 mm in from both edges"], note: "Example numbers. Measure your own motor before you make a real one." },
      steps: [
        "Start a new document and a sketch on the Top plane.",
        "Draw a rectangle centered on the origin. Dimension it 80 mm by 60 mm.",
        "Add the 22 mm center hole on the origin.",
        "Add the 4 motor holes using a 30 mm construction square, so they stay centered. Add the 4 frame holes.",
        "Check that the sketch is fully defined. Try to drag something. If it moves, it needs a dimension or constraint.",
        "Extrude the sketch 5 mm.",
        "New motor! Change the hole square from 30 mm to 36 mm. Did anything break? Fix your sketch until this change takes one edit.",
        "Measure your model and check it against every requirement."
      ],
      stopAt: "Your model meets every requirement, and changing 30 mm to 36 mm takes one edit.",
      check: "Change the motor hole spacing while your teacher watches. What keeps the holes centered?",
      stuck: ["Lines that can still move are a different color from finished ones.", "Construction lines help you place things, but they don't become part of the solid.", "Changed something and it broke? Undo, then look for the missing constraint."],
      reflect: "Which part of your sketch would be hardest for someone else to change? How could you fix that?",
      extend: "Cut weight from the plate without going closer than 5 mm to any hole. How many grams did you save in aluminum?",
      teacherNotes: [
        "Under 13: Onshape requires a qualified adult to create or approve the account. This activity is written for grades 9–12.",
        "Common problem: placing holes by eye. The 36 mm change shows it right away.",
        "Check before class: Onshape's menu names and the Education sign-up steps. Both change.",
        "Printing or cutting the part is optional and follows your shop's own rules.",
        "Leads into CAD for 3D Printing, CAD for Combat Robotics, and Design for Mechatronics."
      ], next: "col-combat-weight"
    })
  ];
  STEM.drafts = STEM.drafts || [];
  STEM.coliseumActivities.forEach((a) => (a.pub === "published" ? STEM.activities : STEM.drafts).push(a));

  /* STEM Coliseum's courses (coliseum-makers.js, coliseum-shop.js, coliseum-robotics.js) are written in a short form.
   * common: what every activity in the course shares. list: the activities, in teaching order.
   *   vocab [["word", "meaning"]], notes and safety become teacherNotes, need and setup become before.
   *   next is the following activity unless one is named. */
  STEM.coliseumPack = (common, list) => list.forEach((x, i) => {
    const { vocab, notes = [], need = [], setup = [], prior, safety, accountNote = "", account = "none", supervision = true, hardware = [], minutes, ...rest } = { ...common, ...x };
    const a = activity({
      level: "beginner", equipment: ["unplugged"], standards: [], skills: ["design-iteration"], launch: { status: "none", label: "Hands-on activity", note: "All directions are on this page." }, ...rest,
      duration: minutes[1], time: { prep: minutes[2] || 20, core: [minutes[0], minutes[1]] },
      keywords: [...new Set([...(common.keywords || []), ...(x.keywords || [])])],
      vocab: vocab.map(([term, def]) => ({ term, def })), access: { account, accountNote, cost: "free", supervision, hardware },
      before: { materials: need, setup, prerequisites: prior || "None." }, teacherNotes: [...notes, ...(safety ? ["Safety: " + safety] : []), ...(common.source_note ? [common.source_note] : [])],
      next: x.next || (list[i + 1] || list[0]).id
    });
    delete a.source_note;
    STEM.coliseumActivities.push(a); STEM.drafts.push(a);
  });

  /* Classes grown-ups can sign up for. Shown on #/classes (public) and to educators on the matching activities.
     Never on a student's screen: no prices or sign-up links for children (CLAUDE.md). An entry disappears the day
     after its date. `url` is the Odoo listing; leave it empty until the listing is live, and the page links to
     the full event list instead. */
  STEM.classesUrl = "https://stem-coliseum.odoo.com/event";
  STEM.nextClasses = [
    { title: "Intro to Coding", date: "2027-02-03", url: "", activities: ["lab-captain-code", "lab-rover", "lab-dance-party"] },
    { title: "Build Your First Website", date: "2027-02-10", url: "", activities: ["lab-build-your-first-website", "lab-web-builder", "lab-website-builder", "wireframe-first"] }
  ];
})();

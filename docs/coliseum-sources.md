# Where STEM Coliseum's added activities came from

Everything here was added in December 2026. None of it was in Matt Jones's original STEM 207. The site shows the same list at `#/activities/coliseum`, and each activity has its own "Where this came from" note. The data is in `assets/js/data/coliseum-sources.js`; change both together.

| Course | Activities | Came from | File |
|---|---|---|---|
| Simple Machines Sampler | 5 | STEM Coliseum's K–5 Simple Machines Sampler course plan and session guides | `coliseum-makers.js` |
| LEGO Engineers | 8 | STEM Coliseum's LEGO Engineers Track A Student Handbook, 2025–2026 | `coliseum-makers.js` |
| Ramp Cars | 2 | STEM Coliseum's 3D Printed Car Challenge (mentor guide, student handout) and Ramp Car energy lesson plan | `coliseum-makers.js` |
| Bridge Breakers | 4 | STEM Coliseum's Bridge Breakers instructor guide | `coliseum-makers.js` |
| Skill Sessions | 9 | STEM Coliseum's Skill Sessions instructor guides and student sheets | `coliseum-shop.js` |
| Design for Mechatronics | 13 | STEM Coliseum's Design for Mechatronics lesson plans; Session 9 from its Mechanical Design Fundamentals lesson plan | `coliseum-shop.js` |
| Precision Manufacturing | 12 | STEM Coliseum's Precision Manufacturing teacher guide | `coliseum-shop.js` |
| ESP32 Projects | 11 | STEM Coliseum's ESP32 project handouts and Bonus Session 10B | `coliseum-robotics.js` |
| FTC Team Starter | 6 | New, written for this site. Facts checked in FIRST's [Blocks guide](https://ftc-docs-cdn.ftclive.org/booklets/en/blocks.pdf) | `coliseum-robotics.js` |
| VEX V5 Team Starter | 6 | New, written for this site. Each links to a [VEX V5 STEM Lab](https://education.vex.com/stemlabs/v5) | `coliseum-robotics.js` |
| SeaPerch Underwater Robots | 5 | New, written for this site. Facts checked in [MIT Sea Grant's build guide](https://seagrant.mit.edu/basic-seaperch-build-guide/) | `coliseum-more.js` |
| MATE ROV Team Starter | 4 | New, written for this site. Facts checked on [MATE's site](https://materovcompetition.org/get-started) | `coliseum-more.js` |
| VEX IQ Team Starter | 5 | New, written for this site. Each links to a [VEX IQ STEM Lab](https://education.vex.com/stemlabs/iq) | `coliseum-more.js` |
| STEM Coliseum Robotics | 6 | New, written for this site | `coliseum.js` |

**Outside lessons are linked, never copied.** FIRST, VEX, SeaPerch, and MATE keep the rights to their lessons (checked December 28, 2026).

**Free lessons on other sites:** TeachEngineering, TryEngineering, Design Squad, micro:bit, and OpenSciEd are links only (`STEM.outsideLessons` in `coliseum-more.js`), shown at the bottom of `#/activities/coliseum` with a rule for using each. FIRST LEGO League was left out: 2026–27 is reported to be its last season.

**Adding a course:** write it with `STEM.coliseumPack` (short form, explained in `coliseum.js`), give its ids a new prefix, add it to `coliseum-sources.js` with an honest source, add its plan in `templates.js`, and run `node tests/tools/test_content.js`.

**Left out on purpose:** Laser Cutting and CNC Router Basics (not being offered), the 3D Printer Camp plan (another author; needs a yes), the Digital Art outline and Gingerbread plan (author not confirmed), other companies' curriculum, and classes that were planned but never written.

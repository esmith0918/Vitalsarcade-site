# Pharma Crush 1.0 — The Cardiovascular Collection

A complete, replayable nine-stage campaign built from the existing twenty cardiovascular medications and five class families. No framework, account, server or external runtime dependency. Open `index.html` directly, or serve this folder.

## Play

- Swap adjacent capsules by tapping, dragging or swiping. Connect three or more medications in the same class; their names can differ.
- Your targets count **connections**, not doses or medication strength. A natural class match advances each relevant target at most once per player move, including its cascades. At a checkpoint, the phase active at the start of that move is the only phase eligible for progress.
- Four or more in a straight line retain a named capsule with a golden row charge. Match that capsule later to sweep its row. Collateral sweep clears earn points, never mechanism progress.
- Class Blast clears the most common family for bonus score. Its entire cascade earns no targets and cannot generate or activate row charges.
- Guided shows class colors, labels and suffixes. Recall reveals those cues only on successful matches, with two optional seven-second Scanner uses per run.
- The optional, interactive practice teaches a match, a four-match charge and a row sweep using actual swaps. It consumes no campaign moves and writes no stars or best scores.
- Complete the three chapters, then replay stages for up to 27 stars. Three stars require at least 40% of the stage's moves remaining; two require at least 15%. The requirement is shown beside the mission.

## Campaign

| Chapter | Stage | Moves | Connection targets |
| --- | --- | ---: | --- |
| Artery Relay | First Flow | 12 | ACE 2, ARB 1, DHP CCB 1 |
| Artery Relay | Receptor Relay | 14 | ACE 3, ARB 3, DHP CCB 2 |
| Artery Relay | Open the Arteries | 16 | ACE 2 → ARB 2 → DHP CCB 2 |
| Heart Circuit | Heart Starter | 14 | Beta 3, vascular 3 |
| Heart Circuit | Steady Rhythm | 16 | Beta 4, vascular 4 |
| Heart Circuit | In the Groove | 16 | Beta 3 → vascular 3 |
| Full Circulation | The Lipid Link | 18 | Statin 3, vascular 3, beta 2 |
| Full Circulation | Cross Connections | 20 | Beta 4, vascular 4, statin 4 |
| Full Circulation | Grand Circulation | 24 | Beta 3 → vascular 4 → statin 3 |

Vascular targets accept ACE inhibitors, ARBs or DHP calcium-channel blockers. Arrows indicate phases that require separate player moves.

## Accessibility and saving

All full medication names stay on one line. Large Text uses a wider tray on small screens, with a labeled Board position slider to reach every column. Reduced motion follows the operating system unless overridden and suppresses moving particles, falling/swap animations, row-sweep lines and decorative animation. Musical match sounds are optional.

Keyboard: Tab to the board, arrows to navigate, Enter/Space to select, Shift+arrow to swap, Escape to deselect. The Pause button opens a native modal with Resume, Restart and Stage map controls. No game timer is running.

Stars, separate Guided/Recall personal bests and unfinished runs save on this device. Resume reconstructs canonical medication records and rejects malformed, unmatched, completed or unplayable saved trays. Reloading during an animation restores the last settled turn. Scanner time is not preserved; consumed Scanner uses are. When browser storage is unavailable, gameplay remains available and the pause screen explains the limitation.

Earlier versions and their records remain untouched. The first v1.0 visit imports earlier chapter medals at new stages 1, 4 and 7. Earlier unlocked chapters remain open; a previously completed three-stage campaign opens all nine stages for replay. New intermediate stages receive no invented medals. Campaign completion requires all nine stage medals. v1.0 best scores use their own namespace.

## Source and validation

`core.mjs` contains matching, legal swaps, generation and gravity. `campaign.mjs` defines goals, turn credit, medals, migration and run validation. `powers.mjs` handles row charges and sweep accounting. `game.js` renders play; `complete.js` provides practice, saved runs, pause and the finale. `build.mjs` packages everything, the original v0.4.2 medication data and a licensed Rajdhani font into standalone HTML. `index.template.html` and the CSS files are the editable presentation source.

From the repository root:

```sh
node labs/pharma-crush/v1.0/build.mjs
node --test labs/pharma-crush/v1.0/tests/*.test.mjs
node labs/pharma-crush/v1.0/tests/balance.mjs
node labs/pharma-crush/v1.0/tests/serve.mjs
```

Open `http://127.0.0.1:4173/tests/browser.html` for the isolated real-browser suite. It checks actual game handlers and the production bundle at 320×740, 360×780, 390×844, 768×1024, 1024×768 and 1440×900, both text sizes and both modes. It also exercises practice, taps, horizontal/vertical swipes, keyboard control, matching, powers, effects, all nine campaign stages, failure/retry, reload, pause/resume, migration, best scores and blocked storage.

Only the local server injects the QA state handle and optional fast test timing. Published HTML contains neither. Automated pointer fixtures are supplemented by a real browser drag for hit testing.

The balance simulation runs 80 strategic and 80 random-input runs per stage, with seeded refills. It verifies that each stage is winnable and that turn/phase credit cannot be bypassed by a long cascade. Strategic play examines immediate matches without knowing future refills. These are automated checks; they do not replace human phone/tablet playtesting.

## Educational scope

Medication names, classes, suffix hints and primary DailyMed reference links come from the existing cardiovascular prototype. Body effects are symbolic, mechanisms simplified and suffix rules have exceptions. Independent clinical review remains pending. This game gives no dosing or medication-administration guidance. Row charges are arcade rewards, not drug strength or compatibility.

Rajdhani font attribution and SIL Open Font License are included in `OFL-Rajdhani.txt` and embedded in the generated file. Feedback uses the anonymous-capable HTTPS Vitals Arcade Tally form with `game=pharma-crush&version=1.0`.

# Pharma Crush v0.5 — Smart Capsules

Play: https://vitalsarcade.com/labs/pharma-crush/v0.5/

This release adds a 4-column × 8-row board of white capsules with class borders, complete medication names and colored suffix typography. Matching reveals the connection through a short suffix glow, particles, points, animated gravity and rising musical combos. Guided shows recognition cues; Recall hides them until a successful match or a seven-second Scanner reveal. Class labels accompany colors in Guided mode.

The cardiovascular campaign keeps v0.4.2's three stages, move budgets, objective counts, sequential boss phases and saved-progress keys. No previous release is replaced. Free Class Blasts earn score but cannot credit mechanism objectives or refill their own meter. Invalid swaps return without spending moves.

Large Text keeps names whole on a wider tray with an accessible Board position slider on narrow screens. Reduced motion follows the system preference until explicitly changed and removes particle motion, moving popups, swap/drop animations and glowing animation. Preferences persist when storage is available. Arrow keys move focus; Enter/Space selects; Shift+arrow swaps; Escape clears selection.

Feedback opens the existing anonymous Tally form over HTTPS with only `game=pharma-crush` and `version=0.5` parameters.

## Build and test

Run from the repository root with Node 20 or newer:

```sh
node labs/pharma-crush/v0.5/build.mjs
node --test labs/pharma-crush/v0.5/tests/core.test.mjs
node labs/pharma-crush/v0.5/tests/serve.mjs
```

Open `http://127.0.0.1:4173/tests/browser.html` to run the browser suite. The server binds only to the local machine; its state-inspection handle exists only on the local `?qa=1` fixture, and is absent from the production HTML. Set `PORT` to change the test port. Open `http://127.0.0.1:4173/` for normal play.

The build embeds the unchanged medication database from `../v0.4.2/index.html`, the pure core and campaign modules, styles, game logic and the repository's Rajdhani Bold font. `index.html` is standalone: no packages, remote fonts or runtime network requests are required. The Rajdhani SIL OFL license is included here and inside the generated HTML. Edit the source files, then rebuild; do not edit the generated index directly.

## Verified December 11, 2026

- 12 rules/campaign tests pass, including 1,000 generated boards and 2,000 legal swap/cascade cycles. Horizontal/vertical/intersection matches, row-edge rejection, gravity order, refill completeness, boss gating, saved keys and star retention are covered.
- 39 browser checks pass. All 20 cardiovascular medication names fit without breaks or suffix boxes at 320×740, 360×780, 390×844, 768×1024, 1024×768 and 1440×900, in both modes and both text sizes. The smallest Standard text measured in these checks is 13.25 CSS pixels; Large Text remains at least 20 pixels.
- Browser checks cover tap swaps, horizontal and vertical swipe handlers, invalid/edge swaps, keyboard controls, hints, Scanner expiry, Class Blast restrictions, reduced motion, escalating sound pitches, all three campaign wins, persistence, separate mode best scores, blocked storage and absence of uncaught errors.
- A separate real browser drag verified pointer capture and hit testing: one vertical drag spent one move and produced a four-step, 4,500-point cascade.
- Responsive checks use browser viewports and rendered iframe sizes. Physical Android/iPad/iPhone playtesting remains useful for feel and sound balance.

## Educational content

The existing classification database is preserved. The five simplified cardiovascular response captions link to primary DailyMed prescribing information for lisinopril, losartan, amlodipine/valsartan, metoprolol and rosuvastatin. Captions describe symbolic class mechanisms; they are not a model of onset, prescribing, vital signs or medication administration. Recognition suffixes have exceptions. Independent clinical review remains pending, as disclosed in the game.

Source labels checked for the response captions:

- https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f22bfb4d-dda6-4c7f-a485-cfb7710ef3de
- https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9949448f-c3b9-44ee-94ed-c1aca8c90f39
- https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=356d67da-e879-4409-b8e5-fd06d78d361e&type=display
- https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e1bb16fa-4f72-44bc-bc33-d7653c13f55c
- https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0d12ae85-71bd-4818-a82d-fd068530bd87

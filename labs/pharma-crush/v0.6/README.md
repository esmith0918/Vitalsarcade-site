# Pharma Crush v0.6 — Charged Capsules

Play: https://vitalsarcade.com/labs/pharma-crush/v0.6/

Straight matches of four or more now create a charged capsule. Match the charged capsule again to sweep its entire row. The golden arrow marker leaves the complete medication name and class border intact. Choosing where to form a long match determines where the charge starts; normal gravity can move it before activation.

## Power rules

- A straight run of four or more earns one charge. Intersecting runs share one reward; independent runs can each earn one. A cross made only of two three-runs earns no charge.
- The charge stays at the swap destination when that capsule belongs to the long match, otherwise at the source or a deterministic position in the matched group. Other matched capsules clear normally.
- Matching an existing charged capsule sweeps its row. Overlapping sweeps count each row once. A group containing an activated charge cannot also create a replacement charge.
- Medication-class matches earn 100 points per matched capsule per chain level. Unmatched capsules swept out of a row earn 50 points per capsule per chain level.
- Only natural class matches credit mission objectives or refill Class Blast. A capsule kept as a new charge still belongs to the successful class match. Collateral sweep clears do not credit objectives or refill Class Blast.
- Class Blast consumes charged capsules without firing their match-only row effect, creates no new charges and still earns no mission credit, including its cascades.
- Fresh-tray recovery carries the earned charge count onto the new playable board, preferring capsules from the same classes. It never changes the fresh medications' names or classes.
- Charges and row sweeps are arcade rewards, not drug strength, compatibility, dosing or administration actions. Symbolic body responses follow natural class matches rather than collateral clears.

## Compatibility and accessibility

Cardiovascular stages, objective counts, move budgets, boss phases, stars, unlocks and preferences keep their existing save keys. **v0.6 uses separate personal-best keys** (`pharma-crush-v06-best-STAGE-MODE`) because sweep bonuses change scoring. Earlier best scores remain untouched and available in earlier versions.

Guided/Recall, the 4-column × 8-row board, full medication names, suffix feedback, keyboard controls, Large Text and reduced motion are preserved. Recall does not reveal medication-class cues on collateral clears. Charges remain identifiable by their neutral arrow marker and accessible name. Reduced motion omits sweep lines and moving particles while retaining score and mission feedback.

All earlier release folders and unrelated website files remain unchanged.

## Build and test

Run from the repository root with Node 20 or newer:

```sh
node labs/pharma-crush/v0.6/build.mjs
node --test labs/pharma-crush/v0.6/tests/core.test.mjs labs/pharma-crush/v0.6/tests/powers.test.mjs
node labs/pharma-crush/v0.6/tests/serve.mjs
```

Open `http://127.0.0.1:4173/tests/browser.html` for the self-running browser suite, or `http://127.0.0.1:4173/` for normal play. Set `PORT` to choose another local test port. The QA handle exists only on the local server fixture and is absent from the production bundle.

The build combines `index.template.html`, the CSS files, `core.mjs`, `campaign.mjs`, `powers.mjs` and `game.js`. It embeds the unchanged v0.4.2 medication database and the repository's Rajdhani Bold font. `index.html` is standalone; no packages or runtime network requests are required. The font's SIL OFL license is included in the generated HTML and in `OFL-Rajdhani.txt`.

## Verification

- **25 rules/campaign/power tests pass**, including 1,000 generated starting boards, 2,000 classic swap/cascade cycles and 1,000 powered turns. Coverage includes overlapping runs, charge placement and retention, gravity, sweep deduplication, collateral scoring, objective isolation, charge carryover, star retention and unchanged medication names/classes.
- **48 browser checks pass**, including all 20 medication names with charged markers at 320×740, 360×780, 390×844, 768×1024, 1024×768 and 1440×900, in both modes and text sizes. The smallest Standard text measured is 13.25 CSS pixels; Large Text remains at least 20 pixels.
- Browser checks cover earning a charge through a four-match, exact swap-destination retention, the row sweep animation, bonus scoring, mission-credit isolation, Recall cue isolation, reduced motion, Class Blast interactions, separate best records, all three campaign wins, persistence, blocked storage and absence of uncaught errors.
- A separate real-input phone-size playtest formed a four-match, earned visible named charges and completed a ten-step chain with one row sweep: 23,500 points using one move. All charged medication names remained intact and no console errors were reported.
- Screen checks use browser viewports and rendered iframe sizes. Physical device playtesting remains useful for touch feel and audio balance.

## Educational content and feedback

The medication database and five reference-linked cardiovascular response captions are unchanged. Effects are symbolic and independent clinical review remains pending, as disclosed in the game. Recognition suffixes have exceptions.

Feedback opens the existing anonymous HTTPS Tally form with only `game=pharma-crush` and `version=0.6` parameters. No scores, player identifiers or medical information are appended.

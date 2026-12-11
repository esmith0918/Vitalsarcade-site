# Pharma Crush v0.5.1 — Feedback and rewards

Play: https://vitalsarcade.com/labs/pharma-crush/v0.5.1/

This update keeps mission progress and the symbolic body response beside the puzzle. On phones, the compact mission rail stays visible while scrolling within the play area. A completed objective gets a short checkmark celebration and chime. A visible Sound button stays synchronized with Options. Cascades accelerate after the first clear, and results show the run's longest chain and capsules cleared.

The response caption now follows the current clear immediately instead of waiting behind older matches. Guided and Recall, the 4-column × 8-row board, whole medication names, suffix effects, accessibility options and the existing cardiovascular campaign are preserved. Goal chips use neutral semantic labels in Recall; class colors remain hidden until a match or Scanner reveal.

Scoring, objectives, move budgets, boss-phase gating, stars and saved-progress keys are unchanged. Celebrations add no points. Class Blast still earns points without completing objectives or recharging itself. All previous release folders, including v0.5, remain unchanged.

## Build and test

Run from the repository root with Node 20 or newer:

```sh
node labs/pharma-crush/v0.5.1/build.mjs
node --test labs/pharma-crush/v0.5.1/tests/core.test.mjs
node labs/pharma-crush/v0.5.1/tests/serve.mjs
```

Open `http://127.0.0.1:4173/tests/browser.html` for the self-running browser suite, or `http://127.0.0.1:4173/` for normal play. Set `PORT` to use another test port. The server binds only to the local machine. Its QA state handle is injected only into the local test fixture and is absent from the production HTML.

`index.html` is generated from `index.template.html`, `style.css`, `polish.css`, `core.mjs`, `campaign.mjs` and `game.js`. The build embeds v0.4.2's unchanged medication database and the repository's Rajdhani Bold font. The generated game is standalone, requires no network requests during play, and includes the SIL OFL font license. Edit source files, then rebuild.

## Verification

- 13 rules/campaign tests pass, including 1,000 initial boards and 2,000 legal swap/cascade cycles. New checks ensure that only newly completed objectives trigger celebrations, completed goals cannot repeat rewards, and Class Blast cannot create objective rewards.
- 43 browser checks pass. All 20 cardiovascular medication names fit without word breaks or suffix boxes at 320×740, 360×780, 390×844, 768×1024, 1024×768 and 1440×900, in Guided/Recall and Standard/Large Text. The smallest Standard text measured is 13.25 CSS pixels; Large Text remains at least 20 pixels.
- Browser coverage includes matching, gravity, tap/swipe/keyboard controls, invalid swaps, hints, Scanner expiry, Class Blast restrictions, reduced motion, sound pitch escalation, all three campaign wins, persistence, blocked storage, the mission rail, current-match response updates, objective celebrations, run highlights and both sound controls.
- A separate phone-size browser playtest verified real pointer input and the visible Sound button: one swap spent one move, produced 5,700 points and completed two objectives. Mission progress and the body-response caption remained beside the board. No console errors were reported.
- Responsive checks use browser viewports and rendered iframe sizes; physical device playtesting remains useful for touch feel and sound balance.

## Educational content and feedback

The medication database and five reference-linked cardiovascular response captions are unchanged from v0.5. Effects are symbolic, not medication onset, vital signs, dosing or administration guidance. Suffixes have exceptions, and independent clinical review remains pending as disclosed in the game.

Feedback uses the existing HTTPS Tally form with only `game=pharma-crush` and `version=0.5.1` parameters. No player identifiers, scores or medical information are appended.

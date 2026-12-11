# Release verification — 11 December 2026

- 26/26 Node tests passed: rectangular matching and gravity, generation, 2,000 ordinary turns, 1,000 powered turns, turn-limited objective credit, checkpoint phases, medals, save migration and validation.
- 54/54 real-browser suite checks passed on the final standalone build.
- Responsive coverage: 320×740, 360×780, 390×844, 768×1024, 1024×768, 1440×900. All twenty medication names fit, Guided and Recall, Standard and Large Text. Smallest Standard label: 13.25px; Large Text at least 20px. No document overflow; the explicit Large Text tray remains pannable.
- Interactive practice waited for real input at all three steps, created a row charge, swept a row and awarded no campaign stars. A separate real browser drag advanced the first practice step, confirming actual pointer hit testing.
- All nine stages completed through legal matches. Unlocks, phase transitions, personal bests, medals, campaign finale and per-stage replay controls passed.
- Tap, horizontal/vertical touch-handler fixtures, edge-wrap rejection, keyboard navigation and Shift+arrow swapping passed. Escape now deselects without also opening Pause.
- Pause/resume, reload with an unfinished run, charged-capsule restoration, failure/retry, migration, Tally version tags and blocked localStorage passed.
- Reduced-motion checks found no running animation, particles or sweep lines. Optional sound arpeggios rose with combo level and stopped when muted.
- Manual visual inspection passed for phone, tablet and desktop layouts.

## Balance simulation

80 strategic and 80 random runs per stage: 1,440 seeded runs total. Strategy chooses an immediate relevant match without peeking at refills. Campaign target credit and checkpoint phases use exactly the production modules.

| Stage | Strategic wins | Random wins | Mean strategic turns | Three-star strategic wins |
| --- | ---: | ---: | ---: | ---: |
| First Flow | 80/80 | 80/80 | 2.3 | 80/80 |
| Receptor Relay | 80/80 | 80/80 | 3.8 | 80/80 |
| Open the Arteries | 80/80 | 80/80 | 6.1 | 80/80 |
| Heart Starter | 80/80 | 79/80 | 5.2 | 76/80 |
| Steady Rhythm | 80/80 | 80/80 | 7.2 | 69/80 |
| In the Groove | 80/80 | 79/80 | 7.3 | 74/80 |
| The Lipid Link | 79/80 | 77/80 | 9.3 | 55/80 |
| Cross Connections | 78/80 | 67/80 | 13.2 | 34/80 |
| Grand Circulation | 67/80 | 37/80 | 18.4 | 15/80 |

Early chapters intentionally offer forgiving introductions. The final circuit rewards selecting the active class: 84% strategic success versus 46% random success in this sample. These figures describe this automated strategy, not human difficulty or learning outcomes.

## Limits

Responsive emulation is not physical Android/iPad hardware testing. Audio pitch was checked programmatically; a listener should still tune subjective volume and timbre. Medication content remains pending independent clinical review; completing the software release does not certify clinical accuracy. Older version folders and their saved records are preserved.

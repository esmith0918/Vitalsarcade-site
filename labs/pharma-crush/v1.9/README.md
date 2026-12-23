# Pharma Crush v1.9 — Arcade Rush

December 23, 2026. Separate experimental web playtest; previous Labs builds untouched. Source derived from v1.8 Flow & Focus, not the older v1.7 site version. Standalone download embeds the existing cover; website version uses the same repository asset.

## Changes
- Frame-coalesced swipe previews using grid geometry measured once per gesture. Directional bounds reject edge wrap; preview follows the finger and moves the neighbor. Release reconciles the final position. Existing invalid swaps refund the move.
- Original layered, synthesized sounds via shared compressor/master gain and a short noise pop. Sound off mutes already-scheduled notes. No downloaded music.
- Haptic preference stored separately, off by default; browser Vibration API guarded by support, user opt-in and visibility. Native Android support still requires testing and potentially an explicitly approved native bridge on the Android branch.
- A live chain indicator, stronger score popups, streamlined particles, restrained colored capsule borders, and a run statistics panel.
- Existing clinical content, scoring, medication names, tutorial, 12 stages, Guided/Recall, accessibility and save keys are preserved. The health education content still needs independent clinical review.

## Verification
Run from this folder:
```
node tests/core.test.cjs
node tests/motion.test.cjs
node tests/swipe-audio.test.cjs
```
32 automated checks passed, including 200 seeded board and swap/collapse trials. Motion and audio checks use mocked DOM/AudioContext and don't establish actual frame rate, web audio quality, hardware vibration, or mobile text fitting. Device acceptance is still required. Test real Android Chrome at phone widths, with Large Text and Reduce Motion, on the Galaxy S23 Ultra. Record real animation frame times before claiming 60 FPS.

## Git and handoff
Web team: pharma-crush/web-v1.9 (only this version directory). Android team: pharma-crush/android-alpha (only native/pharma-crush-android/). Android currently packages v1.8. After alpha wrapper compilation and v1.9 phone playtest, sync the verified v1.9 game to Android in a separate reviewed commit. Do not concurrently edit shared game files or change the homepage launch link until approved.

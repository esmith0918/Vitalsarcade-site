# Pharma Crush v2.0 — Arcade Immersion

Separate web playtest built on verified v1.9. Android alpha remains on the independent pharma-crush/android-alpha branch and is not changed by this version.

## Changes
- Phone focus layout defaults on for narrow screens. Hide cover/map/secondary content during play; compact score, stage objectives, pause, board, tools and passive learning in a single vertical flow. No browser fullscreen permission required. Disable Phone focus mode in Options to return to the familiar layout. Large Text retains 560px board + horizontal pan; reduced motion and sound/haptic settings preserved. The result screen stays focused on the earned outcome.
- Distinct tray accent for each existing cardiovascular chapter. Medication colors, complete names and suffix recognition stay unchanged.
- Local practice journal covering the 20 existing cardiovascular medications across 5 classes. Record each class once per completed directly matched swap; deduplicate names. Guided and Recall with Scanner visible are separate from unassisted Recall. Tutorials, automatically generated subsequent cascades, Class Blast and powered-combination bonus clears award no practice credit. Six achievements use actual practice counts. This is a recognition-practice measure, not mastery or clinical readiness.
- Previous saves and scores preserved; separate localStorage keys for new practice and focus settings. Practice starts in v2.0, no backfill from older versions.

## Testing
From this folder, run each tests/*.test.cjs with Node. 44 automated checks passed (core mechanics, motion, swipe, audio, and journal). Mocked tests do not prove phone frame pacing or actual sound/haptics. Verify on small-screen Chrome/WebView at 360x780 and Galaxy S23 Ultra; confirm all 32 labels, pause/exit, Large Text pan, toggles, journal records and offline behavior before promoting.
Clinical facts are unchanged and independent clinical review remains pending.

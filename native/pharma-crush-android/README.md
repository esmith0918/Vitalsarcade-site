# Pharma Crush — Android development preview
Vitals Arcade · Android 0.1.0 (game v1.8 Flow & Focus), December 23, 2026

## What is here
A separate Android Studio project with a Java Activity, AndroidX WebKit, an offline copy of the original Pharma Crush game, and an original provisional launcher icon. It preserves the 4×8 Smart Capsules board, 12 cardiovascular stages, Guided/Recall, large text/board panning, reduced motion, sound control, and local campaign/run saving. v1.7 and the existing public demo have not been replaced. The Android install starts with a separate local save profile from the browser version.

The video reference informed general motion principles, not art, levels, or other proprietary assets: column-synchronized acceleration, short crush animation, overlapping particles, and nonblocking reward sparks for newly credited objective progress. Medication data and scoring are unchanged.

## Build and install on Android (debug APK compiled Dec 23, 2026; not yet run on a device)
* Install Android Studio with Android SDK Platform **36**, SDK Build Tools, platform-tools, a JDK 17 Gradle runtime, and current Android System WebView on the test device.
* Extract the ZIP; open the folder containing `settings.gradle` in Android Studio.
* Gradle plugin 8.13.2 requires Gradle 8.13. The project does not include the Gradle wrapper binary because Gradle is unavailable in the authoring environment. Install standalone Gradle 8.13 from https://gradle.org/releases/ and run `gradle wrapper --gradle-version 8.13` in the project, then sync. Android Studio can also use an installed Gradle distribution. Use Android Studio's SDK/JDK configuration rather than hard-coded paths. Internet access is needed for initial build dependency resolution.
* Connect the Galaxy S23 Ultra with USB debugging enabled (or create an emulator); choose app / Run. Alternatively use `./gradlew :app:assembleDebug` (Windows: `gradlew.bat :app:assembleDebug`). APK output: `app/build/outputs/apk/debug/app-debug.apk`.
* A debug APK is for local testing, not store distribution. After successful testing, use Build > Generate Signed Bundle/APK > Android App Bundle; create or use a private upload key and configure Play App Signing. Never put credentials or signing keys in source control. Upload the signed .aab to the Play Console internal testing track.

### App identity (proposed)
- Display name: Pharma Crush
- Package: com.vitalsarcade.pharmacrush (confirm availability and ownership before first Play upload; package is permanent after publishing)
- Version name: 0.1.0; versionCode: 1
- minSdk 23; target/compileSdk 36
- Audience: adult nursing, pharmacology and allied-health learners
- Offline educational play; no account, ads, payment, analytics or health-data permissions implemented
- Approved external reference, website and feedback links open the device browser. Feedback is optional and subject to the external service's privacy terms.
- Local device storage saves completed turns, stars and preferences; uninstall clears this app’s game data. Browser and app saves do not sync.

## Testing status
**Debug build, December 23, 2026 (Claude Code cloud workspace, Linux):** `gradle :app:assembleDebug` succeeded with Gradle 8.14.3, AGP 8.13.2, JDK 21, Android SDK Platform 36 and Build Tools 36.0.0. Output `app/build/outputs/apk/debug/app-debug.apk` (about 3.2 MB, package `com.vitalsarcade.pharmacrush`, versionName 0.1.0, versionCode 1, minSdk 23, targetSdk 36, debuggable, debug-signed v1+v2). The first source snapshot compiled with no code changes. The only build failures were temporary HTTP 429 rate limits from Maven Central during dependency download; retrying fixed them. `:app:lintDebug` then reported 2 errors and 5 warnings; the 2 errors are fixed (see below) and lint now reports 0 errors, 5 warnings.

Fixes made on this branch after the first build:
- `saveCurrentRun()` called a global `saveRun()`, but the game is a module script and has no such global, so the native save on pause/exit did nothing. It now dispatches `pagehide`, which the game's own listener uses to save. (The game also saves after every completed turn, so no data loss was observed.)
- `android:windowLightNavigationBar` (API 27) moved to `values-v27/styles.xml` because minSdk is 23.
- `onBackPressed()` keeps working for Android 15 and older; the lint `GestureBackNavigation` error is suppressed because Android 16+ uses the `OnBackInvokedCallback` already registered in `onCreate`.

Remaining lint warnings (not changed): webkit 1.18.0 is available (project pins 1.15.0); portrait lock is ignored on large screens from Android 16; `setJavaScriptEnabled`; `allowBackup` without `dataExtractionRules`.

- Audio on pause (second build, same day): the native `audio.suspend()/resume()` snippets were no-ops for the same module-scope reason. `MainActivity` now installs a small document-start script (`WebViewCompat.addDocumentStartJavaScript`, with an `onPageStarted` fallback) that records each `AudioContext` the page creates, and `onPause` suspends them. There is no native resume: the game resumes its own context on `visibilitychange` and before its next sound, only when Sound is on. The v1.8 HTML is unchanged. Checked in headless Chrome with the exact strings from `MainActivity.java`: suspend works, the next sound resumes, Sound off stays silent, and no context is created when Sound is off. Still confirm on a device that sound stops when the app is backgrounded and returns on the next match.

**Not done:** no emulator or phone was available (the workspace has no KVM), so the APK has not been installed or launched. The bundled v1.8 `index.html` was playtested in headless desktop Chrome at phone sizes instead: layout at 360, 412, 800 px and landscape with and without Large Text (no overflow, no clipped names), offline load with zero external requests, valid/invalid tap and swipe moves in all four directions, move accounting, save after each turn, relaunch and Resume run, full stage 1 to 3 stars, reduced motion (in-game and OS setting), sound off and the audio pause path. All passed with no console errors. That is Chrome, not Android System WebView, so everything in the device acceptance checklist below still needs a real device. No APK or AAB is committed to Git.

From project root with Node.js:
```
node tests/core.test.cjs
node tests/motion.test.cjs
```
Core checks cover 100 generated and 100 swapped/collapsed boards, charges, prisms, powered bonuses, campaign scoring, stars and complete suffix names. Motion checks exercise timing, coordinate math, effect callbacks and reduced-motion behavior with mocked DOM/animations. They are not a substitute for an actual WebView playtest.

### Device acceptance checklist
- Cold launch, warm resume, app close/relaunch, airplane mode, assets display and sound.
- 4×8 match-3 board fits portrait phone; test 360 px CSS width, 412 px, tablet and landscape (Android 16 may ignore orientation requests on larger screens).
- Longest names fully visible; standard and large text, board pan and keyboard/TalkBack behavior.
- Swipe all four directions with valid/invalid moves; do not charge invalid turns.
- Check gravity in multiple columns; same-column capsules never overtake; no flicker, overlap or stuck input.
- Match/score/cascade VFX; goal sparks only for earned progress; objective counters and moves remain correct.
- Reduced motion: no animated swaps, falls, spark transfer or screen flashes; game remains playable. Sound off means no sound.
- Pause while playing; leave app mid-cascade; return; ensure last completed turn persists and no unintended move loss.
- Open drug reference/feedback externally and return to game; confirm offline failure is graceful.
- Check 60 Hz and 120 Hz on Galaxy S23 Ultra with profiler: measure frame pacing, thermal impact, and touch-to-swap responsiveness. Check small-screen fonts and color-independent cues with real students.
- Beta with a diverse group of nursing and pharmacology students; collect no patient data. Have clinical content reviewed independently by a qualified pharmacist or nursing educator before public release.

## Google Play launch checklist (not submitted)
1. Confirm publisher account and final package ID. Check the store name/brand clearance.
2. Compile and test debug APK; generate and privately retain release signing key; make signed AAB. Internal test first.
3. Review all drug facts, source links, scope and education-only wording. The bundled content is an independent clinical-review-pending prototype, not treatment advice.
4. Create store assets (512px icon, feature graphic, real screenshots), short/long descriptions, content rating and applicable category.
5. Verify the Vitals Arcade public privacy policy expressly covers the app (local storage, optional external feedback, no patient data), provide working public link in-app and Console; complete Data safety and Health apps declarations accurately, including Medical Reference and Education if applicable. Do not claim review/approval that has not occurred.
6. For personal accounts created after November 13, 2023, Google's current rules require 12 opted-in closed testers continuously for 14 days before applying for production access. Confirm account type and policy before launch.
7. Internal testing → closed beta → production access/review. Start with a free beta; commercial model is not implemented or decided here.

Official guidance checked Dec 23, 2026:
- https://developer.android.com/google/play/requirements/target-sdk
- https://developer.android.com/build/releases/agp-8-13-0-release-notes
- https://developer.android.com/reference/androidx/webkit/WebViewAssetLoader
- https://developer.android.com/studio/publish/app-signing
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://support.google.com/googleplay/android-developer/answer/14738291
- https://support.google.com/googleplay/android-developer/answer/16679511

## Team workflow
Repository: https://github.com/esmith0918/Vitalsarcade-site
Claude Code branch: pharma-crush/android-alpha
Project folder: native/pharma-crush-android/
Web team branch: pharma-crush/web-v1.9 (do not edit during this assignment).
Commit only inside native/pharma-crush-android/. Do not merge into main or deploy any website/app. Keep the mobile build's v1.8 snapshot stable while validating the wrapper. Later sync a tested v1.9 HTML from the web branch via a separate reviewed commit. The project includes cover.png in its packaged assets.

Work on the branch and run a real Gradle build. Report actual outputs and package IDs; don't report a successful build merely because automated JavaScript tests passed. No signing secrets, local.properties, APKs or AABs in Git. If the coding environment does not have Android SDK/Gradle or cannot reach dependency repositories, document that blocker and move the build to Eric's computer. Physical phone testing and Play Console enrollment remain owner-controlled.

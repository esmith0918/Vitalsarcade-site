# Pharma Crush — Android 0.2.0 Alpha (game v4.3 Chain Reaction)
Vitals Arcade · December 24, 2026

This is a separate Android preview branch based on the already compiled v1.8 Android shell, updated with the full v4.3 game. The 4×8 puzzle, 24 stages, three worlds, 60 medication names, pill forms and collection, combo slow motion, large text and reduced-motion preferences are packaged offline. The previous Android and web versions are untouched.

## Build identity
- Release ID: `com.vitalsarcade.pharmacrush`, reserved for the eventual signed app. Release versionCode 2, name 0.2.0.
- Debug/test ID: `com.vitalsarcade.pharmacrush.alpha`, version 0.2.0-alpha; launcher label Pharma Crush Alpha. This side-by-side build does **not** overwrite the existing v1.8 debug app or read its saved progress. Web saves remain separate too.
- minSdk 23, compile/target SDK 36; AGP 8.13.2, Gradle 8.14.3, JDK 21 runtime (Java 17 source).
- No account, ads, analytics, network permissions, payments or patient data. Local saves persist within their own install. App uses trusted appassets HTTPS origin, packaged resources, a secure isolated WebView and approved external resources in the device browser.
- The native haptic adapter accepts fixed cue messages only from the packaged main frame, respects Android touch feedback settings, and falls back to the web vibration API when unavailable. Sound and save lifecycle behavior retain prior fixes.
- Debug signing is for sideload testing only. CI-created debug keys can vary across runs; preserve the old installed app and do not uninstall it to fix a signature conflict.

## Tests and build
In a workspace with Android Studio / Android SDK Platform 36 / Build Tools 36.0.0, JDK 21, Gradle 8.14.3 and Node 22:

```bash
node tests/v43-regression.cjs
node tests/android43.test.cjs
gradle :app:assembleDebug :app:lintDebug
```

The first command runs all 219 previous game checks against the **packaged** HTML; the second covers seven Android integration contracts. Native compilation and actual hardware behavior are distinct from passing JS tests. The GitHub Actions workflow at the repository root builds and verifies the debug-signed APK, prints package badging, and uploads a ZIP artifact containing the APK and SHA256 record. Review the job result before calling it installable. This source zip is not an APK.

## S23 Ultra playtest
Install the debug APK only after build/signature verification. Turn on Sound and optional Touch feedback in Options. Play a few long chains and compare swipe response, name fitting and frame pacing. Try all worlds, guided/recall, large text, reduced motion and offline launch; test app resume, back gesture, safe-area layout, external reference links and sound pausing when backgrounded. Browser tests are not device tests.

## Business model — proposal, not yet enabled
- Free-to-download and free first cardiovascular adventure; no disruptive advertising or paid lives.
- Optional one-time full-game purchase (suggest testing $4.99 introductory price before selecting a final price). Premium could include full campaigns, interactive molecular adventures and future defined expansion content. Keep accessibility settings and references available for free.
- No billing code, paid gating, or store listing is enabled in the alpha. Do not sell the educational prototype before clinical review.
- Google Play generally requires Play billing for in-app digital unlocks unless an applicable exception/program applies. Add official Google Play Billing with purchase entitlement verification, restoration and offline entitlement handling only after the owner chooses the launch model. Do not route app purchases to outside checkout.
- Prior to Play release: independent pharmacist/nursing-educator review, current privacy policy, Health apps and Data safety declarations, content rating, official signing/upload key, internal testing, any required closed testing, release listing. Never commit a signing key/password or upload the debug APK to production.
- Release AAB later: Android Studio > Generate Signed Bundle / APK > Android App Bundle, using the owner's private upload key. The production package ID must be confirmed in Play Console.

Official guidance:
- https://support.google.com/googleplay/android-developer/answer/9858738
- https://support.google.com/googleplay/android-developer/answer/14738291
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://developer.android.com/studio/publish/app-signing

No Play Console publication or real purchase is authorized or performed.

# Pharma Crush: Android Release Readiness Audit

Date: December 24, 2026
Scope: `esmith0918/Vitalsarcade-site`, branch `pharma-crush/android-v4.3`, project `native/pharma-crush-android`
Audited commit: `af23e40` (latest on the branch)
Nothing in either repository was changed, committed, pushed or published. All testing ran on a read-only checkout in a scratch folder.

## 1. Verdict

**Not ready for a paid release. Ready for owner playtest on the S23 Ultra.**

The alpha is stable: every automated check passes, the build is green, all 24 stages can be finished, saves survive corruption, and nothing reaches the network. What stands between this build and a release candidate is mostly not code:

1. Clinical review has not happened. All 60 medications and 15 classes are marked `unreviewed` in the game data.
2. The full premium game (all three worlds) is already free and public on vitalsarcade.com at `labs/pharma-crush/v4.3/`. A paid unlock has nothing to sell until that is resolved.
3. No real-device test has been run. Everything in this report is CI, code reading, or an emulated browser.
4. Four player-facing bugs (section 4, P1), including a 3D collection that never renders in 3D.

## 2. How to read the evidence labels

| Label | Meaning |
|---|---|
| **CI** | GitHub Actions run 51624921078 on commit `af23e40`, read from its log |
| **Local** | Command run in this session on the checkout |
| **Emulated** | Headless Chromium with a touch-enabled S23 Ultra viewport, loading the exact packaged `assets/index.html`. This is not an Android WebView, not an emulator image, and not a phone |
| **Code read** | Conclusion from reading source, not executed |
| **Device** | Real hardware. **None was available. Every device row is UNTESTED** |

S23 Ultra viewport sizes used: 384x824 CSS px (full screen at the default FHD+ setting), 384x760 and 384x736 (the same screen minus status bar and gesture or 3-button navigation, which is closer to what the app's WebView really gets), and 412x812 (WQHD+ setting).

## 3. Release readiness table

### Phase 1: Build

| Area | Result | Evidence |
|---|---|---|
| Latest branch and commit | PASS | Local. `af23e40`, 15 commits ahead of `main`, adds only `native/pharma-crush-android/` and one workflow file |
| APK identity | PASS | CI. `package: name='com.vitalsarcade.pharmacrush.alpha' versionCode='2' versionName='0.2.0-alpha'`, minSdk 23, targetSdk 36, label "Pharma Crush Alpha" |
| Game regression tests | PASS | Local and CI. `node tests/v43-regression.cjs`: 20 suites, 223 checks, 0 failed. (README says 219. Minor doc mismatch.) |
| Android integration tests | PASS | Local and CI. `node tests/android43.test.cjs`: 7 of 7 |
| Extra suites `core.test.cjs`, `motion.test.cjs` | PASS | Local |
| Website tests (`node --test tests/*.test.cjs`) | PASS | Local. 32 of 32 |
| Build (`assembleDebug`) | PASS | CI. `BUILD SUCCESSFUL in 52s` |
| Lint (`lintDebug`) | PASS, warnings unknown | CI. Task succeeded with no errors. The HTML lint report is not uploaded, so warnings could not be read |
| APK signature | PASS (debug key) | CI. `Verified using v2 scheme: true`, 1 signer. Debug key only, not a release key |
| Local Gradle build | UNTESTED | The Android SDK host is blocked in this environment. CI built the same commit |
| APK contents inspection | UNTESTED | The CI artifact host is blocked in this environment |
| 24 stages | PASS | Emulated. A touch-swipe bot cleared all 12 + 6 + 6 stages |
| Three worlds | PASS | Emulated. Cardio, Neural, Respiratory all load, play and save separately |
| 60 medications | PASS | Local and emulated. 20 per world in data. Bot discovered 60/60 |
| 15 class crests | PASS | Emulated. 5/5 earned in each world after Recall-mode matches |
| 3D collections | **FAIL** | Emulated. Viewer always falls back to a flat image. See bug B1 |
| Duplicate features | FAIL (cleanup needed) | Code read. See B16 |
| Broken links, internal | PASS | Code read. All 37 external URLs use hosts on the app's approved list |
| Broken links, external targets | UNTESTED | DailyMed, NCBI, PubChem, FDA, MedlinePlus are not reachable from this environment |
| Save corruption | PASS | Emulated. 120 trials (every key set to 15 kinds of garbage, tampered runs, legacy saves, full storage, blocked storage): 0 crashes, every world still booted and started a stage |
| Performance | PASS emulated, UNTESTED on device | Emulated. Boot about 0.5 s, median frame 16.7 ms, 0 frames over 100 ms, about 10 MB JS heap after a full campaign. Desktop numbers do not predict phone frame pacing |

### Phase 2: Android playability

| Area | Result | Evidence |
|---|---|---|
| Portrait layout at S23 Ultra size | **FAIL** | Emulated. The 8th board row and the Hint, Scan and Blast buttons are below the fold. See B2 |
| Touch controls (swipe and tap) | PASS | Emulated touch events. About 300 bot swipes, no missed or wrong moves |
| Rapid and multi-touch input | PASS | Emulated. 260 random swipes and two-finger taps at 30 to 120 ms apart: board stayed valid, 0 errors |
| Long cascades | PASS | Emulated. Chains up to x15 resolved with no stall. Longest single turn 4.6 s |
| Smooth capsule movement | UNTESTED | Needs a real screen and a human eye |
| Combo slow motion | PASS | Emulated. Same seeded x3 chain took 1063 ms with Spotlight on and 848 ms with it off. Reduce Motion overrides it |
| Reduced motion | PASS | Emulated. In-game toggle and the system setting both remove particles and cut the same turn to under 10 ms of animation |
| Sound | PASS (logic only) | Emulated. Off by default, no audio context until enabled, suspends when the page is hidden. Actual audio output not heard |
| Haptics | PASS (logic only) | Emulated with a stand-in native bridge. Cues sent: `match, match, match, chain, match, match, win`. Option disables itself when no vibration support exists. Real vibration UNTESTED |
| Large text | **FAIL** | Emulated. See B3 |
| Progress persists after close and reopen, offline | PASS | Emulated. Full browser shutdown and relaunch with all network blocked: stars, unlocks, 60/60 discoveries, crests and an unfinished run all restored. On Android this depends on WebView storage, which is UNTESTED on device |
| Options persist | PASS | Emulated |
| Back gesture, exit dialog, app resume, safe-area insets, audio pause in background, external links opening the browser | UNTESTED | Native Android behavior. Code read only. See B5, B6 |
| Tablet, foldable, landscape | FAIL emulated | See B9 |

### Phase 3: Monetization and store readiness

| Area | Result |
|---|---|
| Billing code present | None. Correct for now, nothing was enabled or changed |
| Free and premium content separated | **FAIL**. Full game is public on the web (section 5) |
| Privacy policy covers the Android app | **FAIL**. `privacy.html` describes headset saves and the Meta, itch.io and SideQuest stores. It does not mention Android, Google Play or purchases |
| App permissions and data collection | PASS. No permissions, no network calls, no analytics, cookies off, backups off |
| Release signing | NOT STARTED. No release key or signing config, which is correct for the repo. `.gitignore` blocks keystores |
| Accessibility | PARTIAL. Automated WCAG A/AA scan (axe-core) found 0 violations on 4 screens. Manual findings in B3, B7, B8 |
| Play Store assets and declarations | NOT STARTED |

### Phase 4: Educational quality

| Area | Result |
|---|---|
| Clinical review workbook used as checklist | **NOT DONE. I could not find the workbook.** It is not in either repository and a Google Drive search returned nothing. Please send it or tell me where it is. I used the Game Factory `CLINICAL_STANDARDS.md` rules instead |
| Independent clinical review | NOT DONE (required, section 7) |
| My accuracy pass | Done. Flags in section 7. All of it is **outside source** (my general pharmacology knowledge, not your course materials or ATI) |

## 4. Prioritized bugs

File paths are relative to `native/pharma-crush-android/`. Line numbers are for `app/src/main/assets/index.html` unless stated.

### P1: fix before any wider testing

**B1. The 3D collection never renders in 3D**
- Steps: open the game, play until one medication is collected, tap "My collection", tap a collected card.
- Result: a flat image with the caption "Static specimen view". Rotate, Reset view and Auto-spin are disabled. Console warning: `Collectible viewer unavailable: Precisions of uniform 'uTablet' differ between VERTEX and FRAGMENT shaders.`
- Cause: lines 4391 and 4392. The uniform `uTablet` is declared in both shaders, but only the fragment shader sets `precision mediump float`. Chromium's shader validator rejects that at link time, so this should fail on every Chrome and Android WebView, not just in my test.
- Fix: declare it as `uniform mediump float uTablet;` in the vertex shader. I confirmed this on a patched copy in the test browser only: the capsule rendered and the controls enabled (`screenshots/34-3d-with-fix.png`). Your file was not touched.
- Risk: low. One line. Still needs a look on the phone.
- Why tests missed it: none of the 230 checks runs the game in a browser. They check text and pure functions.

**B2. The play screen does not fit the phone**
- Steps: start any stage at 384x760 (S23 Ultra, default resolution, inside the app).
- Result: the board starts 318 px down and ends at 810 px, so row 8 is cut off. Hint, Scan and Blast sit at 855 to 896 px, fully off screen. The player has to scroll mid-game. Same at 384x736, 384x824, 412x812 and 360x640. "Phone focus mode" is on and does not prevent it. See `screenshots/40-play-384x760.png`.
- Location: focus-mode CSS at lines 555 to 562, plus the five stacked strips above the board (masthead, score bar, world strip, challenge strip, goal chips).
- Fix: in focus mode, size the board from the remaining viewport height and merge or shrink the strips above it.
- Risk: medium. Layout changes can regress other sizes. Several regression checks match CSS text and may need updating.

**B3. Large Text hides much of the board**
- Steps: Options, turn on Large Text, start a stage at 384x760.
- Result: the board becomes 560 px wide inside a 364 px window. About 2.6 of 4 columns and 6 of 8 rows are visible. The "Board position" slider that pans it is at 934 px, off screen. Only tile names grow (to 25 to 27 px). The rest of the interface stays at 8 to 11 px. See `screenshots/42-large-text.png`.
- Fix: keep 4 columns visible and grow tile height instead of width, and raise the small interface text with the same switch.
- Risk: medium. Same layout caution as B2.

**B4. One tile shows a brand name**
- Steps: open Neural Nexus, stage 4 or later.
- Result: one tile reads "Adderall". Every other tile in the game is a generic name. The data entry (line 1703) has `genericName: "mixed amphetamine salts"` with `displayName: "Adderall"`.
- Why it matters: inconsistent with generic-name learning (NCLEX uses generics), and a trademark on a game piece in a paid app is avoidable risk.
- Fix: remove the display name. The generic is long, so your clinical reviewer should pick the tile wording.
- Risk: low.

### P2: fix before release candidate

**B5. Back always opens "Exit Pharma Crush?"** (code read, untested on device). `MainActivity.java` lines 145 and 170 to 172. Back does not first close an open Pharma Dex, pause screen or collection. Fix: let Back close the top in-game dialog first. Risk: low to medium, needs device testing on Android 12, 13 and 16.

**B6. No recovery if Android kills the WebView renderer** (code read, untested). `MainActivity.java` has no `onRenderProcessGone`. If the system reclaims the renderer while the app is in the background, the app can crash on return. Fix: handle it and rebuild the WebView. The saved run already restores. Risk: low.

**B7. Small text and system font size.** 17 interface text styles on the play screen are under 12 px (class labels on tiles 8 to 9 px, stage label 9 px, goal chips 9 px, Pause 11 px). The Android system font-size setting has no effect on the game (code read, `MainActivity.java` comment near line 76).

**B8. Small touch targets** (emulated, measured). Pause 71x32, discoveries chip 55x36, Hint 108x41, chapter buttons 79x37, footer links 12 px tall. Android guidance is 48x48.

**B9. Tablets, foldables, landscape.** The manifest locks portrait, but with target SDK 36 Android ignores that lock on large screens. Emulated at 1280x800 the board starts at 610 px of an 800 px screen (`screenshots/60-tablet-landscape.png`).

**B10. Medication names break mid-word at arbitrary points.** Examples: "glycopy / rrolate", "levalb / uterol", "ipratr / opium", "cicles / onide". Cardio names break at the suffix, which helps learning. Respiratory and Neural names break at the visual midpoint (`nameLayout`, line 2463).

**B11. Home screen label wraps as "Cardiovascul / ar"** at 384 px wide (line 1186, `screenshots/01-first-launch.png`).

**B12. The app links out to free web builds.** Footer, line 1237: "v4.2.1 Combo Spotlight" and "Pharma Blocks" open vitalsarcade.com. In a paid app this sends buyers to the free version.

**B13. Balance: stages are very easy.** The bot (greedy, goal-aware, no look-ahead) cleared 23 of 24 stages on the first try and earned 3 stars on 21 of them, usually with 10 or more moves left. Stage 1 in each world was cleared in 2 moves. Three-class boards auto-cascade heavily (x7 to x15 from one swipe, over 100,000 points). Only Neural Nexus stage 6 took retries (4 attempts). A full world took the bot 1 to 2 minutes of play (a bot swipes far faster than a person, so treat this as a floor). This matters for the price (section 5). Only a human playtest can say whether it feels good.

**B14. Leaving mid-cascade refunds the move.** Steps: swipe, close the app during the cascade, reopen, Resume. The run returns to the state before the move with the move count restored. Confirmed emulated. Low impact, and no progress is lost.

### P3: cleanup

- **B15.** Developer options are in the player menu (lines 1174 to 1177): "Canvas capsule movement", "Motion monitor", "Arcade visual effects. Turn off to compare", "Effects detail".
- **B16.** Duplicate features. Metoprolol dosage forms are taught in three places (Form Lab, Discovery Lab station 1, Discovery Atlas "Inside the pill"). The metoprolol molecule appears in two (Discovery Lab, Atlas). There are seven separate progress trackers: discoveries, 3D collection and crests, practice journal, world passport, atlas stamps, lab stamps, living relics.
- **B17.** 44 unused medications and 11 unused classes (PPIs, diabetes, antibiotics, pain including opioids, triptans, antiseizure) ship inside the file but cannot be reached in play.
- **B18.** "Immunity Frontier: IN DEVELOPMENT" appears on the world map (line 1346). Decide whether a paid build should show unfinished content.
- **B19.** Two version numbers: the in-game badge says v4.3, the app says 0.2.0.
- **B20.** `allowBackup="false"`: progress does not move to a new phone. A purchase would restore, progress would not.
- **B21.** The launcher icon is one vector file, not an adaptive icon.
- **B22.** CI: the lint report is not uploaded, `setup-java@v4` is deprecated, the README check count is stale.

## 5. Monetization

### Is "free first world, one-time unlock" sound?

Yes as a model. It fits students, fits Play policy, and needs no ads, lives or subscription. Three problems to solve first, in order of importance:

1. **The premium content is already free.** `main` serves every version from v0.2 to v4.3 at public URLs. Neural Nexus is in web v3.3 and later, Respiratory Realm in v3.8 and later, with no `noindex`. The homepage links only v1.0 (cardio only), but the v4.x pages link to each other and the Android app links to v4.2.1.
2. **Premium is thin.** Free would be 12 stages and 20 medications. Paid would be 12 stages and 40 medications that the bot finished in about 3 minutes (a person will take longer, but it is still short). At $4.99 that is hard to defend. Options: add reviewed worlds from the 11 unused classes already in the data, raise difficulty and replay value (B13), or make less free (for example cardio chapters 1 to 3 free, Neon Encore and both other worlds paid).
3. **The README already says it: do not sell before clinical review.** I agree.

### What must be separated: web demo versus Android premium

| Item | Public web demo | Android free | Android premium |
|---|---|---|---|
| Heartbeat Highway (12 stages, 20 meds) | Yes | Yes | Yes |
| Pharma Dex for the free world, accessibility options, Guided and Recall, reference links | Yes | Yes | Yes |
| Neural Nexus, Respiratory Realm, future worlds | **Remove or gate** | Locked, visible | Yes |
| 3D collection, crests and atlas for premium worlds | Remove or gate | Locked | Yes |
| Links from the app to web builds | n/a | Remove | Remove |

Changing or gating the published v3.3 to v4.3 web pages alters existing public URLs. Your site rules say to preserve those, so this is your decision. I have not touched them.

### Proposed Google Play Billing design (not implemented)

Outside source: this reflects my knowledge of Play Billing. Check each point against current Play Console documentation before building.

- **Product:** one one-time, non-consumable in-app product, for example `full_game_unlock`. Price is read from Play at runtime, never hardcoded.
- **Native side:** a small billing class next to `MainActivity`. Connect on start, query product details, launch the purchase flow only from a user tap, acknowledge the purchase (Play refunds unacknowledged purchases after 3 days), grant nothing while a purchase is pending.
- **Restore:** query existing purchases on every launch and resume. That restores automatically on reinstall or a new phone. Also add a visible "Restore purchase" button in Options.
- **Offline entitlement:** cache the result in app-private preferences. Offline, trust the cache. Remove the unlock only when Play positively reports no purchase (a refund), never on an error or no connection.
- **Bridge to the game:** reuse the existing origin-locked message channel that carries haptic cues. Game to native: fixed messages `buy` and `restore`. Native to game: `entitled` true or false. Gate world entry in the game, and also block `?world=neural` and `?world=resp` natively when not entitled.
- **Saves:** entitlement is stored separately and never reads, writes or deletes any `pharma-dex-v43:` key. Existing progress in a locked world stays intact and reappears on unlock.
- **Paywall rules:** shown only when a locked world is tapped or after the free world's finale. Never mid-stage. States for pending, cancelled, failed, already owned.
- **No server:** entitlement is verified on the device only. A determined person can bypass that. For a low-price educational game that is an acceptable trade.
- **Check after adding the library:** whether the merged manifest gains any permission. If it does, update the README, privacy policy and the test that asserts no network permission.

Risks: a billing bug can lock out paying users, so test with license testers on the internal track before any real purchase is possible. Adding the library changes the "no network, no dependencies beyond webkit" profile of the app.

### Privacy, signing, accessibility, Play readiness checklist

| Item | Status | Action |
|---|---|---|
| Data collection in app | None found | Declare "no data collected" in Data safety. Recheck after billing is added |
| Privacy policy | Out of date for this app | Add Android and Google Play, local-only saves, purchases handled by Google, the in-app feedback link to Tally |
| Release signing | Not started | Create an upload key, back it up offline, enroll in Play App Signing. Never commit it |
| Package name | `com.vitalsarcade.pharmacrush` | Confirm before first upload. It can never change |
| Target API | 36 | Meets current requirement |
| Native libraries | None | No 16 KB page-size concern |
| Health declaration, content rating, target audience (13+) | Not started | The game names controlled medications. Answer the rating questionnaire accurately |
| Store listing | Not started | Icon 512 px, feature graphic, phone screenshots, description with "educational, not medical advice, clinical review status" |
| Closed testing | Not started | Newer personal developer accounts must run a closed test with enough testers before production. Check your account's requirement |
| Name and trademarks | Open question | "Crush" plus candy-like match-3 pieces is close to a heavily defended game brand. Brand drug names in content: Adderall (tile), Vyvanse (search data), TOPROL-XL and Kapspargo (labs). Not legal advice. Worth a check before paying for a listing |
| Accessibility | Partial | B3, B7, B8. Screen reader (TalkBack) pass UNTESTED |

## 6. Recommended fixes and their risks (summary)

| Fix | Effort | Risk | Note |
|---|---|---|---|
| B1 shader precision | 1 line | Low | Verified on a patched copy |
| B4 brand name tile | Data edit | Low | Needs reviewer's wording |
| B12 remove web links from app | Small | Low | |
| B11 label wrap | Small | Low | |
| B5 Back closes dialogs first | Small native + JS | Low to medium | Device test on several Android versions |
| B6 renderer recovery | Small native | Low | |
| B2 play screen fit | Medium CSS | Medium | Highest value. Recheck all sizes and update text-matching tests |
| B3 Large Text redesign | Medium | Medium | Do together with B2 and B7 |
| B13 balance | Design work | Medium | Changes how every stage plays. Human playtest required |
| Add a browser playtest to CI | Medium | Low | Would have caught B1, B2, B3. The scripts in `test-scripts/` are a starting point |
| Billing | Large | High | Only after the model, the web separation and clinical review are settled |

Back up before any of the layout work: the game is a single 995 KB file, so tag the commit or copy `index.html` first.

## 7. Educational quality

**Everything in this section is outside source: my general pharmacology knowledge, not your binder, rubric or ATI. Independent clinical review is still required.**

### Status in the shipped data
- `status: "classification-prototype-not-clinically-reviewed"`. All 60 playable medications and all 15 classes carry `reviewStatus: "unreviewed"`.
- In-game library header (line 3689): `reviewer: 'Project owner', status: 'Pending clinical review'`.
- The game says so honestly in several places. That is good, and it is also why it cannot be sold yet.

### Checked against `CLINICAL_STANDARDS.md` (Game Factory)
| Rule | Result |
|---|---|
| 1. All clinical text in one place | Not met. Text is spread over the data block, the library, response captions, stage briefs and page markup |
| 2. Source status for every statement | Not met. No statement table exists for Pharma Crush |
| 3. Nothing unchecked ships publicly | Not met for a paid release. Already public on the web as a labeled prototype |
| 5. "Gameplay is fiction" shown on the recap | Not met. The result screen has no such line. Notices sit below the board and in dialogs |
| 6. Teaching text before or after action | Mostly met |
| 7. No dosing or orders | Met. No doses found anywhere |
| 8. Independent review | Not done |

### Statements I checked and found consistent with standard references
Class mechanisms for all 15 classes, benzodiazepines increasing channel-opening frequency, lisdexamfetamine as a prodrug, metoprolol as beta-1 selective, the two interaction examples (lisinopril with losartan, amlodipine with simvastatin), ICS and LTRA described as controllers and not rescue medicines, the LABA monotherapy caution, montelukast's boxed warning, ipratropium as the short-acting muscarinic antagonist, all four molecular formulas and PubChem IDs, and the metoprolol structure diagram. A reviewer should still confirm each one.

### Flags for the reviewer

Classification and labels
1. **"Adderall" on a tile** (B4).
2. **"-terol" is the recognition hint for both SABA and LABA.** The suffix cannot tell short-acting from long-acting, and the game treats them as two different match classes. Say that explicitly.
3. **"-statin" with no named exception.** Nystatin (an antifungal) is the classic trap. Same for "-olol": carvedilol and labetalol are beta-blockers that do not end in "-olol". The game says "with exceptions" but names none.
4. **Glycopyrrolate as an "inhaled muscarinic antagonist".** Correct for the inhaled product. Students also meet it as a systemic anticholinergic. The tile carries no route.
5. **Inhaled corticosteroid tiles** (fluticasone, budesonide, mometasone, beclomethasone) also exist as nasal and other forms. The class here is defined by route, which a name on a tile cannot show.
6. **Beta-blocker class includes propranolol** (non-selective) next to selective agents. The library says "selectivity varies". Fine, but worth a reviewer's eye.

Safety text that is thin or missing common exam points
7. ACE inhibitors: no dry cough, no pregnancy warning. ARBs: no pregnancy warning.
8. Beta-blockers: no bronchospasm caution for non-selective agents, no masking of low blood sugar, no "do not stop abruptly".
9. SSRIs, SNRIs and first-generation antipsychotics: the "Safety focus" box says to review the label and names almost nothing (no serotonin syndrome, suicidality warning, blood pressure, extrapyramidal effects, neuroleptic malignant syndrome). Either fill these after review or drop the box. A safety heading with no safety content teaches less than nothing.
10. Benzodiazepines: no mention of the combined-use warning with opioids.

Gameplay associations that could mislead
11. **Matching three same-class drugs is called a "connection".** Respiratory and Neural say "not medication combinations". Cardio, the free and most-played world, does not say it.
12. **Sequential stages can read as treatment order.** Respiratory says "symbolic sequence, not a treatment order". Cardio ("Complete one effect before the next") and Neural ("in sequence") do not.
13. **Progress bars for effects** ("Less Ang II 1/2", "75% mission") suggest more drug means more effect. The disclaimer is below the fold.
14. **Pill shapes and colors per class.** Disclaimers exist. Keep them next to the art.
15. **Discovery Lab shows real NDC numbers, imprints, sizes and colors** for three metoprolol products (line 3905: imprints "M;18", "C;L;407", "RL14"). This is identification-level detail that goes stale and sits oddly beside "never identify a pill by appearance". I could not verify these against DailyMed from this environment. Verify at release or remove.
16. **Reference links:** 37 external URLs, none verified here (hosts blocked).

## 8. Roadmap: alpha 0.2.0 to release candidate

**Step 1. Owner playtest on the S23 Ultra (now, no code changes needed)**
Install the CI debug APK. Check: does row 8 fit, swipe feel, long cascades, sound, vibration, Back, app switch and return, airplane mode relaunch, Large Text, the 3D collection (expect the flat fallback). This turns the UNTESTED rows into real results.

**Step 2. Decisions only you can make**
- Free and paid split, and what happens to the public web versions.
- Send the clinical review workbook, and name a reviewer.
- Final app name and package name.

**Step 3. Alpha 0.2.1: bug fixes (one session, with a backup first)**
B1, B4, B11, B12, then B2, B3, B7, B8 as one layout pass. Add a browser playtest to CI.

**Step 4. Native hardening 0.2.2**
B5, B6, B9, adaptive icon, upload lint report in CI. Device test on at least two Android versions.

**Step 5. Clinical review**
Build the statement table (rule 2), review all 60 medications and 15 classes, fix flags 1 to 16, add the fiction line to the recap, flip `reviewStatus` only for what the reviewer signs off.

**Step 6. Content and balance 0.3.0**
Tune difficulty (B13), remove developer options and duplicates (B15, B16), trim unused data (B17), decide on the unfinished world (B18).

**Step 7. Monetization build 0.4.0 (internal track only)**
Billing as in section 5, gating, restore, offline entitlement, license-tester purchases. Web demo separated.

**Step 8. Store readiness**
Privacy policy, Data safety, health declaration, rating, listing assets, release key and Play App Signing, closed test if required.

**Step 9. Release candidate 1.0.0-rc1**
Signed bundle on the closed track. Human playtest sign-off on real devices. Your approval before production.

## 9. What was not tested

- Any real phone, tablet or Android emulator image.
- The APK file itself (not downloadable here) and a local Gradle build (SDK host blocked). CI covered the build for the same commit.
- Android WebView specifics: storage durability, insets, Back, lifecycle, real haptics, real audio.
- TalkBack and Switch Access.
- External reference links.
- Fun. Automated tests passing does not mean the game is enjoyable.

## 10. Files in this folder

- `screenshots/` eight captures referenced above (emulated browser).
- `test-scripts/` the Playwright scripts and the bot's per-stage results (`campaign.json`).

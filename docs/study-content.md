# Study Hub starter content

December 11, 2026 · starter-1

## Available resources

- `/study/`: two 12-prompt starter sets, practice and flashcard modes, immediate explanations and missed-item review.
- `/fundamentals-practice/`: existing 75-question ABCs of Care — Practice Assessment. This update adds navigation only; the question bank is unchanged.
- `/community/`: current ways to share and study together, followed by clearly labeled future features. No live rooms, accounts or groups are enabled.

## Content maintenance

The source of truth for the new starters is `assets/study/study-data.js`. Each prompt has a unique ID, topic, three choices, a correct-choice index, an explanation and a source key. Flashcards use that same prompt, answer and explanation. Change the shared item once rather than maintaining a second flashcard answer bank.

| Set | Topics | Primary references |
| --- | --- | --- |
| ABCs of Care | Hand hygiene, Standard Precautions, teach-back, fall prevention | CDC hand-hygiene guidance and Standard Precautions table; AHRQ teach-back Tool 5 and hospital falls toolkit |
| Adult Care | Hypoglycemia, heart-failure symptoms, sepsis, stroke | NIDDK hypoglycemia overview; American Heart Association heart-failure symptoms; CDC sepsis and stroke pages |

Exact source URLs are in the data module and on the page. They were checked December 11, 2026. The material is original introductory practice, with independent clinical review pending; source links do not imply endorsement. It is not an official ATI, college or licensing exam. Keep review status explicit and arrange qualified clinical review before labeling it reviewed.

When adding content, verify the primary source, keep the nursing learning objective specific, and avoid unsupported clinical thresholds or treatment instructions. Use original prompts and no patient information or private exam material. After review, record the reviewer, date, item IDs and changes.

## Behavior and validation

`study-core.js` shuffles questions and choices while preserving the answer key, accepts one answer per question, gates advancing until an answer is recorded, and builds a fresh round from missed items. Flashcards explicitly use self-reported recall rather than an exam score. Data and core modules support the browser and Node without additional packages.

Study answers and results exist only in the open page session. There is no storage call, analytics event, API submission or leaderboard. Reloading starts a new round. Shares use the public Study Hub address and omit answers and results.

Run `node --test tests/*.test.cjs`. Browser checks cover both full starter rounds, incorrect feedback, one-item missed review, flashcard reveal and ratings, sharing, mobile navigation and the assessment link. Validate layout on small phones, tablets and desktop before release.

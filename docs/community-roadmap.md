# Vitals Arcade community roadmap
Shipped features and working proposal · December 11, 2026

## Product direction
Build a connected place to play, create, study and meet classmates. Keep the existing arcade games focused on learning through gameplay. Offer flashcards, exam practice and classroom activities as optional study tools.

## What this update ships
- Dedicated Study Hub and Community pages, linked from the main navigation and a compact homepage section.
- Two original starter sets: 12 Nursing Fundamentals prompts and 12 Med-Surg prompts. Each supports self-paced practice, flashcards, source-linked explanations and review of missed items.
- A clear link to the existing 75-question NURS103 practice exam, plus return links from that exam. Its questions remain unchanged.
- The new starter material is labeled educational beta with independent clinical review pending. It is not a full curriculum or a clinical protocol.
- Study-session answers remain in memory and reset on reload. No account, score database, live room, group or paid service is enabled.
- A public community page clearly separates available tools from planned Study Hall, creator and group features.
- A Share button on every playable homepage game card, plus site-wide sharing.
- Facebook, X/Twitter, WhatsApp, email, copy link and the device's share menu when supported.
- Direct public game links. Sharing does not send saved progress, quiz answers or personal data.
- No social-media SDKs, account requirement or recurring service added for sharing.

## Recommended first community pilot: Study Hall
A host chooses a Nursing Fundamentals activity, creates a room, and shares a short join code or invite link. Students enter a nickname on their own phones. The host starts the session, everyone receives the same activity, and a room leaderboard updates after each round.

Start with one classroom-sized pilot (target: 20 participants), one activity template, a Fundamentals starter pack, and a private host report. Measure connection reliability and whether people want another round before adding more game formats.

Required behavior:
- Lobby with host controls, join/leave handling, lock room, remove player, and reconnect.
- Correctness is the main scoring factor. Timed and untimed modes; optional modest speed bonus.
- Individual and cooperative team modes; room results rather than a public global ranking.
- Host account to retain authored sets and sessions. Learners can join as guests using temporary session identity.
- Server checks answers and calculates scores. Answer keys are not sent to player browsers before the reveal.
- Enforce room membership and host permissions on the server. Rate-limit joining and submissions.
- Show distinct connection and reconnect states; do not silently replace real players with simulated ones.
- Publish updated privacy and retention information before enabling accounts and stored room results.

## One study set, multiple supported activities
The first creator is a template builder, not an arbitrary game engine. Authors enter original prompts, choices, answers, rationales and topic tags. Supported templates can reuse those items.

| Capability | First version | Later expansion |
| --- | --- | --- |
| Create | Multiple-choice activity builder with preview | Matching, sorting, ordering and branching cases |
| Study | Flashcard view where the content supports it; self-paced practice | Spaced review and study schedules |
| Play together | Live room codes and a room leaderboard | Teams, asynchronous challenges and tournaments |
| Groups | Private study group, shared sets and pinned resources | Cross-school communities and discovery |
| Discuss | Threads attached to a group or activity | Public Q&A when participation and moderation support it |
| Share | Public site/game links | Set invitations, group invitations and challenge links |

Student-created content should be labeled Community made. Review status must distinguish submitted material from educator-reviewed content. Private sets should be the default; public publishing needs reporting and moderation. Use original study material and exclude patient information.

## Nursing content tracks
These are proposed games, not newly published titles.

| Track | Working concept | Player experience |
| --- | --- | --- |
| Nursing Fundamentals | Safety Rounds | Explore a ward, spot hazards, complete safe care actions and protect patient comfort. Topics: fall prevention, infection prevention, communication and assessment. |
| Med-Surg | Watch the Trend | Notice changes in patient observations across short shifts, reassess, monitor and escalate concerns. Topics: respiratory deterioration, fluid balance, diabetes and postoperative care. |
| Pharmacology | Existing Pharma titles and future packs | Reuse the separated medication data for class recognition and nursing-focused assess, monitor and teach mechanics. |

Create original starter material and arrange clinical review before presenting new medical content as reviewed. Keep numerical models and rationale sources separate from the visual game so corrections can be tested and applied consistently.

## Community and affordability
Start with discussion inside private study groups, where every conversation has a shared activity or class context. Add a public forum when groups are active and there is time to handle spam, reports and inaccurate content.

Aim to keep joining rooms, basic study and basic creation free. Optional institutional tools could fund hosting, content review and moderation later. Do not promise unlimited free hosting before measuring actual usage.

The existing GitHub Pages site can continue serving the interface. Shared rooms, accounts, saved sets and trusted leaderboards require a backend. Supabase is a candidate for the pilot because it combines database, authentication, server functions and realtime channels. This is a proposed architecture; no backend project or paid service has been created.

Current published Supabase pricing on December 11, 2026:
- Free plan: $0/month with quotas; two active projects; projects pause after a week of inactivity.
- Pro: from $25/month, with usage limits and potential additional charges.
- Realtime capacity must be checked against the planned simultaneous room size and event volume before launch.

## Rollout order
1. Sharing: implemented in this update.
2. A real Study Hall pilot with a Fundamentals starter activity and classroom playtest.
3. Creator tools and a Med-Surg starter pack.
4. Private groups, shared resources, activity discussions and asynchronous challenges.
5. Broader community features and optional institutional plans, based on actual use.

## Decisions before online hosting
- Working first-pilot recommendation, requested by the owner: live rooms with a Nursing Fundamentals starter pack. Creator tools and additional solo games follow.
- Hosting account and acceptable monthly budget.
- Initial host, learner age policy, retention period and who handles content review/moderation.

## Primary technical references
- [Web Share API](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)
- [Facebook share button](https://developers.facebook.com/documentation/plugins/share-button)
- [WhatsApp click-to-chat links](https://faq.whatsapp.com/5913398998672934)
- [Supabase Realtime](https://supabase.com/docs/guides/realtime)
- [Supabase pricing](https://supabase.com/pricing)

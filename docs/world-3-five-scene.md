# MAKAN ULAR · Family Radio experimental playtest

Full Adventure follows the four W1-D03 scenes and four River Post Team Fever scenes with five Family Radio sets. The family bus and MEH MEH's River Post badge ceremonies still play in sequence. The badge unlocks World 3 Direct Play in the same browser. The three-world build uses a separate storage key and deployment from both earlier public trials.

## Progression

MEH MEH is playable on all five sets. Tap the matching pad at the gold line, or hold it until the tail arrives. Use the three touch pads or A/S/D. The cue track supports play with SOUND off.

| Full Adventure | Family Radio set | Gameplay progression | Regular hits needed | Perfect score |
| --- | --- | --- | --- | --- |
| 9 | Kampung Radio Van | CUO sound check introduces the pads and gold timing line | 6 of 8 | 839 |
| 10 | Longkang Launderette | BURBUR adds loops with timed releases | 8 of 10 | 1,005 |
| 11 | Pasar Tape Swap | OYEN plays two three-note calls for MEH MEH to echo | 11 of 13 | 1,254 |
| 12 | Last Train Soundcheck | BOSS signals a tempo change. Offbeats and two optional encores raise the ceiling | 14 of 17 | 1,694 |
| 13 | Padang Family Broadcast | Full crew, tighter windows, mixed calls, loops and offbeats, and an animated live-broadcast celebration | 18 of 21 | 2,134 |

The van animation connects sets. SCORE and LIFE carry forward at both world boundaries and between sets. A retry restores the set entry state. GOOD, GREAT and PERFECT earn 30, 48 and 65 points. Combo adds up to 18 per hit. An encore adds 25 and has no LIFE penalty if missed. A clear earns 80 and a fully perfect set earns another 50. Two successive regular misses cost a LIFE. A seven-hit streak can restore one LIFE per set. Echo Bell charges at four hits and gives the next two cues broader timing windows once per set. BEST, completion counts, perfect-set records and best combo persist in the experiment.

## Scope and reuse

World 1 gameplay and elevator frame payloads are byte-identical to W1-D03. World 2 uses the Team Fever build from 011ae46 with one integration hook at the end of its finale. Radio reuses the responsive iframe, canvas HUD, square-wave sound, production sprite drawing functions and relay persistence. Charts, timing rules, animation and environment art are separate Radio modules. Reuse was checked by payload comparison and source inspection by subsystem.

The owner amendment controls the five-scene scope. The W1-D03 handover was present and refers to historical SPEC-000 A03 dated 2026-12-01. The controlled Master Spec and a separate World 3 Design Lockdown were unavailable. This is an experimental playtest and introduces no formal Product Version change.

## Verification

- `node tests/world-3-rules.mjs`. Each chart produced the perfect scores above. Seeded random input cleared 2/300, 0/300, 0/300, 0/300 and 0/300 across the five scenes. Cue-following input with independent ±120 ms timing jitter cleared 300/300, 300/300, 300/300, 300/300 and 299/300. This measures timing tolerance with known cue order. Human difficulty and enjoyment require playtesting.
- `node tests/world-3-layout.cjs`. Tested 320×568, 390×844, 768×1024, 844×390 and a live resize to 390×650. Chromium and WebKit both passed. This is viewport emulation.
- `node tests/world-3.cjs`. Chromium CDP touch input. The World 1 segment uses near-threshold fixtures, followed by live collisions and relay transitions. The World 2 and World 3 segments use the actual gameplay controls at chart times.

## Isolated delivery

Public playtest at https://makan-ular-family-radio-world3.dappledbramble5.chatgpt.site/. The public response matched the generated HTML byte for byte. The prior World 1 family trial and World 2 Team Fever trial also matched their preserved artifacts.

The Chromium adventure cleared all 13 scenes with SCORE 11,825 and LIFE 3. The five Radio scores were 839, 1,005, 1,254, 1,694 and 2,134. All five perfect-set records, Echo Bell, retry without score banking, AudioContext creation, and persistent Direct Play unlock passed. Standalone World 1 reached its bus ending. Standalone World 2 cleared all four river legs and unlocked MEH MEH. A separate public Chromium session opened all three initial routes by touch and confirmed the World 3 route starts locked. Public Direct Play and viewport checks used a browser-local unlock fixture.

[Rendered evidence](evidence/world-3-family-radio.webp) shows Lantern Harbour, all five Family Radio sets, the van transition and the fifth-set celebration. Captures were reviewed at compact phone scale. Browser checks used emulated viewports and simulated input. No physical-device, native iOS or owner Fun Review was performed.

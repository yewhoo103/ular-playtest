# World 2.0 DOE Round 04 — River Post: Team Fever

This is the gameplay optimization addendum applied to River Post at `b2b8636`, with the existing left/right steering, hold-to-charge and timed SEND controls. All three original experimental entries, the four W1 scenes and elevator, W1/D03 saves, the World 2.0 crew unlock, the four settings and their ferry celebrations remain available. The addendum was available in chat. No separate approved DOE 04 document, Master Spec, Design Lockdown or AGENTS.md was available. Product target V0.1.0 and formal specifications were left unchanged.

## What changed

- **Timing.** GOOD is any valid delivery within the lane, charge and timing envelope. GREAT adds 12 for a tighter release and charge. PERFECT adds 25 for a release within 23% of the dock's window and a 0.50–0.72 s charge. Normal/express base awards remain 40/65. Each successive delivery adds four combo points per extra stamp, up to 16. A four-stamp streak grants one LIFE once per route, capped at three.
- **Progression.** Kampung Jetty teaches grades without obstacles. Pasar Apung adds sideways-drifting crates and a starter bubble. Batu Gorge introduces pulsing currents and junctions with a tighter express fork. Lantern Harbour combines forks, currents and drifting crates. A fork offers alternative recipients for one parcel. Successfully taking either marks that parcel delivered once.
- **Four-Buddy cooperation.** CUO contributes steering and a lined-up delivery. BURBUR contributes a near dodge or express shield. BOSS adds the stamp after a GREAT or PERFECT release. DJ MEH MEH calls the third consecutive delivery. Completing all four calls starts one Fever per route with a new beat, dancing, confetti, and +10 on the next two stamps within 11 seconds. Rhythm controls are unnecessary. MEH MEH remains the white sheep NPC with headphones and unlocks for future play after the four routes clear.
- **Mastery.** Perfect Clear requires every delivery, including optional stops, at PERFECT grade, with no damage. It pays +50 on top of the 60-point clear. Perfect Route stamps and best combo persist within the distinct DOE 04 save, alongside BEST and completion records.
- **Failure.** An unshielded crate collision costs one LIFE. Two consecutive missed regular docks cost one LIFE. A regular delivery resets that warning. An active bubble absorbs a crate, optional express misses are free, and an early/late weak release or splash never directly costs LIFE. The HUD explains the cause immediately with a specific line, a red flash, and a sound cue. Missing the stage goal is separate from losing LIFE. Retry restores entry SCORE/LIFE and discards unbanked parcel points.
- **Presentation.** SOUND moved underneath SEND in the lower centre. The original boat, handoffs, painted scenes, SOUND toggle semantics, and conclusion are retained. The rendered Fever review found overlapping callouts, then moved the banner and speech apart.

[Rendered Team Fever, missed-dock and crate feedback](evidence/doe04-fever-and-life.webp)

## Difficulty evidence

`node tests/world-2-doe-04-sim.mjs` compares DOE 03 and DOE 04 with 400 fixed-seed runs **per scene, per profile**, starting each scene at one LIFE. Random inputs choose random lanes and hold durations, including holds long enough to score. Novice-like inputs aim at known docks with approximately ±0.55 seconds of release jitter, sometimes skip a delivery, occasionally under/overcharge, and attempt about 70% of eligible obstacle dodges. Skilled inputs aim with approximately ±0.125 second jitter and try nearly all dodges. The agents know the schedule and do not represent human learning or reaction time.

| Profile | DOE 03 clears, Jetty / Pasar / Gorge / Harbour | DOE 04 clears, same order |
|---|---:|---:|
| Random | 4 / 4 / 0 / 0 | 10 / 7 / 1 / 0 |
| Novice-like | 374 / 179 / 148 / 91 | 374 / 303 / 130 / 96 |
| Skilled | 400 / 394 / 390 / 394 | 399 / 399 / 391 / 390 |

Separate seeded full runs carry LIFE without retries. Novice-like completions increased **105 → 142 out of 400**. Skilled completions were **399 → 397 out of 400**. The starter bubble removes a Pasar onboarding cliff while the Gorge and Harbour still ask for practice. Skilled Harbour clears average **785** versus **494** for novice-like clears in DOE 04. Random behaviour still occasionally clears the introductory route, and cleared none of the final routes.

## Verification and reproducibility

- `node scripts/build-w1-d01.mjs --world-2-doe-04` creates `world-2-doe-04.html`. Serve the repository on port 3139. All W1 plus earlier DOE artifacts retain byte-for-byte reproducible builds. Their deployed URLs were checked against those artifacts.
- `DOE_ROUND=04 node tests/world-2-doe-03.cjs` runs original/direct/adventure paths in Chromium, and the direct path in WebKit with `BROWSER=webkit`. It checks timed pointer deliveries, fork choice, Fever and musical beat scheduling, carryover, retry, achievements and persisted MEH MEH eligibility. W1 progression uses scoring fixtures; W2 uses normal gesture inputs.
- `DOE_ROUND=04 node tests/world-2-doe-03-layout.cjs` checks controls and centre SOUND placement in four viewport sizes, from 320×568 through tablet/landscape, in both browser engines.
- `node tests/world-2-doe-04-feedback.cjs` drives two actual drifting-crate contacts, verifies the first is shielded and the second shows the specific LIFE-loss reason, and retries with the entry state. The all-route browser test verifies the missed-dock reason. The original W1-D03 continuity and SH01 suites remain separate.
- The rules and scene-tuning modules attach to the existing ferry. Shared event dispatch drives sound, particles, reactions and HUD. The renderer, assets, transitions, original W1 documents, input model and session bridge are retained. DOE 04 adds one variant and its own save namespace, not a separate world or engine.

Engine, simulation and screenshot evidence do not constitute human Fun Review. Physical iPhone/iPad, native iOS and acoustic listening remain unverified.

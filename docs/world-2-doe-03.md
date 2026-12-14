# World 2.0 DOE Round 03 — River Post

Experimental candidate at product target V0.1.0. The reference is W1-D03 UI at `fe322ee`. Round 01 `a6a32b7` and Round 02 `4a96072` are unchanged. The controlled Master Spec, Design Lockdown and AGENTS.md were not present in the repository checkout or mounted attachments. SPEC-000 A03 appears as a historical reference in the earlier W1-D03 verification report. No approved production requirements or version allocations were changed.

## Root cause

Round 01 carried real-time food collection and patrol evasion into a new theme. Round 02 changed the rules but also replaced the expressive pixel-art stage, in-world action, crew reactions and cinematic continuity with a primarily static grid. The correction is to keep the character/performance layer and change the decisions the player makes.

The benchmark was the exact public family trial, compared byte-for-byte with the local W1-D03 build. Chromium rendered all four scenes with held touch movement and a live elevator. Source review covered CUO's rolling-chair wobble and sunglasses, BURBUR's bubbles, OYEN's box and yarn, BOSS's stamps and gestures, the pantry/roof parties and buddy-specific help, tiered room palettes, ACT BUSY and KANTOI feedback, square-wave bleeps, score/LIFE feedback, elevator approach and the family bus finale. The visual samples use direct scene mounting to inspect all four rooms. Original route timing and progression were checked independently through the integrated route.

[Rendered comparison — W1 benchmark and W2 play](evidence/doe03-w1-w2-rendered.webp) · [MEH MEH finale frame](evidence/doe03-unlock.webp)

## Evolved gameplay

The bus reaches a flooded kampung. MEH MEH brings the night mailboat. **Tap a side arrow to change lanes, hold SEND into green, release when the marked dock says NOW.** Steer early around crates and use express stops for a BURBUR bubble shield. No food-despawn chase or hunger timer. The player reads a moving route, lines up a courier run, and times delivery. Distinct scenery, scrolling ripples, ferry bob, flying mail, stamps, splashes and short sound cues carry the action.

| Scene | Challenge | Setting and Buddy role |
|---|---|---|
| Kampung Jetty | 3 of 4 regular docks, one optional express dock. Wide delivery timing and no obstructions. | Stilt houses at dusk. MEH MEH waves and stamps from CUO's chair-ferry; BOSS is waiting for kopi. |
| Pasar Apung | 3 of 4 regular docks, express mail, crossing crates. | Floating stalls, awnings and lantern strings. BURBUR's express bubble can absorb one crate hit. |
| Batu Gorge | 4 of 5 regular docks, an express stop, current drift and tighter timing. | Cliff walls, waterfall and echo. OYEN marks the route and receives a box. |
| Lantern Harbour | 5 of 6 regular docks, two express stops, strongest current and narrowest timing. | Night harbour lights. BOSS wants the report dry; the whole crew joins the unlock celebration. |

Each route uses the same input and delivery model. Timing tolerance narrows from ±0.80 to ±0.54 seconds. A valid release needs the correct lane and 0.38–0.95 seconds of charge. A regular delivery pays 40, express pays 65, a well-timed and well-charged delivery adds 20, every third consecutive delivery adds 15, and clearing a route adds 60 once. A three-delivery streak also restores one LIFE if below three. A crate hit or every second missed regular dock costs a LIFE. Retry restores entry LIFE and drops unbanked points on the current route. Previously cleared routes keep their score. Deliberate play can recover from a miss, and charges that are too short never score.

## Presentation and architecture

The W1 scene documents and elevator compare byte-identical. The experiment reuses the route shell, W1 film gate, state handoff and persistence. Build-verified source boundaries extract the existing character drawings, basic pixel primitives and Web Audio beep envelope. River Post adds one gameplay rules module, one shared frame/renderer, one route-data table, and its own cinematics. W2 cutscenes animate the mailboat between scenes with Buddies and callouts. The final stage celebrates the passport stamp with fireworks, CUO, BURBUR, OYEN, BOSS and MEH MEH. MEH MEH signals and acts on deliveries throughout the route. Completing four stages records her future World 3.0 eligibility under a reusable roster key. Her planned Echo Bell ability and World 3.0 are outside the experiment.

The visual review flagged the low-contrast night HUD and a landscape grid intrinsic-height bug. Both were corrected. Automated visual evidence compares actual rendered frames and confirms animation changes. Browser tests exercise the Web Audio path and touch gestures. They do not evaluate the sound on a physical speaker or substitute for owner Fun Review.

## Verification and reproduction

Build with `node scripts/build-w1-d01.mjs --world-2-doe-03`. Serve the checkout on port 3138 and open `/world-2-doe-03.html`.

- `tests/world-2-doe-03.cjs` verifies untouched W1 assets, rules, timed parcel releases, misses/retry, score/LIFE, full Adventure handoff, eight-scene route, audio context and persistent unlock/completion. W1 browser fixtures move scores near the goals. W2 clears use real pointer inputs with targeted timing. Chromium uses CDP touch. WebKit uses touch for route selection and steering with mouse-pointer holds for timed SEND.
- Seeded random controls attempted 500 runs per scene, scoring **10 / 1 / 1 / 0 clears**. These are heuristic inputs, not human difficulty measurements. A tap shorter than the charge minimum cannot score.
- `tests/world-2-doe-03-layout.cjs` checks all three entries and the four W2 control layouts at 320×568, 390×844, 844×390 and 768×1024. `BROWSER=webkit` selects Playwright WebKit where installed.
- The W1-D03 continuity and SH01 regressions passed independently. The integrated test also confirms the original finale stays in W1 unless Full Adventure was selected.
- Separate Round 03 save namespace and isolated domain. Both rejected DOE artifacts regenerate byte-identically, and their old URLs and the W1 family public URL are preserved.

Physical iPhone/iPad and native iOS remain unverified. Human feel, challenge balance and owner acceptance are open.

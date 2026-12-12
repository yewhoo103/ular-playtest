# W1-D03 engineering verification

Product target V0.1.0, pre-EVT browser playtest. The owner-supplied 2026-12-12 handover informs the checks below. SPEC-000 A03 is historical according to that handover. The working files did not include the controlled Master Spec, the newer controlled revisions, approval logs or an authoritative visual palette. No CR ID or controlled revision was assigned.

## Reference integrity and rollback

| Reference | Git blob | Basis |
|---|---|---|
| CUO V15 | `6e5096db9f4746c24f54bc10228387ddd25136cd` | Exact |
| S150 | `fc7605c8d1d22525bcf0c8fd78690e1f4f52d7ee` | Exact |
| OYEN D04F | `e21a88a4707cc9dbf96e66c0751cede0ba3a7b1d` | Exact |
| BOSS D09 | `b569a8618f91d047ea41ec9c3889da213f342710` | Original blob verified. Integration carries the existing standalone winning SCORE/BEST correction, blob `c87e54b48244b6a7b36906a7d51aa17856ce98f0`. |
| EL-D07 | `26332e7d466c67658eff297672d420fc0f5fa266` | Exact |

`node scripts/build-w1-d01.mjs --check` and the analogous `--d02 --check` and `--d03 --check` verify reproducible artifacts. D01/D02 and the standalone sources are retained. The rollback deployment is the separately hosted D02 site.

## World and GEB

| Check | Result | Evidence or verification limit |
|---|---|---|
| Endless-first Office Life relay | PASS | Four consecutive scenes through the finale. Historical stage gate excluded. |
| BURBUR display name | PASS | Stage, scene title, HUD, aquarium, dialogue and lift labels converted. The generated embedded documents contain no stale uppercase IKAN token. S150 filename and implementation IDs are retained. Existing D03 storage key retained, with same-origin D02 state fallback. Separate deployment origins keep independent browser saves. |
| Cumulative entry-relative scoring | PASS | Regression gates 400/910/1520/2330 with 410/920/1530/2360 scored, LIFE 2/3/2/2, and BEST 2360 after reload. The 2310 score fails the 2330 gate. New run starts at zero and one LIFE. |
| Lift/finale and replay | PASS | First three lifts and finale play in full. Replay FF and Skip, persisted per-film history, all four windows and departing bus checked in Chromium. |
| Touch protection and no stuck input | PASS | Native CDP touch plus cancellation, corner reversals with overlapping touches and work-return, and browser selection/drag/context menu/tap style checks. |
| Responsive shell | PASS | Movement targets at least 44×44 CSS px, full board and controls without scrolling at 320×568, 375×667, 390×844, 430×932, 768×1024, 1024×768, 844×390 and 1280×900. Simulated browser chrome height change while mounted at 390 px. |
| Physical devices, Safari/WebKit, Samsung Internet, native or Store readiness | NOT TESTED | Chromium viewport configurations only. Playwright WebKit executable unavailable. Native and Store checks remain outside this browser run. |
| Offline | PASS after load | Cut network in Chromium and launched CUO with touch. Cached/cold offline launch has no verified service-worker guarantee. |
| Formal change control and localization | NOT TESTED | No controlled files or verified revision/CR allocation available. Chinese localization deferred for this candidate according to the handover. |

## SH01

| ID | Result | Evidence or verification limit |
|---|---|---|
| 01 | PASS for LIFE rules | Start, carry, heart gain and KANTOI loss exercised. Exact kiss animation was inspected where drawn and lacks a pixel oracle. |
| 02 | PASS for observed LAPAR | Eight face slots in screenshots and hunger decreases during work. BOSS now fades, shakes, shows tears and jumps using the refill period. Frame-exact visual approval is unavailable. |
| 03 | PASS | Button-only mechanics and mobile touch. D03 embeds no tilt control or tilt sensor hookup. |
| 04 | NOT TESTED in full | Point/life feedback verified and optional browser vibration gated by sound/activation. Physical haptics and audio output were not measured. |
| 05 | PASS for tested work | REPORT in all four scenes, BURBUR janitor/filter/report work, work travel/return, reduced hunger during work, and protection/corner recovery checks. BOSS washes, tends charcoal and works claims through the existing stations. |
| 06 | PASS for tested bonuses | Kopi, Coconut, Miao Party and midnight BBQ appear and double points. Buddy following/bubbles/serving and BBQ assistance paths exercised or inspected. Permanent Buddy persistence is unresolved. |
| 07 | PASS for distinct endings | Four EMO states captured; quick retry and three first lifts plus winning bus ending tested. |
| 08 | NOT TESTED in full | Selected labels checked in each scene. Every randomized bubble and speaker position lacks exhaustive verification. |
| 09 | PASS for observed states | Thinking/ending clouds inspected. CUO gains its Miao/food unlocks across retry. |
| 10 | NOT TESTED in full | Captures inspected across five states per scene. Every moving sprite overlap combination lacks verification. |
| 11 | PASS for tested REPORT orientation | BURBUR report lettering is upright in both directions and during REPORT work. Every accessory pose lacks a pixel oracle. |
| 12 | PASS | See lift/finale and replay above. |
| 13 | PASS | Overlapping holds, release and cancel, work return and fresh scene movement covered. |
| 14 | PASS | Entry score, overshoot, LIFE and stored BEST verified. |
| 15 | PASS for inherited sizing | S150 canvas dimensions, fish 1.5× and food 1.3× draw transforms retained. Ordinary food pickup and bubble geometry retained. |
| 16 | PASS for observed cast | Scene captures and four boarding slots. Full NPC continuity through every possible movement overlap remains unverified. |
| 17 | PASS for tested observation | Safe release and one LIFE on sustained KANTOI in all four scenes, matched BURBUR detection footprint at fish height, BOSS uses one render/detection cone and a bounded observer selected across its lifecycle. Party tests exercise safe bonus scoring. |
| 18 | NOT TESTED for balance sign-off | Seeded touch and seeded pickup relays exercise the mechanics. Human survival/scoring/risk tuning remains for Fun Review. |

## Scene visuals

- CUO. Inspected familiar cream furniture and lime sprites over a neutral grey floor, then lavender during Kopi. Work and EMO captures and hidden first-lift cat backpack path use inherited art. The grey/lavender color values are working choices, pending exact approval.
- BURBUR. Inspected Lavender Blue and Coconut Green, retained aqua controls and S150 proportions. Added REPORT item artwork and upright work text. Feeding, bonus, cat emergence and buddy milestones are covered. Full historical CABUT art was unavailable.
- OYEN. Inspected Coconut Green and Sunset Orange, item blinking, fountain and existing circular travel. EMO has a compact desk, a dream cat/yarn and BOSS feedback.
- BOSS. Inspected day/party #414c76, work, KANTOI and EMO. The party bus is below the rooftop. Original bus boarding art and new short sunglasses/backpack throw use the same eight-second finale. Grill help affects the existing cooking timer with conservative working values. Exact visual and balance sign-off remain open.
- Elevators. Inherited artwork and timing retained. First trip uses the backpack and optional soft meow. Sound output was not measured.

Tests: `tests/w1-d02.cjs` for continuity and input, `tests/w1-d02-sh01.cjs` for deterministic behavior and captures, `tests/w1-d03.cjs` for layout, animation startup, naming and randomized touches, and `tests/w1-d03-relay.cjs` for complete seeded pickup relays. Fixture tests position items and patrol states while the live game loops compute collisions, point increments, transitions and endings.

Three complete seeded pickup runs started at zero and ended at 2390, 2360 and 2330. These runs varied the foods and collected points through the game rules. The input soak separately uses 672 seeded touch actions over twelve viewport/seed combinations.

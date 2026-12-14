# MAKAN ULAR World 2.0 Night Market experiment

The family bus takes a wrong turn after the World 1.0 celebration. CUO opens a rainy kuih stall, BURBUR catches food under the longkang lanterns, and BOSS runs a closing-time grill rally.

- **Original Experience** runs the four family-trial scenes and ends with the original bus departure.
- **Direct Play** opens the night market with 0 SCORE and 1 LIFE.
- **Full Adventure** plays the original bus film before arriving at the market. Actual score, LIFE and sound cross the world boundary. A World 2.0 retry in this route returns to the market entrance with the arrival state. The menu starts a new run.

World 2.0 targets are actual entry score plus 180 / 220 / 310. CUO retains the work-and-Kopi loop in the rainy market. BURBUR adds 15 for three consecutive bubble-caught pickups. Switching ready grill stations adds 10 before any party multiplier. Exact targets and bonus values are independent R&D choices.

## Reuse and isolation

The base is the public refined W1-D03 family build at `fe322ee`. The original four embedded scene documents are identical byte for byte. Each market stage instantiates one of those same scene engines and applies validated presentation and rule edits. Input, work, guard behaviour, LIFE, hunger, scoring, lift art, replay gates and the final bus engine are reused. The menu, market art additions, rule variations, route config, checkpoint handling and save namespace are new. No additional full scene engine is serialized. The build grows from 149,392 to 156,657 bytes (4.9%) by comparing the two generated HTML artifacts before compression.

The experiment has its own browser save key and hosted origin, with separate BEST values by route. It never imports the family trial's save. World 1.0 source, its deployment, and the production branch are outside this experiment. Product target V0.1.0 remains unchanged. SPEC-000 A03 is mentioned as historical in the W1-D03 verification record. The controlled Master Spec and Design Lockdown documents and AGENTS.md were unavailable in the checkout and mounted files. No new production approvals are implied.

## Build and verify locally

Run `node scripts/build-w1-d01.mjs --world-2`, then serve the repository root on port 3136. Open `/world-2-experiment.html`.

- `node tests/world-2-experiment.cjs` exercises all three routes, ongoing score and LIFE, the untouched final World 1.0 film, market scoring variations, retry, checkpoint restart, held touch cancellation, and separate saves. Fixtures move the run near targets and stage pickups, while the gameplay loops perform collection and advancement.
- `node tests/world-2-layout.cjs` checks four mobile and tablet viewport configurations. Use `BROWSER=webkit` for the same fit suite in WebKit.
- The D03 original continuity and SH01 regressions run via `tests/w1-d02.cjs` and `tests/w1-d02-sh01.cjs` with `PLAYTEST_PAGE` pointing to the original W1-D03 UI build and `PLAYTEST_STORAGE_KEY=makanUlar.w1-d03`.

The experiment has no physical-device, native iOS, or human balance sign-off.

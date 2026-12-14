# World 2.0 DOE Round 02 — Longkang Crew

**R&D candidate**, product target V0.1.0. W1-D03 UI at `fe322ee` is the integration baseline. DOE Round 01 at `a6a32b7` remains available for rollback and comparison. The working checkout and mounted files did not contain AGENTS.md, a controlled Master Spec or a World 1.0 Design Lockdown document. SPEC-000 A03 is only a historical reference from the earlier verification notes. No new production version, requirement approval or specification reconciliation is implied.

## Pattern and progression

World 1.0 is a real-time reflex relay: move through patrols, eat or serve to stay alive, release to act busy and meet incremental score targets. Round 01 kept that same structure and remixed three already-existing scene engines. Round 02 is a turn-based water-routing game. Tap a pipe to rotate it clockwise, tap a purple gate to open or seal a branch, trace the water safely and Test Flow to send pressure. Winning depends on connectivity and sealing leaks, independent of names or decoration. There is no movement chase, meal spawning, hunger countdown or point threshold in World 2.0.

| Scene | Goal | Added decision | Visual and crew cue | Efficient turn limit |
|---|---|---|---|---:|
| Bus Stop Puddle | One drain on a 3×3 board | Learn elbows and the free trace without a timer | Wet paving; CUO and Kapas shelter at the bus stop | 4 |
| Pasar Awning | One drain on a 4×4 board, optional herb pot | First tee and purple gate. Seal the spare branch or reconnect it for extra points | Warm awning stones; BURBUR helps the herb stall | 9 |
| Kebun Split | Two drains on a 5×5 board, optional lotus pot | Balance two routes around locked bronze pieces | Leaf-green tiles; OYEN marks the beds | 14 |
| Rooftop Reunion | Three drains on a 6×6 board, optional lantern pot | Combine multiple tees, fixed pipes and an optional gated branch | Purple roof tiles; BOSS brings reports and Kapas brings slippers | 20 |

Every board uses the same flow rules and controls. No timers, daily gates or repeated point farming. Compact portrait layouts prioritize the entire board and keep touch squares at least 44 CSS px. Landscape puts the controls beside the board.

## Scoring, pressure and checkpoint policy

A board awards 60 for completion plus 25 per required drain. Feed the optional pot for 30 where available. Earn 20 for a clean run without a failed pressure test or hint, and 15 for finishing within the turn limit. No points for rotating, tracing, revisiting a tile or repeatedly pressing Test Flow. A test with a dry required drain or leak costs one LIFE. Trace is unlimited and free. The same faulty layout cannot be pressure-tested again until a tile changes. A retry at zero LIFE restores the board and its entry LIFE while keeping the prior boards' score. Earlier mistakes and hints still disqualify the clean bonus on that board. Subsequent boards receive actual remaining LIFE and accumulated SCORE. Experimental BEST and completed-route totals persist separately for Direct Play and Full Adventure.

## Kapas

Kapas is a scarf-wearing floodgate keeper with an umbrella and dry slippers for the crew. Each board pairs Kapas with a different teammate and a short conversation. The optional **Ask Kapas** action identifies a misaligned pipe. After the fourth valid completion she bounces for the crew badge and becomes a persisted unlock. The route menu reads her roster entry as eligible from World 3.0, with **Wool Plug** recorded as a future temporary-seal concept. She remains an NPC in Round 02 and cannot be unlocked through World 1.0, a failed or abandoned board, or fewer than four verified clears.

## Reuse and isolation

This build keeps the four W1 scene documents and the elevator document byte-identical. The shared experiment shell still selects routes, mounts scene frames, checks/reports best score, keeps film history and passes the World 1.0 bus result into the next World. A separate flow engine defines the mechanic once. The four scenes supply only map and presentation data. The World 2.0 frame, pipe-state rendering, water traversal and scoring are new. This measures reuse by counting unchanged documents and shared responsibilities, not by seeking a small artifact. Uncompressed HTML is 173,646 bytes versus 156,657 for Round 01 and 149,392 for W1-D03 UI. Production and family-trial assets are unchanged. Round 02 uses a separate save key and site origin from both earlier builds.

## Reproduction and verification

Run `node scripts/build-w1-d01.mjs --world-2-doe-02`, serve the repository root on port 3137 and open `world-2-doe-02.html`. `tests/world-2-doe-02.cjs` compares original scene and lift bytes, checks the prepared and solved flow graphs, and drives all four boards by browser touch. Tests cover clean and optional scoring, failed pressure/retry, no early unlock, persistent completion/high score/unlock after reload, W1-only ending and all eight scenes in Full Adventure. World 1.0 route tests use staged pickups near score targets. Puzzle boards are solved by normal tile presses and pressure tests. The W1-D03 SH01 and continuity regression suites are separate. Use `BROWSER=webkit` to repeat the direct puzzle/viewport suite in WebKit.

Deployment is an isolated playtest. Physical iPhone/iPad, native iOS, human puzzle difficulty and owner Fun Review remain outside automated evidence.

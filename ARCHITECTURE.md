# Architecture

BLOAT-OPS imports selected engine systems from QSOLKCB/QwakeTF commit `a1f7dbbd2dc34bb29b179042eb22cfe4bd411815`. QwakeTF itself is not modified. The import receipt is [docs/UPSTREAM_IMPORT.json](docs/UPSTREAM_IMPORT.json).

## Retained engine

`src/engine/` contains brush geometry, swept hull collision and spatial queries (`world.js`), Quake-style acceleration/air control/step-slide/jump movement (`pmove.js`), vector/matrix math, WebGL2 rendering, lightmap baking, MDL parsing, positional Web Audio, and A* navigation. The renderer supports the converted models' CCW winding, reuses dynamic-light arrays and avoids evaluating world-space dynamic lights against local-space brush vertices. Audio nodes disconnect after playback. Navigation sampling is 64 units for the wider factory aisles. `defs.js` retains only collision dimensions; unseeded random helpers were removed from math.

QwakeTF's CTF rules, nine-class system, original map, bot roles, weapon inventory, UI and HUD were inspected but are not copied into the new game layer. Their team/game-specific coupling and shared unseeded random calls would complicate the mission and deterministic authority boundary. The low-level movement, collision, renderer and navigation remain the reused systems.

## Game layer

- `src/game/level.js`: the original factory and a shared sector builder. `operations.js` describes the three additional layouts, portals, encounter rosters and mission points.
- `simulation.js`: authoritative tick state, player physics, damage, supplies, terminal outcomes and snapshots.
- `enemies.js`: two defined enemy roles, bounded navigation, attack wind-up, projectile firing, stun recovery and separation.
- `weapons.js`: seeded pistol/rifle spread, swept hitscan/projectile collision, splash visibility and ammunition.
- `ability.js`: charge/cost, 240-tick effect, 180-tick stun, 360-tick post-stun immunity and 900-tick cooldown.
- `objectives.js`: ordered mission state machine, two-second interactions, two to four finite waves, operation-specific completion conditions, boss escalation and extraction.

Every simulation tick is 1/60 second. The order is input normalization → tick increment/aim/weapon selection → player movement → ability activation → player weapon fire → enemies in stable ID order → projectiles in insertion order/damage → weapon pickup/supplies → objectives → gate state. Dead players end the update before objective progression. Timers use integer ticks. Render frames feed an accumulator; long stalls are clamped to 250 ms (15 ticks), causing deliberate slow motion instead of an unbounded catch-up loop. Pausing/blur resets the accumulator and input state.

Each simulation has independent collision visitation stamps and gate movers. Static geometry and navigation data can be reused. Render updates do not alter simulation state. Cosmetic particles use a separate seeded generator. The game layer does not call `Math.random`, `Date` or `performance`.

## Replay contract

A replay is an initial seed plus one command per simulation tick. `window.bloat.exportReplay()` returns the current run (bounded to 36,000 commands, ten minutes; a truncation flag makes longer exports explicit). The retained complete-mission fixture has no teleports, invulnerability, health overrides or objective shortcuts. Its development-only controller generates normal commands and is not included in the runtime.

Raw snapshots repeat exactly within each tested runtime. State digests use FNV-1a over a stable JSON snapshot, rounding non-integral values to **1e-6** world units/degrees before hashing. Integer IDs, counters, timers and objectives remain exact. This is a regression checksum, not a cryptographic provenance signature.

The raw Node/Chromium comparison exposed a final player-coordinate difference of approximately `5.68e-14`; the mission status, tick count and combat totals matched. Quantized checkpoint digests provide a useful equivalent-state check while the tests separately require exact raw repeatability within each runtime. Cross-platform bitwise floating-point determinism is **not** claimed. Assets and original inputs use SHA-256 for provenance.

## Presentation and assets

`main.js` connects input/UI, fixed-clock stepping, events, rendering and audio. `hud.js`, `effects.js`, `sound.js` and `assets.js` keep presentation separate. Each level is lightmapped on first selection and grouped by texture. The shell retains up to four scenes and shares loaded actor models across them. `industrial.js` generates local textures and decorative meshes. `radar.js` reads the live collision brushes, movers and pickups. World props reuse brush meshes. There are no runtime dependencies.

Quaternius glTF skins are sampled offline into 35 animation poses per character (idle, run, attack, hit reaction, death), converted to QwakeTF's compact MDL delivery format with per-model colour palettes. This avoids shipping a skeletal runtime/FBX loader. Source URLs, original file hashes, converted hashes, clip names and quantization precision are retained. Legacy OBJ conversions are preserved. Character weapons are baked into the sampled poses. Player models, the rifle pickup and the Armoury use original meshes in `src/arsenal.js`. Each model has one static vertex buffer and vertex array shared across missions. The shader derives motion from the simulation tick and charge without writing back to gameplay.

Limits: 32 live enemy objects (the Architect and its two phase-two adds included), 96 projectiles, 600 cosmetic particles, 128 events per tick, capped tracers, staggered per-enemy path recomputation and bounded replay/performance history. The mission spawns 27 enemies across seven encounters, then the Enterprise Solutions Architect and, at its half health, two adds (encounters 8 and 9).

## Packaging

The source is an ordinary static application with relative URLs. `tools/build.mjs` embeds modules/resources into one HTML file, constructing local Blob-module URLs. It does not transpile or use an external bundler. CI verifies both HTTP `/BLOAT-OPS/` play and the exact standalone output. Only tested main can enter the Pages deployment job after maintainer merge.

## Weapon input revision

The player begins with PATCH-9 and FORK-3. The Remover pickup grants slot 2. The wheel and controller skip that slot until collection. Primary fire distinguishes held input from bounded press counts (0–8 per tick), preserving down/up events between rendered frames. `updateWeapons` owns edge inference for headless inputs, semi/auto selection and firing order (mode, primary, alternate). Semi-auto presses have no cadence delay; rifle automatic fire is tick-capped. Alternate fire requires the equipped rifle and consumes a separate reserve; projectile position uses constant-gravity integration and swept collision, with impact/fuse detonation. Snapshot version 3 records ownership, mode, trigger latches, grenade cooldown and gravity. The version-2 input fixture deliberately replaces the obsolete cannon/hold-fire recording; it is regenerated through normal input commands, never state overrides.

FORK-3 uses command index 2 (key 3), independent of ammo index 2, which still counts grenades. A bolt occupies an existing projectile slot and forks once on contact. Secondary selection uses spawn order for distance ties and a point trace that includes closed gates. The ready tick appears in snapshots only after the first shot. Existing version-2 replay inputs, level identities and pinned digests are unchanged. New recordings that select slot 3 require the updated verifier.

## Engine update from QwakeTF (2026-11-07)

`world.js`, `nav.js` and `renderer.js` take the exact performance work from QwakeTF commit `3852d20` (QwakeTF pull request #4). That covers buffered collision candidate gathering, typed-array A* with a parallel-array heap, numeric navigation keys, once-per-frame dynamic-light upload per program, view-projection upload on change, exact model bounds with frustum culling, and retained dynamic GPU buffers. QwakeTF's `clipBrush` gameplay fix is deliberately not taken. [docs/UPSTREAM_IMPORT.json](docs/UPSTREAM_IMPORT.json) keeps the original `a1f7dbb` record and adds an update entry, and `tools/check.mjs` now fails if any imported engine file drifts from its latest recorded hash. `tools/parity-ab.mjs` compares raw per-tick snapshots between two source trees, and `tools/render-ab.cjs` compares Chromium framebuffers. Both are development tools.

## Controller input

`src/gamepad.js` maps a standard controller onto the same per-tick command the keyboard and mouse produce. Edges queue presses exactly like mouse clicks, so semi-auto fires once per press and recordings stay compatible. Sampling is per rendered frame; the simulation still consumes one command per tick. Neutral re-arming applies after connection, controller changes, start, resume, pause and focus loss. `clearInput()` also drops the cached pad sample, so a button held while resuming cannot act in that frame. Menus use spatial focus navigation; the first press lands on the screen's primary action.

`FixedClock` treats a frame within 0.5 ms of a whole number of ticks as exactly that many. Browsers round frame timestamps, which otherwise made one 60 Hz frame in three run zero ticks and the next two. This affects real-time pacing only. The time snapping adds or removes is carried as drift: frames snap only while the total stays under 0.5 ms, and the next unsnapped frame repays it, so a steady 59, 61, 75 or 144 Hz display still runs exactly 60 ticks per second.

## Checkpoints and replay files

`Simulation.fromSnapshot()` rebuilds a run from `snapshot()`. Every field gameplay reads is either serialized or a per-kind constant; the `pmove` fields not serialized are rewritten at the start of each move or are write-only. `encodeState`/`decodeState` preserve `-0` and non-finite numbers through JSON. `tests/checkpoint.test.mjs` restores at every 150th tick and every objective boundary of the retained mission. It requires the identical raw state on every later tick and the pinned final digest.

The shell saves a session checkpoint (state, digest and the inputs that led there) on objective stage changes, relay completions and wave starts. These checkpoints stay in memory. A restore must reproduce the stored digest or the mission restarts from the beginning. Replay files (`format: "bloat-ops-replay"`, input version 2) carry a `level` identity hash of collision geometry, gates, mission points and encounters. `src/game/replay.js` rejects other builds, truncated recordings, tick-count mismatches and any input with unknown fields, wrong types or out-of-range values before anything is played.

## The Enterprise Solutions Architect

`architect` is an enemy kind (1,500 health) that reuses the manager mesh at 1.18× with a tint. Volleys fan evenly across ±12° (3 bolts) or, once escalated, ±24° (5 bolts, 55-tick interval); each bolt still respects the projectile cap. `ENEMIES.architect.stun` (60 ticks) gives explicit stun resistance with the normal immunity window. Escalation is decided in `updateObjectives` at the end of a tick, exactly once, and spawns encounter 9 through the bounded `spawnEncounter`. Snapshot version 3 adds `phase2` for enemies that have it, so other enemies serialize exactly as before. The third gate opens at stage 7, after the Architect.


## Campaign state

Operation 001 retains its v3 snapshot shape and its existing replay level ID. Operations 002–007 include the operation index, audit-drive bit mask and upload tick counter in snapshots. Replay IDs incorporate the new layouts, rosters, mission locations, drive positions, wave counts and boss encounter index. Presentation data such as light colours stays outside gameplay identity. The optional replay operation field selects a candidate scene. The level digest and input validator still determine acceptance.

Suspend stores a bounded replay in `bloat-ops.suspend.1`. Continue re-simulates valid commands, rejects terminal runs and requires a matching digest. Only the reconstructed simulation supplies the session checkpoint. FNV digests check reproducibility, without claiming tamper resistance. Best times and three-bit medal masks live separately in `bloat-ops.career.1`. Replay playback does not award medals.

## After Hours presentation

The shell converts tap interaction and inverted sprint controls to normal version 2 commands before recording. The interaction latch belongs to one visible target and clears on cancellation or input reset. Impact bearings are transient event data. Chains, damage cues and music intensity do not enter snapshots or change rewards.

Each scene retains its fan meshes and textures. Full effects share a single RGB8 scene copy and two quarter-resolution RGBA8 filter targets across scenes. The copy format matches the opaque WebGL context. The postprocess runs before the independent 2D HUD. Reduced effects bypasses the pass. The audio system retains only the current operation’s two music buffers and stops and disconnects both sources on pause or exit.

# Zero Day Shift · 0.3.0 candidate

The chapter uses the existing vanilla WebGL2 engine. Each operation has five sectors, its own encounter deck and a distinct objective rule. The stages, pickups, clock, collision and input format remain shared. No external code, models, samples or textures were imported.

## Content and verification

The test player in `tests/driver.mjs` supplies commands at 60 Hz and has knowledge of the map and enemy positions. These are deterministic test workloads, not estimates of player completion times. A local Node run at seed `0xB10A7001` produced the following results.

| Operation | Level | Ticks | Removed | Victory digest |
| --- | --- | ---: | ---: | --- |
| Return to Sender | `d733ddd4` | 4012 | 32 | `b5f25a4e` |
| Cold Storage | `22a56385` | 5377 | 37 | `d453b9ff` |
| Sunset Clause | `b58c3a09` | 6483 | 49 | `2bc2d356` |

The chapter's cargo, pad and return rules enter the replay level hash. Only these three maps add shift state to snapshots. This includes the carried and collected parcel state, return pass, next warning tick and a pending floor marker. Pad time uses the existing upload counter. The original recordings and their format remain unchanged.

A separate local mask in `bloat-ops.memos.1` records correspondence. An all-drives medal from an earlier build proves the corresponding folder was completed. Discoveries do not affect simulation or replay digests.

## Browser work

The shell admits one operation selection at a time. A single module worker prepares an uncached scene's lightmap and 44.1 kHz score, transferring the atlas and both PCM buffers back to the tab. Each task carries an ID. The worker exits after 30 idle seconds. Failure or a 45-second timeout releases it and switches to local preparation. The tab owns inputs, WebGL, audio playback, navigation and simulation. Seven scene slots bound retained scene data. The fixed pool reuses 600 particles with in-place expiry and vertex uploads.

The standalone packer uses embedded data URLs for the module worker dependency graph because Chromium can reject module worker Blob URLs on a file origin. The page still uses its existing local Blob modules. `tools/browser-check.cjs` requires successful worker execution over HTTP and offline, then disables worker creation and compares the entire atlas and both audio buffers with the local path. The test also checks the menu, inbox, controls, scene switching and original replay. It does not measure native GPU performance.

## Reference studies

- [Gmakyr #3](https://github.com/QSOLKCB/Gmakyr/pull/3) informed the worker lifecycle, result IDs, transferable buffers and fallback. BLOAT-OPS serialises selections so there is no edit queue.
- [qengine dispatch](https://github.com/klaussilveira/qengine/blob/4bbbb604e5ce578541c8ed8c9f1f428d4fbf6c32/src/tools/common/threads.c) informed the split between scheduling and job execution.
- [Cubyz task types](https://github.com/PixelGuys/Cubyz/blob/a65fb6cb1ca82196c65c2d5497cc1f50c746a6a9/src/utils.zig#L756) informed the choice to separate lighting preparation from live simulation. Stepped ice formations use the game's existing brush geometry.
- [GDevelop object recycling](https://github.com/4ian/GDevelop/blob/18170452f518ef66e7fbc52c117bd5105139b79f/GDJS/Runtime/runtimeobject.ts#L451) informed the retained particle slots. Per-operation manifests pair conditions with events in the shared objective logic.
- [GameDev-Resources audio tools](https://github.com/Kavex/GameDev-Resources/blob/f7c89aae1128fe1ab5f5acaec4c1ab76ee87c7c3/README.md#audio-tools) suggested tracker patterns. The three new scores use original note sequences, two layers and the local synthesiser.

For a manual pass, deliver in either order, leave and revisit a half-charged pad, interrupt a boss warning, restore a vault checkpoint and inspect a memo after restarting the browser. Check frame pacing and mix levels on the target hardware.

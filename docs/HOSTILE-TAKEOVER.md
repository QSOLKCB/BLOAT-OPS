# Hostile Takeover verification

The runtime remains local WebGL2 and vanilla JavaScript. The standalone build embeds the modules and licensed assets. This candidate does not modify the original recorded inputs, upstream source hashes or asset manifest.

Run from the project root with Node 22 or later. Bun is an optional second test runtime. The browser check needs Playwright and Chromium as described in the repository workflow.

```sh
node tools/check.mjs
node --test tests/*.test.mjs
bun test tests/*.test.mjs
node tools/build.mjs
node tools/browser-check.cjs
node tools/benchmark.mjs
```

## Simulation checks

The original recording ends in victory at digest `bf71e949`. The new controller in `tests/driver.mjs` supplies movement, aim and action inputs at 60 Hz. It uses knowledge of enemy locations, so times below are simulation workloads and do not estimate a human playthrough.

| Operation | Replay level ID | Input ticks | Removed | Final digest |
| --- | --- | ---: | ---: | --- |
| Cloud Eviction | `9b4a7f14` | 3428 | 26 | `6782e8c2` |
| Release Train | `05100629` | 3994 | 35 | `4633e886` |
| Golden Parachute | `234d2ee4` | 6576 | 47 | `12331a97` |

The table records a local Node 24.24.0 run with seed `0xB10A7001`. Tests require victory, correct wave counts, bounded populations, replay equivalence and exact post-restore continuation. Additional tests cover lightmap allocation, paths, drive collection, the timed hold, ordered switches, interrupted repairs, invalid saves and medal accumulation.

## Browser and owner checks

The Chromium check runs at the HTTP project prefix and via the offline redirect. It exercises the original replay, culling comparison and controls, then switches through all three new operations. It checks that capture starts with zero shots and that a suspended run can be reopened and resumed after reload. Screenshots and the browser report are written under `test-results/`.

For a manual pass, inspect the new layouts with Tab or View. Leave and return to the blue ring, try an out-of-sequence switch, backtrack for missing drives, suspend mid-encounter and try a replay from another operation. Verify legibility at both render scale extremes. Physical controllers, human balance, native GPU frame rates and non-Chromium browsers need separate testing.

### After Hours RC2

The browser suite reads a pixel and checks WebGL errors with bloom enabled at 65% and 100% render scale before exercising the reduced-effects path. It verifies that sprint and tap preferences survive reload, that both score layers start and that pausing stops them. The 90-frame workload runs with reduced effects enabled. Its CPU timings do not measure full-effects GPU throughput.

For a manual pass, try the angled portals in Release Train, then return through one. Tap a switch, walk away and retry. Pause mid-wave and restore the checkpoint. In Cloud Eviction, step in and out of the ring and break sight of the core while watching the upload. Check music balance during escalation, the low-health supply hint and the visibility of the new warning arcs on your display.

# QSOL-IMC: BLOAT-OPS

[![Game checks](https://github.com/QSOLKCB/BLOAT-OPS/actions/workflows/check.yml/badge.svg)](https://github.com/QSOLKCB/BLOAT-OPS/actions/workflows/check.yml)
![Code licence: Apache-2.0](https://img.shields.io/badge/code-Apache--2.0-a47839)
![Runtime dependencies: zero](https://img.shields.io/badge/runtime_dependencies-0-676d65)

**Eliminate corporate inefficiency with extreme prejudice.**

An original single-player browser FPS about one independent researcher and an industry that needs 32 GB to open a text file. Built with vanilla JavaScript, WebGL2 and adapted [QwakeTF](https://github.com/QSOLKCB/QwakeTF) engine systems. No accounts, telemetry, CDN or backend.

## Armoury

Select **3D Armoury** on the mission brief to rotate three original WebGL models. Drag across the preview or use **Rotate**. The orange PATCH-9 and violet FORK-3 crossbow are available in every starting loadout. Collect the teal Dependency Remover in the field.

Press **3** for the FORK-3. A bolt can link two visible enemies. Its tether and reticle show the 0.9-second recharge, which continues when you switch away. The crossbow has its own energy supply.

## Hostile Takeover

Choose any operation from the mission brief. Each spans five sectors and ends in a two-phase boss encounter. **Next operation** takes you to the next briefing after extraction.

| Operation | Assignment | Boss |
| --- | --- | --- |
| 001 · The Dependency Factory | Recover SHITPOSTER firmware, cut both relays and survive three restructuring waves | Enterprise Solutions Architect |
| 002 · Cloud Eviction | Accumulate six seconds in sight of the terminal inside the reservoir ring and survive two waves | Cloud Custodian |
| 003 · Release Train | Cross the freight yard, trip three switches in order and clear three waves | Release Conductor |
| 004 · Golden Parachute | Find at least two audit drives to disable the boardroom core, then survive four waves | Chief Bloat Officer |
| 005 · Return to Sender | Carry two parcels across Dispatch, one per relay | Postmaster General |
| 006 · Cold Storage | Power three floor pads while defending the archive | The Archivist |
| 007 · Sunset Clause | Recover the vault pass and return through a new patrol to the street | The Liquidator |

### Chapter II · Zero Day Shift

All seven missions are playable from the briefing. Choose 005 for the new chapter. Moving sorting lines, ice formations and market displays distinguish the three new sites. Each boss can mark your position for an overhead strike. Leave the red circle or interrupt the boss before impact.

**Audit Inbox** holds 18 pieces of corporate correspondence. Walk over the cyan drives in operations 002–007 and open the inbox from the briefing or pause screen. Missing entries identify their sector. An existing all-drives medal restores that folder. The collection survives a failed run when local storage is available.

A reusable browser worker prepares lighting and two music layers for each uncached operation. The standalone build includes the worker and its dependencies. Browsers without workers use the same local functions. See [campaign checks and design references](docs/ZERO-DAY-SHIFT.md).

### After Hours

The briefing now previews each boss on the actual mission floor. Counter-rotating turbines flank the access doors. Contact shadows, rim lighting and luminous pickup markers help separate actors and supplies from the scenery. Bloom is optional.

The compass leads through offset doorways in both directions. Watch for incoming attack bars, directional damage arcs and the active stun timer. Chain removals within three seconds for a streak indicator. Open the sector plan to check medal progress. Each operation has its own locally synthesised electronic loop that builds during encounters.

Controls & Settings adds **Always sprint**, **Tap to interact** and independent music and bloom switches. Each relay and wave now gets a session checkpoint.

**Chase 21 medals.** Each operation tracks a clear, a special objective and an extraction with less than 75 damage taken. The first special objective is five stuns. Each later one requires finding all three audit drives in a single run. Medals accumulate across victories. Best clear times stay in this browser.

**Hold Tab or controller View** for the tactical map. Look for cyan audit drives, green supplies, red gate bars and the gold objective ring. A mint-coloured Compliance Auditor can repair a nearby ally. Watch for its green tether. SHITPOSTER MODE interrupts active enemies, including the auditors.

**Suspend & Return** on the pause screen saves one run locally. Reopen the game in the same browser and choose **Continue suspended run**. Saving needs browser storage and a complete input recording of up to ten minutes. Long runs still allow session checkpoints. Offline files and hosted pages use separate storage.

## Play

```sh
node tools/serve.mjs
# Open http://127.0.0.1:8080/
```

Desktop browser with WebGL2, with keyboard and mouse or a standard controller. **WASD** move; **mouse** aim; **Space** jump; **Shift** sprint; **LMB** fire; **RMB** rifle grenade; **B** rifle fire mode; **1/2/3** select or **wheel** cycle; **Q** precision aim; **F** SHITPOSTER; hold **E** interact; **Esc** pause. Settings include render scale, high-contrast reticle, inverted mouse or controller look, sensitivity, FOV, audio, ability key and reduced effects.

**Controller:** left stick move (click to sprint), right stick aim, **RT** fire, **LT** precision aim, **RB** 40mm, **LB** SHITPOSTER, **A** jump, hold **X** interact, **Y** weapon, **B** rifle mode, **Start** pause. The D-pad or stick also drives every menu (A select, B back). Unplugging a controller pauses.

**Checkpoints and replays:** restart the latest objective, relay or wave checkpoint from the pause or defeat screen. **Export replay** saves the run as a file, and **Verify or watch a replay** on the mission brief checks a file against this build (rejecting incomplete or foreign recordings) and plays it back.

For one-file offline play, run `node tools/build.mjs` and open `dist/BLOAT-OPS-standalone.html`. Source `index.html` redirects to that built file when opened from disk.

The GitHub Pages target is <https://qsolkcb.github.io/BLOAT-OPS/>. Only tested changes on **main** deploy.

[Campaign checks](docs/HOSTILE-TAKEOVER.md) · [Getting started](GETTING_STARTED.md) · [Player instructions](INSTRUCTIONS.md) · [Architecture](ARCHITECTURE.md) · [Asset licences](ASSET_LICENSES.md) · [Verification](docs/VERIFICATION.md) · [Proposed release notes](RELEASE_NOTES.md) · [Roadmap](ROADMAP.md)

**Correctness outranks speed. Bloatware is the enemy.**

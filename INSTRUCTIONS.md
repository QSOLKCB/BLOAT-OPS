# Field instructions

BLOAT is the fictional Bureau of Legacy Architecture and Operational Transformation. Its factory manufactures computational waste. Your assignment is to shut it down and leave alive.

| Input | Action |
|---|---|
| WASD / mouse | Move / aim |
| Space / Shift | Jump / sprint |
| Left mouse button | Click once per semi-auto shot; hold for rifle AUTO fire |
| Right mouse button | Rifle equipped: launch one arcing 40mm grenade per press |
| B | Toggle the rifle between AUTO and SEMI |
| 1 / 2 / 3 / wheel | Select PATCH-9 / acquired Remover / FORK-3 crossbow, or cycle |
| Q, held | Precision aim: narrower field of view, lower movement speed, tighter rifle spread |
| F | SHITPOSTER MODE; rebind to G, V or T in settings |
| E, held | Operate a nearby relay or the core for two continuous seconds |
| Escape | Pause; simulation stops completely |
| P | Toggle performance counters |
| Tab, held | Tactical map |

| Controller (standard layout) | Action |
|---|---|
| Left stick / click | Move / hold to sprint |
| Right stick | Aim (sensitivity and invert in settings) |
| RT / LT | Fire (one shot per press for semi-auto) / precision aim |
| RB / LB | Rifle 40mm grenade / SHITPOSTER MODE |
| A / X, held / Y / B | Jump / interact / switch weapon / rifle mode |
| Start | Pause and resume |
| View / Back, held | Tactical map |

In menus the D-pad or stick moves between buttons, A selects, left/right changes a setting and B goes back or resumes. After a controller connects, and whenever play starts, resumes or pauses, release every button and stick once before it responds, so a button held through a menu never fires or jumps. Unplugging a controller pauses the game.

## Choosing an operation

All seven operations are available immediately. In 002–007 the rifle is in the entry bay. Enter the amber firmware beacon after clearing the next room. Compliance Auditors periodically repair a nearby ally in sight. A stun interrupts repair. Audit drives restore up to 35 health and, after firmware unlock, 50 charge. Collect all three in one winning run for the special medal. In 001 earn it by stunning five enemies instead. Every operation also awards a clear medal and a medal for winning with under 75 cumulative damage. Healing does not reduce damage already taken.

- **Cloud Eviction** requires six accumulated seconds within the marked ring with the control desk in sight. You can leave and return. The two defence waves and the hold must both finish.
- **Release Train** requires the three switches in the order marked. Each takes two continuous seconds.
- **Golden Parachute** requires two audit drives before core shutdown. Backtrack through open doors if necessary. Four waves follow.

- **Return to Sender** has two green parcels. Walk over either one, deliver it to any unused relay and repeat with the remaining parcel. The overhead belt is decorative.
- **Cold Storage** needs three seconds on each active pad in order and all three waves cleared. Progress holds when you leave a pad. Each completion restores up to 25 health.
- **Sunset Clause** sends you to the vault after the boss. The pass brings a fresh patrol into Escrow. Get back to the street entrance to win. You may slip past the patrol.

In operations 005–007, the boss marks your position on the floor. Move clear of the red circle before the countdown reaches zero. Stunning the boss cancels a pending strike. Each parcel pickup, completed pad and vault pass replaces the current checkpoint.

Open **Audit Inbox** from the mission brief or pause menu to read recovered memos. Use Previous and Next to change folders. Missing entries identify the sector containing the drive. Collection is cumulative across attempts. Replay playback grants no unlocks.

Hold **Tab** or **View** to inspect the layout while the simulation continues. The map marks supplies in green, drives in cyan and hostiles and closed gates in red. Follow the gold circle to the current objective.

## Operation 001 and shared controls

You start with the **PATCH-9**, a semi-auto pistol (30 damage). Each left-button press fires once, with no artificial semi-auto cooldown. Holding the button does not repeat. Quick down/up clicks between frames are retained and consumed by the 60 Hz simulation, with a safety bound of eight presses per tick.

**FORK-3 crossbow** is available from the start of every operation. Select **3** or cycle with **Y** or the wheel. Each press sends a violet bolt for 96 damage. A direct hit can arc once to a nearby visible enemy for another 38 damage. Closed gates and walls block both. The crossbow recharges in 54 ticks (0.9 seconds), even while another slot is selected. The ring around the reticle and the violet HUD meter show progress. Wait for **READY** before pressing again.

Inspect all three models from **3D Armoury** on the mission brief. Drag the background or choose **Rotate**. Use **Esc**, the **Back** button or controller **B** to return.

Clear intake security, then walk over the **Dependency Remover** rifle in the intake room before collecting the firmware. It arrives with 180 rifle rounds and eight grenades and is automatically equipped unless you have the crossbow selected. Its fictional select-fire mechanism defaults to **AUTO**: hold LMB for one 24-damage round every seven ticks. Press **B** for **SEMI**, where each click fires one round. The HUD shows the selected mode. The rifle cannot be selected or fired before pickup.

With the rifle equipped, **RMB** launches its integral **40mm grenade** along a gravity-curved arc. Aim higher for distant targets. It detonates on impact or after a three-second fuse, with up to 115 splash damage. Each press requests one launch; holding RMB does not repeat. The launcher has a 52-tick cooldown and a separate grenade reserve, displayed on the HUD. It is unavailable while holding the pistol. Grenade speed/gravity are tuned in game units, not a real-world ballistics simulation.

Solid geometry blocks shots and blast visibility. Explosions can hurt you at reduced strength. There is no reload input; rounds are drawn directly from reserves. Weapon and mode changes, click counts, grenade gravity and pickup ownership are included in deterministic replay state. Pause/restart clears pending browser clicks; restart restores the pistol-only loadout.

**Telemetry Harvesters** are fast, lightly protected projectile attackers. **Middleware Managers** move more slowly, have more health and fire heavier projectiles over a longer range. Their attack pose telegraphs a shot; keep moving and use cover. Red bolts are hostile. Supplies restore health and available ammunition reserves once; kills return pistol rounds before the rifle pickup, then rifle rounds.

Clear intake security and follow the amber objective marker to recover the firmware. This unlocks SHITPOSTER MODE and fills its meter. At 100 charge, activate it to suspend visible enemies within 470 world units (about 12 displayed metres). It interrupts pending attacks, stuns for three seconds, shows an electronic reaction and floating insults, and produces a four-second disruption effect. It costs the full meter and has a 15-second cooldown. Stunned targets have six seconds of immunity after recovery. Damage, kills and relay objectives refill charge. A nearby wall can protect enemies from the pulse. Holding the key cannot repeatedly trigger it.

Survive the ambush, then clear the middleware hall and hold E at both relay consoles. Clear core security and hold E at the BLOAT Core console. Defeat three reinforcement waves, the Architect and its escort to open the extraction gate. Enter the amber extraction beacon to win. The HUD arrow and small floor plan track progress. Closed security gates block players, projectiles and disruption visibility.

Health reaching zero ends the run. **Restart mission** starts again in the current operation’s entry bay with the same seed. Use the pause menu to restart a checkpoint or suspend the run. Settings persist locally where browser storage is available.

The compass points towards the next doorway between sectors. The map still marks your final target. Incoming attack bars fill before enemies act. Orange arcs point towards incoming hits as you turn. A red cross confirms a removal. Another removal within three seconds extends the chain. Low integrity highlights visible recovery supplies. Hold **Tab** or **View** for medal progress.

In **Controls & Settings**, turn on **Always sprint** to move at sprint speed by default and hold the usual sprint control to walk. **Tap to interact** lets one press of **E** or **X** begin a two-second action. Press again to cancel. Leaving range, losing sight or pausing releases the input. Hold remains the default.

Switch off bloom to skip the extra graphics passes. Reduced effects also skips bloom, freezes the briefing scene and stops the turbines. The music switch controls two layers of locally generated audio. The percussion rises in combat and falls back on quiet floors.

Settings can lower audio volume to zero, reduce disruption/flashing effects, and turn off camera recoil and movement bob. Recoil animation remains visible on the weapon. Set the render scale between 60% and 100% independently of the HUD. High contrast mode brightens the reticle. Clicking to recapture the pointer consumes that click.

## The Enterprise Solutions Architect

After the third restructuring wave, the **Enterprise Solutions Architect** joins the call in the Dependency Chamber. It has 1,500 health and fires fanned three-bolt volleys; strafe across them. SHITPOSTER MODE still works but only stuns it for one second. At half health it escalates: five-bolt volleys come faster and two Telemetry Harvesters join. The extraction gate stays closed until the Architect and its reinforcements are down.

## Checkpoints and replays

The game replaces your session checkpoint at each objective change, isolated relay and wave start. **Restart from checkpoint** on the pause or defeat screen returns you to that moment with the same health, ammunition and enemies; **Restart mission** starts over. Checkpoints are not kept after you close the page.

**Suspend & Return** saves one active run, replacing the previous slot. On reopening the same file or site in the same browser, select **Continue suspended run**. The game reconstructs the run from its inputs and checks the result before resuming. The resumed position becomes your new in-session checkpoint. Winning a resumed run removes that save. Clearing browser data also removes medals, times, settings and saved runs. Local-file storage behaviour depends on the browser.

The input recorder holds 36,000 ticks (ten minutes). After that, you can keep playing and restart session checkpoints, but cannot suspend the current position or produce a complete replay. A full or blocked storage area leaves the game paused.

**Export replay** downloads the current run's inputs. **Verify or watch a replay** on the mission brief loads such a file: it is checked for this exact mission build and for completeness, replayed headlessly to confirm the recorded result, and can then be watched (Esc, Start or B stops playback). Files from other builds, truncated recordings and malformed inputs are rejected with the reason and never played.

# R00T Override

A solo DrossFront deckbuilder inside Meridian’s Neural Mesh. Breach six security layers to free Tower Nine from debt, restore pirate radio, rescue a marked squad or stop an implant shutdown. Your class determines the job. Destroying Root and opening the Exit Gate lead to different endings.

## Play

Open **index.html** in a modern desktop or mobile browser. Keep it alongside **game.js**, **styles.css**, and the **art** directory. This checkout includes the compiled game and its artwork. The game runs offline and saves runs and unlocks in this browser. The hosted game and a local file have separate browser saves.

Choose a runner and fit the offered equipment. John Runner briefs you on your class mission as you choose your first partition. Each cycle, draw five and queue up to three execution slots. Click a hand card to append it, or drag it to a queue strip or its receiving socket. Drop on a filled slot to insert before it. On touch, start from the card art or title. If the card needs a target, the panel reserves its position until you select a target or cancel. Overload opens a fourth slot at a Strain cost. Select the forecast to inspect individual instructions in execution order. It shows linked Commands, resource changes, offline targets and unused slots. Clear the gate or disable every Daemon to resolve a layer.

The map has nine stops. Six are combat layers. The relay after Ingress offers free support, the merchant after Memory sells one module, and the workshop before Root offers paid services. Each shows three seeded offers. Take one or pass. Offers lock when you arrive and survive a reload. The merchant replaces the hardware shop in the following library.

Each of the first five battles earns a routine library. Choose among one class signature and two shared cards. Install your pick or trade in a starter to keep your program lean. If an event has put you ahead of the acquisition target, you can skip and preload an eligible card into the next hand. Before layers 3, 5 and 6, the patch compiler also offers a free upgrade with a before-and-after comparison for up to three eligible cards. It sells one extra patch for 6 e-cash. The library keeps track of the copies actually in your program and offers catch-up picks if you cut one. Entering Root requires at least five acquired copies and three upgraded copies. A card can count toward both totals. Hardware is available throughout.

A partition scan shows how much Strain and Trace its opening cycle would cause with an empty queue and your current rig. Drivers run immediately and carry their remaining Runtime or Charges across layers. Confirmed pings, partial Trace and Strain persist throughout the run.

Select a port on the system map to inspect its Daemons, defenses and rewards. Connect to one available port in each layer. The Snapshot Vault in Replication and the Escrow Kernel in Consensus each offer an optional harder fight in place of a regular partition. Clear a vault to recover one of the two programs shown on its map entry, or leave both. Your regular draft and compiler still follow.

Starting in Replication, a Watchdog checks how many locks you opened and how much Integrity damage you dealt that cycle. Either threshold suppresses its pulse. Remaining Buffer or Mask can absorb the pulse, depending on the partition. Your forecast includes its chance to fire. At Root, breaking Black Pylon’s Refresh Shell or fully blocking the relay Uplink’s report also silences that profile’s Watchdog.

The patch panel plugs each queued program into the execution block. Amber identifies a **Command**, cyan an **Operator**, and orchid a **Driver**. Type labels, rule keywords, numbered strips and cables use the same colors. The number is the execution position. The cost appears at the bottom of the card. A two-slot card occupies a double-height strip with one execution number, a thicker cable and larger plugs. Overload can connect four one-slot programs simultaneously.

To move a program, drag its strip up or down, or drag the numbered header in your hand onto another queued card or strip. Use any arrow key on a focused grip to move a program one place. Escape cancels a drag. Targets stay with their programs, and the forecast recalculates after you drop. A pulse follows each cable as its program executes. Hover, focus, or tap a bold rule term for its explanation. Select the playback speed beside the forecast or skip an animation in progress. Use the speaker in the toolbar to mute or unmute.

Hover or focus a queued card or strip to light its cable, linked programs and possible targets. Hover a Daemon or the gate to see which programs affect it. Stripes mark guaranteed changes, while dots mark changes that depend on a roll. Open **Forecast** for the breakdown by slot. On touchscreens, tap the artwork to queue a card and tap a keyword for its explanation.

After layer two, each new run offers one of two illustrated events for your class. Your choice has an immediate effect and introduces a contact. After the miniboss, John Runner reports what happened. The contact offers one of the three Workshop options for ₠3. It applies once, at the start of Root. Declining the event keeps the regular Workshop pool. The other event remains a random encounter from the shared pool.

Each layer clear shows the outcome and contract pay. Continue when you’re ready for the named service, or pick an archive patch when offered. Open **Help** in the footer for timing, statuses, and controls. **Unlocks → Endings** replays discovered victories and deaths, including those from runs that have aged out of History. Winning unlocks the next security rank for that runner. Browser saves contain no account information and the game makes no analytics requests.

## Runner choices

A runner loses at the Strain limit or on the third confirmed ping. Trace per ping is the number of unmasked reports’ Trace points required to fill a bar. Overflow carries over. The limits belong to the runner. Passive effects come from equipped gear.

| Runner | Strain limit | Trace per ping | Starting hardware | A possible deck direction |
| --- | ---: | ---: | --- | --- |
| Corpo | 17 | 8 | Diplomatic Seal + 1 module of choice | Spend Mask on Settlement or save it for a report. Replay Proxy Revolver to advance its drum, or use Knight Fork’s Fault to prime the piercing shot immediately. |
| Underground | 15 | 9 | 3 modules of choice | Start with Bad Sector. Queue it after an execution roll for another chance at 3 Buffer, or Replay it to collect the bonus again. Loaded Cache rerolls the first minimum each cycle and hits a random Daemon for the new roll. |
| Spec Ops | 21 | 6 | Breach Rig | Each cycle the first direct hit grants 1 Buffer, the second opens 1 lock and the third grants 1 Mask. |
| Biohacker | 19 | 7 | Somatic Link + 1 module of choice | Gain 1 Mask the first time you apply Corruption each cycle. Recover 1 Strain on layer clear. Harvest removes up to 2 Corruption (3 patched), healing 1 Strain and opening 1 lock per stack. |

The roster contains 86 cards and 16 Daemon types. Each class has 12 exclusive field cards and 3 exclusive rares. Shared cards comprise 5 basics, 18 field cards and 3 rares. The 12-card starter contains 3 distinct shared cards and 6 distinct class cards. One shared card and two class cards appear twice. Rares never start in the deck. A diamond marks rare programs. The layers are Ingress, Identity, Memory, Replication, Consensus and Root. A run selects six of 17 partitions and draws two additional interrupts from 13 events without replacement. Partition and event IDs are retained for save compatibility. Every class has a ten-card starting program, dedicated signature offers, and access to shared strategies. Selecting a library card shows its available pairings. Keeping it in the deck carries one eligible pairing to the next library, alongside two other offers. Once per run, a library can exchange its class signature for a named alternate for 3 e-cash. Both shared offers and your normal deck edit remain available.

## Publish on GitHub Pages

1. Put the **contents of this directory** at the root of your GitHub repository on the `main` branch. Include the hidden `.github` directory and the lockfile.
2. In the repository, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Run **Publish R00T Override** from the **Actions** tab, or push a change to `main`. The workflow installs the pinned build tools, runs the rule checks, and deploys the contents of `dist`.
4. Open the published URL shown by the workflow. Project Pages normally serves it at `https://<owner>.github.io/<repository>/`. The game uses relative asset paths.

## Develop

Use Node.js 24 and npm. From this directory:

```sh
npm ci
npm run dev
```

Open the local address Vite prints. To build the offline and hosted versions:

```sh
npm test
npm run build
npm run preview
```

The build refreshes the playable `game.js` in the project root and produces a deployable `dist/`. The server and Node.js are development tools. Players only need a browser.

The optional browser regression tests are `node tools/patch-bay.browser.mjs`, `node tools/mesh.browser.mjs` and `node tools/screen-flow.browser.mjs`. They use Playwright and Chromium to test the compiled game in an isolated profile. Set `PLAYWRIGHT_MODULE` to the path of an existing Playwright module and `BROWSER_PATH` to a Chromium-based browser if needed. The patch panel test checks both cable endpoints against their sockets at eight widths, reorders duplicate and mixed programs, tests touch and keyboard control, and compares the animated four-card result with the forecast. The Mesh test checks layer backgrounds, saved interrupts, reduced motion and playback of all sound variants.

## Tune the game

### Compare lock drafts

The automated lock pilot favors the first usable copy of each combo piece. Underground keeps Repeat and Sideband alongside Unseal, Afterimage and Overprint. Corpo values Cutout and Repeat alongside its chess and escrow cards. Spec Ops keeps Twin Pulse and Repeat and still values additional lock effects. Biohacker retains its previous scoring for repeatable lock and healing cards. These preferences affect offers, replacements and patches. Combat and other draft policies are unchanged.

Run `node tools/playtest.mjs --runner all --seed 91357 --seeds 48 --rank 0 --policy deliberate --pool fresh --tactic balanced --build breach --json`. Add `--legacy-draft` for the previous lock pilot. Repeat with 24 seeds starting at 48629 and 48 starting at 221701. Use `--fixed-route --paired-decisions` on both pilots to match routes and decision randomness. For a separate sample use 362711, 505279 and 708269 with the same batch sizes. The step is 1699. The build name specifies draft priorities. The balanced combat pilot can win through either exit.

### Game files

| File | What it controls |
| --- | --- |
| `src/content.ts` | Runner decks and limits, card text and values, exclusivity, Daemon descriptions |
| `src/engine.ts` | Card effects, turn order, enemy actions, Trace, Strain, rewards, shops, and deck edits |
| `src/jobs.ts` | Class events, John Runner reports and Workshop contacts |
| `src/missions.ts` | Security layers, partitions, Daemon lineups, rewards and service interrupts |
| `src/gear.ts` | Starting kits, hardware, registry milestones, skins, and security levels |
| `src/progression.ts` | Profile unlocks, recent runs, and individual runner ranks |
| `src/ui.ts` and `styles.css` | Card targeting, forecasts, combat board, dossiers, and responsive presentation |

The forecast tries each possible execution roll on a copy of the board. It shows the range of effects and the chance of a clear or loss when either depends on a roll. The resolver reveals the actual value at playback and writes it to the combat log. Sideband and Signal Wash show their roll in hand and keep it on Replay.

The repeatable playtest compares a quick decision policy with a more deliberate one. Both use visible one-cycle outcomes. A fixed route lets you compare the same encounters across strategies. For example:

```sh
node tools/playtest.mjs --seed 32647 --seeds 80 --rank 0 --pool fresh --policy both --build mixed --fixed-route
```

Use `--rank 1` or `--rank 2` for higher security and `--pool all` for unlocked hardware. `--build signature`, `--build patch`, and `--shop closed` isolate particular deckbuilding or economy choices. Simulation measures decisions and cycles. The end-of-run screen records active browser time for human pacing tests.

### Nine-stop route and card tuning

Use `node tools/playtest.mjs --seed 91357 --seeds 72 --rank 0 --pool fresh --policy deliberate --fixed-route --paired-decisions --stops live --build scouted --json` and repeat with `--build random`. The control at `dbb73db` used the original six battles. The middle column uses the randomized map with the earlier cards. The final column includes ten card changes. Each cell shows random and scouted wins out of 72 for each pilot.

| Runner | Original | New map | Map and cards |
| --- | ---: | ---: | ---: |
| Corpo | 25 / 44 | 20 / 41 | 23 / 42 |
| Underground | 31 / 46 | 30 / 38 | 30 / 39 |
| Spec Ops | 46 / 62 | 37 / 65 | 40 / 64 |
| Biohacker | 34 / 52 | 46 / 59 | 41 / 59 |
| All runners, 288 per pilot | 136 / 204 | 133 / 203 | 134 / 204 |

The 144 fixed-route Underground gamble seeds starting at 6181 with full die probabilities yielded 97 wins before, 88 on the randomized route and 87 after tuning. The ordinary-route Spec Ops damage pilot won 45/48, 20/24 and 39/48 on seed sets 91357, 48629 and 221701. Its previous totals were 44, 18 and 42. The damage strategy remains strong.

### Earlier card and route experiments

Surge Limiter starts with **2 Charges**, or **3 when patched**. From the next cycle on, each Charge reduces an Overload from 2 Strain to 1. Surge Coil takes priority. If a Coil or another Limiter already reduced the cost, the unused copy keeps its Charges.

Dead Air starts with **1 Charge**, or **2 when patched**. It removes 1 Trace per report fully blocked with Mask and spends one Charge at cycle end if it removed any Trace. Multiple reports can share one Charge. Partial blocks and reports blocked at zero Trace cost nothing.

Loaded Cache starts with **1 Charge**, or **2 when patched**. It rerolls the first low execution roll each cycle and hits a random Daemon for the new value before the Command resolves. Only the copy that rerolled spends a Charge at cycle end, even if the new roll is also low. Unused Charges carry across layers. Runtime bonuses, costs and drains also affect Charges. The forecast weighs every possible target equally. Bad Sector checks for any low roll so far this cycle, including its own original die. It gains 3 Buffer and deals 2 damage to each other Daemon if the check succeeds. Replay checks again. The bonus resets each cycle.

On 144 fixed routes starting at 6181 with `--runner underground --build gamble --policy deliberate --paired-decisions --fixed-route --exact-rolls`, the original charge system at `4dc7f9b` won 86 runs. Rerolls and Buffer alone won 82. The revised combo won 97. The faster midpoint pilot on 120 ordinary routes starting at 91357 went from 76 to 68 wins. Gamble results depend on how the pilot accounts for low rolls.

For the opening-hand experiment run `node tools/playtest.mjs --runner all --seed 91357 --seeds 48 --policy deliberate --build random --fixed-route --paired-decisions --audit-cards --json`. Repeat at 221701 and with `--patched-audit` for upgraded copies. On layers four and six each eligible card replaces the same hand slot in a copy of the encounter. The control keeps the original card, including its upgrade. These results measure the immediate fight. Economy, deck synergy, and remaining Driver runtime can matter much more over a whole run.

For the map experiment use `--seeds 72 --seed 91357 --policy deliberate --fixed-route --paired-decisions` with `--build random` or `--build scouted`. The simulator places three service stops after fights one, three and five. Each cell covers 72 runs per class across all four classes.

| Simulator option | Random wins | Scouted wins |
| --- | ---: | ---: |
| `--stops standard` · original six fights and five interrupts | 136/288 | 204/288 |
| `--stops extra` · add recovery, merchant and clinic | 160/288 | 238/288 |
| `--stops replace` · substitute those stops for three interrupts | 168/288 | 245/288 |
| `--stops limited` · substitute scouting, merchant and workshop | 130/288 | 201/288 |

Recovery offers 3 healing or scrubs 2 partial Trace. The merchant offers three pieces of hardware at regular prices. The clinic heals 4 for ₠4 or reboots a spent Driver for ₠2. The limited route offers a draw or Trace scrub, moves the next hardware purchase into the merchant, and ends with a ₠3 patch or ₠2 reboot. Every variant retains six fights, five acquisitions and three upgrades by Root. The playable map now uses the randomized live route described above. These four experiments reflect the earlier card values.

### Phase Lock and multi-hit programs

Each active Phase Lock adds one damage to the first direct hit from each queued card. Twin Pulse and Fork Signal each get one boost per copy. A separately queued Replay earns its own boost. A hit absorbed by Plating or Buffer uses the boost.

The Perimeter pilot used deliberate combat, balanced targeting, fresh equipment and ordinary routes. The baseline was `81c892d`. The control disabled Phase Lock's damage while keeping the card in the pool. All other rules, including Breach Rig, were identical.

| Draft | 91357 (48 runs) | 48629 (24 runs) | 221701 (48 runs) |
| --- | ---: | ---: | ---: |
| Damage, old → new | 45 → 44 | 19 → 18 | 44 → 42 |
| Damage, bonus disabled | 39 | 22 | 42 |
| Locks, old → new | 39 → 38 | 17 → 19 | 38 → 38 |
| Random, old → new | 26 → 27 | 13 → 13 | 28 → 28 |

The damage pilot opened the Root gate in 73 of its 104 revised wins. It disabled all Daemons in 31. The pilot replans as combat changes, so individual seeds can improve when an effect is weakened. A cap of one boost per cycle produced 103 damage wins and 72 random wins. The per-card cap preserved separate attacks and held random wins to 68.

### Spec Ops lock payoffs

On the second Perimeter sample at `b3bd588`, random and lock drafts shared ten wins. Random alone won three seeds and locks alone won two. The lock pilot ended 23 of its 24 runs without Phase Lock, the Driver that adds damage to each direct hit. Random decks kept it in 19 runs. Ten of the lock deck's twelve losses came from Strain. It cleared the Shell Root in three of nine visits. On five of the six Shell losses, the Black Pylon still held two locks at defeat.

Dense Packet gains 3 damage against Plating. Patched Reclaim hits for 4. Pulse Guard gives 6 Buffer (7 patched) if an earlier Command targeted the gate and opened a lock this cycle. Ghost Field now hits a Daemon holding locks for 2 once the half-gate relay has tripped. Patched Twin Pulse hits for 1 then 3. Both use the ordinary queue forecast. The comparisons use identical starting seeds, the same Breach Rig and the same draft and combat policies across versions.

| Draft | First 48, before → after | Second 24, before → after | Fresh 48, before → after |
| --- | ---: | ---: | ---: |
| Random | 23 → 26 | 13 → 13 | 24 → 28 |
| Lock-focused | 31 → 39 | 12 → 17 | 33 → 38 |
| Damage-focused | 42 → 45 | 19 → 19 | 43 → 44 |

Across the first two sets the revised lock deck opened the Root gate in 54 of its 56 wins. On the second set it kept all twelve previous wins, converted five Root losses, and cleared Shell in six of ten visits. With only Pulse Guard revised, the lock pilot won 32/48 and 15/24. With only Ghost Field revised, it won 37/48 and 14/24.

To reproduce, use the playtest command below with `--run-details`, builds `random`, `breach`, and `pressure`, and seed/count pairs 91357/48, 48629/24, and 221701/48. Each series steps by 1699. The fresh set was reserved until both card rules were selected. The pilot chooses its usual routes, so decisions can diverge after a changed outcome. These are automated playthroughs.

### Spec Ops Breach Rig comparison

The original Breach Rig opened two locks and granted one Mask on the first direct hit every cycle. In 48 Perimeter runs with random drafts it opened 1,569 locks and granted 835 Mask across 885 combat cycles. Moving only the Mask to the second hit still produced 35 wins. The three-hit rig grants 1 Buffer, opens 1 lock, then grants 1 Mask. Multi-hit commands and Replays count.

| Draft decisions | Original rig | Rig disabled | Revised rig |
| --- | ---: | ---: | ---: |
| Random | 35/48 | 0/48 | 23/48 |
| Lock-focused | 34/48 | 1/48 | 31/48 |
| Damage-focused | 46/48 | 6/48 | 42/48 |
| Pairings and scouted Root defense | 45/48 | 4/48 | 37/48 |

These runs used the original 48 Spec Ops seeds starting at 91357, fresh equipment, deliberate combat and balanced targeting. With the new rig, 30 of the lock-focused deck’s 31 Root wins came from opening the gate. The damage-focused deck disabled every Daemon in 14 of its 42 wins. Fixing routes across policies produced 27 random wins, 31 lock-focused wins and 42 damage-focused wins. On the second set of 24 seeds starting at 48629, random drafts won 13, lock-focused drafts won 12 and damage-focused drafts won 19. The advantage for damage drafts held on both samples.

Use `node tools/playtest.mjs --runner specops --seed 91357 --seeds 48 --rank 0 --pool fresh --policy deliberate --tactic balanced --build random --json`. Set `--build` to `breach`, `pressure` or `scouted` for the other draft policies. Add `--no-breach-rig` to measure the starter deck with its fixed hardware removed. The original equipped control used commit `01e3cc6`.

### Late-layer comparison before the rig change

The same 48 Perimeter seeds per runner, starting at 91357, used fresh hardware and deliberate combat. The original build was `3d55755`. The current map offers both optional vaults.

| Draft decisions | Previous wins | Watchdog and vault wins |
| --- | ---: | ---: |
| Random cards, patches and replacements | 131/192 (68.2%) | 84/192 (43.8%) |
| Evaluated card values | 167/192 (87.0%) | 131/192 (68.2%) |
| Evaluated cards plus pairings and the announced Root defense at the last drafts | 168/192 (87.5%) | 140/192 (72.9%) |

The recorded states entering each of the first four layers matched across versions for both original draft policies. All sampled Root decks met the five-acquisition and three-upgrade floors. With a fixed route for each seed, the revised pairing-aware pilot won 139/192 and random drafting won 101/192. On a second set of 24 seeds per runner starting at 48629, random and evaluated drafts respectively won 56/96 and 74/96, compared with 67/96 and 81/96 before. With vaults excluded on the original seeds, the new random and evaluated pilots won 110/192 and 159/192. The optional reward carries a meaningful risk. Spec Ops had the highest revised random-draft result at 35/48. These runs measure automated decisions.

The evaluated pilot took 5.72 acquired cards into Root on average, up from 5.22 on the previous map. On fixed routes with the same balanced combat policy, damage-focused drafts won 140/192 and lock-focused drafts won 116/192.

Use `node tools/playtest.mjs --seed 91357 --seeds 48 --rank 0 --pool fresh --policy deliberate --build scouted --checkpoints --json`. Use `--build random` or `--build mixed` for the other pilots. Add `--main-route` to skip vaults or `--fixed-route` to match routes.

### Earlier deck-growth comparison

On the previous three-library rules (commit `4453e7b`), a deliberate mixed-draft pilot replaced 443 cards in 192 Perimeter runs, or 2.31 per run. With a library at every stop and a third free compiler, it replaced 770 cards on the same seeds, or 4.01 per run. It added another 194 library cards without a swap. Of 192 runs, 185 reached Root. Their decks held 5.22 acquired copies and 6.85 upgraded copies on average at the first Root cycle, with minimums of five and three respectively. Wins increased from 155 to 167. These are automated playtests of a pilot that usually prefers replacement. An early loss can end a run before the last rewards. To repeat that sample at commit `3d55755`, use `node tools/playtest.mjs --seed 91357 --seeds 48 --rank 0 --pool fresh --policy deliberate --build mixed --json`.

Across the same 192 class-and-seed combinations with deliberate combat, random drafting won 112 runs under the old rules and 131 with the new rewards (58.3% to 68.2%). Evaluated drafting led random drafting by 18.8 percentage points on the revised rules. Both benefited from the extra rewards. The pilot chooses its route, so the two sets can diverge after a choice.

An earlier balance check covered 1,920 runs with 80 seeds, four classes, two policies and three security ranks. Perimeter used the fresh hardware pool. Higher ranks used the unlocked pool. Both policies use the visible one-cycle forecast.

| Security | Quick-policy wins | Deliberate-policy wins |
| --- | ---: | ---: |
| Perimeter | 223 / 320 (70%) | 279 / 320 (87%) |
| Hardpoint | 134 / 320 (42%) | 226 / 320 (71%) |
| Black Site | 107 / 320 (33%) | 203 / 320 (63%) |

The deliberate policy’s median winning Perimeter run took 14–19 cycles depending on class. The longest win across all ranks in this sample took 32 cycles. The 30-minute target still needs human timing data. Spec Ops was the most vulnerable to Trace at Black Site, winning 39 of 80 deliberate runs.

For a strategy comparison, pass `--tactic purge-only` to exclude direct gate targets. With Perimeter and the deliberate policy, this won 105 of 320 runs. Gear and cards can still open locks indirectly. Use `--tactic breach` to favor the gate.

## Scouting the Black Pylon

The layer-five route and patch compiler reveal the final Daemon lineup and its defense. The last library keeps that scouting panel beside your choices and offers at least one shared card suited to the encounter. Adding or replacing a card there puts the new copy in your opening hand at the usual hand size. If your deck already meets the acquisition target, you can skip the draft and preload an existing card instead. The last free upgrade preserves the staged pick.

| Root defense | What to plan for |
| --- | --- |
| Refresh Shell | Black Pylon, Mirror and Uplink. The Pylon starts each cycle with 4 Buffer. Strip it with hits to jam its action, or bypass it with piercing hits or Corruption. |
| Trace Relay | Black Pylon, Spotter and Uplink. An Uplink report that gets through restores up to 3 locks. Fully mask a positive report to open up to 2, subject to interlocks. Silencing, jamming or disabling Uplink prevents the relock. |

The matched Perimeter comparison reran the original 48 seeds starting at 91357 and 64 starting at 48629 for all four runners. Turn, gear and event policies stayed fixed. All 432 checkpoint digests compared across the tested policies matched through entry to the final route, including the first five encounters, deck, health, currency, gear and RNG.

| Combat decisions | Draft decisions | Previous wins / 448 | Scouted encounter wins / 448 |
| --- | --- | ---: | ---: |
| Random legal queue | Random | 0 | 0 |
| Gate-first queue | Random | 20 | 3 |
| Quick forecast | Random | 257 | 157 |
| Deliberate forecast | Random | 339 | 282 |
| Deliberate forecast | Evaluated cards and patches | 405 | 361 |

With deliberate combat, the advantage of evaluated drafting grew from 14.7 to 17.6 percentage points. Holding the deliberate combat policy fixed, damage-focused drafts won 369 of 448 and lock-focused drafts won 328. Their previous results were 382 and 403, respectively. A separate policy that also weighted the announced defense and cards that pair with the existing deck won 363 of 448. On a third set of 40 seeds per runner beginning at 25573, evaluated drafts won 129 of 160, random drafts won 113, and the scout-aware policy won 136. On the same 256-run Hardpoint control as before, evaluated drafts won 166 and random drafts won 117, compared with 183 and 163 previously. These figures measure automated play.

To isolate the **last pick**, the evaluated-draft runs replayed each of their 432 final libraries three times. Each replay installed one of the three offers, kept the same pre-pick deck, gear and resources, and used the same starting combat-sampler seed. At least one choice won and another lost in **95 of 432 libraries (22.0%)**, up from **44 of 432 (10.2%)** in the previous release. All three choices won in 301 updated libraries and all three lost in 36. This measures the combined effect of the new encounter, offers and opening hand. Eight browser playthroughs also exercised both profiles across all four runners, with five wins.

```sh
node tools/playtest.mjs --fixed-route --seed 91357 --seeds 48 --policy deliberate --build mixed --compare-final --checkpoints --json
node tools/playtest.mjs --fixed-route --seed 48629 --seeds 64 --policy deliberate --build scouted --json
```

## Runner and Daemon playtest

The pre-scouting release comparison used 48 fresh Perimeter seeds per runner, starting at **91357**, with fresh starting hardware. Each runner faced the same route on a given seed. The deliberate planner sampled 36 queue orderings and their prefixes per cycle, scored the visible outcome and could change its target to survive. Values in the first three columns are full six-layer wins out of 48.

| Runner | Adaptive play | Lock-focused draft and queue | Damage-focused draft and queue | Median cycles in an adaptive win |
| --- | ---: | ---: | ---: | ---: |
| Corpo | 41 | 45 | 31 | 19 |
| Underground | 46 | 45 | 41 | 14 |
| Spec Ops | 46 | 45 | 39 | 17 |
| Biohacker | 40 | 40 | 32 | 18 |

**How much does drafting change?** Holding the combat policy fixed and changing its library and patch priorities moved Biohacker from 115 group wipes with lock drafting to 175 with damage drafting. Corpo moved from 59 to 84, Spec Ops from 49 to 65, and Underground from 12 to 31. When the combat policy also pursued the drafted strategy, Underground’s lock build wiped three groups and its attack build wiped 132. The Breach Rig allowed Spec Ops to gain gate progress while attacking even on its damage runs.

**Where are the threats?** Across the 384 mixed-build runs, twelve Daemon types ended runs. Black Pylon delivered 41 finishing actions, Uplink 19 and Feedback Coil 12. Quick planning won 118 of 192 and deliberate planning won 173 of 192. Deliberate queues survived 179 cycles where an empty queue would have lost immediately. On Hardpoint the same deliberate policy won 144 of 192. Mirror inflicted 247 Strain across the two Perimeter policies even though it never delivered the final hit.

**Where is bypass still easy?** Underground opened 282 gates with its lock-focused build. In 47 of those exits no Daemon lost Integrity and no enemy action inflicted Trace or Strain or spent the runner’s Mask or Buffer. An early gate clear or a jam can produce that outcome. Spec Ops recorded zero such exits in its 250 gate clears.

**Corpo remains vulnerable to Strain.** The damage build lost 17 of 48 runs, all to Strain. On the 48 release routes it improved from 22 wins on the previous build to 31. On a separate 36-route tuning set it fell from 27 to 23. Across both sets it went from 49 to 54 wins out of 84.

**Browser checks.** Sixteen runs exercised both deck strategies for each class on seeds 6181 and 42703. Fourteen reached the registry in 14–24 cycles. On seed 6181, Corpo used the signature exchange to pick Knight Fork, drafted Chess Blade, wiped five groups, and burned out at the last layer. On the same seed Spec Ops cleared four gates and wiped two groups with its locks deck, then wiped all six groups with its damage deck. The 24-cycle Corpo victory on seed 42703 took 2 minutes 40 seconds through the controls at normal playback speed. Human decision time still needs player testing.

```sh
node tools/playtest.mjs --seed 91357 --seeds 48 --rank 0 --policy deliberate --fixed-route --audit --build breach --tactic breach
node tools/playtest.mjs --seed 91357 --seeds 48 --rank 0 --policy deliberate --fixed-route --audit --build pressure --tactic purge
```

Use `--tactic balanced` on both commands to isolate drafting and patch choices from combat priorities. Add `--json` for exchanges, damage-free exits and Daemon actions. The browser runner also accepts `--build` and `--tactic`. Set `RUNNER` and `RUN_SEED` to play a particular class and contract.

### Random play and random drafts

The pre-scouting Perimeter controls used the 48 release seeds starting at 91357 and a second set of 64 starting at 48629, for 112 routes per runner and 448 runs per comparison. Each policy faced the same route at each seed. The random draft policy chooses among offered cards, patch targets and replacements without scoring them. Starting decks, class-specific offers and the gear and event policies are the same in each comparison.

| Combat decisions | Deck decisions | Six-layer wins |
| --- | --- | ---: |
| Random fitting cards, order and legal targets | Random | 0 / 448 (0%) |
| Favor lock effects, link Operators and focus a gate holder when present | Random | 20 / 448 (4.5%) |
| Quick forecast search | Random | 257 / 448 (57%) |
| Deliberate forecast search | Random | 339 / 448 (76%) |
| Deliberate forecast search | Evaluated offers and patch targets | 405 / 448 (90%) |

The two single-queue policies fill up to three slots and never overload. Quick and deliberate search try eight or 36 candidate orderings per turn, score their prefixes and can overload. On the original 192 runs, limiting deliberate play with random drafts to three slots still produced 118 wins (61%). These automated results describe play on fresh equipment. First-time human win rates have yet to be measured.

```sh
node tools/playtest.mjs --seed 48629 --seeds 64 --rank 0 --fixed-route --policy random --build random
node tools/playtest.mjs --seed 48629 --seeds 64 --rank 0 --fixed-route --policy gate-first --build random
node tools/playtest.mjs --seed 48629 --seeds 64 --rank 0 --fixed-route --policy both --build random
```

Add `--no-overload` to cap a forecast planner at three slots.

## Historical Underground gamble and lock drafts

These are paired rank-zero runs on 96 seeds starting at 6181, spaced 1699 apart. Each pair gets the same route, starting hardware and pilot decision stream for each cycle. Both pilots evaluate the full distribution of execution dice, can overload, and can pass off-plan offers. Shop prices, drops, Driver expiry and enemy actions follow the live rules.

This earlier version stored one Fork charge on a reroll. The next Bad Sector against a group spent it for 3 damage to each secondary target. The current rules appear under Card and route experiments.

| Draft and combat priority | Wins before → after | Gate clears | Daemon clears | Daemons disabled per run |
| --- | ---: | ---: | ---: | ---: |
| Gamble, either exit | 65 → 68 | 506 → 496 | 39 → 52 | 1.6 → 2.1 |
| Locks, either exit | 57 → 57 | 496 → 495 | 41 → 42 | 1.4 → 1.4 |
| Locks, prefer gates | 59 → 59 | 516 → 515 | 23 → 24 | 1.1 → 1.2 |

The gamble pilot spent 119 charges across the original 96 runs. Six losses became wins and three wins became losses. Final-partition Daemon victories rose from one to three. A further 96 seeds starting at 529613 were reserved until tuning was complete. On those seeds the gamble deck's wins moved from 78 to 76, Daemon clears from 46 to 55, and average Daemons disabled from 1.8 to 2.2. Most layers still ended at the gate. These are automated rank-zero results.

```sh
node tools/playtest.mjs --runner underground --seed 6181 --seeds 96 --policy deliberate --fixed-route --paired-decisions --focused-draft --exact-rolls --run-details --build gamble --json
```

Use `--build breach` for the lock draft. Add `--tactic breach` to favor gate progress during combat. The JSON includes each seed, loadout, route, outcome and counts of Bad Sector rolls, shield bonuses, cache rerolls and charged hits. Commit `4964093` reproduces the pre-charge baseline.

## Design and pacing findings

Mega Crit reported more than 1.5 million sales by its 2019 GDC presentation. Its founders describe how exposing enemy intent made blocking a deliberate choice. Their published game description ties drafting to changing routes, enemy lineups and relic interactions. Steam's English reviews show strong player approval. These observations support a design interpretation: revealing the immediate problem gives the player a reason to value a particular card now. Casey Yano traced the early sales breakthrough to a Chinese streamer who introduced the game to a wider audience. [Yano on the early sales breakthrough](https://www.gamedeveloper.com/business/after-a-worrisome-start-i-slay-the-spire-i-has-sold-more-than-1-5-million-copies), [Mega Crit's GDC presentation](https://media.gdcvault.com/gdc2019/presentations/Giovannetti_Anthony_SlayTheSpire.pdf), [the founders' interview on enemy intent](https://arstechnica.com/video/watch/war-stories-slay-the-spire-war-stories/), [game features and reviews on Steam](https://store.steampowered.com/app/646570/Slay_theSpire/).

In R00T Override, the opening scan and the per-card forecast expose consequences at two decision points. A runner choosing between Trace and Strain pressure can draft for that partition or preload an answer they own. In combat, moving Splice behind a Command shows the protection it will generate. The midpoint gate jam gives Relay Dividend a timing decision. Expense Account instead gives Corpo a choice about selling Mask before the Daemons report.

The baseline produced three cards of one type in 522 of 1,024 seeded first-library draws. The updated rule covers four classes and guarantees at least two types when drafting. Ordinary layer payouts now appear alongside the next service interrupt. An archive with an available patch still gets its own choice.

At 1× speed, a complete browser run with Spec Ops and seed 731 went from 18 cycles, 128 clicks and 111 seconds in the previous release to 16 cycles, 117 clicks and 85 seconds in this build. Changes to rewards affected the cards and battle sequences. Three separate tests replayed identical queues to isolate playback timing. The Command chain went from 5.4 to 4.5 seconds, installing a Driver from 6.2 to 5.1, and disabling a Daemon from 2.7 to 2.6. Browser automation makes decisions immediately. First-time human reading and planning time still needs measurement.

An earlier Perimeter sample used seeds starting at 731, 32 per class and policy, for 256 runs. The quick policy won 84 of 128 and the deliberate policy won 113 of 128. Median winning lengths across class and policy combinations ranged from 14 to 20 cycles. Two winning runs exceeded 24 cycles, and the longest took 27. Class results varied. For example, Corpo won 17 of 32 quick runs and 31 of 32 deliberate runs. These are policy outcomes on the sampled seeds. The range warrants a beginner playtest before increasing damage or Trace across all classes.

Run `node tools/playtest.mjs --seeds 32 --seed 731 --policy both --rank 0 --json` for the balance sample. Run `node tools/run.browser.mjs` for a complete browser run using the Playwright setup above. Optional environment variables include `RUNNER`, `RUN_SEED`, `PACE` (1x, 2x, instant), `STAGE=1` to try preloading at the fourth layer, and `RESULT` for a JSON record of queue actions and observed times.

The cyan Exit Gate uses gold lock icons. When a card can target either a Daemon or the gate, both show the same gold corner brackets during selection and dragging.

## Run debrief

The debrief shows the runner, final layer, outcome, counters and unlock progress. Open **Unlocks → History** and expand a recent run to see its combat totals again. Damage dealt counts direct Integrity loss after defences and overkill. Corruption damage has its own counter. Earlier saves and run records are converted when loaded. Trace blocked records reports stopped by Mask. Strain blocked includes Buffer and Mask absorbed by attacks. Healing counts only recovered Strain. Reopening repaired locks counts toward locks opened. Older saves can only report totals recorded since the update.

Each win has an illustrated epilogue based on the runner class and the final board verdict. Each class gets a different story for defeating all Root defenders and for opening the Exit Gate. An open gate takes precedence if both happen together. Earlier layers and drafting choices never override that final outcome. The debrief lets you replay the scene. Recent runs show the title and story for newly recorded wins. See the [victory art briefs](art/incidents/victory-prompts.md) and run `node tools/victories.browser.mjs` to check all eight endings.

Each loss has a short illustrated scene before the debrief. Press **Esc** or **Skip** to go straight to results. Select the illustration to replay it. Instant playback and reduced motion skip the automatic scene and show the still on request. The [illustration briefs](art/incidents/prompts.md) document all 52 plates. Run `node tools/incidents.browser.mjs` to check the artwork and both defeat sequences.

The ending depends on how the run finished. Each defeat pool contains fourteen shared incidents and three additional incidents per class. Roughly one in three endings comes from the class pool. The seed fixes the incident without consuming any combat rolls.

## Music

The score starts on the first interaction. Open **Help → Sound check** to see the track name and adjust music separately from effects and warning cues. The speaker mutes the whole game. A music setting of zero disables the score. Hiding the tab pauses it.

The game streams 17 local recordings. The menu, map and services share [Worn Electric Piano](art/sound/worn-electric-piano.mp3), which resumes after a fight. [The Glowing Epilogue](art/sound/the-glowing-epilogue.mp3) plays once when you win. [The Last Reply](art/sound/the-last-reply.mp3) plays once on a Strain or triangulation defeat.

Each miniboss in Replication and each Root boss has its own Suno instrumental. The music follows the enemies in the encounter and stays with the boss until you clear the layer, even if an escort survives. The two regular battle themes pick up where they left off during the same run.

| Encounter | Battle theme | Length |
| --- | --- | ---: |
| Ingress and Identity | [Under Glass](art/sound/ingress.mp3) | 1:58 |
| Memory and Consensus | [Quorum](art/sound/consensus.mp3) | 1:59 |
| Arbiter | [Casting Vote](art/sound/arbiter.mp3) | 1:43 |
| Undertow | [Below the Cut](art/sound/undertow.mp3) | 3:15 |
| Pendulum | [Dead Centre](art/sound/pendulum.mp3) | 1:26 |
| Votive | [Light a Candle](art/sound/votive.mp3) | 1:48 |
| Clamp | [Pressure Seal](art/sound/clamp.mp3) | 1:19 |
| Vise | [Ratchet Teeth](art/sound/vise.mp3) | 1:16 |
| Purger | [Exchange Transfusion](art/sound/purger.mp3) | 1:36 |
| Black Pylon | [Black Monolith](art/sound/pylon.mp3) | 2:03 |
| Red Choir | [Litany in Red](art/sound/choir.mp3) | 1:34 |
| Crown Index | [Throne of Mirrors](art/sound/crown.mp3) | 1:24 |
| Glass Furnace | [White Heat](art/sound/furnace.mp3) | 3:20 |
| Janus | [Both Faces](art/sound/janus.mp3) | 1:46 |

The recordings are the original Suno takes, including **White Heat**. The player in `src/music.ts` adjusts the relative volumes at playback, crossfades between scenes and briefly lowers the music for critical alerts, unlocks and outcomes. Strain and trace warnings keep their separate volume control.

Choose **Videos** on the runner selection screen or after a run. Each of the 16 named runners earns their own archive slot with a first win through either victory route. The game recovers wins from the stored run history and the current results screen. An old win without a character index belongs to the starting runner. After recovery, earned slots survive the 40-run history limit.

Claire Moreau's **Kawaii Buy-Buy-Buy** is playable now. The other slots can be earned ahead of production. Add finished films to `src/video-archive.ts` by class and character index. Only the selected film loads. Closing it returns to the archive and resumes the score.

The 1080p60 movie is `art/video/kawaii-buy-buy-buy.mp4`. The repository stores it in `tools/mv/film-parts` as 96 MiB byte ranges. Vite reconstructs the file and verifies its checksum before development or production builds. After a fresh checkout, `node tools/mv/movie.mjs` also prepares the file for offline playback without a build. Its source uses a beat map for the choreography in `tools/mv/edit.js` and separate syllable timings in `tools/mv/sync.js` for gestures, visor movement and on-screen words. The 3D production tools are separate from the playable build.

To render the film, run `node tools/mv/render.cjs "Kawaii Buy-Buy-Buy.mp3" output.mp4` from the project root. Provide the original track and a new output path. Use Node 24, FFmpeg, Three.js 0.180.0, esbuild 0.28.2 and playwright-core 1.66.0. Set `BROWSER_PATH` to an Edge or Chromium executable with WebGL 2 and H.264 WebCodecs support. Set `MV_TMP` to a dedicated scratch directory on a drive with at least 3 GB free. The renderer writes `mimi.264` there and can reuse it with `MASTER_ONLY=1`. Set `STILLS=4.5,17,36.57,82.48` to check the composition without rendering the entire film. After reviewing a new render, run `node tools/mv/movie.mjs output.mp4` to update the parts and playback file. The earlier 2D animatic remains in `tools/credits.cjs`.

Run `node tools/score.browser.mjs` with Playwright and a Chromium browser to check every encounter, the menu, services, endings and credits. Add `--mix` for peak and mono checks on all 17 recordings. The [earlier score review](SCORE-REVIEW.md) documents the retired procedural arrangements. The game no longer loads the orchestra sample bank.

## Artwork and audio

Every runner has five Strain portraits. The healthy portrait changes at 25%, 50%, 75% and 90% of that class's limit. The live portrait follows damage and healing at the same moment as the Strain meter. Resuming a run selects the portrait from its saved Strain.

Each card illustration uses colored accents on the parts that carry its effects. Crack has an amber lock and a vermilion fracture. On Blood Key, rose marks the Strain cost. A patch lights up a new accent if it adds an effect. **Help → Artwork colors** lights up sample cards for each of the 13 effects. The same hues identify keywords, the lit part of the resolving card, its signal, and the value changed at the destination. A Command arrow, Operator link, or Driver dial sits at the upper right of the card name. The effect palette lives in `src/effect-art.ts`. Each of the 70 programs has its own [Mesh illustration](art/cards/mesh). Transparent layers in `art/cards/mesh/emitters` isolate the actual painted components, and `src/card-emitters.ts` locates their output points. Each signal travels from that component to the affected object. Its arrival takes the shape of the effect, such as a shackle releasing or a Buffer assembling.

The 16 Daemons in [the Mesh set](art/daemons/mesh) each have a distinct silhouette. Sentry reports through its pink visor and deals feedback through its red jaws. Black Pylon broadcasts from its eye, strikes from its conduits and repairs the gate through its keyhole. The projected action lights the matching component. During playback, a pulse starts on the artwork at the point recorded in `src/daemon-emitters.ts`. A queued jam or a change in available targets updates the preview.

The [hardware set](art/gear/mesh) covers all 13 modules plus the program folder, patch disk and both gate states. Each of the 13 shared and eight class-specific [interrupts](art/events/mesh) has a distinct illustration. Opening the gate and disabling the last Daemon show different artwork on the results screen. The [ending gallery](art/incidents) includes eight class victories, 26 triangulation scenes and 26 Strain scenes.

Equipped hardware stays in the battle header. When a module fires, its icon lights up and shows the actual bonus in the effect color. A dimmed icon means the module has spent its charge or missed its activation window for this layer. Hover or focus an icon to read its rules, or tap it to inspect the module in Rig. The result screen lists any hardware bonuses earned on clear.

Installed Drivers occupy a violet strip above the queue. Each copy displays its remaining Runtime or Charges. The counter turns amber at one. When a Driver fires, its artwork lights up and its trigger condition gives way to the actual result. Multiple hits add up for the queue. Hover, focus or tap a Driver to see its rules and distinguish the last queue from the next cycle's refill. A Driver that contributes before expiring keeps its final result marked **Spent** until the next queue. The layer result also shows contributions from the closing queue.

While planning, **◆** and a solid border mark Drivers and hardware that will trigger. **◇** and a dashed border mark a chance to trigger. A number on the badge matches the queue position. Hover or focus a slot to highlight its equipment, or open **Forecast** to see each source, its timing, contribution and odds. A Driver that you queue for installation can appear with a **Queued** label if it will or might contribute this cycle. Reordering the queue updates these predictions without rolling dice or spending Runtime.

The Night Shift print treatment in `index.html` adds indigo shadows, diagonal hatching and a narrow warm edge to illustrations and patch bay plugs. The live effect layers carry the same ink texture while preserving their signal colors. The console, route map and battle backdrop share the hatching. The original runner portraits and their five Strain stages stay intact. E-cash uses a separate silver layer so it stays distinct from the ivory surfaces.

The patch bay draws braided cables between measured sockets. Plugs stay seated while the flexible section settles after insertion or reordering. Double-slot programs have heavier cables. Reduced motion and Instant playback skip the settling animation.

The [sprite generation briefs](art/briefs.txt) document the Night Shift artwork. The interface includes [Anton](https://github.com/google/fonts/tree/main/ofl/anton) under the [SIL Open Font License](art/fonts/OFL.txt). [Combat audio credits](art/audio/LICENSE.txt) document the original stereo cues and variants, reproducible with Python, NumPy and FFmpeg via `python tools/soundbank.py`. Use **Help → Sound check** to audition cues and save the effects level. The Strain glow follows both thumps of each heartbeat. A radar sweep passes over the Ping diamonds on each sonar cue. Reduced motion and Instant playback keep the warnings static. The separate **Heartbeat & radar** slider starts at 55% of that level. Set it to zero to disable danger warnings while keeping combat sounds.

Selecting a card with multiple targets plays a soft focusing tick. Dropping it on a Daemon gives a descending click. The gate answers with a rising interval that returns when a lock opens. The last lock releases with a longer stereo chord. Execute powers up from left to right. Integrity hits crack, Strain lands in two thumps, Buffer rings and Mask fades down. Run `python tools/soundbank.py --combat-only` to rebuild those cues and Trace.

During combat planning, the heartbeat starts at 60% Strain. A first Ping adds a quiet radar return. After a second Ping the radar repeats sooner as Trace rises. Both cues use the current HUD readings and stop during execution, in dialogs, in hidden tabs and between fights. Reminders fade out within 20 seconds of a planning turn. Run `node tools/warning-audio.browser.mjs` to check playback and `python tools/soundbank.py --warnings-only` to regenerate the two sounds.

With reduced motion enabled, Daemon projections stay still. Assets ship with the game for offline play.


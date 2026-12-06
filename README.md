# R00T Override

A solo DrossFront deckbuilder inside Meridian’s Neural Mesh. The port authority has flagged the independent ferry schedule for deletion. Connect a program to the registry, resolve its six security layers and restore the public record while keeping the pilots’ identities private.

## Play

Open **index.html** in a modern desktop or mobile browser. Keep it alongside **game.js**, **styles.css**, and the **art** directory. This checkout includes the compiled game and its artwork. The game runs offline and saves runs and unlocks in this browser. The hosted game and a local file have separate browser saves.

Choose a runner, fit the offered equipment, and select a partition. Each cycle, draw five and queue up to three execution slots. Click a hand card to append it, or drag it to a queue strip or its receiving socket. Drop on a filled slot to insert before it. On touch, start from the card art or title. If the card needs a target, the panel reserves its position until you select a target or cancel. Overload opens a fourth slot at a Strain cost. Select the forecast to inspect individual instructions in execution order. It shows linked Commands, resource changes, offline targets and unused slots. Clear the gate or disable every Daemon to resolve a layer.

Routine libraries offer one class signature and two shared cards across at least two types. Install a card, replace one, or skip the draft to preload an eligible card from your program into the next opening hand. A partition scan shows how much Strain and Trace its opening cycle would cause with an empty queue and your current rig. At patch compilers before layers 3 and 5, choose an upgrade from three eligible cards with a before-and-after comparison. Each compiler also sells an extra patch for 6 e-cash. Hardware is available from both services. Drivers run immediately and carry their remaining Runtime across layers. Confirmed pings, partial Trace and Strain persist throughout the run.

The patch panel plugs each queued program into the execution block. Amber identifies a **Command**, cyan an **Operator**, and orchid a **Driver**. Type labels, rule keywords, numbered strips and cables use the same colors. The number is the execution position. The cost appears at the bottom of the card. A two-slot card occupies a double-height strip with one execution number, a thicker cable and larger plugs. Overload can connect four one-slot programs simultaneously.

To move a program, drag its strip up or down, or drag the numbered header in your hand onto another queued card or strip. Use any arrow key on a focused grip to move a program one place. Escape cancels a drag. Targets stay with their programs, and the forecast recalculates after you drop. A pulse follows each cable as its program executes. Hover, focus, or tap a bold rule term for its explanation. Select the playback speed beside the forecast or skip an animation in progress. Use the sound switch in the toolbar.

See **Help** for timing, statuses, and controls. **Unlocks** records unlocks and recent runs. Winning unlocks the next security rank for that runner. Browser saves contain no account information and the game makes no analytics requests.

## Runner choices

A runner loses at the Strain limit or on the third confirmed ping. Trace per ping is the number of unmasked reports’ Trace points required to fill a bar. Overflow carries over. The limits belong to the runner. Passive effects come from equipped gear.

| Runner | Strain limit | Trace per ping | Starting hardware | A possible deck direction |
| --- | ---: | ---: | --- | --- |
| Corpo | 17 | 8 | Diplomatic Seal + 1 module of choice | Spend Mask on Settlement or save it for a report. Replay Proxy Revolver to advance its third shot. Draft Knight Fork to set up Chess Blade. |
| Underground | 15 | 9 | 3 modules of choice | Ghost Beat follows the preceding Command’s target. Follow a Daemon hit to damage the whole group, or follow a gate Command to open more locks. |
| Spec Ops | 21 | 6 | Breach Rig | Your first direct hit each cycle opens 2 locks and grants 1 Mask. Use Reclaim to collect a bounty on a finishing hit. |
| Biohacker | 19 | 7 | Somatic Link + 1 module of choice | Apply Corruption to gain Mask. Spread it with Cross Culture or consume it with Harvest. |

The roster contains 68 cards and 16 Daemon types. The layers are Ingress, Identity, Memory, Replication, Consensus and Root. A run selects six of 15 partitions and draws five service interrupts from 13 events without replacement. Partition and event IDs are retained for save compatibility. Every class has a ten-card starting program, dedicated signature offers, and access to shared strategies. Selecting a library card shows its available pairings. Keeping it in the deck carries one eligible pairing to the next library, alongside two other offers.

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

The optional browser regression tests are `node tools/patch-bay.browser.mjs` and `node tools/mesh.browser.mjs`. They use Playwright and Chromium to test the compiled game in an isolated profile. Set `PLAYWRIGHT_MODULE` to the path of an existing Playwright module and `BROWSER_PATH` to a Chromium-based browser if needed. The patch panel test checks both cable endpoints against their sockets at eight widths, reorders duplicate and mixed programs, tests touch and keyboard control, and compares the animated four-card result with the forecast. The Mesh test checks layer backgrounds, saved interrupts, reduced motion and playback of all sound variants.

## Tune the game

| File | What it controls |
| --- | --- |
| `src/content.ts` | Runner decks and limits, card text and values, exclusivity, Daemon descriptions |
| `src/engine.ts` | Card effects, turn order, enemy actions, Trace, Strain, rewards, shops, and deck edits |
| `src/missions.ts` | Security layers, partitions, Daemon lineups, rewards and service interrupts |
| `src/gear.ts` | Starting kits, hardware, registry milestones, skins, and security levels |
| `src/progression.ts` | Profile unlocks, recent runs, and individual runner ranks |
| `src/ui.ts` and `styles.css` | Card targeting, forecasts, combat board, dossiers, and responsive presentation |

The forecast resolves a copy of the same state and seeded draw order as the real cycle. Tests exercise forecast parity, stack timing, loadouts, payments, legal reward pools, route variation, both loss conditions, and progression.

The repeatable playtest compares a quick decision policy with a more deliberate one. Both use visible one-cycle outcomes. A fixed route lets you compare the same encounters across strategies. For example:

```sh
node tools/playtest.mjs --seed 32647 --seeds 80 --rank 0 --pool fresh --policy both --build mixed --fixed-route
```

Use `--rank 1` or `--rank 2` for higher security and `--pool all` for unlocked hardware. `--build signature`, `--build patch`, and `--shop closed` isolate particular deckbuilding or economy choices. Simulation measures decisions and cycles. The end-of-run screen records active browser time for human pacing tests.

An earlier balance check covered 1,920 runs with 80 seeds, four classes, two policies and three security ranks. Perimeter used the fresh hardware pool. Higher ranks used the unlocked pool. Both policies use the visible one-cycle forecast.

| Security | Quick-policy wins | Deliberate-policy wins |
| --- | ---: | ---: |
| Perimeter | 223 / 320 (70%) | 279 / 320 (87%) |
| Hardpoint | 134 / 320 (42%) | 226 / 320 (71%) |
| Black Site | 107 / 320 (33%) | 203 / 320 (63%) |

The deliberate policy’s median winning Perimeter run took 14–19 cycles depending on class. The longest win across all ranks in this sample took 32 cycles. The 30-minute target still needs human timing data. Spec Ops was the most vulnerable to Trace at Black Site, winning 39 of 80 deliberate runs.

For a strategy comparison, pass `--tactic purge-only` to exclude direct gate targets. With Perimeter and the deliberate policy, this won 105 of 320 runs. Gear and cards can still open locks indirectly. Use `--tactic breach` to favor the gate.

## Runner and Daemon playtest

The release check used 40 fresh seeds per runner, beginning at 37441. Each seed gave every runner the same route. Both build policies used 36 sampling passes to compare queue orders against the visible one-cycle forecast. Either could take an opportunistic gate or group clear. Each cell below counts completed six-layer runs out of 40.

| Runner | Adaptive play | Favor locks in drafts and queues | Favor Daemon damage in drafts and queues | Median cycles in an adaptive win |
| --- | ---: | ---: | ---: | ---: |
| Corpo | 34 | 32 | 18 | 18 |
| Underground | 39 | 38 | 35 | 14 |
| Spec Ops | 35 | 37 | 35 | 18 |
| Biohacker | 31 | 34 | 27 | 18 |

- Corpo’s Mask economy supports a strong hybrid. The attack policy disabled every Daemon in 180 partitions but lost 19 runs to Strain. Spending Mask on Settlement leaves fewer answers to the next report.
- Underground’s two lines now produce distinct outcomes. Ghost Beat, Backbeat and Sideband helped the damage build win 106 partitions by disabling every Daemon. The gate build did that six times. Underground is still the fastest, most forgiving runner here.
- Spec Ops won 37 times with the gate build and 35 with the damage build. The latter cleared 152 partitions through damage against 30 for the gate build. The Breach Rig lets both take advantage of a well-timed hit.
- Biohacker’s damage build disabled all Daemons in 218 partitions and opened seven gates. The locks build opened 159 gates and disabled every Daemon in 75 partitions. Its short Trace bar gives a Corruption deck a reason to interrupt reporters.

Across 320 adaptive Perimeter runs, the quick policy won 112 of 160 and the deliberate policy won 139 of 160. Nine different Daemons delivered a finishing action. Pylon ended 27 runs and Uplink ended 19. The deliberate queues survived 130 cycles where passing would have lost that turn. With the same seeds and fresh equipment on Hardpoint, deliberate play won 117 of 160. These automated outcomes measure the tested policies. Human difficulty and decision time still need player testing.

Eight browser playthroughs used the actual class, rig, queue, event and library controls, on seeds 731 and 9421. Six restored the registry. Biohacker was triangulated in 19 cycles and Underground exceeded its Strain limit in seven. The winning runs took 12–21 cycles. On seed 731 the Corpo player acquired Chess Blade, Knight Fork and Castle Rook across the three libraries.

Reproduce the two directed strategies with the following commands. Use `--build mixed --policy both` without `--tactic` to compare quick and deliberate adaptive play. Add `--json` for per-Daemon action counts and defense expenditures.

```sh
node tools/playtest.mjs --seed 37441 --seeds 40 --rank 0 --policy deliberate --fixed-route --audit --build breach --tactic breach
node tools/playtest.mjs --seed 37441 --seeds 40 --rank 0 --policy deliberate --fixed-route --audit --build pressure --tactic purge
```

## Design and pacing findings

Mega Crit reported more than 1.5 million sales by its 2019 GDC presentation. Its founders describe how exposing enemy intent made blocking a deliberate choice. Their published game description ties drafting to changing routes, enemy lineups and relic interactions. Steam's English reviews show strong player approval. These observations support a design interpretation: revealing the immediate problem gives the player a reason to value a particular card now. Casey Yano traced the early sales breakthrough to a Chinese streamer who introduced the game to a wider audience. [Yano on the early sales breakthrough](https://www.gamedeveloper.com/business/after-a-worrisome-start-i-slay-the-spire-i-has-sold-more-than-1-5-million-copies), [Mega Crit's GDC presentation](https://media.gdcvault.com/gdc2019/presentations/Giovannetti_Anthony_SlayTheSpire.pdf), [the founders' interview on enemy intent](https://arstechnica.com/video/watch/war-stories-slay-the-spire-war-stories/), [game features and reviews on Steam](https://store.steampowered.com/app/646570/Slay_theSpire/).

In R00T Override, the opening scan and the per-card forecast expose consequences at two decision points. A runner choosing between Trace and Strain pressure can draft for that partition or preload an answer they own. In combat, moving Splice behind a Command shows the protection it will generate. The midpoint gate jam gives Relay Dividend a timing decision. Expense Account instead gives Corpo a choice about selling Mask before the Daemons report.

The baseline produced three cards of one type in 522 of 1,024 seeded first-library draws. The updated rule covers four classes and guarantees at least two types when drafting. Ordinary layer payouts now appear alongside the next service interrupt. An archive with an available patch still gets its own choice.

At 1× speed, a complete browser run with Spec Ops and seed 731 went from 18 cycles, 128 clicks and 111 seconds in the previous release to 16 cycles, 117 clicks and 85 seconds in this build. Changes to rewards affected the cards and battle sequences. Three separate tests replayed identical queues to isolate playback timing. The Command chain went from 5.4 to 4.5 seconds, installing a Driver from 6.2 to 5.1, and disabling a Daemon from 2.7 to 2.6. Browser automation makes decisions immediately. First-time human reading and planning time still needs measurement.

An earlier Perimeter sample used seeds starting at 731, 32 per class and policy, for 256 runs. The quick policy won 84 of 128 and the deliberate policy won 113 of 128. Median winning lengths across class and policy combinations ranged from 14 to 20 cycles. Two winning runs exceeded 24 cycles, and the longest took 27. Class results varied. For example, Corpo won 17 of 32 quick runs and 31 of 32 deliberate runs. These are policy outcomes on the sampled seeds. The range warrants a beginner playtest before increasing damage or Trace across all classes.

Run `node tools/playtest.mjs --seeds 32 --seed 731 --policy both --rank 0 --json` for the balance sample. Run `node tools/run.browser.mjs` for a complete browser run using the Playwright setup above. Optional environment variables include `RUNNER`, `RUN_SEED`, `PACE` (1x, 2x, instant), `STAGE=1` to try preloading at the fourth layer, and `RESULT` for a JSON record of queue actions and observed times.

## Artwork and audio

Each card illustration uses colored accents on the parts that carry its effects. Crack has an amber lock and a vermilion fracture. On Blood Key, rose marks the Strain cost. A patch lights up a new accent if it adds an effect. **Help → Artwork colors** lets you compare examples for all 13 colors. The same hues identify keywords, the lit part of the resolving card, its signal, and the value changed at the destination. A Command arrow, Operator link, or Driver dial sits at the upper right of the card name. The effect palette lives in `src/effect-art.ts`. Each of the 68 programs has its own illustration. Transparent layers in `art/cards/emitters` isolate the actual painted components, and `src/card-emitters.ts` locates their output points. Each signal travels from that component to the affected object. Its arrival takes the shape of the effect, such as a shackle releasing or a Buffer assembling.

All 16 Daemons have original illustrations with their functional colors painted into the machinery. A Daemon’s intent and its armed component share a color. During playback the signal starts at that component. A queued jam or a change in available targets updates the preview.

The [sprite generation briefs](art/briefs.txt) document the Night Shift artwork. The interface includes [Anton](https://github.com/google/fonts/tree/main/ofl/anton) under the [SIL Open Font License](art/fonts/OFL.txt). [Combat audio credits](art/audio/LICENSE.txt) document the five CC0 recordings behind 17 short cues and variants. Use **Help → Sound check** to audition cues and save an effects level. With reduced motion enabled, Daemon projections stay still. Assets ship with the game for offline play.


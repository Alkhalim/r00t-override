# R00T Override

A solo DrossFront deckbuilder inside Meridian’s Neural Mesh. The port authority has flagged the independent ferry schedule for deletion. Connect a program to the registry, resolve its six security layers and restore the public record while keeping the pilots’ identities private.

## Play

Open **index.html** in a modern desktop or mobile browser. Keep it alongside **game.js**, **styles.css**, and the **art** directory. This checkout includes the compiled game and its artwork. The game runs offline and saves runs and unlocks in this browser. The hosted game and a local file have separate browser saves.

Choose a runner, fit the offered equipment, and select a partition. Each cycle, draw five and queue up to three execution slots. Click a hand card to append it, or drag it to a queue strip or its receiving socket. Drop on a filled slot to insert before it. On touch, start from the card art or title. If the card needs a target, the panel reserves its position until you select a target or cancel. Overload opens a fourth slot at a Strain cost. The forecast shows the result before you commit. Clear the gate or disable every Daemon to resolve a layer.

Routine libraries offer one class signature and two shared cards. Install one or replace a card. At patch compilers before layers 3 and 5, choose an upgrade from three eligible cards with a before-and-after comparison. Each compiler also sells an extra patch for 6 e-cash. Hardware is available from both services. Drivers run immediately and carry their remaining Runtime across layers. Confirmed pings, partial Trace and Strain persist throughout the run.

The patch panel plugs each queued program into the execution block. Amber identifies a **Command**, cyan an **Operator**, and orchid a **Driver**. Type labels, rule keywords, numbered strips and cables use the same colors. The number is the execution position. The cost appears at the bottom of the card. A two-slot card occupies a double-height strip with one execution number, a thicker cable and larger plugs. Overload can connect four one-slot programs simultaneously.

To move a program, drag its strip up or down, or drag the numbered header in your hand onto another queued card or strip. Use any arrow key on a focused grip to move a program one place. Escape cancels a drag. Targets stay with their programs, and the forecast recalculates after you drop. A pulse follows each cable as its program executes. Hover, focus, or tap a bold rule term for its explanation. Select the playback speed beside the forecast or skip an animation in progress. Use the sound switch in the toolbar.

See **Help** for timing, statuses, and controls. **Unlocks** records unlocks and recent runs. Winning unlocks the next security rank for that runner. Browser saves contain no account information and the game makes no analytics requests.

## Runner choices

A runner loses at the Strain limit or on the third confirmed ping. Trace per ping is the number of unmasked reports’ Trace points required to fill a bar. Overflow carries over. The limits belong to the runner. Passive effects come from equipped gear.

| Runner | Strain limit | Trace per ping | Starting hardware | A possible deck direction |
| --- | ---: | ---: | --- | --- |
| Corpo | 17 | 8 | Diplomatic Seal + 1 module of choice | Mask reports, then convert spare Mask into damage with Settlement. |
| Underground | 15 | 9 | 3 modules of choice | Chain Operators to open locks. Use Backbeat to hit the weakest Daemon. |
| Spec Ops | 21 | 6 | Breach Rig | Your first direct hit each cycle opens 2 locks and grants 1 Mask. Keep targeting reporters while opening the gate. |
| Biohacker | 19 | 7 | Somatic Link + 1 module of choice | Apply Corruption to gain Mask. Spread it with Cross Culture or consume it with Harvest. |

The roster contains 63 cards and 16 Daemon types. The layers are Ingress, Identity, Memory, Replication, Consensus and Root. A run selects six of 15 partitions and draws five service interrupts from 13 events without replacement. Partition and event IDs are retained for save compatibility. Every class has a ten-card starting program, dedicated signature offers, and access to shared strategies.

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

The balance check covered 1,920 runs with 80 seeds, four classes, two policies and three security ranks. Perimeter used the fresh hardware pool. Higher ranks used the unlocked pool. Both policies use the visible one-cycle forecast.

| Security | Quick-policy wins | Deliberate-policy wins |
| --- | ---: | ---: |
| Perimeter | 223 / 320 (70%) | 279 / 320 (87%) |
| Hardpoint | 134 / 320 (42%) | 226 / 320 (71%) |
| Black Site | 107 / 320 (33%) | 203 / 320 (63%) |

The deliberate policy’s median winning Perimeter run took 14–19 cycles depending on class. The longest win across all ranks in this sample took 32 cycles. The 30-minute target still needs human timing data. Spec Ops was the most vulnerable to Trace at Black Site, winning 39 of 80 deliberate runs.

For a strategy comparison, pass `--tactic purge-only` to exclude direct gate targets. With Perimeter and the deliberate policy, this won 105 of 320 runs. Gear and cards can still open locks indirectly. Use `--tactic breach` to favor the gate.

## Artwork and audio

The [sprite generation briefs](art/briefs.txt) document the Night Shift artwork. The interface includes [Anton](https://github.com/google/fonts/tree/main/ofl/anton) under the [SIL Open Font License](art/fonts/OFL.txt). [Combat audio credits](art/audio/LICENSE.txt) document the five CC0 recordings behind 17 short cues and variants. Use **Help → Sound check** to audition cues and save an effects level. With reduced motion enabled, Daemon projections stay still. Assets ship with the game for offline play.


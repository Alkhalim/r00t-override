# R00T Override

A solo DrossFront deckbuilder set on the Venice Lagoon. Take a program through six nodes in Meridian’s Neural Mesh, certify the ferry route, and keep an unregistered landing off the chart.

## Play

Open **index.html** in a modern desktop or mobile browser. Keep it alongside **game.js**, **styles.css**, and the **art** directory. This checkout includes the compiled game and its artwork. The game runs offline and saves runs and unlocks in this browser. The hosted game and a local file have separate browser saves.

Choose a runner, fit the offered equipment, and select a route. Each cycle, draw five and queue up to three execution slots. Click a hand card, then its highlighted target. Overload opens a fourth slot at a Strain cost. The forecast shows the result before you commit. Clear the gate or disable every Daemon to leave a node.

Every service stop offers an exclusive signature and shared cards. Install, replace, patch, or cut a card. Two free patch kits last the run; additional patches are available for e-cash. You can also spend e-cash on hardware or a paid patch before using the free edit. Drivers run immediately and carry their remaining Runtime across nodes. Confirmed pings, partial Trace and Strain persist throughout the run.

See **Field manual** for timing, statuses, and controls. **Registry** records unlocks and recent runs. Winning unlocks the next security rank for that runner. Browser saves contain no account information and the game makes no analytics requests.

## Runner choices

| Runner | Starting hardware | A possible deck direction |
| --- | --- | --- |
| Corpo | Diplomatic Seal and one of three field modules | Mask reports to open locks. Draft Settlement to convert spare Mask into direct damage. |
| Underground | Choose three of five field modules | Chain Operators to advance through gates. Backbeat turns a valid chain into a hit against the weakest Daemon. |
| Spec Ops | Breach Rig with built-in protection and an opening damage bonus | Disable Daemons to open locks. Field Strip pays e-cash on a finishing hit. |
| Biohacker | Somatic Link and one of three field modules | Stack Corruption, spread it with Cross Culture, or consume it with Harvest to recover Strain. |

The roster contains 55 cards and 12 Daemon types. Each six-node run visits a selection of 15 locations, with five between-node encounters drawn without replacement from 10 events. Every class has a unique ten-card starting program, dedicated signature offers, and access to shared strategies.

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

## Tune the game

| File | What it controls |
| --- | --- |
| `src/content.ts` | Runner decks and traits, card text and values, exclusivity, Daemon descriptions |
| `src/engine.ts` | Card effects, turn order, enemy actions, Trace, Strain, rewards, shops, and deck edits |
| `src/missions.ts` | Branches, enemy lineups, route rewards, and street encounters |
| `src/gear.ts` | Starting kits, hardware, registry milestones, skins, and security levels |
| `src/progression.ts` | Profile unlocks, recent runs, and individual runner ranks |
| `src/ui.ts` and `styles.css` | Card targeting, forecasts, combat board, dossiers, and responsive presentation |

The forecast resolves a copy of the same state and seeded draw order as the real cycle. Tests exercise forecast parity, stack timing, loadouts, payments, legal reward pools, route variation, both loss conditions, and progression.

The repeatable playtest compares a quick decision policy with a more deliberate one. Both use visible one-cycle outcomes. A fixed route lets you compare the same encounters across strategies. For example:

```sh
node tools/playtest.mjs --seed 32647 --seeds 80 --rank 0 --pool fresh --policy both --build mixed --fixed-route
```

Use `--rank 1` or `--rank 2` for higher security and `--pool all` for unlocked hardware. `--build signature`, `--build patch`, and `--shop closed` isolate particular deckbuilding or economy choices. Simulation measures decisions and cycles. The end-of-run screen records active browser time for human pacing tests.

The release check covered 1,920 runs: 80 seeds × four classes × two policies × three security ranks. Rank 0 used the fresh hardware pool; the higher ranks used the unlocked pool. Strategies could see the same one-cycle forecast available on the board. The maximum length of a winning run in this sample was 22 cycles.

| Security | Quick-policy wins | Deliberate-policy wins |
| --- | ---: | ---: |
| Perimeter | 266 / 320 (83%) | 300 / 320 (94%) |
| Hardpoint | 209 / 320 (65%) | 282 / 320 (88%) |
| Black Site | 165 / 320 (52%) | 220 / 320 (69%) |

These figures distinguish the ranks and show the value of planning. Actual player difficulty and the 30-minute pacing target still need human playtest data.


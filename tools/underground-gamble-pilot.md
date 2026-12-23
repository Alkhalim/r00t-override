# Underground gamble decks and the final gate

The damage-focused combat pilot converted considerably more victories into daemon defeats while broadly preserving total wins. Keep both pilot settings for balance checks. No change to live card power or draft weights.

## Same-seed comparison

Each row covers 144 seed and boss combinations at rank 0. Gate and daemon wins count only the final encounter. The ordinary deliberate pilot estimates uncertain rolls at their middle value, then executes with the actual seeded rolls.

| Change from current gamble draft and balanced combat | Gate | Daemons | Total |
| --- | ---: | ---: | ---: |
| Baseline | 81 | 13 | 94 |
| Favor damage at the root only | 43 | 56 | 99 |
| Favor damage throughout, keep gate exits available | 44 | 51 | 95 |
| Refuse direct gate targets throughout | 0 | 76 | 76 |
| Prioritize Scratchpad, Ghost Beat and Backbeat over Unseal and Counterfeit in the draft | 68 | 17 | 85 |
| Add 2 damage to each Loaded Cache reroll hit | 77 | 17 | 94 |
| Add 1 to Bad Sector splash | 74 | 15 | 89 |
| Move Ghost Beat's patch bonus from locks to damage against all daemons | 72 | 20 | 92 |

The final four rows are isolated test variants. The Loaded Cache buff also took lock drafts from 98 to 103 wins, with daemon wins falling from 13 to 12. Ghost Beat's change raised lock wins to 101 and failed to increase gamble daemon wins on the second set (17 to 16).

## Why the pilot matters

The balanced pilot scores progress toward the shorter path. Before card-specific synergies, its estimated distance at root entry averaged 13.9 slots for the gate including required boss damage, versus 22.5 for destroying everything. These are heuristic costs. They undervalue hitting several daemons in a single action. Of the 81 gate victories, 69 left at least 10 combined Integrity on the field.

Switching only the final fight to damage priority preserved all 124 root entries including the deck and starting condition. Across those fights, Bad Sector resolutions went from 225 to 319, Ghost Beat from 97 to 146 and Unseal from 126 to 72. Of the original gate wins, 37 became daemon wins and six became losses. All 13 original daemon wins held. Eleven former losses became victories.

The card mix still matters. Loaded Cache rerolled at least once in only 25 of those 124 baseline finals, and in 32 under final-fight damage priority. Counting daemon wins alone does not establish how often the reroll engine is responsible. Under the same full-run damage pilot, a lock draft fell from 98 to 84 wins and a random draft from 56 to 51. The gamble deck could sustain that strategy better.

## Four seed sets

Each cell gives total wins followed by daemon wins in parentheses. Each starting seed advances by 1699 per run. Each set repeats the first 36 of its 72 seeds against the second and third boss pairings. Counts describe matched tests, not independent samples of human players.

| Start | Balanced | Damage priority | Balanced, exact rolls | Damage priority, exact rolls |
| --- | ---: | ---: | ---: | ---: |
| 731 | 94 (13) | 95 (51) | 104 (20) | 119 (64) |
| 123059 | 93 (17) | 95 (49) | 102 (24) | 95 (58) |
| 245387 | 90 (16) | 93 (50) | 112 (26) | 100 (66) |
| 367715 | 97 (8) | 99 (66) | 102 (13) | 103 (51) |
| **Total out of 576** | **374 (54)** | **382 (216)** | **420 (83)** | **417 (239)** |

Overall win rates moved from 64.9% to 66.3% with the middle-roll estimate and from 72.9% to 72.4% when weighing every roll. The exact pilot's original 119/144 result was unusually strong and did not repeat on the other sets.

## Reproduction

```sh
node tools/playtest.mjs --runner underground --rank 0 --policy deliberate --paired-decisions --fixed-route --seed 731 --seeds 72 --boss-pair first --build gamble --tactic balanced --run-details --json
```

Repeat with 36 runs each for `second` and `third` keeping the same starting seed. Compare `balanced`, `root-purge`, `purge` and `purge-only` using `--tactic`. Add `--exact-rolls` for probability weighting. The pilot uses 75% damage distance and 25% shortest distance in purge mode. Immediate wins and losses still take priority. The final split is in `rootGateWins` and `rootDaemonWins`. The older `gateClears` and `daemonClears` include all encounters.

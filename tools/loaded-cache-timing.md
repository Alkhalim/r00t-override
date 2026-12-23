# Loaded Cache timing study

This historical study used the timed version as its control. See the [combined charge and timing study](loaded-cache-combined.md) for the playable version.

Keep Sideband's visible roll. For a higher chance of seeing Cache at the final fight, favor installation there and pair it with an execution roll when possible. For a higher chance of seeing Cache at least once anywhere in a run, the one-charge version is the most conservative card change. It is less attractive if the priority is winning through damage. Use both the unmodified pilot and the timing-aware pilot when evaluating Underground. All changes to the card pool and to Driver rules in this study were temporary simulations. The browser version still used Runtime when these tests ran.

## Where the rerolls went

Of the first 144 balanced runs, 124 reached the final fight. In 45 of those the pilot had Loaded Cache in hand and never installed it. The same issue was the biggest source of missed triggers across all four sets.

| Outcome at the final fight | First set | Four sets |
| --- | ---: | ---: |
| Cache absent or spent after an earlier installation | 28 | 111 |
| Available but neither carried active nor drawn | 4 | 8 |
| Drawn but never active | 45 | 176 |
| Active but no execution roll while active | 6 | 31 |
| At least one roll while active, no reroll | 16 | 68 |
| At least one Cache reroll | 25 | 93 |
| **Reached the final fight** | **124** | **487** |

These categories are exclusive. The 111 unavailable cases include 85 missing copies and 26 fights with only spent copies. All 111 had an earlier installation. The draft pilot often replaces spent Drivers. Fights with an active Cache include copies carried in from a previous encounter.

The balanced pilot used Cache in 192 finals. It resolved a roll while Cache was active in 161 of those. Bad Sector, Unseal and the first paying Counterfeit roll during execution. Repeat and Double Exposure can add chances by replaying them. Sideband and Signal Wash have values revealed in hand. A visible minimum does not count.

The usual pilot scores queues using the middle face, so it sees no rerolls in its previews. Actual executions still roll normally. The probability-aware pilot evaluates every possible roll and target. On the first set, it raised triggering finals from 25 to 37 with balanced combat, and from 24 to 61 when prioritizing damage. This also changes how it plays other cards.

## Full-run results

Each strategy was tested on 576 seed and boss combinations. A triggering final means at least one reroll against the root boss, including a reroll of a non-damage card. The denominator for wins is all 576 runs. The denominator for triggering finals is the number of boss entries in that row. The damage pilot favors daemon kills while retaining gate exits.

| Strategy | Runs with any reroll | Triggering finals | Wins | Wins by daemon defeat | Damage pilot triggering finals | Damage pilot wins |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Current | 343 | 93/487 | 374 | 54 | 103/498 | 382 |
| Save every Cache for the final | 74 | 74/428 | 303 | 54 | 94/434 | 329 |
| Favor installation at the final only | 357 | 134/487 | 383 | 58 | 150/498 | 390 |
| Pair before the final, then favor installation | 346 | 128/476 | 374 | 56 | 185/472 | 371 |
| Make both Sidebands roll on execution | 474 | 110/476 | 328 | 36 | 139/447 | 348 |
| Replace one Sideband with a third Bad Sector | 388 | 103/492 | 372 | 66 | 132/474 | 373 |
| Tick only on cycles with a live execution roll | 453 | 124/495 | 381 | 56 | 127/487 | 375 |
| One charge, two patched | 451 | 144/498 | 379 | 62 | 142/494 | 380 |
| Two charges, three patched | 494 | 172/502 | 391 | 66 | 163/489 | 377 |

The paired pilot increased final-fight coverage but barely changed whether players saw a reroll at any point in the run. The single-charge option improved both. The third Bad Sector was a diagnostic swap that breaks the normal starter copy pattern. Moving Sideband's roll also changes target planning and the number of random draws, so its result includes those costs.

## Checks for excess power

For charges, the Driver spent one point only in cycles where that copy actually rerolled. The first low roll per cycle limit remained. Hardware bonuses, external Runtime drain, and the random damage payoff stayed unchanged. On the normal combat pilot, lock drafts won 399/576 at baseline, 401 with one charge and 400 with two. Random drafts won 273, 279 and 280 respectively.

With probability-weighted combat, the one-charge version had a smaller effect on the damage pilot. It shifted triggering finals by just one fight, and daemon victories fell by 13. The two-charge version increased the balanced win rate from 72.9% to 77.4%.

| Probability-weighted pilot | Runs with any reroll | Triggering finals | Wins out of 576 | Daemon wins |
| --- | ---: | ---: | ---: | ---: |
| Balanced, current | 425 | 154/518 | 420 | 83 |
| Balanced, paired timing | 420 | 192/509 | 410 | 81 |
| Balanced, one charge | 507 | 197/530 | 419 | 70 |
| Balanced, two charges | 535 | 217/539 | 446 | 89 |
| Damage, current | 491 | 202/505 | 417 | 239 |
| Damage, paired timing | 482 | 216/498 | 405 | 232 |
| Damage, one charge | 525 | 203/504 | 414 | 226 |
| Damage, two charges | 556 | 226/499 | 413 | 243 |

## Reproduction

Use Node 24 from the project directory.

```sh
node tools/playtest.mjs --runner underground --rank 0 --policy deliberate --paired-decisions --fixed-route --seed 731 --seeds 72 --boss-pair first --build gamble --tactic balanced --cache-plan pair-root --run-details --json
```

For each starting seed (731, 123059, 245387 and 367715), use 72 runs for the first boss pair and 36 each for the second and third. Each set reuses the first 36 seeds across pairs, with a stride of 1699. The 576 combinations are matched simulations using 288 distinct seeds. They do not measure human win rates.

- Compare `--cache-plan normal`, `hold`, `pair`, `root` and `pair-root`. Hold bars all pre-root installs. Pair requires an execution-roll card later in the proposed queue before the final. Root adds a small scoring preference to installing an inactive Cache at the final, stronger if a roll follows. Pair-root combines the latter two. A planned card may fail to resolve, so diagnostics count actual rolls.
- Use `--tactic purge` for the damage pilot and `--exact-rolls` for probability weighting. The timing settings only change automated planning.
- With `--run-details --json`, see `rows[0].cacheSummary` for totals and each run's `cache` array for encounter records. Rolls while active can include additional rolls after the cycle's first reroll.


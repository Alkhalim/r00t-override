# Loaded Cache with one charge and smarter installation

**Keep the charge and let the damage pilot install freely.** Requiring a roll in the same queue made sense when the timer was ticking. With charges, installing on a quiet cycle can save a slot in a later attack queue. A small installation incentive at the root boss alone worked best for the balanced pilot. No timing rule restricts a human player.

Loaded Cache starts with one Charge, two patched. It still rerolls only the first low execution roll per cycle and hits a random Daemon for the new value. The copy that rerolled pays one Charge at cycle end. Bonuses, drains and spending Runtime affect Charges. A saved installation keeps its existing count. Other Drivers still use Runtime.

## Probability-aware combat

Each row covers the same 576 Underground gamble runs. Damage wins end the final fight with all Daemons defeated and locks still closed. All other wins count as lock exits. Boss triggers count fights with at least one reroll, including non-damage rolls, divided by boss entries. Timed controls come from the [previous study](loaded-cache-timing.md). All one-charge rows were rerun with the playable rules.

| Pilot | Cache and timing | Wins | Damage wins | Lock wins | Boss triggers | Runs with a reroll |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | Timed, free | 420 | 83 | 337 | 154/518 | 425 |
| Balanced | Timed, paired + boss | 410 | 81 | 329 | 192/509 | 420 |
| Balanced | Charge, free | 419 | 70 | 349 | 197/530 | 507 |
| Balanced | Charge, paired | 396 | 70 | 326 | 182/513 | 451 |
| Balanced | Charge, boss only | 427 | 74 | 353 | 241/530 | 515 |
| Balanced | Charge, paired + boss | 400 | 69 | 331 | 230/513 | 467 |
| Damage | Timed, free | 417 | 239 | 178 | 202/505 | 491 |
| Damage | Timed, paired + boss | 405 | 232 | 173 | 216/498 | 482 |
| Damage | Charge, free | 414 | 226 | 188 | 203/504 | 525 |
| Damage | Charge, paired | 391 | 218 | 173 | 190/487 | 505 |
| Damage | Charge, boss only | 407 | 221 | 186 | 231/504 | 524 |
| Damage | Charge, paired + boss | 386 | 215 | 171 | 215/487 | 506 |

**Why the combined rule lost wins.** For the damage pilot, requiring a later execution roll before the boss cost 17 boss entries and 23 total wins versus free installation. Adding the boss incentive cost another five wins. Among the 479 combinations that reached the boss under both free and combined timing, the pilot won 392 with free timing and 381 with combined timing.

Of 226 damage wins with free timing, 18 became lock wins and 26 became losses under combined timing. In the other direction, 17 lock wins and 16 losses became damage wins. That is a net loss of 11 damage wins, largely from failed runs. Damage still accounted for 55.7% of combined wins, up from 54.6% with free timing. More boss rerolls did not reliably mean more kills.

The balanced pilot won 74.1% with the boss-only incentive against 72.9% with the original timed card. It still got nine fewer damage wins. Small differences across these matched simulations are suggestive and do not estimate human win rates.

### Results by seed group

Each cell gives total wins / damage wins out of 144. The damage pilot favors kills but can exit through locks.

| Pilot and timing | 731 | 123059 | 245387 | 367715 |
| --- | ---: | ---: | ---: | ---: |
| Balanced, free | 92 / 14 | 109 / 20 | 111 / 20 | 107 / 16 |
| Balanced, paired | 95 / 14 | 96 / 20 | 103 / 17 | 102 / 19 |
| Balanced, boss only | 94 / 17 | 108 / 20 | 112 / 20 | 113 / 17 |
| Balanced, paired + boss | 94 / 13 | 96 / 20 | 104 / 17 | 106 / 19 |
| Damage, free | 105 / 62 | 100 / 51 | 108 / 62 | 101 / 51 |
| Damage, paired | 95 / 56 | 96 / 51 | 102 / 61 | 98 / 50 |
| Damage, boss only | 102 / 60 | 101 / 53 | 105 / 58 | 99 / 50 |
| Damage, paired + boss | 93 / 55 | 96 / 51 | 99 / 58 | 98 / 51 |

### Middle-roll pilot

This pilot scores the middle face when choosing a queue. The real roll still happens at execution. The original timed and free one-charge controls are from the prior study.

| Pilot | Timed, free wins / damage | Charge, free wins / damage | Charge, paired + boss wins / damage | Combined boss triggers |
| --- | ---: | ---: | ---: | ---: |
| Balanced | 374 / 54 | 379 / 62 | 367 / 60 | 177/477 |
| Damage | 382 / 216 | 380 / 210 | 373 / 226 | 182/473 |

## Reproducing the one-charge runs

```sh
node tools/playtest.mjs --runner underground --rank 0 --policy deliberate --paired-decisions --fixed-route --seed 731 --seeds 72 --boss-pair first --build gamble --tactic purge --cache-plan pair-root --exact-rolls --run-details --json
```

For each starting seed in the table, run 72 first-pair and 36 each second- and third-pair simulations. The seed stride is 1699. Pairs reuse the first 36 seeds, so the 576 combinations contain 288 distinct seeds. Use `balanced` or `purge` for tactics. Omit `--exact-rolls` for middle-roll combat.

- `normal` lets the pilot choose freely.
- `pair` requires a later execution-roll card in the same queue before the boss.
- `root` favors installing an inactive Cache in the final encounter, especially with a later roll. It leaves earlier decisions alone.
- `pair-root` combines the two.

The JSON includes `cacheSummary` and per-run `driverInstalls` with active cycles, firing cycles and whether each copy was spent.

## Which Drivers run out before they help?

The first set of 144 seed and boss combinations was repeated with mixed, lock and damage drafting for each of the four classes. The 1,728 runs use the standard deliberate pilot. Each installation counts once. A firing cycle has at least one actual effect from that copy, including automatic effects on entry and refresh. One Driver can hit several times in one cycle. Silent installations include those still active when the run ended. The exhausted column isolates copies that actually ran out, including drains.

| Driver | Silent / installed | Silent / exhausted | Cycles with an effect / active |
| --- | ---: | ---: | ---: |
| Quiet Channel | 0/335 | 0/333 | 992/992 |
| Parity Wall | 0/21 | 0/17 | 67/67 |
| Castle Rook | 31/313 | 10/257 | 590/842 |
| Phase Lock | 43/463 | 41/439 | 718/1017 |
| Loop Deck | 5/409 | 5/402 | 924/1320 |
| Backbeat | 15/359 | 0/281 | 833/1121 |
| Residue | 6/493 | 5/484 | 1056/1473 |
| Loaded Cache, one charge | 60/249 | 9/118 | 296/1180 |
| Surge Limiter | 6/16 | 4/13 | 18/67 |
| Reflow | 0/1 | 0/1 | 3/3 |
| Dead Air | No installs | — | — |

These counts measure visible contributions. Gaining Mask or Buffer can still be wasted. An unused charge may also occupy a deck slot for the rest of a run. With Loaded Cache, 51 of the 60 silent installs were still active at the end.

### Alternative rules tested outside the game

Each row used 432 matched runs per version, with the same three drafting strategies and first seed group. Castle Rook and Phase Lock were drafted normally. Dead Air, Surge Limiter and Reflow were too rare in natural drafts, so each was guaranteed as the first card acquisition in both control and experiment, allowing rare cards in that test only. That changes the opportunity cost of the pick. Compare across a row only.

Experimental copies started with one or two charges, plus one when patched. They spent one at the end of a cycle with any contribution from that copy. Multiple qualifying hits or blocked reports that cycle cost only one. Socket, external drains and all other Drivers kept their normal rules. These tests left the standard pilot in control of installation. Its choices can change with the card rules.

| Driver and class | Wins with Runtime | Wins with one | Wins with two | Silent installs, Runtime → two |
| --- | ---: | ---: | ---: | ---: |
| Dead Air, Corpo | 189 | 187 | 202 | 219/416 → 65/400 |
| Surge Limiter, Corpo | 217 | 189 | 206 | 185/376 → 80/343 |
| Surge Limiter, Spec Ops | 228 | 231 | 243 | 70/342 → 35/286 |
| Castle Rook, Corpo | 215 | — | 216 | 31/313 → 26/307 |
| Phase Lock, Spec Ops | 229 | — | 246 | 43/463 → 3/488 |
| Reflow, Biohacker | 263 | — | 263 | 0/555 → 0/541 |

**Dead Air** is the strongest candidate for a separate trial. It needs a report, enough Mask to block the whole report and some Trace to remove. With two charges, the number of exhausted copies that never helped fell from 202/382 to 27/296. The two-charge variant gained 37 wins and lost 24 on matched runs. One charge reduced silent installs to 118/373 with almost flat wins. Try one if keeping power stable is the priority. Check natural rare rewards and the other seed sets before adopting two.

**Surge Limiter** pays only on Overload and cannot reduce the cost of the queue that installs it. With two charges, Corpo lost 11 wins while Spec Ops gained 15. **Phase Lock** already fired on 71% of active cycles and two charges increased Spec Ops wins by 17. Keep those timed for now. Castle Rook changed one net win. Reflow contributed every time it was installed in its forced test. The frequent automatic and link effects have little evidence of a timing problem.

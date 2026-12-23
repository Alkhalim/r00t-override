# Corpo damage decks with Surge Limiter

**Keep the two-charge version. Prioritize Brace and favor daemon kills when testing Corpo damage drafts.** On matched runs the baseline lost 15 wins when the timer became charges. With a damage-first pilot that valued Brace, the charged version won 11 more than the timer. The small differences between Driver versions could be seed noise. The improvement from piloting was much larger.

Surge Limiter is the only gameplay change. It starts with two Charges, three patched, plus one with Socket. Overload is paid before the installation queue. From the following cycle, only the copy that reduces the cost from 2 Strain to 1 pays a Charge. Surge Coil has priority. Like the other charged Drivers, the counter is affected by Runtime effects. An existing installation keeps the number shown in the save.

## Comparing the pilots

Each row uses the same 576 rank-zero Corpo runs with Surge Limiter forced as the first acquisition. The run can end through locks or daemon kills. Damage wins mean the final fight ended with locks still closed. A damage draft alone does not change how the pilot scores combat.

| Pilot or test | Timer wins | Charge wins | Charge damage wins | Charge Strain losses | Boss entries with charges |
| --- | ---: | ---: | ---: | ---: | ---: |
| Standard pressure draft, balanced combat | 240 | 225 | 162 | 317 | 341 |
| Value a new Limiter like the timer | — | 226 | 166 | 317 | 348 |
| Offset the pilot’s 0.2 penalty for spending a Charge | — | 222 | 163 | 316 | 341 |
| Both scoring adjustments above | — | 226 | 166 | 315 | 348 |
| Penalize four-slot queues by 0.5 | 244 | 264 | 184 | 282 | 361 |
| Sample 72 queue orderings instead of 36 | 285 | 287 | 206 | 266 | 385 |
| Favor kills at the final fight only | 270 | 258 | 250 | 296 | 341 |
| Favor kills throughout | 291 | 299 | 293 | 264 | 373 |
| Prioritize Brace in drafts and patches | 266 | 274 | 216 | 243 | 374 |
| Prioritize Brace and Indemnity | 255 | 259 | 214 | 259 | 359 |
| Favor kills and prioritize Brace | 349 | **360** | **358** | 203 | 430 |
| Favor kills and prioritize both defenses | 336 | 353 | 352 | 207 | 428 |

- **Combat decisions.** The balanced pilot estimates whichever exit is shorter each cycle. Changing only the final encounter to favor killing Daemons kept the same 341 boss entries and pre-fight snapshots. It turned 50 losses into wins and 17 wins into losses. Across the run, favoring kills gives 75% weight to attack distance and 25% to the nearer exit. It leaves lock exits legal.
- **Draft decisions.** Only 20/576 baseline end decks kept Brace. The pilot values damage synergies so highly that it routinely replaces this guaranteed defense. Simply excluding Brace from removal when another card was eligible gave 251 wins. Valuing it for both removal and patching gave 274. With kill-focused combat, 294 of 576 final decks had patched Brace. The combined pilot took more Overloads (3,470 versus 2,675) while losing to Strain 114 fewer times. It could finish threats and defend itself.
- **Reliability.** The four 144-run groups gave 59/62/48/56 baseline wins and 99/90/87/84 with the combined pilot. That pilot gained 191 wins and lost 56 on matched runs. Resampling whole seeds with their repeated boss combinations gave an approximate 95% interval of +17.4 to +29.5 percentage points for the improvement. The same pilot’s charge-versus-timer difference was +1.9 points, with an interval of −0.7 to +4.8. The intervals are exploratory, using 6,000 bootstrap resamples without adjustment for multiple tests.

## How much does the first draft matter?

The forced Limiter test gives up a real card pick. With kill-focused combat and both defenses prioritized, the following first choices resulted in different decks.

| First acquisition | Wins | Damage wins | Final decks with Knight Fork and Chess Blade |
| --- | ---: | ---: | ---: |
| Surge Limiter | 353 | 352 | 460 |
| Parity Wall | 367 | 361 | 479 |
| Knight Fork | 397 | 391 | 576 |
| Chess Blade | 384 | 381 | 576 |
| Normal offers and picks | 395 | 389 | 576 |

With the Brace-only scoring option and kill-focused combat, normal offers yielded 398 wins including 388 by damage, versus 360 and 358 with Limiter forced. The normal-offer pilot prioritizing both defenses never installed Limiter in the table above. This tests the opportunity cost of forcing a utility pick at the start. It does not show that taking Limiter later, after assembling the combo, is bad.

## Experimental card changes

Each change was tested separately in memory. All rows use two charges and the same forced first Limiter. The stronger pilot here prioritizes both defenses and favors kills. The lock pilot uses balanced combat.

| Change | Standard damage draft | Stronger damage pilot | Corpo locks |
| --- | ---: | ---: | ---: |
| None | 225 | 353 | 284 |
| Chess Blade’s Fault follow-up hits for 3 instead of 2 | 239 | 364 | 288 |
| Settlement gains 1 Buffer when spending 2 Mask | 251 | 375 | 305 |
| Proxy Revolver gains 1 Buffer on a charged shot | 250 | 379 | 288 |

Proxy Revolver was the most selective candidate. Settlement increased lock wins almost as much as damage-draft wins. Given the pilot gains and strong results without a forced first pick, none of these buffs went into the playable build.

As controls, the timer and new charges reproduced the earlier Corpo lock results of 272 and 284, and Spec Ops pressure results of 286 and 293. The experimental buffs affect Corpo cards only.

## Reproduction

```sh
node tools/playtest.mjs --runner corpo --rank 0 --policy deliberate --paired-decisions --fixed-route --seed 731 --seeds 72 --boss-pair first --build pressure --first-draft limiter --tactic purge --corpo-defense brace --run-details --json
```

Use starting seeds 731, 123059, 245387 and 367715. Per group use 72 first-pair runs and 36 each for the second and third boss pairs. The stride is 1699 and each of the other pairs reuses the first 36 seeds. The 576 combinations contain 288 distinct seeds. They measure automated play on fixed routes.

- Compare `--tactic balanced`, `root-purge` and `purge`. The two damage-focused modes retain gate exits.
- The new `--corpo-defense normal|brace|both` option applies only to Corpo pressure drafts. Normal keeps prior behavior. Brace values Brace at 9. Both gives Brace and Indemnity the same six-point synergy bonus as core attacks. These scores influence drafts, removals and patches. Human choices are unchanged.
- Omit `--first-draft limiter` for normal drafting. The prior 4/6 Runtime control, modified queue sampling and experimental card rules were simulation-only. See the [earlier Surge Limiter study](surge-limiter-study.md) for the controls.


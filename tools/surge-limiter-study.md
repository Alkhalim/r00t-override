# Surge Limiter and Dead Air

This study predates the two-charge release. See the [Corpo damage and Limiter follow-up](corpo-limiter-study.md) for the current rules and matched pilot tests.

**The original Corpo loss was sensitive to the pilot and the seed group.** With two charges, the first 432 runs dropped from 217 to 206 Corpo wins. Spec Ops improved from 228 to 243. Across four groups, Corpo gained three wins overall and Spec Ops gained 28. Corpo’s damage drafts remained weaker.

**Recommendation.** Keep the timer if class balance is the only goal. If the goal is to make the Driver contribute more reliably, try two charges, three patched, and use the timer score as a second check when testing. The number of silent installations fell from 740/1,538 to 326/1,355 for Corpo and from 270/1,393 to 137/1,181 for Spec Ops. Silent means no discount before the copy was spent or the run ended. Three charges raised both win rates by about four points. One charge lost ground for both classes.

## What changed when we gave the card charges?

The timed Limiter lasts four cycles including installation. Overload is paid before any queued card resolves, so an unpatched copy normally has just three future chances. Surge Coil already discounts the first Overload of each layer and takes priority. A charged copy waits through these cycles without spending a charge.

**Spec Ops has more opportunities.** With the original timer, Spec Ops overloaded 13,534 times in 33,989 cycles (39.8%). Corpo overloaded 8,300 times in 33,710 cycles (24.6%). After excluding Surge Coil discounts, that leaves 10,243 and 5,169 opportunities respectively. Spec Ops has a 21 Strain limit against Corpo’s 17. These runs mix the effects of rig, starter deck, class limits and tactics, so they cannot isolate a particular class perk.

**The pilot discounts a low counter.** It treats two future discounts as worth less than three remaining cycles. With two charges it delayed or skipped the first install relative to the timer in 448 Corpo runs and 392 Spec Ops runs. On those runs the net change was −17 and −10 wins. On runs with the same installation timing, the net change was +20 and +38. These are descriptive splits. A separate scoring-only test held the rules fixed to check causation.

**The first sample exaggerated the divide.** On the original 432 Corpo runs, leaving the timer alone and scoring it like two charges reproduced the drop to 206 wins. Giving two charges the timer’s installation score raised wins to 222. Spec Ops won 232 and 242 respectively in those checks. In the actual two-charge comparison the first group’s Corpo Strain losses stayed at 185 and triangulations rose from 30 to 41. The first loss of 11 wins was entirely accounted for by more Trace defeats on net.

**More discounts can lead to more spending.** Across all sets, two charges raised Corpo discounts from 1,163 to 1,657. Corpo used Overload 186 more times and spent just 84 less Strain on Overload in total. Spec Ops received 11 fewer Limiter discounts but used Overload 164 fewer times and paid 329 less Strain. Other choices changed too, including which queues the pilot played. A discount counter alone is a poor proxy for survivability.

## Reading the results

Each configuration below covers the same 1,728 runs per class across 288 distinct seeds. The seed groups start at 731, 123059, 245387 and 367715. The last column gives the net change in win rate versus the timed control, with an approximate 95% paired bootstrap interval in percentage points. The bootstrap resamples whole seeds with their repeated boss and draft combinations, 6,000 times. It describes variation across the tested seeds. It does not measure human play or correct for trying several variants.

The table reports wins by group. “Timer score” means the pilot values a newly installed charged Limiter as highly as a timed one. “Charge score” is the reverse experiment on the unchanged timer.

| Class and version | 731 | 123059 | 245387 | 367715 | Total wins | Change in points (95% interval) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Corpo, timer | 217 | 208 | 181 | 210 | 816 (47.2%) | — |
| Corpo, timer with two-charge score | 206 | 204 | 185 | 205 | 800 (46.3%) | -0.9 (-2.7 to 0.8) |
| Corpo, one charge | 189 | 206 | 182 | 176 | 753 (43.6%) | -3.6 (-6.4 to -0.9) |
| Corpo, one charge with timer score | 210 | 216 | 179 | 196 | 801 (46.4%) | -0.9 (-2.3 to 0.5) |
| Corpo, two charges | 206 | 222 | 186 | 205 | 819 (47.4%) | 0.2 (-2.3 to 2.6) |
| Corpo, two charges with timer score | 222 | 226 | 185 | 210 | 843 (48.8%) | 1.6 (-0.2 to 3.4) |
| Corpo, three charges | 224 | 244 | 191 | 223 | 882 (51.0%) | 3.8 (1.8 to 5.9) |
| Spec Ops, timer | 228 | 195 | 239 | 225 | 887 (51.3%) | — |
| Spec Ops, timer with two-charge score | 232 | 184 | 231 | 218 | 865 (50.1%) | -1.3 (-3.0 to 0.4) |
| Spec Ops, one charge | 231 | 192 | 229 | 213 | 865 (50.1%) | -1.3 (-4.0 to 1.3) |
| Spec Ops, one charge with timer score | 230 | 187 | 236 | 224 | 877 (50.8%) | -0.6 (-2.3 to 1.1) |
| Spec Ops, two charges | 243 | 203 | 241 | 228 | 915 (53.0%) | 1.6 (-0.5 to 3.7) |
| Spec Ops, two charges with timer score | 242 | 201 | 250 | 233 | 926 (53.6%) | 2.3 (0.7 to 3.8) |
| Spec Ops, three charges | 255 | 216 | 246 | 241 | 958 (55.4%) | 4.1 (2.3 to 5.9) |

## Differences by draft

Each entry is wins out of 576. “Damage” means the pilot prioritized damage cards in the draft. It could still win through locks.

| Class and version | Mixed | Locks | Damage |
| --- | ---: | ---: | ---: |
| Corpo, timer | 304 | 272 | 240 |
| Corpo, two charges | 310 | 284 | 225 |
| Corpo, two charges with timer score | 323 | 294 | 226 |
| Corpo, three charges | 335 | 298 | 249 |
| Spec Ops, timer | 332 | 269 | 286 |
| Spec Ops, two charges | 350 | 272 | 293 |
| Spec Ops, two charges with timer score | 350 | 285 | 291 |
| Spec Ops, three charges | 360 | 297 | 301 |

The damage-focused Corpo decline persisted even with the score adjustment. In this subgroup, Strain defeats rose from 305 to 317 and Trace defeats rose from 31 to 34. This subgroup result is exploratory. The two-charge rule alone does not explain the original class gap.

Two additional first-group checks changed only the timer length or the pilot’s valuation. One extra cycle gave Corpo 209 and Spec Ops 239 wins. Keeping four cycles and valuing a fresh installation as just one remaining unit gave 193 and 228 wins respectively.

## Reproducing the comparison

Using Node 24, run from the project directory.

```sh
node tools/playtest.mjs --runner corpo --rank 0 --policy deliberate --paired-decisions --fixed-route --seed 731 --seeds 72 --boss-pair first --build mixed --first-draft limiter --run-details --json
```

- Repeat for Spec Ops (`specops`) and for `breach` and `pressure`. For each starting seed, run 72 first-pair and 36 each second- and third-pair simulations. The seed stride is 1699. Each group has 432 runs per class. Boss pairs and drafts reuse seeds.
- Keep Surge Limiter as the guaranteed first acquisition in every arm. This compares rules for runs that get the card. The results are conditional on that pick, as in the [original Driver study](loaded-cache-combined.md). A player can skip it in a normal draft.
- Runtime starts at four, six patched. The longer timer starts at five, seven patched. Charge experiments start with the listed count plus one if patched. At cycle end, debit only a copy that actually discounted Overload. Keep Socket, Surge Coil, extra drains and all other card rules unchanged. The installation queue pays Overload before Drivers resolve. Surge Coil takes priority on the first Overload of a layer. Two discounts never stack.
- The pilot scores each remaining Driver unit at 0.2, capped by its estimate of remaining turns, with a 0.14 installation cost. To isolate scoring, change only the new Limiter’s contribution to the preview score. Give the timer a two-charge score of two units or three patched, or give the two-charge version the timer’s post-install score of three units or five patched. Both include the Socket bonus and use the same remaining-turn cap. Existing copies retain their natural valuation. The very low valuation trial scores a newly installed timer as one unit. None of these experiments reads future hands.
- Variants were applied in memory during testing. At the time of this study the playable version retained the four-cycle Surge Limiter. The charge change to Dead Air is live in the local build.

## Dead Air check

The playable version starts with one Charge or two patched. Each fully blocked report can remove one Trace. Each contributing copy spends just one Charge at the end of the cycle regardless of the number of reports. No Trace removed means no Charge spent. Hardware, external Runtime changes and saved counters work like Loaded Cache.

With Dead Air forced as the first acquisition in the original 432 Corpo runs, the implemented card reproduced the earlier experiment exactly. It won 187 runs versus 189 with the old timer. Of 373 installations, 118 never removed Trace (31.6%), down from 219 of 416 (52.6%). The forced rare test allowed Dead Air in the first draft for testing only.

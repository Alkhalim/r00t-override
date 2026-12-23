# Underground balance check

The sequencing update took lock drafts from 83 to 109 wins and gamble drafts from 82 to 93. Both Sideband and the second Crack helped. Their effects depend on the rest of the deck.

## What caused the jump?

Wins out of 144 seed and boss combinations per draft. Each change below starts from the sequencing update, before the Overprint adjustment.

| Change | Lock | Gamble |
| --- | ---: | ---: |
| No change | 109 | 93 |
| Remove Sideband's bonus after a Driver | 91 | 85 |
| Give only +1 damage instead of +2 after a Driver | 98 | 88 |
| Remove just the point of Mask after a Driver | 108 | 89 |
| Replace the extra Crack with Repeat | 98 | 84 |
| Replace the extra Bad Sector with Afterimage | 100 | 91 |
| Restore the earlier Sideband draft preferences | 111 | 93 |
| Reduce only the unpatched Overprint combo to 2 locks | 102 | 96 |
| **Reduce both Overprint combos by 1 lock and allow Drivers to set them up** | **98** | **94** |

Sideband's damage helps lock decks because root bosses protect two locks until they reach half Integrity. Removing its Driver bonus turned 20 lock wins into losses and recovered only two. Strain losses rose from 32 to 45. Removing only the Mask bonus barely moved the total.

Crack can start an Operator chain and either attack or open the gate. A five-card hand from the twelve-card starter contains at least one Crack 68% of the time with two copies, up from 42% with one. Switching back to Repeat lost 31 wins and recovered 20. The bigger swing in both directions makes Crack's net effect less consistent across seeds.

The separate reversions overlap. Starting from the older deck instead, adding only the second Crack took lock wins from 83 to 99, enabling only the Sideband Driver combo took them to 96, and adding only the second Bad Sector took them to 87.

## Chosen adjustment

Lock drafts resolved Overprint 458 times against 156 for gamble drafts. Overprint now opens 1 lock, or 2 immediately after an Operator or newly installed Driver. Patching it adds 1 lock in either case. Before this change, only an Operator could prime it, for 3 locks or 4 patched. Sideband and the starter remain unchanged.

| Check | Lock wins | Gamble wins | Gamble final wins by daemon defeat | Random draft wins |
| --- | ---: | ---: | ---: | ---: |
| Original seeds | 109 → 98 | 93 → 94 | 15 → 13 | 61 → 56 |
| Fresh seeds | 111 → 103 | 90 → 93 | 15 → 17 | 73 → 74 |
| Original seeds with probability-weighted queues | 118 → 107 | 102 → 104 | 19 → 20 | — |

On the original seeds, the new rule lost 19 lock wins and gained 8. Gamble lost 4 and gained 5. The small gamble differences look consistent with stable performance. Most gamble victories still end at the gate. These are automated comparisons, and the same seeds appear under several boss pairings.

## Reproducing the selected rules

Use the following command for the first group. Repeat with `--boss-pair second` and `third` at 36 runs each, keeping the same starting seed. The three pairs are Arbiter/Pylon, Undertow/Choir and Pendulum/Crown. The seed step is 1699.

```sh
node tools/playtest.mjs --runner underground --rank 0 --policy deliberate --paired-decisions --fixed-route --seed 731 --seeds 72 --boss-pair first --build breach --run-details
```

Use `--build gamble` or `--build random` for the other drafts. The combat pilot is the same across builds. The fresh set starts at 123059. For probability-weighted queues, use seed 731 and add `--exact-rolls` to score all roll branches instead of estimating the middle roll. Actual combat uses seeded rolls in both modes.


# Purger matchup study

**The Corpo versus Spec Ops gap fell from 28.6 to 7.2 percentage points on the original seeds.** An independent set reduced the gap from 25 to 8.3 points. The shipped change leaves Breach Rig, runner stats, all cards and other mini-bosses unchanged.

## Why the original split was large

Each row measures actual play on the original seeds among runners who entered this fight. Headroom means how much more Strain would cause defeat. Damage columns count net Strain after defenses, excluding card costs and the Watchdog. Purger may take several actions over the encounter.

| Class | Entrants | Strain headroom | Cycles | Strain from Purger | Strain from escorts | Losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Corpo | 70 | 10.8 | 4.6 | 1.8 | 4.1 | 20 |
| Underground | 71 | 11.1 | 3.6 | 1.0 | 2.4 | 10 |
| Spec Ops | 71 | 13.4 | 4.1 | 1.1 | 2.4 | 0 |
| Biohacker | 72 | 14.8 | 4.1 | 1.9 | 5.0 | 4 |

* All 20 Corpo losses came from Strain. Ten occurred in 27 visits to Snapshot Vault. The Mirror punished gate targeting while the Coil charged up. Seven more occurred in 11 visits to Replica Pool, where the Spooler could prolong the fight by repairing its allies.
* The original Purger spent one partial Trace to increase its hit from 2 to 3. Using up Trace also took pressure off Spec Ops’ short Trace bar. Its first hit each cycle grants Buffer and the second opens a lock. Removing just the Buffer reward caused two Spec Ops losses. Removing just the lock reward caused four and increased encounter length from 4.1 cycles to 4.7. Removing just the third-hit Mask reward caused none. With all three disabled only during this encounter, Spec Ops lost seven. These separate replays are not additive.
* Corpo's starter program generates Mask frequently through Diplomatic Seal, Audit and Quiet Channel. That normally does little against an attack that deals Feedback. The original Snapshot Vault already let Mask block the mini-boss, but left the escorts untouched. Its escorts averaged 6.4 Strain against Corpo and 3.1 against Spec Ops.

## Selected changes

Purge spends one partial Trace and deals 3 Strain. With an empty Trace bar it deals 2. Each Mask absorbs one point. Buffer is preserved for escorts and Watchdog pulses. Purge never removes a ping. Jam prevents both sides of the exchange.

Only Purger’s routes have changed. The Warden replaces Mirror in Snapshot Vault, so the final lock can still be held without reflecting every gate command. Uplink replaces Spooler in Replica Pool, so players must budget Mask across Purge and an incoming report. This trade reduced average escort damage against Corpo to 2.6. Spec Ops now takes 2.2 Strain directly from Purger on average.

## Matched trials

The first four numeric columns are **deaths during the mini-boss encounter**. Wins include the remaining Consensus and Red Choir fights. Several variants made this encounter too forgiving for Underground and Biohacker despite respectable full-run difficulty. Keeping Warden provided a closer matchup with some risk for all four classes.

| Rule or diagnostic | Corpo | Underground | Spec Ops | Biohacker | Full wins / 288 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original | 20 | 10 | 0 | 4 | 139 |
| Original with Breach Rig disabled only here | 20 | 10 | 7 | 4 | 135 |
| Report 3 when Trace is empty | 21 | 9 | 0 | 5 | 131 |
| Alternate strikes and reports of 5 | 13 | 5 | 1 | 4 | 123 |
| Only Mask blocks Purge, original escorts | 15 | 10 | 4 | 10 | 129 |
| Revised escorts only | 17 | 6 | 0 | 1 | 145 |
| Mask only, Surveyor and Uplink | 3 | 3 | 4 | 2 | 134 |
| Mask only, Bulwark and Uplink | 8 | 4 | 3 | 3 | 136 |
| Bypass Buffer only with Trace, Warden and Uplink | 10 | 8 | 4 | 4 | 124 |
| **Shipped • Mask only, Warden and Uplink** | 10 | 9 | 5 | 4 | 125 |
| Second set • original | 18 | 7 | 0 | 8 | 134 |
| Second set • shipped | 9 | 8 | 3 | 5 | 132 |

Second-set arrivals were 72 Corpo, 72 Underground, 72 Spec Ops and 71 Biohacker. Across both sets the fight claimed 67 of 571 arrivals before the change and 53 afterward. The combined run win rate moved from 273/576 (47.4%) to 257/576 (44.6%). The runs remain vulnerable to later attrition. On the first set, deaths in layer 5 moved from 35 to 41 and at Root from 76 to 90. The damage drafting plan went from 48 to 39 full wins out of 96 in that set, so that plan merits attention in further runs.

## Method

The pilot uses rank 0, the fresh equipment pool and the same route rolls. Each set tests 24 seeds spaced 1699 apart, four runners and random, lock and damage drafting. Combat uses the deliberate pilot in all three plans. The comparison checked matching arrival states including the deck, hardware, route, turn count, Strain, Trace and pings. The second starting seed was held back from the first round of tuning. These are pilot outcomes, not human win probabilities. Counts are more informative than fine percentage differences at this sample size.

Run from the source directory with Node 24. Use the previous build to reproduce the original outcome counts. The current build also logs mini-boss contributions under `miniEntry` with run details enabled.

```powershell
foreach ($seed in 731,91357) {
  foreach ($plan in 'random','breach','pressure') {
    node tools/playtest.mjs --seed $seed --seeds 24 --policy deliberate --paired-decisions --fixed-route --boss-pair seventh --build $plan --run-details --checkpoints --json
  }
}
```

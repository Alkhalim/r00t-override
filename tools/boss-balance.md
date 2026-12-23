# Boss balance study

The original 24 seeds start at 731 and increase by 1699. Each seed runs once per class and drafting plan, using a deliberate combat pilot, rank 0, the fresh equipment pool and fixed route rolls. This gives 96 runs per plan and 288 per row. The same seeds recur across rows. The percentages describe this pilot on these routes. They cannot establish human win rates.

## Outcomes

| Roster | Wins | Rate | Lost on 1–3 | Lost on 4 | Lost on 5 | Lost at Root | Of Root entrants lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous build | 118 / 288 | 41.0% | 0 / 0 / 4 | 15 | 27 | 124 | 124 / 242 (51.2%) |
| Arbiter + Black Pylon | 121 / 288 | 42.0% | 0 / 0 / 4 | 24 | 52 | 87 | 87 / 208 (41.8%) |
| Undertow + Red Choir | 120 / 288 | 41.7% | 0 / 0 / 4 | 31 | 43 | 90 | 90 / 210 (42.9%) |
| Pendulum + Crown Index | 127 / 288 | 44.1% | 0 / 0 / 4 | 32 | 33 | 92 | 92 / 219 (42.0%) |

The first four route-entry hashes matched the previous build in every class and plan. These cover the seed, random state, path, damage, Trace, pings, finances, deck, equipment, Drivers, spent cards and turn count through the end of layer 3. In the first pairing 41 former losses turned into wins and 38 wins became losses. The small net change hides real differences in how those runs played out.

## Drafting plans

Each cell lists wins in the order random / locks / damage. Each class gets 24 attempts per plan.

| Roster | Corpo | Underground | Spec Ops | Biohacker | Total per 96 |
| --- | --- | --- | --- | --- | --- |
| Previous build | 6 / 12 / 10 | 7 / 12 / 14 | 7 / 8 / 13 | 8 / 10 / 11 | 28 / 42 / 48 |
| Arbiter + Black Pylon | 7 / 10 / 9 | 6 / 15 / 13 | 7 / 14 / 13 | 5 / 13 / 9 | 25 / 52 / 44 |
| Undertow + Red Choir | 5 / 11 / 6 | 7 / 14 / 13 | 3 / 10 / 12 | 9 / 20 / 10 | 24 / 55 / 41 |
| Pendulum + Crown Index | 6 / 10 / 18 | 10 / 19 / 13 | 7 / 9 / 9 | 6 / 15 / 5 | 29 / 53 / 45 |

## Design changes

* Combat layer 4 is stop 6 of 9. A mini-boss replaces an ordinary defender on every route, including the vault. Regular routes have one more lock. Arbiter tests the last two queued cards. Undertow reads slot count. Timing the half-gate jam on Pendulum’s heavy strike also interrupts an escort.
* Non-vault layer 5 routes now have reinforced defenders. The Watchdog asks for 4 locks or 6 Integrity. Snapshot Vault on layer 4 gets a softer pulse.
* The final layer drops the blanket attack and report bonus. Its Watchdog deals 3. Black Pylon retains its two protocols. Red Choir loses power with every escort removed and switches to Trace when alone. Crown Index changes from gate control to Trace at half Integrity.
* Each boss track advances separately after a kill or gate victory. The next unseen opponent is guaranteed on the next run. Once a track is complete, the seed chooses from its full roster. Existing wins count for Black Pylon. These tests hold the pairing fixed to isolate differences, so the results do not cover every mixed pairing.

## Pilot and tuning checks

With the original pilot, the timed jam reduced Pendulum losses from 45 to 32. Before the final Crown tuning, that pilot won 121 runs against the first pairing, 117 against the second and 121 against the third. The pilot had been valuing the two held locks on Black Pylon alone. Giving all Root bosses the same target priority and accounting for the held locks in route scoring changed those totals to 121, 120 and 148. This correction leaves the old baseline and the first pairing unchanged.

With Shunt as escort, raising Crown’s Feedback by one gave 143 wins. Adding two Integrity instead also gave 143. Raising both Feedback and Trace gave 142. Keeping Crown’s original stats and changing its escort gave 137 with Mirror, 168 with Wirehound and 127 with Latch Moth. The selected Latch Moth pairing created a different defensive test. Trace caused 78 of 92 Crown defeats, versus just 2 of 90 Red Choir defeats. Shunt remains part of Red Choir’s team. On the shipped rosters the original pilot won 121, 117 and 109 runs respectively. The corrected pilot won 121, 120 and 127. Crown’s results are particularly sensitive to target priority. In the corrected pilot’s damage plan, Corpo won 18/24 against the last pairing while Biohacker won 5/24. That class spread deserves a larger independent sample before further tuning.

## Reproduction

Run from the project directory using Node 24. Each command prints the per-run records and the checkpoint hashes. Use the same command without the boss option on the pre-change build to reproduce the original baseline.

```powershell
foreach ($pair in 'first','second','third') {
  foreach ($plan in 'random','breach','pressure') {
    node tools/playtest.mjs --seed 731 --seeds 24 --policy deliberate --paired-decisions --fixed-route --build $plan --boss-pair $pair --run-details --checkpoints --json
  }
}
```


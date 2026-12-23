# R00T Override · Score review

## Studio sessions

The **Studio sessions** player compares the preceding adaptive score with the new performance on five cues. Each pair follows the same scripted board changes. The first tab also plays the reference. The **Auditions** tab compares the two initial submissions. All clips are matched to −19 LUFS within 0.1 LU.

The composers used the same Glass Furnace parts and the original 29 recordings. Onyx focused on connected notes, changing tone with effort, and alternating bow strokes. Silk separated the players into three rows with different early reflections and staggered section entrances. The independent reviewer picked Silk. The composers split their votes. The final game combines Silk’s stage with Onyx’s note connections, expressive filtering and low-string buildup.

The second pass uses 76 recordings from [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e). The extra material includes quieter bows, short trombone and horn attacks, additional pitches, different snare hits and crash cymbals. Glass Furnace keeps the metal pulse in front and brings a low tremolo through the gap around 20 seconds. At the final return, the horns ease off to give the high melody room.

| Glass Furnace comparison | Side energy relative to mid | Peak above RMS | Mono change |
|---|---:|---:|---:|
| Previous | −8.6 dB | 14.5 dB | −0.6 dB |
| Onyx | −8.3 dB | 14.5 dB | −0.6 dB |
| Silk | −7.7 dB | 14.5 dB | −0.7 dB |
| Final | −5.2 dB | 13.9 dB | −1.1 dB |
| Red | −1.0 dB | 15.7 dB | −2.5 dB |

Measured over 36.36 seconds of 44.1 kHz stereo PCM before preview encoding. The width measure compares the energy of the channel difference to that of the channel sum. Mono change compares the averaged channels with stereo RMS. These are listening aids. They do not measure artistic quality. The new mix spreads the orchestra further while keeping the low synth and kick central. The reference still has more space between its layers, a wider low end and larger transient peaks. Repeated game phrases can still reveal the limited number of recorded attacks.

[‘Red’ by Scott Buckley](https://www.scottbuckley.com.au/library/red/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · www.scottbuckley.com.au. The listening player uses a level-matched excerpt from 1:35 to about 2:11 with a short fade. Only the player includes this recording. The game uses its own music.

The live check verified all 76 samples and rendered the 19 openings at 44.1 and 48 kHz. At 44.1 kHz, the test passages peaked at 0.836 and the largest mono loss was 1.33 dB. The production bank is 4.45 MB on disk.

## Previous adaptive score

The standalone **Score lab** compares 20 bars at a time. Use **A** and **B** to switch on the same beat. The samples are matched to −19 LUFS. The actual game uses the live Web Audio mixer, including the player's music volume and space for critical warnings.

Two composers wrote competing Glass Furnace arrangements for the same 132 BPM encounter. Each critiqued both takes, and a third reviewer heard them without knowing who wrote which. All three picked **Nickel**. Its opening signal returns as a high melody while the fight is still in progress. **Copper** left more space around the opening and eased off earlier. You can hear both in **Auditions**. The final version gives the opening more space, keeps a low double beat under the danger break and lets the last phrase crest before the fight ends.

The scripted comparison starts with four bars of planning, six of engagement, six of danger and four of closing in. **Two paths** changes only the preferred strategy at bar 11. At 29 seconds the same line comes forward on low brass for damage or high strings for locks. In the game the musical phrases keep their place. The timing of changes depends on the fight.

| Excerpt | Previous | Revised |
|---|---:|---:|
| Ingress | 2.9 dB | 4.3 dB |
| Pendulum | 2.2 dB | 3.9 dB |
| Glass Furnace, lock route | 11.5 dB | 7.0 dB |
| Night shift | 3.8 dB | 2.8 dB |

These figures measure the spread between the 10th and 90th percentiles of one-second stereo RMS levels over the first 20 bars, before comparison-player normalization. Furnace keeps the pulse going through the break and the map has a steadier background level. To hear the changes in orchestration, switch between the two paths at **Finish**.

The browser checks rendered 19 openings at 44.1 and 48 kHz. At 44.1 kHz, selected passages across the 19 arrangements reached a maximum absolute sample of 0.816 and lost at most 1.0 dB when folded to mono. The tests in `tools/director.test.mjs` also compare 48 bars of each battle theme under four different conditions.

## Previous Root boss revision

Use the separate **Root bosses** listening room for this pass. A is the previous synth arrangement, B is the new orchestral arrangement. Choose **Break** to hear the retreat and the following downbeat. Each pair covers the same first 24 bars. Both mixes raise the two danger controls at bar 13. In the new arrangement the music holds those accents back until the ensemble returns. The game continues for another 40 bars before the loop repeats.

[Scott Buckley’s Red](https://www.scottbuckley.com.au/library/red/) builds over several minutes. Its low pulse, orchestral entrances and silences were my reference. The game needs a shorter arc since a fight can end early. I wrote new parts using the existing themes and added recorded cello, viola, violin, horn, trombone, bass drum and anvil from [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/). No audio from *Red* is in the game or the player.

| Boss | Opening idea | Previous | New | Opening of Red, equal duration |
| --- | --- | ---: | ---: | ---: |
| Black Pylon | Low cello ostinato and a horn response | 3.9 dB | 15.0 dB | 8.7 dB |
| Red Choir | Vocal layers with a rising violin line | 2.2 dB | 10.9 dB | 8.6 dB |
| Crown Index | Short viola strokes and mirrored chimes | 1.4 dB | 12.4 dB | 9.4 dB |
| Glass Furnace | Anvil strikes against a distorted pulse | 2.5 dB | 10.9 dB | 10.1 dB |
| Janus | Cello and horn trading sides | 1.7 dB | 11.7 dB | 9.4 dB |

The numbers show the difference between the 90th and 10th percentiles of one-second stereo RMS levels. They measure changes in level over time. The comparison uses the first 43–64 seconds of each piece, depending on tempo, ignoring the last fractional second. The full reference spans 13.5 dB by this measure. The new cues put more of that contrast into an early break. Black Pylon has the sharpest drop. Higher numbers alone do not indicate better music.

The score is still more regular than *Red*. Each fight reaches the break on the same bar and there are only two recorded attacks per pitch for the short strings. The panning, rhythm, register and instrument carrying the theme vary by boss. The seven miniboss themes keep their existing arrangements.

I rendered the complete 64 bars and the first bar of the next cycle for each Root theme at maximum Strain and Trace intensity. The highest absolute sample was 0.882, with no clipping in those renders. The comparison player uses constant gain per clip and measured loudness after MP3 encoding was within 0.1 LUFS for each pair.

## Earlier synth pass

### How to listen

In the standalone listening room, start **Under glass** and press A or B without pausing. The two versions share a playback clock. Listen once from the opening and once from the six-bar mark, where the test raises both danger controls. The map stays independent of those controls. The player contains only original R00T Override music.

## Reference listening

I compared renders from the game with three pieces by Scott Buckley. The times below identify the passages I measured. Each reference has a different purpose.

| Cue | Listening reference | What I heard and changed |
| --- | --- | --- |
| The night shift | [Machina](https://www.scottbuckley.com.au/library/machina/) at 1:00 | The reference holds tension while very little happens in the foreground. The old map quickly turned into another drum loop. I gave it a three-note opening, a slowly changing vocal texture and long chord overlaps. Later phrases bring in sparse metallic taps. |
| Under glass | [Neon](https://www.scottbuckley.com.au/library/neon/) at 1:35 | The lead stays readable over a substantial bass line. The old mix had bass and soft keys in the middle, with a thin strip of hiss above them. I separated the kick and bass rhythms, added a pair of detuned lead voices and shaped a short stereo snare tail. |
| White heat | [Red](https://www.scottbuckley.com.au/library/red/) at 1:35 | A pause makes the return of the whole ensemble feel enormous. The old boss track filled almost every gap. The new opening alternates a falling drum impact with a low, distorted response. The backbeat slows down without changing the combat clock. |

I used the [Attack Magazine drum programming tutorial](https://www.attackmagazine.com/technique/beat-dissected/synthwave-drums/) for the short reverb envelope and the relative weights of hat strokes. Its [industrial techno walkthrough](https://www.attackmagazine.com/technique/beat-dissected/industrial-techno/) suggested leaving space around a kick with changes in velocity. The [Cyberpunk 2077 audio team interview](https://www.asoundeffect.com/cyberpunk-2077-sound/) prompted me to give encounters distinct mechanical textures. Listen to the clock in Pendulum, the double pulse in Purger and the low steel strikes in Furnace.

## What survived the listening passes

1. **First rebuild.** The snare and lead came through. The loudest sections also acquired a sharp wash of high frequencies. The map and bosses still used too much of the same vocabulary.
2. **Second pass.** I softened the top of the drum kit, separated the ambient and heavy arrangements, and made the map sustain across two bars. The danger parts still crowded each other, especially during the last beat before a phrase change.
3. **Final pass.** I shortened the Trace replies, tied Strain to the low drum accents and left a gap in both layers at the turnaround. I varied the lead and snare pitches across encounters. If a fight ends halfway through a sustained chord, the map now reconstructs the missing chord on re-entry.

## What changed in the measurements

For the game I rendered the first 12 bars at 44.1 kHz through the game's compressor, before the user volume control, with Strain at 96% and Trace at 84% from halfway through. Those are music control values. The reference excerpts are 18 seconds each. I used [iZotope's level-matching guidance](https://www.izotope.com/en/learn/13-tips-for-using-references-while-mixing) to keep loudness from deciding the comparison. A constant gain per clip brought the eight encoded game clips within 0.1 LUFS of their respective partners.

| Passage | Peak above RMS | 2–6 kHz energy | Stereo side relative to centre |
| --- | ---: | ---: | ---: |
| Neon · reference | 13.0 dB | −14.5 dB | −7.8 dB |
| Under glass · previous | 10.5 dB | −32.0 dB | −15.2 dB |
| Under glass · first pass | 13.1 dB | −20.0 dB | −11.2 dB |
| Under glass · final | 13.8 dB | −20.9 dB | −10.2 dB |
| Machina · reference | 12.1 dB | −29.0 dB | −6.7 dB |
| The night shift · previous | 11.5 dB | −34.1 dB | −13.2 dB |
| The night shift · final | 12.7 dB | −24.6 dB | −5.8 dB |
| Red · reference | 15.3 dB | −17.8 dB | −1.3 dB |
| White heat · previous | 9.4 dB | −29.8 dB | −17.6 dB |
| White heat · final | 13.4 dB | −22.0 dB | −9.8 dB |

Band energy is relative to all frequencies, measured with a 4,096-sample Hann window at 1,024-sample intervals. Stereo side and centre use the channel difference and sum. These are checks on specific passages. They cannot establish that one piece is better than another.

**Remaining gaps.** The battle cue is still darker than Neon. I left room in the upper mids for the card and warning effects. White heat has a smaller stereo field and less dramatic changes of scale than Red. The game still shares a synthesizer bank across 19 cues, so related bosses can sound similar over long runs. The comparison player isolates the music. The game also ducks the score during some effects.

## Verification

Run `node tools/score.browser.mjs --mix` with the project's browser test environment. It checks all 19 cues at 44.1 and 48 kHz, samples each section at 44.1 kHz, stresses both pressure controls and checks mono compatibility. In the stress render the largest sample magnitude was 0.833 on a 0–1 scale and the largest mono level loss was 1.01 dB. The test samples sections rather than rendering every possible run.


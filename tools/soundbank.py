"""Rebuild the original CC0 effects with NumPy and FFmpeg. Run from repo root."""
import subprocess
import sys
from pathlib import Path
import numpy as np

ACCENTS = {"dispatch", "link", "charge", "fracture", "offline", "unlock", "dice", "root"}
COMBAT = {"aim", "to-gate", "to-daemon", "impact", "impact-b", "strain", "execute",
          "gate", "unlock", "mask", "shield", "report"}
RATE = 44100
rng = np.random.default_rng(8149)
t = np.arange(int(.88 * RATE)) / RATE
mix = np.zeros((len(t), 2))


def voice(at, hz, gain, decay, sweep=0, fm=0, pan=0, attack=.0015):
    u = np.maximum(0, t-at)
    phase = 2*np.pi*(hz*u + sweep*.022*(1-np.exp(-u/.022)))
    tone = np.sin(phase + fm*np.sin(phase*1.52)*np.exp(-u/.045))
    env = (1-np.exp(-u/attack))*np.exp(-u/decay)
    mix[:] += (tone*gain*env)[:, None] * np.sqrt([1-pan, 1+pan])


def grit(at, hz, gain, decay, pan=0):
    # Band-limited contact noise, with a different transient on every strike.
    f = np.fft.rfftfreq(len(t), 1/RATE)
    n = np.fft.irfft(np.fft.rfft(rng.normal(size=len(t))) *
                     np.exp(-((f-hz)/(.48*hz))**2), n=len(t))
    u = np.maximum(0, t-at)
    n *= gain/n.std() * (1-np.exp(-u/.0007))*np.exp(-u/decay)
    mix[:] += n[:, None] * np.sqrt([1-pan, 1+pan])


def save(name, duration, level=.105):
    x = mix[:int(duration*RATE)].copy()
    mix.fill(0)
    # Short stereo reflections, subdued enough to survive a mono fold-down.
    for delay, gain in [(749,.115), (1208,.084), (2153,.055)]:
        x[delay:] += gain*x[:-delay, ::-1]
    x[-1100:] *= np.linspace(1,0,1100)[:,None]
    x = np.tanh(x * level / np.sqrt(np.mean(x*x))) * .77
    if "--combat-only" in sys.argv and name not in COMBAT:
        return
    if "--warnings-only" in sys.argv and name not in {"heartbeat", "radar"}:
        return
    if "--decrypt-only" in sys.argv and name != "decrypt":
        return
    if "--interface-only" in sys.argv and name not in {"touch","accept","back","resident","plating"}:
        return
    if "--accents-only" in sys.argv and name not in ACCENTS:
        return
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(RATE),
                    '-ac','2','-i','pipe:0','-c:a','libvorbis','-q:a','5',
                    str(Path('art/audio')/(name+'.ogg'))],
                   input=x.astype('<f4').tobytes(),check=True)


# Patch bay. A dry switch, contact bounce and a pitched magnetic latch.
for i, key in enumerate(['queue','queue-b','queue-c','heavy','move','remove']):
    f = [370,440,554,185,660,277][i]
    grit(0,3200,.14,.006)
    voice(0,240,.42,.015,500,1)
    voice(.024,f,.38,.032,(-80 if i!=5 else 320),.58)
    grit(.024,1300,.09,.015)
    if i == 3:
        voice(.055,92,.53,.055,220)
    save(key,.235 if i==3 else .156,.067 if i!=3 else .091)

# Integrity breaks into two short packets. Keep the low end free for
# fracture and offline, which can both follow a normal hit.
for i, key in enumerate(["impact", "impact-b"]):
    f = [116, 132][i]
    grit(0, 2980-530*i, .19, .009)
    voice(0, f, .78, .046, 430, .92)
    voice(.006, 2*f, .35, .033, 99, 2.8)
    grit(.018, 860+160*i, .24, .027)
    for j in range(3):
        voice(.024+j*.016, f*(7-j*2), .21-j*.046, .009, 410, 3.1, (-1)**(j+i)*.42)
    save(key, .236, .128)

# Strain lands inside the headset. A muffled second thump follows the hit.
for a, gain, f in [(0, 1, 76), (.119, .55, 62)]:
    voice(a, f, .82*gain, .098, 147, .58, attack=.002)
    voice(a+.004, f*2.01, .49*gain, .072, 185, .91)
    grit(a, 408, .22*gain, .048)
grit(.021, 1230, .079, .051)
voice(.038, 177, .19, .11, -89, .6, .17, .018)
save("strain", .526, .148)

# Execute pulls the cable live from left to right, then seats the relay.
grit(0, 2330, .14, .008, -.22)
voice(0, 155, .4, .037, 211, .68)
for j in range(7):
    a = .035*j-.002*j*j
    voice(a, 138.6*2**(j/3), .14+.029*j, .034, -66, .75, -.58+.18*j, .005)
grit(.155, 1140, .18, .017)
voice(.155, 92, .78, .084, 233, .49)
voice(.16, 185, .41, .072, 43)
voice(.175, 740, .11, .047, -37, .1, .34)
save("execute", .457, .116)

# The bolt retracts with a metal catch and the rising interval of the gate.
grit(0, 3100, .17, .008)
voice(0, 215, .53, .028, 322, 1.1)
grit(.032, 1410, .087, .035, .24)
voice(.022, 370, .26, .051, -142, .52, -.24)
grit(.076, 2090, .105, .011)
voice(.076, 740, .32, .068, -43, .32, .33)
voice(.076, 185, .36, .053, 135)
save("gate", .32, .091)

# Buffer seats a resonant plate. Mask folds a detuned pair into silence.
grit(0, 900, .135, .018)
voice(0, 138, .58, .049, 203, .88)
for j, f in enumerate([277, 415, 554]):
    voice(.017+j*.013, f, .29, .094, -109, .27, (j-1)*.52, .006)
    voice(.045+j*.013, f*2.013, .062, .08, -67, .3, (1-j)*.49, .018)
save("shield", .398, .092)
grit(.01, 1740, .049, .089)
for side in [-1, 1]:
    voice(0, 277+side*2, .26, .085, 571, .35, side*.59, .014)
    voice(.059, 185+side, .27, .092, 182, .21, -side*.44, .016)
    voice(.082, 554+side*4, .092, .053, -62, .08, side*.42, .015)
save("mask", .408, .083)

# Each event has a distinct interval and rhythm. Pitch centre F sharp.
motifs = {
    'install': ([185,370,554,740],.042,.49),
    'reroll': ([277,311,370,440,554,740],.035,.34),
    'lowbonus': ([370,554,880],.058,.42),
    'cash': ([880,1109],.055,.27),
    'recovery': ([277,415,554,698],.061,.58),
    'replay': ([440,660,440,660],.056,.38),
    'report': ([740,932],.082,.337),
    'ping': ([740,932,1480],.115,.64),
    'fault': ([466,311],.038,.255),
    'jam': ([247,233,185],.039,.31),
    'corruption': ([185,220,174,165],.048,.39),
    'clear': ([185,277,370,554,698,831],.084,.87),
    'loss': ([220,207,146,110,55],.107,.87)
}
for key,(notes,step,duration) in motifs.items():
    if key == 'report':
        # Scanner query. Leave the long tail to a full Ping.
        grit(0, 1650, .067, .026)
        for j, f in enumerate(notes):
            voice(j*step, f, .29, .042, -83, .12, -.18+.36*j, .004)
            voice(j*step, f*.5, .25, .055, 113, .32)
            voice(.147+j*.042, f, .066, .035, 19, .1, .44*(-1)**j)
        save(key, duration, .078)
        continue
    rough = key in ('loss','corruption','jam','fault')
    soft = key in ('recovery','clear')
    long = key in ('clear','loss','ping')
    grit(0,1400,.09,.025)
    for j,f in enumerate(notes):
        at = j*step
        p = .32*(-1)**j
        decay = .124 if long else .079 if soft else .043
        voice(at,f,.45,decay, -f*.17 if soft else f*.16,
              2.6 if rough else .34,p,.012 if soft else .002)
        voice(at,f/2,.27,decay*1.22,42,.45,-p)
        if rough or key in ('reroll','install'):
            grit(at,1750,.115,.013,p)
        if soft or long:
            voice(at+.018,f*2.005,.083,decay,0,.1,-p,.01)
    save(key,duration,.122 if long else .087 if max(notes)>800 else .105)


# Night Shift accents. Use --accents-only to leave the core bank intact.
rng = np.random.default_rng(9987)
# Magnetic cable pickup travels from the patch bay towards the receiver.
for chained, name in enumerate(("dispatch", "link")):
    for j in range(5):
        a = .028*j
        p = -.58+.29*j
        voice(a, 185*2**(j/4), .22, .029, 130, .77, p)
        grit(a, 1150+240*j, .045, .009, p)
    voice(.13, 554 if chained else 277, .32, .033, -110, .3, .46)
    if chained:
        voice(.177, 831, .19, .035, -60, .1, -.21)
    save(name, .295, .066)

# Reverse intake. The impact itself plays when the report reaches the HUD.
for j in range(6):
    voice(.029*j, 115+j*21, .08+j*.035, .043, -81, 1.9, .45-.18*j)
    grit(.029*j, 505+j*183, .022+.006*j, .026)
save("charge", .295, .075)

# A short low-end transient under high Integrity damage.
voice(0, 62, .92, .103, 207, .75)
voice(.014, 124, .41, .062, 183, 1.12)
for j in range(5):
    grit(.013*j, 700+360*j, .16/(1+j*.35), .021, .59*(-1)**j)
save("fracture", .41, .136)

# A collapsed carrier breaks into successively lower stereo fragments.
voice(.022, 55, .72, .128, 157, 1.2)
for j, f in enumerate([1109, 740, 466, 277, 185, 110, 92, 55]):
    a = .037 + .021*j + .003*j*j
    voice(a, f, .25, .02+j*.003, f*.6, 2.8, .54*(-1)**j)
    grit(a, 3100/(j+1), .11, .018, -.6*(-1)**j)
save("offline", .58, .128)

# Two spreading latch pairs, a sliding servo, then the open gate chord.
for j, a in enumerate([0, .028, .077, .151]):
    p = (-1)**j*(.18+.13*j)
    grit(a, 2550-310*j, .125, .012+j*.003, p)
    voice(a, 315-44*j, .46, .027, 211, 1.26, p)
voice(.046, 370, .25, .079, -302, .57, .15, .023)
voice(.151, 92, .8, .119, 191, .45)
for j, f in enumerate([185, 277, 370, 554, 740]):
    p = .56*(-1)**j
    voice(.156+.018*j, f, .32-.028*j, .162, -14, .12, p, .014)
    voice(.23+.018*j, f*1.006, .085, .141, 0, .1, -p, .027)
save("unlock", .781, .116)

for j, a in enumerate([0, .028, .062, .103, .155, .222]):
    grit(a, 1900+80*j, .085, .008, -.43+.17*j)
    voice(a, 330+j*55, .33, .013, 340, 1.7)
voice(.223, 880, .22, .046, -120)
save("dice", .37, .075)

# Resolve the final layer one octave above the gate chord.
voice(0, 92, .69, .2, 70)
for j, f in enumerate([185, 277, 370, 466, 554, 740, 932, 1109]):
    a = .061*j
    voice(a, f, .38, .139, -28, .34, .56*(-1)**j, .007)
    voice(a+.042, f/2, .18, .16, 0, .12, -.46*(-1)**j, .032)
save("root", .87, .128)

# Dry mechanical keys, short enough for rapid menu navigation.
grit(0, 3300, .34, .007)
voice(0, 590, .50, .019, 420, .78)
voice(.014, 1180, .21, .018)
save("touch", .107, .065)
for j,hz in enumerate([392, 588, 784]):
    voice(j*.038, hz, .44, .054, 22, .45, -.25+j*.25)
grit(0, 1370, .23, .008)
save("accept", .28, .094)
voice(0, 482, .45, .029, 196)
voice(.036, 278, .43, .033, 67, 1)
save("back", .17, .073)

# Driver wakes in a rising, gated three-note pulse.
for j,hz in enumerate([164, 330, 494]):
    voice(j*.051,hz,.53,.071,-hz*.39,.95,.32*(-1)**j)
    voice(j*.051,hz*2,.18,.04,0,.2)
save("resident", .34, .11)

# Plate ratcheting into place, with inharmonic metallic overtones.
for j,at in enumerate([0,.057]):
    grit(at, 2900, .35, .014, .3*(-1)**j)
    for hz in [169, 406, 967, 2143]:
        voice(at,hz*(1-.18*j),.28,.071,105,1.3)
save("plating", .37, .115)

# A relay catches, then the open fifth resolves into a high, sustained ninth.
for i, hz in enumerate([196, 294, 392, 587, 880]):
    a = [.0, .051, .10, .145, .19][i]
    voice(a, hz, .27, .16 + .017*i, -hz*.08, .28, .36*(-1)**i)
    voice(a, hz*2, .085, .135, 23, .6, -.38*(-1)**i)
grit(0, 3300, .23, .035)
voice(.1, 98, .51, .21, 127, .35)
voice(.188, 1568, .10, .24, 0, .12, .3, .021)
save("decrypt", .87, .119)

# Two soft valve closures form a single heartbeat. A little 160–230 Hz
# resonance keeps the beat audible on small speakers without a sharp click.
for at, hz, weight, length in [(0, 68, 1, .055), (.163, 83, .67, .039)]:
    voice(at, hz, .87*weight, length, 52, .35, attack=.011)
    voice(at+.011, hz*2.15, .41*weight, length*.73, 35, .19, attack=.007)
    voice(at+.016, hz*2.94, .17*weight, length*.67, 25, .08, attack=.008)
    grit(at+.012, 142, .135*weight, .036)
    grit(at+.022, 295, .05*weight, .024)
save("heartbeat", .395, .071)

# A narrow sonar sweep and two softer stereo returns. Leave space above
# the fundamental for the existing three-note confirmed-Ping cue.
for at, level, pan in [(0, 1, 0), (.136, .24, -.35), (.304, .11, .33)]:
    voice(at, 740, .61*level, .135, -75, .035, pan, .009)
    voice(at+.006, 370, .29*level, .087, 38, .08, -pan, .009)
    voice(at+.012, 1482, .085*level, .049, -41, 0, pan, .007)
save("radar", .72, .033)

# Keep planning quieter than resolution. The target confirmation contains
# the jack sound so there is only one transient on a successful drop.
rng = np.random.default_rng(41322)
grit(0, 2600, .12, .005)
for side in [-1, 1]:
    voice(0, 554, .25, .032, side*183, .29, side*.51)
voice(.037, 1109, .1, .02, -62)
save("aim", .152, .046)

for gate, name in enumerate(["to-daemon", "to-gate"]):
    grit(0, 2700, .15, .006)
    voice(0, 227, .43, .022, 369, .92)
    grit(.029, 1170, .095, .014)
    pair = [370, 740] if gate else [554, 277]
    for j, f in enumerate(pair):
        voice(.017+.046*j, f, .32, .036, -65 if gate else 122,
              .21 if gate else 1.14, -.18+j*.39)
    voice(.063, pair[1]/2, .26, .043, 39)
    save(name, .228, .065)

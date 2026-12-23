"""Pack selected VSCO 2 CE WAV recordings as one gapless, offline MP3 atlas.

Usage: python tools/pack-orchestra.py PATH_TO_VSCO_2_CE
Requires NumPy and ffmpeg. The input folder mirrors the public repository.
https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e
"""
import base64
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import numpy as np

# Instrument, MIDI note (middle C = 60), path under the CC0 library.
NOTES = [
    ("bow", 40, "Strings/Cello Section/susvib/susvib_E1_v3_1.wav"),
    ("bow", 43, "Strings/Cello Section/susvib/susvib_G1_v3_1.wav"),
    ("bow", 50, "Strings/Cello Section/susvib/susvib_D2_v3_1.wav"),
    ("bow", 57, "Strings/Cello Section/susvib/susvib_A2_v3_1.wav"),
    ("pulseBow", 40, "Strings/Cello Section/spic/spic_E1_v2_RR1.wav"),
    ("pulseBow", 40, "Strings/Cello Section/spic/spic_E1_v2_RR2.wav"),
    ("pulseBow", 47, "Strings/Cello Section/spic/spic_B1_v2_RR1.wav"),
    ("pulseBow", 47, "Strings/Cello Section/spic/spic_B1_v2_RR2.wav"),
    ("pulseBow", 50, "Strings/Cello Section/spic/spic_D2_v2_RR1.wav"),
    ("pulseBow", 50, "Strings/Cello Section/spic/spic_D2_v2_RR2.wav"),
    ("viola", 59, "Strings/Viola Section/spic/Violas_spic_B2_v2_rr1.wav"),
    ("viola", 59, "Strings/Viola Section/spic/Violas_spic_B2_v2_rr2.wav"),
    ("viola", 62, "Strings/Viola Section/spic/Violas_spic_D3_v2_rr1.wav"),
    ("viola", 62, "Strings/Viola Section/spic/Violas_spic_D3_v2_rr2.wav"),
    ("high", 59, "Strings/Violin Section/susVib/VlnEns_susVib_B2_v2.wav"),
    ("high", 62, "Strings/Violin Section/susVib/VlnEns_susVib_D3_v2.wav"),
    ("high", 69, "Strings/Violin Section/susVib/VlnEns_susVib_A3_v2.wav"),
    ("high", 72, "Strings/Violin Section/susVib/VlnEns_susVib_C4_v2.wav"),
    ("flutter", 50, "Strings/Cello Section/trem/trem_D2_v2_1.wav"),
    ("flutter", 60, "Strings/Cello Section/trem/trem_C3_v2_1.wav"),
    ("horn", 43, "Brass/F Horn/sus/MOHorn_sus_G1_v3_1.wav"),
    ("horn", 50, "Brass/F Horn/sus/MOHorn_sus_D2_v3_1.wav"),
    ("horn", 57, "Brass/F Horn/sus/MOHorn_sus_A2_v3_1.wav"),
    ("horn", 60, "Brass/F Horn/sus/MOHorn_sus_C3_v3_1.wav"),
    ("bone", 41, "Brass/Tenor Trombone/sus/tenortbn_sus_F1_v3_1.wav"),
    ("bone", 50, "Brass/Tenor Trombone/sus/tenortbn_sus_D2_v3_1.wav"),
    ("drum", 36, "Percussion/BDrumNewhit_v7_rr1_Sum.wav"),
    ("drum", 36, "Percussion/BDrumNewhit_v7_rr2_Sum.wav"),
    ("iron", 36, "Percussion/Anvil_Hit1_v3_Sum.wav"),
    # Other dynamic layers, detached attacks and percussion for the hybrid kit.
    ("pulseBow", 40, "Strings/Cello Section/spic/spic_E1_v1_RR1.wav", "soft"),
    ("pulseBow", 40, "Strings/Cello Section/spic/spic_E1_v1_RR2.wav", "soft"),
    ("pulseBow", 47, "Strings/Cello Section/spic/spic_B1_v1_RR1.wav", "soft"),
    ("pulseBow", 47, "Strings/Cello Section/spic/spic_B1_v1_RR2.wav", "soft"),
    ("pulseBow", 50, "Strings/Cello Section/spic/spic_D2_v1_RR1.wav", "soft"),
    ("pulseBow", 50, "Strings/Cello Section/spic/spic_D2_v1_RR2.wav", "soft"),
    ("pulseBow", 43, "Strings/Cello Section/spic/spic_G1_v2_RR1.wav", "strong"),
    ("pulseBow", 43, "Strings/Cello Section/spic/spic_G1_v2_RR2.wav", "strong"),
    ("pulseBow", 53, "Strings/Cello Section/spic/spic_F2_v2_RR1.wav", "strong"),
    ("pulseBow", 53, "Strings/Cello Section/spic/spic_F2_v2_RR2.wav", "strong"),
    ("high", 59, "Strings/Violin Section/susVib/VlnEns_susVib_B2_v1.wav", "soft"),
    ("high", 62, "Strings/Violin Section/susVib/VlnEns_susVib_D3_v1.wav", "soft"),
    ("high", 69, "Strings/Violin Section/susVib/VlnEns_susVib_A3_v1.wav", "soft"),
    ("high", 72, "Strings/Violin Section/susVib/VlnEns_susVib_C4_v1.wav", "soft"),
    ("high", 66, "Strings/Violin Section/susVib/VlnEns_susVib_F#3_v2.wav", "strong"),
    ("high", 76, "Strings/Violin Section/susVib/VlnEns_susVib_E4_v2.wav", "strong"),
    ("bow", 40, "Strings/Cello Section/susvib/susvib_E1_v1_1.wav", "soft"),
    ("bow", 47, "Strings/Cello Section/susvib/susvib_B1_v1_1.wav", "soft"),
    ("bow", 50, "Strings/Cello Section/susvib/susvib_D2_v1_1.wav", "soft"),
    ("bow", 57, "Strings/Cello Section/susvib/susvib_A2_v1_1.wav", "soft"),
    ("horn", 43, "Brass/F Horn/sus/MOHorn_sus_G1_v2_1.wav", "soft"),
    ("horn", 50, "Brass/F Horn/sus/MOHorn_sus_D2_v2_1.wav", "soft"),
    ("horn", 57, "Brass/F Horn/sus/MOHorn_sus_A2_v2_1.wav", "soft"),
    ("horn", 60, "Brass/F Horn/sus/MOHorn_sus_C3_v2_1.wav", "soft"),
    ("bone", 41, "Brass/Tenor Trombone/sus/tenortbn_sus_F1_v2_1.wav", "soft"),
    ("bone", 50, "Brass/Tenor Trombone/sus/tenortbn_sus_D2_v2_1.wav", "soft"),
    ("bone", 53, "Brass/Tenor Trombone/sus/tenortbn_sus_F2_v2_1.wav", "soft"),
    ("bone", 46, "Brass/Tenor Trombone/sus/tenortbn_sus_A#1_v3_1.wav", "strong"),
    ("bone", 53, "Brass/Tenor Trombone/sus/tenortbn_sus_F2_v3_1.wav", "strong"),
    ("bone", 41, "Brass/Tenor Trombone/stac/tenortbn_stac_F1_v3_rr1.wav", "staccato"),
    ("bone", 41, "Brass/Tenor Trombone/stac/tenortbn_stac_F1_v3_rr2.wav", "staccato"),
    ("bone", 46, "Brass/Tenor Trombone/stac/tenortbn_stac_A#1_v3_rr1.wav", "staccato"),
    ("bone", 46, "Brass/Tenor Trombone/stac/tenortbn_stac_A#1_v3_rr2.wav", "staccato"),
    ("bone", 53, "Brass/Tenor Trombone/stac/tenortbn_stac_F2_v3_rr1.wav", "staccato"),
    ("bone", 53, "Brass/Tenor Trombone/stac/tenortbn_stac_F2_v3_rr2.wav", "staccato"),
    ("horn", 50, "Brass/F Horn/stac/MOHorn_stac_D2_v2_rr1.wav", "staccato"),
    ("horn", 50, "Brass/F Horn/stac/MOHorn_stac_D2_v2_rr2.wav", "staccato"),
    ("horn", 57, "Brass/F Horn/stac/MOHorn_stac_A2_v2_rr1.wav", "staccato"),
    ("horn", 57, "Brass/F Horn/stac/MOHorn_stac_A2_v2_rr2.wav", "staccato"),
    ("horn", 60, "Brass/F Horn/stac/MOHorn_stac_C3_v2_rr1.wav", "staccato"),
    ("horn", 60, "Brass/F Horn/stac/MOHorn_stac_C3_v2_rr2.wav", "staccato"),
    ("snare", 36, "Percussion/Snare2-HitSN_v7_rr1_Sum.wav", "strong"),
    ("snare", 36, "Percussion/Snare2-HitSN_v7_rr2_Sum.wav", "strong"),
    ("snare", 36, "Percussion/Snare2-HitSN_v3_rr1_Sum.wav", "soft"),
    ("snare", 36, "Percussion/Snare2-HitSN_v3_rr2_Sum.wav", "soft"),
    ("wash", 36, "Percussion/cymbal-crash1_mf_rr1.wav", "strong"),
    ("wash", 36, "Percussion/cymbal-crash1_mf_rr2.wav", "strong"),
]
RATE = 32000
TAIL = {"viola": .73, "pulseBow": .85, "high": 4.7, "horn": 4.5,
        "bow": 4.6, "bone": 3.4, "drum": 2.85, "flutter": 3.4, "iron": 1.7,
        "snare": 1.48, "wash": 3.8, "staccato": 1.15}


def read_sample(path, part):
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path), "-ar", str(RATE),
        "-ac", "2", "-af", "highpass=f=28", "-f", "f32le", "pipe:1"])
    x = np.frombuffer(raw, dtype="<f4").reshape(-1, 2)
    rms = np.sqrt((x[:len(x)//320*320].reshape(-1, 320, 2)**2).mean(axis=(1, 2)))
    start = max(0, int(np.argmax(rms > .125*rms.max()))-2)*320
    y = x[start:start+int(RATE*TAIL[part])].copy()
    y *= min(.78/np.abs(y).max(), .17/np.percentile(rms, 99.5))
    y[:100] *= np.linspace(0, 1, 100)[:, None]
    y[-4800:] *= np.linspace(1, 0, 4800)[:, None]
    return y


def pack(root):
    silence = np.zeros((RATE//10, 2), dtype="<f4")
    clips = [silence]
    entries = []
    offset = len(silence)
    for name, pitch, path, *layer in NOTES:
        clip = read_sample(root / path, 'staccato' if layer == ['staccato'] else name)
        entries.append([name, pitch, offset/RATE, len(clip)/RATE, *layer])
        clips.extend([clip, silence])
        offset += len(clip) + len(silence)
    with tempfile.TemporaryDirectory() as work:
        mp3 = Path(work)/"notes.mp3"
        subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(RATE),
                        "-ac", "2", "-i", "pipe:0", "-b:a", "128k", str(mp3)],
                       input=np.concatenate(clips).tobytes(), check=True)
        data = {"notes": entries, "audio": base64.b64encode(mp3.read_bytes()).decode()}
    target = Path(__file__).resolve().parents[1] / "art/sound/orchestra.js"
    target.parent.mkdir(exist_ok=True)
    target.write_text("// VSCO 2 CE, Versilian Studios (CC0). See tools/pack-orchestra.py.\n"
                      + "globalThis.rootOrchestra=" + json.dumps(data) + ";\n", encoding="ascii")
    print(len(entries), "samples,", target.stat().st_size, "bytes")


if __name__ == "__main__":
    pack(Path(sys.argv[1]))



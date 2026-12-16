#!/usr/bin/env python3
"""Extract real durations and normalized RMS envelopes from clips/*.wav for 3b1b waveforms."""
import json
import wave
from pathlib import Path
import numpy as np

CLIPS_DIR = Path('/scratch/samyak/interiit/rime_demo/clips')
OUT_PATH = Path('/scratch/samyak/interiit/rime_demo/demo_video/config/clips_data.json')

def analyze_wav(path: Path, n_bars: int = 120):
    with wave.open(str(path), 'rb') as wf:
        sr = wf.getframerate()
        ch = wf.getnchannels()
        n_frames = wf.getnframes()
        raw = wf.readframes(n_frames)
    data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        data = data.reshape(-1, ch).mean(axis=1)
    duration = n_frames / float(sr)
    chunks = np.array_split(data, n_bars)
    rms = np.array([float(np.sqrt(np.mean(c * c))) if len(c) else 0.0 for c in chunks])
    peak = float(np.percentile(rms, 98)) if np.max(rms) > 0 else 1.0
    norm = np.clip(rms / max(peak, 1e-6), 0.04, 1.0)
    return {
        'file': path.name,
        'duration': round(duration, 4),
        'sr': sr,
        'bars': [round(float(x), 3) for x in norm],
    }

def main():
    out = {}
    for p in sorted(CLIPS_DIR.glob('*.wav')):
        out[p.stem] = analyze_wav(p, n_bars=120)
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(out, indent=2))
    print(f'Wrote {len(out)} clips to {OUT_PATH}')
    for k, v in out.items():
        print(f'  {k:16s} {v["duration"]:6.3f} s')

if __name__ == '__main__':
    main()

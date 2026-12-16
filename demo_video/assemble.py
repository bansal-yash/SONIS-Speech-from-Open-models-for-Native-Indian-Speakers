#!/usr/bin/env python3
"""
Build exact timeline.json from measured cloned narration WAVs + clips/*.wav,
assemble the master 48kHz stereo audio track (<= 4:00 hard cap),
and mux all 4 rendered scenes into demo_final.mp4.
"""
import json
import math
import subprocess
import tempfile
import wave
from math import gcd
from pathlib import Path
import numpy as np
from scipy.signal import resample_poly

import os
ROOT = Path(os.environ.get('DEMO_ROOT', Path(__file__).resolve().parent))
CLIPS = Path(os.environ.get('DEMO_CLIPS', ROOT.parents[1] / 'clips' / 'clips'))  # repo layout: video/clips/clips
NARR_WAVS = ROOT / 'narration/wavs'
NARR_FAST = ROOT / 'narration/wavs_118'
NARR_FAST.mkdir(parents=True, exist_ok=True)
BUILD = ROOT / 'build'
TIMELINE_PATH = ROOT / 'config/timeline.json'

SR = 48000
FPS = 30   # render_scene.mjs default
NARR_TEMPO = 1.18  # pitch-preserving ffmpeg atempo for crisp 3b1b pacing (keeps total <= 4:00; demo clips untouched at 1.0x)
SCENE_TEMPO = {'scene1': 1.27}  # per-scene overrides (scene1 slightly faster)
# per-line overrides for the slowest-spoken lines (syllables/s well under the ~5.6 average at 1.18x), to fit 4:00
SLOT_TEMPO = {
    ('scene2', 'b1'): 1.25, ('scene2', 'b2'): 1.27, ('scene2', 'intro_bho_ours'): 1.36, ('scene2', 'bridge'): 1.30,
    ('scene3', 'b2'): 1.27, ('scene3', 'intro_a_base'): 1.25, ('scene3', 'intro_a_ours'): 1.30,
    ('scene3', 'intro_b_base'): 1.25, ('scene3', 'intro_b_ours'): 1.30, ('scene3', 'proof'): 1.36,
}

def slot_tempo(scene, beat):
    return SLOT_TEMPO.get((scene, beat), SCENE_TEMPO.get(scene, NARR_TEMPO))
# ending climax (climax_audio.py): build under the end of the proof line -> silence -> hit -> emotive line
BUILD_S, SILENCE_S, HIT_LEAD_S, ENDING_TAIL_S = 2.5, 1.0, 0.15, 1.5
# CLIMAX_BUILD = False drops the 2.5 s build (noise riser + rising bed) before the silence; silence, hit and the
# ending bed stay. True = the original climax
CLIMAX_BUILD = False

def speed_narrator(src: Path, tempo: float = NARR_TEMPO) -> Path:
    out_dir = NARR_FAST if tempo == NARR_TEMPO else ROOT / f'narration/wavs_{int(round(tempo * 100))}'
    out_dir.mkdir(parents=True, exist_ok=True)
    dst = out_dir / src.name
    if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime:
        subprocess.run([
            'ffmpeg', '-y', '-v', 'error', '-i', str(src),
            '-af', f'atempo={tempo}',
            '-ar', '24000', '-ac', '1', '-sample_fmt', 's16',
            str(dst),
        ], check=True)
    return dst

def wav_dur(path: Path) -> float:
    with wave.open(str(path), 'rb') as wf:
        return wf.getnframes() / float(wf.getframerate())

def load_mono_48k(path: Path) -> np.ndarray:
    with wave.open(str(path), 'rb') as wf:
        sr = wf.getframerate()
        ch = wf.getnchannels()
        raw = wf.readframes(wf.getnframes())
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        x = x.reshape(-1, ch).mean(axis=1)
    if sr != SR:
        g = gcd(SR, sr)
        x = resample_poly(x, SR // g, sr // g).astype(np.float32)
    peak = float(np.max(np.abs(x))) if len(x) else 1.0
    if peak > 1e-4:
        rms = float(np.sqrt(np.mean(x * x)))
        target_rms = 0.14
        gain = min(target_rms / max(rms, 1e-4), 0.85 / peak)
        x = x * gain
    return x

def build_timeline_and_audio():
    # Ordered slots per scene: (beat_name, wav_path, is_narrator, pad_before, pad_after)
    plan = {
        'scene0': [
            ('open', NARR_WAVS / 's0_open.wav', True, 0.25, 0.45),
        ],
        'scene1': [
            ('b1', NARR_WAVS / 's1_b1.wav', True, 0.25, 0.30),
            ('b2', NARR_WAVS / 's1_b2.wav', True, 0.15, 0.30),
            ('b3', NARR_WAVS / 's1_b3.wav', True, 0.15, 0.45),
        ],
        'scene2': [
            ('b1', NARR_WAVS / 's2_b1.wav', True, 0.25, 0.30),
            ('b2', NARR_WAVS / 's2_b2_trim.wav', True, 0.15, 0.35),  # trimmed: drops '...trading off a small dip in raw similarity' (full: s2_b2.wav)
            ('intro_enroll', NARR_WAVS / 's2_intro_enroll.wav', True, 0.15, 0.20),
            ('clip_enroll', CLIPS / 'enroll.wav', False, 0.08, 0.30),
            ('intro_bho_base', NARR_WAVS / 's2_intro_bho_base.wav', True, 0.15, 0.18),
            ('clip_bho_base', CLIPS / 'bho_baseline.wav', False, 0.08, 0.28),
            ('intro_bho_ours', NARR_WAVS / 's2_intro_bho_ours.wav', True, 0.12, 0.18),
            ('clip_bho_ours', CLIPS / 'bho.wav', False, 0.08, 0.30),
            ('bridge', NARR_WAVS / 's2_bridge.wav', True, 0.15, 0.40),
        ],
        'scene3': [
            ('b1', NARR_WAVS / 's3_b1_v2.wav', True, 0.25, 0.30),  # '...dead air. Because ... token by token, it is still prone to making mistakes.' (cloner, spliced after 'dead air'; old: s3_b1.wav)
            ('b2', NARR_WAVS / 's3_b2_v2.wav', True, 0.15, 0.30),  # ends 'And the whole reply is ready in just twenty milliseconds.' (cloner, spliced after 'fits.'; old: s3_b2.wav)
            ('intro_a_base', NARR_WAVS / 's3_intro_a_base.wav', True, 0.15, 0.18),
            ('clip_a_base', CLIPS / 's4_A_base.wav', False, 0.08, 0.30),
            ('intro_a_ours', NARR_WAVS / 's3_intro_a_ours.wav', True, 0.12, 0.18),
            ('clip_a_ours', CLIPS / 's4_A_ours.wav', False, 0.08, 0.30),
            ('intro_b_base', NARR_WAVS / 's3_intro_b_base.wav', True, 0.15, 0.18),
            ('clip_b_base', CLIPS / 's4_B_base.wav', False, 0.08, 0.28),
            ('intro_b_ours', NARR_WAVS / 's3_intro_b_ours.wav', True, 0.12, 0.18),
            ('clip_b_ours', CLIPS / 's4_B_ours.wav', False, 0.08, 0.35),
            # "What still fails": 4'10" height. Narration (Part 2 clone) "We rarely fail, but here is one case..." (raw: s3_fail_v2.wav;
            # older: s3_fail_matched.wav "What still fails? Heights...")
            # split at "fail": 'rare' = "We rarely fail" over the 511-reply grid, then the zoom into a red tile on
            # "but here is one case..." (scene3 BRIDGE_MODE = 'rare'). v7 layout (grid after the clip, BRIDGE_MODE = 'metrics'):
            # one slot ('intro_fail', s3_fail_v2_matched.wav, 0.60, 0.20) and a 2.74 s pad after clip_c_ours
            ('rare', NARR_WAVS / 's3_fail_v2a_matched.wav', True, 1.00, 0.45),
            ('intro_fail', NARR_WAVS / 's3_fail_v2b_matched.wav', True, 0.0, 0.20),  # EQ-matched to the other lines
            ('clip_c_ours', CLIPS / 's5_ours.wav', False, 0.08, 0.90),
            # "...we score ninety three percent..." (s3_proof_v2.wav with "point eight" cut out, EQ-matched; old 95.8 line: s3_proof.wav)
            ('proof', NARR_WAVS / 's3_proof_v3_matched.wav', True, 0.15, 0.0),   # silence starts as the proof line ends
            # emotive ending (EmoTag + plan guidance), at 1.0x: 1.0 s silence + hit + 0.15 s, then the line; 1.5 s tail
            ('funfact', NARR_WAVS / 's3_funfact_emo_edit_noteam.wav',  # 'team 8511' cut (full: s3_funfact_emo_edit.wav)
                 False, SILENCE_S + HIT_LEAD_S, ENDING_TAIL_S),
        ],
    }

    timeline = {}
    rendered_dur = {}
    master_chunks = []
    total_sec = 0.0

    for scene_name, slots in plan.items():
        t = 0.0
        beats = {}
        scene_audio_parts = []
        for beat_name, wav_path, is_narr, pad_pre, pad_post in slots:
            if not wav_path.exists():
                raise SystemExit(f'Missing WAV: {wav_path}')
            use_path = speed_narrator(wav_path, slot_tempo(scene_name, beat_name)) if is_narr else wav_path
            dur = wav_dur(use_path)
            t += pad_pre
            start = round(t, 4)
            end = round(t + dur, 4)
            beats[beat_name] = {'start': start, 'end': end}
            scene_audio_parts.append(np.zeros(int(round(pad_pre * SR)), dtype=np.float32))
            scene_audio_parts.append(load_mono_48k(use_path))
            scene_audio_parts.append(np.zeros(int(round(pad_post * SR)), dtype=np.float32))
            t += dur + pad_post
        scene_dur = round(t, 4)
        timeline[scene_name] = {'duration': scene_dur, 'beats': beats}
        # the renderer writes ceil(duration x FPS) frames: pad the scene's audio to that length so picture and
        # sound stay aligned at every scene start (the gap is < 1 frame of silence at the scene's end)
        frame_dur = math.ceil(scene_dur * FPS - 1e-6) / FPS
        scene_audio_parts.append(np.zeros(int(round(frame_dur * SR)) - sum(len(a) for a in scene_audio_parts), dtype=np.float32))
        rendered_dur[scene_name] = frame_dur
        master_chunks.extend(scene_audio_parts)
        total_sec += frame_dur
        print(f'{scene_name}: {scene_dur:.2f} s')

    print(f'TOTAL VIDEO DURATION: {total_sec:.2f} s ({total_sec/60:.2f} min)')
    if total_sec > 240:
        if os.environ.get('DEMO_ALLOW_OVER_CAP') == '1':
            print(f'WARNING: {total_sec - 240:.2f} s over the 4:00 cap (allowed by DEMO_ALLOW_OVER_CAP=1)')
        else:
            raise SystemExit('over the 4:00 cap (set DEMO_ALLOW_OVER_CAP=1 to build anyway)')

    master = np.concatenate(master_chunks)

    # ending climax: times relative to scene3, then absolute in the master
    b3 = timeline['scene3']['beats']
    silence_start = b3['proof']['end']
    hit = round(b3['funfact']['start'] - HIT_LEAD_S, 4)
    b3['silence'] = {'start': silence_start, 'end': hit}
    b3['hit'] = {'start': hit, 'end': hit}
    off = sum(rendered_dur[s] for s in ('scene0', 'scene1', 'scene2'))
    from climax_audio import apply_climax
    info = apply_climax(master, off + silence_start - BUILD_S, off + silence_start, off + hit,
                        off + timeline['scene3']['duration'], build=CLIMAX_BUILD)
    print('climax:', info)
    TIMELINE_PATH.write_text(json.dumps(timeline, indent=2))
    print('Updated', TIMELINE_PATH)

    master_i16 = np.clip(master * 32767.0, -32768, 32767).astype(np.int16)
    master_wav = BUILD / 'master_audio.wav'
    with wave.open(str(master_wav), 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(master_i16.tobytes())
    print('Wrote', master_wav)
    return timeline, master_wav

def mux_final(master_wav: Path):
    concat_txt = BUILD / 'concat.txt'
    lines = [
        f"file '{BUILD / 'scene0_open.mp4'}'",
        f"file '{BUILD / 'scene1_part1.mp4'}'",
        f"file '{BUILD / 'scene2_part2.mp4'}'",
        f"file '{BUILD / 'scene3_part3.mp4'}'",
    ]
    concat_txt.write_text('\n'.join(lines) + '\n')
    out_mp4 = ROOT / 'demo_final.mp4'
    subprocess.run([
        'ffmpeg', '-y', '-v', 'error',
        '-f', 'concat', '-safe', '0', '-i', str(concat_txt),
        '-i', str(master_wav),
        '-c:v', 'copy',
        '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-ar', '48000',
        '-shortest', '-movflags', '+faststart',
        str(out_mp4),
    ], check=True)
    print('Wrote final video:', out_mp4)

if __name__ == '__main__':
    import sys
    if '--mux-only' in sys.argv:
        mux_final(BUILD / 'master_audio.wav')
    else:
        build_timeline_and_audio()

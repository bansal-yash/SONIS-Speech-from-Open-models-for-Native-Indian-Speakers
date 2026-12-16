"""Music and effects for the ending climax (synthesised, licence-free, deterministic: seed 0).

Sound design = previews/preview_3_climax.wav as approved:
  build    2.5 s under the end of the proof line: D-minor bed (Dm - Bb - F - C, 90 BPM) rising, plus a riser
           (noise sweep + upward glide); ducked under the narration; 40 ms fade into
  silence  1.0 s of digital silence (narration, music and effects all at exactly 0)
  hit      sub-bass drop (83 -> 28 Hz) + short crack + reverb tail, with the bed back brighter and fuller
  ending   the new emotive line over the full bed, ducked under the voice; the bed resolves and fades out
"""
import numpy as np

SR = 48000
BPM = 90
BEAT = 60 / BPM
BAR = 4 * BEAT
CHORDS = [[50, 53, 57, 62], [46, 50, 53, 58], [53, 57, 60, 65], [48, 52, 55, 60]]   # Dm, Bb, F, C (MIDI)


def _hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def _t(n):
    return np.arange(n) / SR


def _lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x)
    s = 0.0
    for i, v in enumerate(x):
        s = (1 - a) * v + a * s
        y[i] = s
    return y


def _reverb(x, rng, sec=2.5, mix=0.35):
    n = int(sec * SR)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (SR * sec / 6))
    ir /= np.sqrt((ir ** 2).sum())
    wet = np.fft.irfft(np.fft.rfft(x, len(x) + n) * np.fft.rfft(ir, len(x) + n))[:len(x)]
    return (1 - mix) * x + mix * wet


def _pad(chord, dur, bright):
    t = _t(int(dur * SR))
    y = np.zeros_like(t)
    for m in chord:
        for det in (-0.08, 0.0, 0.08):                      # three detuned saws per note
            y += 2 * ((t * _hz(m) * 2 ** (det / 12)) % 1) - 1
    y = _lowpass(y / (len(chord) * 3), 900 * bright)
    env = np.clip(np.minimum(t / 0.8, (dur - t) / 0.6), 0, 1)
    return y * env


def _pluck(m, dur):
    t = _t(int(dur * SR))
    return np.sin(2 * np.pi * _hz(m + 12) * t) * np.exp(-t * 7) * 0.5


def _sub(m, dur):
    t = _t(int(dur * SR))
    return np.sin(2 * np.pi * _hz(m - 12) * t) * np.clip(np.minimum(t / 0.05, (dur - t) / 0.2), 0, 1)


def bed(n, rng, bright=1.0, pulse=0.35):
    """n samples of the D-minor bed."""
    bars = int(np.ceil(n / SR / BAR)) + 1
    out = np.zeros(int(bars * BAR * SR) + SR)
    for b in range(bars):
        c = CHORDS[b % 4]
        i0 = int(b * BAR * SR)
        p = _pad(c, BAR + 0.6, bright) * 0.55
        out[i0:i0 + len(p)] += p
        s = _sub(c[0], BAR) * 0.35
        out[i0:i0 + len(s)] += s
        for k in range(8):                                   # soft eighth-note pulse on chord tones
            pk = _pluck(c[k % 4], BEAT) * pulse
            j = i0 + int(k * BEAT / 2 * SR)
            out[j:j + len(pk)] += pk[:len(out) - j]
    return _reverb(out, rng, 2.5, 0.3)[:n]


def riser(n, rng):
    t = _t(n)
    dur = n / SR
    noise = rng.standard_normal(n)
    sweep = np.concatenate([_lowpass(noise[i:i + 4800], 300 + 6000 * (i / n) ** 2) for i in range(0, n, 4800)])[:n]
    tone = np.sin(2 * np.pi * np.cumsum(110 + 330 * (t / dur) ** 2) / SR)
    return (0.6 * sweep + 0.25 * tone) * (t / dur) ** 2.2


def impact(n, rng):
    t = _t(int(3.0 * SR))
    f = 55 * np.exp(-t * 1.2) + 28                            # sub drop 83 -> 28 Hz
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    crack = rng.standard_normal(len(t)) * np.exp(-t * 35) * 0.5
    y = _reverb(boom * 0.9 + _lowpass(crack, 3000), rng, 3.0, 0.45)
    out = np.zeros(n)
    out[:min(n, len(y))] = y[:n]
    return out


def duck(music, voice, depth_db):
    """Lower the music where the voice is active; 200 ms smoothing so it does not pump."""
    env = np.convolve(np.abs(voice), np.ones(2400) / 2400, 'same')
    g = np.where(env > 0.01, 10 ** (depth_db / 20), 1.0)
    g = np.convolve(g, np.ones(9600) / 9600, 'same')
    return music * g


def apply_climax(master, build_start, silence_start, hit, end, music_gain=1.5, build=True):
    """Mix the climax into the mono 48 kHz master in place (times in seconds, absolute).
    music_gain scales music + effects relative to the preview mix, whose voice sat at ~0.09 RMS; the master's
    narration is normalised to 0.14 RMS (assemble.load_mono_48k), hence 1.5.
    build=False: no build (bed + noise riser) before the silence; the voice there is left untouched."""
    rng = np.random.default_rng(0)
    b0, s0, h0, e0 = (int(round(x * SR)) for x in (build_start, silence_start, hit, end))
    k = music_gain

    # build: bed rising + riser, ducked under the end of the proof line, 40 ms fade into the silence
    nb = s0 - b0
    voice_b = master[b0:s0].copy()
    bmix = bed(nb, rng, bright=1.3, pulse=0.5) * np.linspace(0.22, 0.32, nb) + riser(nb, rng) * 0.38
    bmix = duck(bmix, voice_b, -9) * k
    bmix[-int(0.04 * SR):] *= np.linspace(1, 0, int(0.04 * SR))
    if not build:
        bmix[:] = 0.0                                        # same rng sequence, so the ending is unchanged

    # hit + ending: impact, full bed ducked under the new line, resolving and fading over the last 2 s
    na = e0 - h0
    voice_a = master[h0:e0].copy()
    full = bed(na, rng, bright=1.8, pulse=0.55) * 0.30
    full *= np.clip(((na / SR) - _t(na)) / 2.0, 0, 1)
    after = (duck(full, voice_a, -9) + impact(na, rng) * 0.8) * k

    # never limit the voice: if voice + music would exceed 0.97, turn down only the music and effects
    peak = max(float(np.max(np.abs(voice_b + bmix))), float(np.max(np.abs(voice_a + after))))
    g = 1.0
    while g > 0.3 and max(float(np.max(np.abs(voice_b + g * bmix))), float(np.max(np.abs(voice_a + g * after)))) > 0.97:
        g -= 0.02
    master[b0:s0] = voice_b + g * bmix
    master[s0:h0] = 0.0                                      # silence: everything at exactly 0
    master[h0:e0] = voice_a + g * after
    return {'build_start': build_start, 'silence': [silence_start, hit], 'hit': hit, 'end': end,
            'peak_unscaled': round(peak, 3), 'music_scale': round(g, 2),
            'peak_final': round(float(np.max(np.abs(master[b0:e0]))), 3)}

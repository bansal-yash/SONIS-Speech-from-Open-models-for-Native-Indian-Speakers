#!/usr/bin/env python3
"""
English subtitles for the narration.

Text: the narration script, written for reading (digits, product names spelled right) in SUBS below.
Timing: Whisper word timestamps of the exact (sped-up) narration WAVs (narration/whisper_words.json,
keys '<scene>__<beat>'), aligned to SUBS character by character, placed with config/timeline.json.

  python make_subtitles.py                 -> build/subtitles.srt + build/subtitles.ass
  python make_subtitles.py --burn IN OUT   -> also burns the .ass into IN, writing OUT (audio copied)
Env DEMO_FONTS_DIR: folder with Inter.ttf (used by libass when burning).
"""
import json
import math
import os
import re
import subprocess
import sys
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from assemble import NARR_TEMPO, SCENE_TEMPO, slot_tempo  # noqa: E402
FPS = 30
SCENES = ['scene0', 'scene1', 'scene2', 'scene3']

SUBS = {
    'scene0__open': "Imagine you have just 9 seconds of someone speaking Hindi. Can you make that exact voice speak Bhojpuri like a native, and read messy, bilingual phone replies without ever messing up a number?",
    'scene1__b1': "Before a model can speak Bhojpuri, it needs training data. Vaani has nearly 500 hours of Bhojpuri audio, but 95% is untranscribed. The baseline recipe only cleans the human-transcribed clips, leaving just 24 hours.",
    'scene1__b2': "Our Part 1 pipeline unlocks the whole pool. A language filter strips 71 hours of Hindi bleed-through. A speech gate drops dead air. Automatic speech recognition with a trained ByT5 corrector cleans the transcripts, and a lexicon restores English loanwords to Latin script, giving us 374 hours, 15 times more data.",
    'scene1__b3': "That cuts severe Bhojpuri breakdown clips nearly fourfold, and gives us a rich native speaker bank for Part 2.",
    'scene2__b1': "In Part 2, we want one short clip to speak Hindi, Tamil, English and Bhojpuri in that same person's voice. The baseline, zero-shot OmniVoice, clones the enrollment directly, keeping the voice but carrying over the source accent and room noise.",
    'scene2__b2': "So we cascade. We denoise the clip, pick the nearest native donor, convert their speech into our speaker's voice with Seed-VC, and feed both halves to our LoRA-adapted OmniVoice. Character errors drop across languages, from 22.4 to 19.9% in Bhojpuri, and 11.7 to 9.3% in Hindi.",
    'scene2__intro_enroll': "Here is our speaker's 9-second Hindi recording.",
    'scene2__intro_bho_base': "Now the same voice reading a Bhojpuri flood warning. Baseline first.",
    'scene2__intro_bho_ours': "And now ours.",
    'scene2__bridge': "Now that the voice can speak 4 languages cleanly, what happens when it has to read a live, code-mixed agent reply?",
    'scene3__b1': "The Part 3 baseline asks a 24-billion-parameter language model, Sarvam-M, to rewrite the whole reply as spoken words. The caller waits two and a half seconds of dead air. Because a language model generates text token by token, it is still prone to making mistakes.",
    'scene3__b2': "Instead, we separate context from arithmetic. A lightweight MuRIL tagger marks each word's language and span type without writing a single digit. Deterministic rules expand every number and code, with a grammar-locked fallback only if no rule fits. And the whole reply is ready in just 20 milliseconds.",
    'scene3__intro_a_base': "Listen to a real Hindi-English prescription. Watch the fever temperature. Sarvam-M first.",
    'scene3__intro_a_ours': "Now our frontend, same voice.",
    'scene3__intro_b_base': "Now a Tamil bank alert with a 12-digit account number. Sarvam-M first.",
    'scene3__intro_b_ours': "Now ours, chunked in groups of 4.",
    'scene3__rare': "We rarely fail,",
    'scene3__intro_fail': "but here is one case. 4 foot 10 is read as \"4 and 10\", so the feet and inches are lost.",
    'scene3__proof': "Across 500 test replies, we score 93% versus 66.8% for Sarvam-M, and 90.8% on hand-written replies.",
    'scene3__funfact': "Oh, and one fun fact: this entire narration was generated using our voice cloning system, from a 20-second clip of the original narrator.",
}

MAX_LINE = 42          # characters per line, 2 lines per cue
MAX_CUE = 2 * MAX_LINE
TAIL = 0.30            # cue stays up this long after its last word
MIN_DUR = 1.0


def norm_chars(s):
    return [c for c in s.lower() if c.isalnum()]


def char_times(words):
    """whisper words -> list of (char, t) with times spread linearly inside each word"""
    out = []
    for text, a, b in words:
        cs = norm_chars(text)
        b = a + 0.2 if b is None else b
        for i, c in enumerate(cs):
            out.append((c, a + (b - a) * (i + 0.5) / len(cs)))
    return out


def word_times(sub_text, wwords):
    """time (start, end) for every whitespace word of sub_text, via char alignment to whisper"""
    ct = char_times(wwords)
    wchars = [c for c, _ in ct]
    toks = sub_text.split()
    spans, sc = [], []
    for tok in toks:
        cs = norm_chars(tok)
        spans.append((len(sc), len(sc) + len(cs)))
        sc.extend(cs)
    tmap = [None] * len(sc)
    for blk in SequenceMatcher(None, sc, wchars, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            tmap[blk.a + k] = ct[blk.b + k][1]
    # fill gaps by linear interpolation (ends: clamp to the first/last whisper time)
    known = [i for i, t in enumerate(tmap) if t is not None]
    t0, t1 = ct[0][1], ct[-1][1]
    for i in range(len(tmap)):
        if tmap[i] is None:
            lo = max([k for k in known if k < i], default=None)
            hi = min([k for k in known if k > i], default=None)
            if lo is None and hi is None:
                tmap[i] = t0
            elif lo is None:
                tmap[i] = tmap[hi]
            elif hi is None:
                tmap[i] = tmap[lo]
            else:
                tmap[i] = tmap[lo] + (tmap[hi] - tmap[lo]) * (i - lo) / (hi - lo)
    res = []
    for tok, (a, b) in zip(toks, spans):
        res.append((tok, tmap[a] if b > a else (res[-1][2] if res else t0), tmap[b - 1] if b > a else (res[-1][2] if res else t0)))
    return res


def split_cues(wt):
    cues, cur = [], []
    for i, (tok, a, b) in enumerate(wt):
        cur.append((tok, a, b))
        text = ' '.join(w for w, _, _ in cur)
        nxt = wt[i + 1][0] if i + 1 < len(wt) else ''
        end_sent = re.search(r'[.?!:]["”]?$', tok) is not None
        end_clause = tok.endswith(',')
        too_long = len(text) + 1 + len(nxt) > MAX_CUE
        if not nxt or (end_sent and len(text) >= 18) or (end_clause and len(text) >= 48) or too_long:
            cues.append(cur)
            cur = []
    if cur:
        cues.append(cur)
    # never leave a dangling 1-2 word cue: merge into the previous one if it fits
    merged = []
    for c in cues:
        t = ' '.join(w for w, _, _ in c)
        if merged and len(t) < 14 and len(' '.join(w for w, _, _ in merged[-1])) + 1 + len(t) <= MAX_CUE:
            merged[-1] = merged[-1] + c
        else:
            merged.append(c)
    return merged


def wrap(text):
    if len(text) <= MAX_LINE:
        return [text]
    words = text.split()
    best = None
    for k in range(1, len(words)):
        l1, l2 = ' '.join(words[:k]), ' '.join(words[k:])
        if len(l1) > MAX_LINE + 4 or len(l2) > MAX_LINE + 4:
            continue
        score = abs(len(l1) - len(l2)) - (6 if l1.endswith(',') else 0) + (12 if re.search(r'\d$', l1) else 0)
        if best is None or score < best[0]:
            best = (score, [l1, l2])
    return best[1] if best else [text]


def build():
    tl = json.loads((ROOT / 'config/timeline.json').read_text())
    ww = json.loads((ROOT / 'narration/whisper_words.json').read_text())
    off, offs = 0.0, {}
    for s in SCENES:
        offs[s] = off
        off += math.ceil(tl[s]['duration'] * FPS - 1e-6) / FPS
    cues = []
    for key, text in SUBS.items():
        scene, beat = key.split('__')
        b = tl[scene]['beats'].get(beat)
        if b is None or key not in ww:
            print('skip (not in timeline / no words):', key)
            continue
        base = offs[scene] + b['start']
        # whisper ran on the 1.18x files (scene1: 1.27x; funfact: 1.0x, never sped): rescale to this slot's tempo
        measured = 1.0 if beat == 'funfact' else SCENE_TEMPO.get(scene, NARR_TEMPO)
        k = 1.0 if beat == 'funfact' else measured / slot_tempo(scene, beat)
        words = [[w, a * k, None if e is None else e * k] for w, a, e in ww[key]['words']]
        for c in split_cues(word_times(text, words)):
            cues.append([base + c[0][1] - 0.05, base + c[-1][2] + TAIL, ' '.join(w for w, _, _ in c)])
    cues.sort()
    for i, c in enumerate(cues):
        c[1] = max(c[1], c[0] + MIN_DUR)
        if i + 1 < len(cues):
            c[1] = min(c[1], cues[i + 1][0] - 0.04)
    return cues


def ts(t, sep):
    t = max(0.0, t)
    h, m, s = int(t // 3600), int(t % 3600 // 60), t % 60
    return f'{h:02d}:{m:02d}:{s:06.3f}'.replace('.', sep) if sep == ',' else f'{h}:{m:02d}:{s:05.2f}'


def write(cues):
    srt = []
    for i, (a, b, text) in enumerate(cues, 1):
        srt.append(f'{i}\n{ts(a, ",")} --> {ts(b, ",")}\n' + '\n'.join(wrap(text)) + '\n')
    (ROOT / 'build').mkdir(exist_ok=True)
    (ROOT / 'build/subtitles.srt').write_text('\n'.join(srt), encoding='utf-8')
    ass = [
        '[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1920', 'PlayResY: 1080', 'WrapStyle: 2', '',
        '[V4+ Styles]',
        'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, '
        'Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
        # white text on a translucent dark box (BorderStyle 3), bottom centre
        'Style: Sub,Inter,38,&H00F0F6FC,&H00F0F6FC,&H50080B10,&H50080B10,0,0,0,0,100,100,0,0,3,10,0,2,200,200,34,1',
        '', '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    ]
    for a, b, text in cues:
        ass.append(f'Dialogue: 0,{ts(a, ".")},{ts(b, ".")},Sub,,0,0,0,,' + r'\N'.join(wrap(text)))
    (ROOT / 'build/subtitles.ass').write_text('\n'.join(ass) + '\n', encoding='utf-8')
    print(f'{len(cues)} cues -> build/subtitles.srt, build/subtitles.ass')


def burn(src, dst):
    fonts = os.environ.get('DEMO_FONTS_DIR', '')
    # run from build/ so the filter paths need no Windows drive-letter escaping
    vf = 'ass=subtitles.ass' + (f":fontsdir='{Path(fonts).as_posix().replace(':', chr(92) + ':')}'" if fonts else '')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(Path(src).resolve()), '-vf', vf,
                    '-c:v', 'libx264', '-crf', '17', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
                    '-c:a', 'copy', '-movflags', '+faststart', str(Path(dst).resolve())],
                   check=True, cwd=ROOT / 'build')
    print('Wrote', dst)


if __name__ == '__main__':
    write(build())
    if '--burn' in sys.argv:
        i = sys.argv.index('--burn')
        burn(sys.argv[i + 1], sys.argv[i + 2])

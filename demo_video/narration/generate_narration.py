#!/usr/bin/env python3
"""
Clone the original narrator's voice using the submitted interiit-final/part2 system
and synthesize every narration beat in demo_video/narration/lines.csv.
"""
import csv
import hashlib
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

RT = Path('/scratch/samyak/interiit/rime_demo/p2_runtime')
P2 = Path('/scratch/samyak/interiit/rime_demo/interiit-final/part2')
NARR_DIR = Path('/scratch/samyak/interiit/rime_demo/demo_video/narration')
ENROLL = NARR_DIR / 'narrator_enroll.wav'
LINES_CSV = NARR_DIR / 'lines.csv'
WAVS_DIR = NARR_DIR / 'wavs'
WAVS_DIR.mkdir(parents=True, exist_ok=True)

env = os.environ.copy()
env.update({
    'P2_PYTHON': str(RT / 'envs/main/bin/python'),
    'P2_OMNI_PYTHON': str(RT / 'envs/main/bin/python'),
    'P2_SEEDVC_PYTHON': str(RT / 'envs/seedvc/bin/python'),
    'P2_DENOISE_PYTHON': str(RT / 'envs/denoise/bin/python'),
    'P2_MODELS_DIR': str(RT / 'models'),
    'P2_LARGE_DIR': str(RT / 'large'),
    'P2_WORK_DIR': str(RT / 'work'),
    'P2_SEEDVC_CODE': str(RT / 'third_party/seed-vc'),
    'P2_UTMOS_CODE': str(RT / 'third_party/UTMOSv2'),
    'P2_DF_MODEL_DIR': str(RT / 'models/deepfilternet3'),
    'HF_HOME': str(RT / 'cache/hf'),
    'TORCH_HOME': str(RT / 'cache/torch'),
    'TMPDIR': str(RT / 'cache/tmp'),
})

def run(cmd, cwd=P2):
    print('>>', ' '.join(map(str, cmd)), flush=True)
    subprocess.run(cmd, cwd=str(cwd), env=env, check=True)

def main():
    # 1. Select the single nearest English donor for narrator_enroll.wav
    enroll_csv = NARR_DIR / 'narrator_enroll_list.csv'
    picks_csv = NARR_DIR / 'narrator_donor_pick.csv'
    with open(enroll_csv, 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['enrollment', 'enroll_lang', 'lang'])
        w.writerow([str(ENROLL), 'en', 'en'])

    run([env['P2_PYTHON'], '-m', 'src.inference.select_donors',
         '--in', str(enroll_csv), '--out', str(picks_csv), '--preprocess'])

    # 2. Fetch ONLY that donor's clips from S3 (instead of all 13,498 bank clips!)
    import json
    with open(picks_csv) as f:
        pick = next(csv.DictReader(f))
    clip_ids = [c.replace('|', '_') for c in json.loads(pick['clips'])]
    print(f"Selected English donor: {pick['donor']} ({len(clip_ids)} clips)", flush=True)

    want_paths = {f'large/bank/clips/{cid}.wav' for cid in clip_ids}
    with open(P2 / 'large_files.tsv') as f:
        for r in csv.DictReader(f, delimiter='\t'):
            if r['path'] in want_paths:
                dst = RT / r['path']
                dst.parent.mkdir(parents=True, exist_ok=True)
                if not (dst.exists() and dst.stat().st_size == int(r['bytes'])):
                    print(f"Fetching donor clip {r['path']}...", flush=True)
                    urllib.request.urlretrieve(r['url'], dst)
                    h = hashlib.sha256(dst.read_bytes()).hexdigest()
                    assert h == r['sha256'], f"SHA mismatch for {r['path']}"

    # 3. Build Part 2 batch items CSV for every narration line
    batch_csv = NARR_DIR / 'batch_items.csv'
    with open(LINES_CSV) as fin, open(batch_csv, 'w', newline='') as fout:
        w = csv.writer(fout)
        w.writerow(['enrollment', 'enroll_lang', 'text', 'lang', 'key', 'out'])
        for r in csv.DictReader(fin):
            w.writerow([str(ENROLL), 'en', r['text'], 'en', r['key'], f"{r['key']}.wav"])

    # 4. Run Part 2 final inference on remaining items (resumes automatically if wav already exists)
    #    (keep whisper-large-v3 word aligner on CPU so the 8 GB RTX 4060 has full VRAM for Seed-VC + OmniVoice + LoRA)
    env['PYTORCH_CUDA_ALLOC_CONF'] = 'expandable_segments:True'
    shim = (
        "import sys, torch, include.config as CFG, include.models as M, src.inference.pipeline as P, src.inference.cli as C\n"
        "from transformers import pipeline as hf_pipe\n"
        "class FastCPUWords(M.Words):\n"
        "  def __init__(self, device='cpu'):\n"
        "    self.asr = hf_pipe('automatic-speech-recognition', model=str(CFG.MODEL['whisper-small']), dtype=torch.float32, device='cpu')\n"
        "M.Words = FastCPUWords; P.Words = FastCPUWords\n"
        "sys.argv = ['cli', '--batch', sys.argv[1], '--out-dir', sys.argv[2], '--system', 'final']\n"
        "C.main()\n"
    )
    run([env['P2_PYTHON'], '-c', shim, str(batch_csv), str(WAVS_DIR)])
    print('=== ALL NARRATION WAVS GENERATED ===', flush=True)

if __name__ == '__main__':
    main()

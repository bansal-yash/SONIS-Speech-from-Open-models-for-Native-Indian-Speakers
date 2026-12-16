#!/usr/bin/env bash
set -euo pipefail

RT=/scratch/samyak/interiit/rime_demo/p2_runtime
P2=/scratch/samyak/interiit/rime_demo/interiit-final/part2

export TMPDIR=$RT/cache/tmp
export PIP_CACHE_DIR=$RT/cache/pip
export HF_HOME=$RT/cache/hf
export TORCH_HOME=$RT/cache/torch
export XDG_CACHE_HOME=$RT/cache/xdg
mkdir -p "$TMPDIR" "$PIP_CACHE_DIR" "$HF_HOME" "$TORCH_HOME" "$XDG_CACHE_HOME"

echo "=== 1. Setting up Part 2 Python environments ==="
cd "$P2"
bash scripts/setup_envs.sh "$RT/envs" \
  --python313 "$RT/py313/bin/python" \
  --python310 "$RT/py310/bin/python"

export P2_PYTHON=$RT/envs/main/bin/python
export P2_OMNI_PYTHON=$RT/envs/main/bin/python
export P2_SEEDVC_PYTHON=$RT/envs/seedvc/bin/python
export P2_DENOISE_PYTHON=$RT/envs/denoise/bin/python
export P2_MODELS_DIR=$RT/models
export P2_LARGE_DIR=$RT/large
export P2_WORK_DIR=$RT/work
export P2_SEEDVC_CODE=$RT/third_party/seed-vc
export P2_UTMOS_CODE=$RT/third_party/UTMOSv2
export P2_DF_MODEL_DIR=$RT/models/deepfilternet3

echo "=== 2. Downloading ungated Part 2 inference models + Seed-VC + DeepFilterNet3 ==="
"$P2_PYTHON" tools/download_models.py models \
  omnivoice whisper-large-v3 spkrec-ecapa-voxceleb seed-vc campplus bigvgan-v2-22khz-80band-256x whisper-small
"$P2_PYTHON" tools/download_models.py seedvc-code
mkdir -p "$P2_DF_MODEL_DIR"
"$P2_DENOISE_PYTHON" tools/download_models.py deepfilternet

echo "=== 3. Downloading trained weights + bank metadata from S3 ==="
"$P2_PYTHON" - <<'PY'
import csv, hashlib, os, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

tsv = Path('/scratch/samyak/interiit/rime_demo/interiit-final/part2/large_files.tsv')
large_dir = Path('/scratch/samyak/interiit/rime_demo/p2_runtime/large')

rows = []
with open(tsv) as f:
    for r in csv.DictReader(f, delimiter='\t'):
        p = r['path']
        if p.startswith('large/weights/omnivoice_lora/') or p.startswith('large/weights/seedvc/') or p in {
            'large/bank/bank.parquet',
            'large/bank/emb_ecapa.npy',
            'large/bank/means.json',
            'large/bank/clips_manifest.csv',
        }:
            rows.append(r)

print(f'Fetching {len(rows)} files from S3...', flush=True)

def fetch(r):
    rel = r['path'].removeprefix('large/')
    dst = large_dir / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists() and dst.stat().st_size == int(r['bytes']):
        return f'SKIP {rel}'
    urllib.request.urlretrieve(r['url'], dst)
    h = hashlib.sha256(dst.read_bytes()).hexdigest()
    assert h == r['sha256'], f'SHA mismatch for {rel}: {h} != {r["sha256"]}'
    return f'OK   {rel} ({int(r["bytes"])/1e6:.1f} MB)'

with ThreadPoolExecutor(max_workers=8) as ex:
    for msg in ex.map(fetch, rows):
        print(msg, flush=True)
PY

echo "=== PART 2 SETUP COMPLETE ==="

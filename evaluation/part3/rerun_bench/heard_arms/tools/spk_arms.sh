#!/bin/bash
# resources: 16 CPUs, 1 GPU, 128G RAM
# (spk_arms.sh: spk5709.sh with speak_arms.py in place of speak_submitted.py + asr_submitted.py)
# time limit: 00:45:00
# The released replies heard in the submitted voice (speaker 5709/spk2), one folder the gold-free judge reads:
#   trace_spans@e2e / trace_baseline@e2e = core transcripts of the submitted WAVs (asr_submitted.py),
#   trace_rules@e2e = the rules-only control spoken the way generate.py speaks (speak_submitted.py; ours re-spoken as the check).
# Part 2's runtime is heard.sh's (= run_dn3.pbs's env_p2.sh, DeepFilterNet3 copy, preflight); guards as heard.sh.
#   OUT  default $W/holy_out/er_released_heard_arms
set -o pipefail
unset PYTHONPATH PYTHONHOME VIRTUAL_ENV CONDA_PREFIX CONDA_DEFAULT_ENV LD_LIBRARY_PATH
: "${W:?set W to the work folder}" "${P2R:?set P2R to part2/ of code.zip}" "${X:?set X to the shared models folder}"
: "${DF:?set DF to the DeepFilterNet3 model folder}" "${P2_LARGE:?set P2_LARGE to Part 2 large files}"
E=$W/endterm_p3
F=$W/fresh_env
CUDNN=$F/p2seedvc/lib/python3.13/site-packages/nvidia/cudnn/lib
CLUSTER_ROOT=${JOB_WORKDIR:?submit from the repo root}
H=$CLUSTER_ROOT/eval/experiments/endterm_rerun/heard
source "$CLUSTER_ROOT/cluster.env" && source "$CLUSTER_ROOT/shared/jobs/common.sh" || { echo "!!!! cluster.env or common.sh missing"; exit 1; }
OUT_DIR=${OUT:-$W/holy_out/er_released_heard_arms}
D=$OUT_DIR/p2rt                                   # Part 2's runtime for this run: work folder, caches, tmp, DeepFilterNet3 copy
DFM=$D/df_model
die() { echo "!!!! GUARD: $*"; exit ${2:-9}; }
for e in p2main p2seedvc p2denoise; do [ -x $F/$e/bin/python ] || die "no $F/$e" 1; done
[ -d $CUDNN ] || die "no $CUDNN" 1
mkdir -p $D/p2work/cache/ecapa $D/p2work/cache/hf $D/tmp $D/preflight/work $DFM/checkpoints
[ -f $DFM/checkpoints/model_120.ckpt.best ] || { cp $DF/config.ini $DFM/ && cp $DF/checkpoints/model_120.ckpt.best $DFM/checkpoints/; } || die "cannot copy DeepFilterNet3" 1
cmp $DF/config.ini $DFM/config.ini && cmp $DF/checkpoints/model_120.ckpt.best $DFM/checkpoints/model_120.ckpt.best || die "DeepFilterNet3 copy differs" 1
$F/p2main/bin/python - $P2R/freeze_part2_files.tsv $DFM <<'EOF' || die "DeepFilterNet3 copy is not the submitted one" 1
import csv, hashlib, sys
rows = [r for r in csv.DictReader(open(sys.argv[1]), delimiter="\t") if r["group"] == "deepfilternet3"]
ok = 0
for r in rows:
    name = r["path"].split("DeepFilterNet3/")[-1]
    got = hashlib.sha256(open(f"{sys.argv[2]}/{name}", "rb").read()).hexdigest()
    ok += got == r["sha256"]; print(r["path"], "ok" if got == r["sha256"] else f"BAD {got}")
sys.exit(0 if rows and ok == len(rows) else 1)
EOF

# env_p2.sh: the text of run_dn3.pbs line for line, with D = this run's p2rt folder
cat > $D/env_p2.sh <<EOS
# Part 2 in the fresh environments ($F): the submitted env_p2_part3.sh with the fresh Pythons in place of the
# conda main + .venv-omni activations; models, large files and code at the same places as the submitted run
if ! command -v module >/dev/null 2>&1; then source /etc/profile.d/modules.sh; fi
module load cuda/13.0 2>/dev/null || echo "WARN: module cuda/13.0 not loaded"
case ":\${LD_LIBRARY_PATH:-}:" in *:/apps/cuda/13.0/lib64:*) ;; *) echo "!!!! cuda/13.0 libraries not on LD_LIBRARY_PATH"; exit 1;; esac
export PATH=$F/p2main/bin:\$PATH
# module cuda/13.0 puts cuDNN 9.12 first; torch 2.11 needs its bundled 9.19 (the fresh copy of t2parler's)
export LD_LIBRARY_PATH="$CUDNN:\${LD_LIBRARY_PATH:-}"
export P2_PYTHON=$F/p2main/bin/python P2_OMNI_PYTHON=$F/p2main/bin/python
export P2_SEEDVC_PYTHON=$F/p2seedvc/bin/python P2_DENOISE_PYTHON=$F/p2denoise/bin/python
export P2_DF_MODEL_DIR=$DFM P2_MODELS_DIR=$X/models
export P2_LARGE_DIR=$P2_LARGE P2_SEEDVC_CODE=$X/third_party/seed-vc P2_UTMOS_CODE=$X/third_party/UTMOSv2
export P2_WORK_DIR=\${P2_WORK_DIR_OVERRIDE:-$D/p2work} P2_ECAPA_SAVEDIR=$D/p2work/cache/ecapa HF_HOME=$D/p2work/cache/hf TMPDIR=$D/tmp
export HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1
unset http_proxy https_proxy HTTP_PROXY HTTPS_PROXY
export OMP_NUM_THREADS=3 MKL_NUM_THREADS=3 TOKENIZERS_PARALLELISM=false PYTHONUNBUFFERED=1
mkdir -p "\$P2_WORK_DIR" "\$P2_ECAPA_SAVEDIR" "\$HF_HOME" "\$TMPDIR"
echo "host \$(hostname), job \${PBS_JOBID:-none}, python \$(command -v python)"
EOS

echo "== preflight in Part 2's runtime as holy.sh hands it over (run_dn3.pbs 3c): step-4 word timestamps, step-0 worker $(date +%T)"
( source /etc/profile.d/modules.sh; module unload cuda/13.0 2>/dev/null; module load cuda/12.6 2>/dev/null
  for d in /usr/local/cuda-12.6/lib64 /apps/cuda/12.6/lib64; do [ -d $d ] && export LD_LIBRARY_PATH=$d:${LD_LIBRARY_PATH:-}; done
  export LD_LIBRARY_PATH=$(printf %s "${LD_LIBRARY_PATH:-}" | tr : '\n' | { grep -v '12\.6' || true; } | paste -sd: -)
  export P2_WORK_DIR_OVERRIDE=$D/preflight/work
  source $D/env_p2.sh || exit 1
  echo "LD_LIBRARY_PATH=$LD_LIBRARY_PATH OMP_NUM_THREADS=$OMP_NUM_THREADS P2_WORK_DIR=$P2_WORK_DIR"
  cd $P2R && PYTHONPATH=$P2R $P2_PYTHON - $E/voice/en.wav $D/preflight/en_denoised.wav <<'EOF'
import sys
import torchcodec
from include.audio import load24
from include.models import Words
ws = Words(device="cuda")(load24(sys.argv[1]), "en")
print("torchcodec", torchcodec.__version__, "imports; step-4 Whisper word timestamps ok:", len(ws), "words", ws[:2])
from src.inference.denoise import run_denoise
run_denoise([{"src": sys.argv[1], "out": sys.argv[2]}])
import soundfile as sf
y, sr = sf.read(sys.argv[2])
print("step-0 worker ok:", len(y), "samples at", sr)
EOF
) 2>&1 | tee $D/preflight/preflight.log
[ ${PIPESTATUS[0]} = 0 ] || die "preflight failed" 4
grep -E "FALLBACK|SKIPPED|Traceback|Error|[Ff]ailed|Permission|!!!!" $D/preflight/preflight.log && die "preflight log has error lines" 4
[ -s $D/preflight/en_denoised.wav ] || die "preflight wrote no denoised clip" 4

echo "== speak and transcribe $(date +%T)"
export INDIC_CORE=${INDIC_CORE:-$M/indic-transcribe-core} P2_REPO=$P2R P2_ENV_SETUP=$D/env_p2.sh P2_SEED=42
cache_env vllm inductor triton xdg tmp hf
export HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 TOKENIZERS_PARALLELISM=false PYTHONUNBUFFERED=1 PYTHONPATH=$CLUSTER_ROOT OMP_NUM_THREADS=8
source /etc/profile.d/modules.sh 2>/dev/null || true
module unload cuda/13.0 2>/dev/null || true; module load cuda/12.6 2>/dev/null || true
for d in /usr/local/cuda-12.6/lib64 /apps/cuda/12.6/lib64; do [ -d $d ] && export LD_LIBRARY_PATH=$d:${LD_LIBRARY_PATH:-}; done
cuda_uuid_to_index
echo "sha $(cat "$CLUSTER_ROOT/.synced_sha" 2>/dev/null) out=$OUT_DIR"
cd $CLUSTER_ROOT
"$TORCH_PY" -u $H/speak_arms.py --manifest $E/dn4_main/part3/manifest.csv --prompt $E/voice/en.wav --ours $W/holy_out/er_released_heard_asr_5709 \
  --holy $W/holy_out --out $OUT_DIR xlit_none=er_released_xlit_none:spans@e2e xlit_top1=er_released_xlit_top1:spans@e2e names_table=er_released_names_table:spans@e2e sense_off=er_released_sense_off:spans@e2e sense_l2r=er_released_sense_l2r:spans@e2e repairs_off=er_released_repairs_off:spans@e2e attrs_off=er_released_attrs_off:spans@e2e short_off=er_released_short_off:spans@e2e fb_off=er_released_fb_off:spans@e2e sanitize_off=er_released_sanitize_off:spans@e2e codes_native=er_released_codes_native:spans@e2e allrules_nofb=er_released_allrules_nofb:rules@e2e allrules_fbon=er_released_allrules:rules@e2e 2>&1 | tee $D/speak.log
[ ${PIPESTATUS[0]} = 0 ] || die "speak_arms failed" 5

echo "== guards $(date +%T)"
hits=$(grep -n -E "FALLBACK|SKIPPED|Traceback|Error|[Ff]ailed|Permission|!!!!" $OUT_DIR/part2/run.log 2>/dev/null)
[ -z "$hits" ] || { echo "$hits" | head -20; die "fallback or error lines in Part 2's log" 6; }
for f in $(find $D/p2work -name fallbacks.json 2>/dev/null); do
  $F/p2main/bin/python -c "import json,sys; d=json.load(open(sys.argv[1])); print(sys.argv[1], len(d), 'fallbacks'); sys.exit(1 if d else 0)" $f || die "Part 2 lists fallbacks in $f" 6
done
n=$(ls $D/p2work/inference/denoised/*.wav 2>/dev/null | wc -l); echo "denoised enrollments: $n"; [ "$n" -ge 1 ] || die "step 0 did not run" 6
cmp $D/preflight/en_denoised.wav $D/p2work/inference/denoised/*.wav && echo "denoised enrollment = preflight's"
grep -a "ours re-spoken" $D/speak.log
echo "== all guards passed $(date +%T): $OUT_DIR"

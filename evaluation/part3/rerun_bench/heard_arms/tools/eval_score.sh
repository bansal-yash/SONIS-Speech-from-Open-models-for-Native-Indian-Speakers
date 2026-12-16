#!/bin/bash
# The ablation table's eval heard column: the transcripts of ours (er_released_heard_asr_5709, the submitted WAVs) and of each
# switched-off system (er_released_heard_arms/trace_<arm>.jsonl, heard/spk_arms.sh) scored as text, as the eval text column was
# (evaluation bundle rerun_bench: tools/prep_ans.py put the organisers' readings into items.json, then the bench's `score`).
# Writes $W/holy_out/er_released_heard_arms_ans/<ours|arm>/rows, then eval_summary.py. CPU only; run from the repo root on the cluster.
#   ANSWERS  items.json with the organisers' readings (the bundle's runs/heard_asr_5709/items.json)
set -o pipefail
unset GOLD                                   # the bench reads GOLD as its gold version
CLUSTER_ROOT=${JOB_WORKDIR:-$PWD}
source "$CLUSTER_ROOT/cluster.env" || exit 1
O=$W/holy_out; A=$O/er_released_heard_arms_ans; H=$CLUSTER_ROOT/eval/experiments/endterm_rerun
: "${ANSWERS:?items.json with the organisers readings}"
ARMS="xlit_none xlit_top1 names_table sense_off sense_l2r repairs_off attrs_off short_off fb_off sanitize_off codes_native"
for name in ours $ARMS; do
  d=$A/$name; rm -rf $d; mkdir -p $d; cp $ANSWERS $d/items.json
  if [ $name = ours ]; then src=$O/er_released_heard_asr_5709/trace_spans@e2e.jsonl; else src=$O/er_released_heard_arms/trace_$name.jsonl; fi
  cp $src $d/trace_spans@e2e.jsonl || exit 1
  ( cd $CLUSTER_ROOT && OUT_DIR=$d SET=released SPLIT=all CI_SEED=20261203 PYTHONPATH=$CLUSTER_ROOT HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 \
      nice -n 10 "$TORCH_PY" -m eval.runner.bench score ) 2>&1 | tail -1 || { echo "!!!! score $name failed"; exit 1; }
done
( cd $CLUSTER_ROOT && PYTHONPATH=$CLUSTER_ROOT "$TORCH_PY" $H/arms_heard/eval_summary.py $A $ARMS )

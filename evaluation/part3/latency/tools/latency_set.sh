#!/bin/bash
# resources: 16 CPUs, 1 GPU, 128G RAM
# time limit: set at submit (README.md)
# eval/jobs/latency.sh, unchanged, on every reply of one bench set: TORCH_PY is py_shim.sh, which runs measure_set.py in place of
# eval.experiments.latency.measure. Outputs: $W/latency/$TAG/latency_<mode>.json, set_<mode>.json.
#   LAT_SET, LAT_SPLIT  bench set (released / all | clean / test)     LAT_N  smoke: first N per pair
#   TAG, MODES (default ours+sarvam), RUN (optional: a bench run folder for same_as_scored)
: "${JOB_ID:=local}" "${JOB_WORKDIR:=$PWD}"
CLUSTER_ROOT=${JOB_WORKDIR:?submit from the repo root}
: "${LAT_SET:?LAT_SET}" "${TAG:?TAG}"
export LAT_SET LAT_SPLIT=${LAT_SPLIT:-all} LAT_N=${LAT_N:-0} MODES=${MODES:-ours+sarvam} TAG CI_SEED=${CI_SEED:-20261203}
export LAT_REAL_PY=$(unset TORCH_PY; source "$CLUSTER_ROOT/cluster.env" >/dev/null; echo "$TORCH_PY")
[ -x "$LAT_REAL_PY" ] || { echo "!!!! no python at $LAT_REAL_PY"; exit 1; }
export TORCH_PY=$CLUSTER_ROOT/eval/experiments/endterm_rerun/latency_robust/py_shim.sh
echo "latency_set: LAT_SET=$LAT_SET LAT_SPLIT=$LAT_SPLIT LAT_N=$LAT_N TAG=$TAG MODES=$MODES RUN=${RUN:-none} python=$LAT_REAL_PY"
exec bash "$CLUSTER_ROOT/eval/jobs/latency.sh"

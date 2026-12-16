#!/bin/bash
# resources: 16 CPUs, 1 GPU, 128G RAM
# time limit: set at submit (README.md)
# Every run of this study, one after another in ONE job (the account's queue cap allows one job of ours at a time):
#   PHASE=smoke  robust.sh on rob_test and rob_released (N_ITEMS=2), latency_set.sh on 3 released replies per pair
#   PHASE=full   latency r1..r3 (released, then test, per repeat), robust.sh on rob_test, rob_released, and rob_devs when built
#   PHASE=devs   robust.sh on rob_devs alone
# A latency step whose baseline server died on a FlashInfer ninja build is rerun for sarvam alone with VLLM_USE_FLASHINFER_SAMPLER=0
# (greedy decoding does not sample; the flag only skips that kernel), and the log says so.
: "${JOB_ID:=local}" "${JOB_WORKDIR:=$PWD}"
CLUSTER_ROOT=${JOB_WORKDIR:?submit from the repo root}
source "$CLUSTER_ROOT/cluster.env" || { echo "!!!! cluster.env missing"; exit 1; }
P=$CLUSTER_ROOT/eval/experiments/endterm_rerun/latency_robust
export CI_SEED=${CI_SEED:-20261203}
FAILED=()
lat() {                                                          # lat SET SPLIT TAG [LAT_N]
  local out=$W/latency/$3
  echo "######## latency $1/$2 -> $out $(date +%T)"
  env LAT_SET=$1 LAT_SPLIT=$2 TAG=$3 LAT_N=${4:-0} MODES=ours+sarvam bash $P/latency_set.sh
  if [ ! -f $out/latency_sarvam.json ] && grep -qi "ninja" $out/vllm_baseline.log 2>/dev/null; then
    echo "!!!! $3: baseline server failed on a FlashInfer ninja build: rerunning sarvam with VLLM_USE_FLASHINFER_SAMPLER=0"
    mv $out/vllm_baseline.log $out/vllm_baseline.failed.log
    env LAT_SET=$1 LAT_SPLIT=$2 TAG=$3 LAT_N=${4:-0} MODES=sarvam VLLM_USE_FLASHINFER_SAMPLER=0 bash $P/latency_set.sh
  fi
  for m in ours sarvam; do [ -f $out/latency_$m.json ] || { echo "!!!! $3: no latency_$m.json"; FAILED+=("$3/$m"); }; done
}
rob() {                                                          # rob NAME SPLIT [N_ITEMS]
  echo "######## robust rob_$1/$2 $(date +%T)"
  env SET=rob_$1 SPLIT=$2 NAME=$1 ${3:+N_ITEMS=$3} bash $P/robust.sh || FAILED+=("rob_$1")
}
date; hostname; echo "PHASE=${PHASE:?PHASE smoke|full} sha $(cat $CLUSTER_ROOT/.synced_sha 2>/dev/null)"
case $PHASE in
  smoke) rob test test 2; rob released all 2; lat released all er_lat_smoke 3 ;;
  full)  for k in 1 2 3; do lat released all er_lat_released_r$k; lat clean test er_lat_test_r$k; done
         rob test test; rob released all
         if [ -f $CLUSTER_ROOT/eval/data/rob_devs/final.jsonl ]; then rob devs all; else echo "rob_devs not built: skipped"; fi ;;
  devs)  rob devs all ;;                                         # dev-S came after the full job: its own job
  *) echo "!!!! PHASE $PHASE"; exit 1 ;;
esac
echo "seq failed: ${FAILED[*]:-none}"; date
[ ${#FAILED[@]} -eq 0 ]

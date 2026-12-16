"""``eval.experiments.latency.measure`` on every reply of one bench set, in place of its fixed 50 test replies.

    LAT_SET=released LAT_SPLIT=all python -m eval.experiments.endterm_rerun.latency_robust.measure_set ours|sarvam --out DIR [--run RUN]

The harness draws its replies in ``measure.sample`` (25 per pair of ``clean`` test); this module puts another ``sample`` in its
place and then runs the harness's own ``main``, so the timing, the warm-up, the cache clearing and the summaries are the harness's.
- measured: every row of ``eval/data/<LAT_SET>/final.jsonl`` with ``split == LAT_SPLIT`` (``all``: every row), hi-en then ta-en,
  by id; ``LAT_N`` > 0 keeps the first N per pair (smoke).
- warm-up (never measured): ``--warmup-per-pair`` (default 5) replies per pair of ``clean`` validation, drawn by
  ``rng_for("latency_robust", "warmup", pair)``; validation shares no reply with test or released (checked).
``--per-pair`` is ignored. ``DIR/set_<mode>.json`` records the set, the split and the measured and warm-up ids.
"""
from __future__ import annotations

import hashlib
import json
import os
import sys
from pathlib import Path

from eval.experiments.latency import measure
from shared import jsonl
from shared.paths import EVAL_DATA
from shared.rng import rng_for


def sample(per_pair: int = measure.PER_PAIR, warmup: int = measure.WARMUP_PER_PAIR) -> tuple[list[dict], list[dict]]:
    name, split, n = os.environ["LAT_SET"], os.environ.get("LAT_SPLIT", "all"), int(os.environ.get("LAT_N", "0"))
    rows = [r for r in jsonl.read(EVAL_DATA / name / "final.jsonl") if split == "all" or r["split"] == split]
    if {r["pair"] for r in rows} - set(measure.PAIRS):
        raise SystemExit(f"{name}/{split}: rows of a pair the harness does not know")
    val = [r for r in jsonl.read(EVAL_DATA / "clean" / "final.jsonl") if r["split"] == "validation"]
    test, warm = [], []
    for pair in measure.PAIRS:
        its = sorted((r for r in rows if r["pair"] == pair), key=lambda r: r["id"])
        test += its[:n] if n > 0 else its
        pool = sorted((r for r in val if r["pair"] == pair), key=lambda r: r["id"])
        rng_for("latency_robust", "warmup", pair).shuffle(pool)
        warm += pool[:warmup]
    clash = {r["id"] for r in test} & {r["id"] for r in warm} | {r["text"] for r in test} & {r["text"] for r in warm}
    if clash:
        raise SystemExit(f"warm-up replies overlap the measured ones: {sorted(clash)[:3]}")
    return warm, test


def record(out_dir: str, mode: str) -> None:
    warm, test = sample(warmup=_arg("--warmup-per-pair", measure.WARMUP_PER_PAIR))
    src = EVAL_DATA / os.environ["LAT_SET"] / "final.jsonl"
    p = Path(out_dir) / f"set_{mode}.json"
    p.write_text(json.dumps({"set": os.environ["LAT_SET"], "split": os.environ.get("LAT_SPLIT", "all"), "lat_n": int(os.environ.get("LAT_N", "0")),
                             "source_sha256": hashlib.sha256(src.read_bytes()).hexdigest(), "n": len(test), "ids": [r["id"] for r in test],
                             "warmup_ids": [r["id"] for r in warm]}, ensure_ascii=False, indent=1), encoding="utf-8")


def _arg(flag, default):
    a = sys.argv[1:]
    return int(a[a.index(flag) + 1]) if flag in a else default


measure.sample = sample                                    # ours() and sarvam() look ``sample`` up in their module at call time

if __name__ == "__main__":
    argv = sys.argv[1:]
    measure.main(argv)
    record(argv[argv.index("--out") + 1], argv[0])

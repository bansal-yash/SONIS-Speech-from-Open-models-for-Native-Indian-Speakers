"""The texts of each rerun (trace_<system>.jsonl) against the locked Part 3 manifest (`text` column of outputs.zip).

    python check_locked.py RUNS_DIR LOCKED_MANIFEST_CSV OUT_TXT

Ours = spans@e2e, baseline = baseline@e2e. In heard_asr* runs a trace's `output` is a transcript, so the text sent to the
voice (`spoken`) is compared instead. Standard library only.
"""
import csv
import json
import sys
from pathlib import Path

RUNS, MANIFEST, OUT = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
locked = {(r["system"], r["pooled_id"]): r["text"] for r in csv.DictReader(open(MANIFEST, encoding="utf-8"))}
lines = ["run | ours: texts that differ from the locked manifest | baseline: texts that differ"]
for run in sorted(p.name for p in RUNS.iterdir() if p.is_dir()):
    cells = []
    for name, system in (("spans@e2e", "ours"), ("baseline@e2e", "baseline")):
        f = RUNS / run / f"trace_{name}.jsonl"
        if not f.exists():
            cells.append("-")
            continue
        field = "spoken" if run.startswith("heard_asr") else "output"
        trace = {d["id"]: d[field] for d in map(json.loads, open(f, encoding="utf-8"))}
        ids = [i for s, i in locked if s == system]
        assert sorted(trace) == sorted(ids), f"{run} {name}: not the 50 locked replies"
        cells.append(f"{sum(trace[i] != locked[(system, i)] for i in ids)} of {len(ids)}")
    lines.append(f"{run} | {cells[0]} | {cells[1]}")
OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
print(OUT.read_text(encoding="utf-8"))

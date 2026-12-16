"""Eval heard for switched-off systems: each system's released replies whose text differs from ours, spoken in the submitted voice
(speaker 5709/spk2) and transcribed by IndicConformer core; replies whose text equals ours keep our submitted WAV's transcript
(the voice is deterministic: ours re-spoken came out byte-identical 50/50, speak_submitted.py).

    python speak_arms.py --manifest <dn4_main>/part3/manifest.csv --prompt <voice>/en.wav --ours <er_released_heard_asr_5709> \
        --holy <holy_out> --out <folder> NAME=RUN:SYSTEM [...]

Text as speak_submitted.py sends it (the trace output stripped), key part3|20261203|<pair>|<pooled id> (the submitted seed), Part 2's
frozen inference in one batch. -> <out>/trace_<NAME>.jsonl (id, output = transcript, changed, wav) per system, <out>/speak.json."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from asr_submitted import LANG, read16k  # noqa: E402

from eval.runner import part2_frozen as P2  # noqa: E402

SEED = 20261203


def trace(p):
    return {r["id"]: (r["output"] or "").strip() for r in map(json.loads, open(p, encoding="utf-8"))}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for k in ("--manifest", "--prompt", "--ours", "--holy", "--out"): ap.add_argument(k, required=True)
    ap.add_argument("systems", nargs="+")
    a = ap.parse_args(argv)
    man = [r for r in csv.DictReader(open(a.manifest, encoding="utf-8")) if r["system"] == "ours"]
    head = trace(Path(a.holy) / "er_released_head_r1" / "trace_spans@e2e.jsonl")
    same_head = sum(head.get(r["pooled_id"]) == r["text"].strip() for r in man)
    print(f"submitted text equals er_released_head_r1 ours: {same_head}/50", flush=True)
    ours_text = {r["pooled_id"]: r["text"].strip() for r in man}; pair = {r["pooled_id"]: r["pair"] for r in man}
    ours_heard = trace(Path(a.ours) / "trace_spans@e2e.jsonl")
    out = Path(a.out); d = out / "part2"; (d / "enroll").mkdir(parents=True, exist_ok=True); (d / "clips").mkdir(exist_ok=True)
    shutil.copyfile(a.prompt, d / "enroll" / "en.wav")
    systems, todo = {}, {}
    for s in a.systems:
        name, rest = s.split("=", 1); run, sysn = rest.split(":", 1)
        systems[name] = trace(Path(a.holy) / run / f"trace_{sysn}.jsonl")
        for pid, t in systems[name].items():
            if pid in ours_text and t and t != ours_text[pid]:
                todo.setdefault((pid, t), f"clips/{hashlib.md5(f'{pid}|{t}'.encode()).hexdigest()[:16]}.wav")
    rows = [dict(enrollment="enroll/en.wav", enroll_lang="en", text=t, lang=LANG[pair[pid]], key=P2.reply_key(SEED, pair[pid], pid), out=w)
            for (pid, t), w in sorted(todo.items())]
    print(f"Part 2: {len(rows)} clips for {len(systems)} systems", flush=True)
    rc, seconds = (0, 0.0)
    if rows:
        (d / "items.csv").write_text(P2.batch_text(rows), encoding="utf-8")
        rc, seconds = P2.run(d / "items.csv", d, log=d / "run.log")
    print(f"Part 2 rc {rc}, {seconds:.0f} s", flush=True)
    d_core = os.environ["INDIC_CORE"]; sys.path.insert(0, d_core)
    from indic_transcribe import IndicTranscribe
    from long_form import transcribe_long
    asr = IndicTranscribe.from_pretrained(d_core, device="cuda"); heard, failed = {}, {}
    for (pid, t), w in sorted(todo.items()):
        p = d / w
        if not p.is_file(): failed[w] = "no clip"; continue
        wav = read16k(p)
        heard[(pid, t)] = (transcribe_long(asr, wav, lang=LANG[pair[pid]], mode="native") if len(wav) > 40 * 16000
                           else asr.transcribe(wav, lang=LANG[pair[pid]], mode="native")).strip()
    for name, T in systems.items():
        with open(out / f"trace_{name}.jsonl", "w", encoding="utf-8") as f:
            for pid in sorted(ours_text):
                t = T.get(pid, ""); ch = bool(t) and t != ours_text[pid]
                f.write(json.dumps({"id": pid, "output": heard.get((pid, t), "") if ch else ours_heard[pid], "changed": ch,
                                    "wav": todo.get((pid, t)) if ch else "submitted", "spoken": t}, ensure_ascii=False) + "\n")
        print(name, sum(1 for pid in ours_text if T.get(pid) and T[pid] != ours_text[pid]), "replies changed", flush=True)
    json.dump({"part2_rc": rc, "part2_seconds": round(seconds, 1), "clips": len(rows), "same_head": same_head, "failed": failed},
              open(out / "speak.json", "w", encoding="utf-8"), indent=1)
    sys.exit(1 if rc or failed else 0)


if __name__ == "__main__":
    main()

"""Summarise the bench `score` runs on the 50 released replies with the organisers' answers as gold (ans/<run>/rows).

    RIME=<part3 checkout> python summarise_ans.py ANS_DIR OUT_MD

Per run and system: facts / names / per-class strict text verdicts (share of spans), reply score (mean over replies of
the share of a reply's facts and names said right) with its PS Appendix A 95 % CI (seed 20261203, measure
facts_and_names), and paired differences (same draws): head_r1 systems against baseline@e2e; every arm's and reader's
and tagger's spans@e2e against head_r1's spans@e2e (same replies, same gold).
"""
import csv
import os
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, os.environ.get("RIME", "../../part3"))
from eval.scoring.appendix_a import ci, paired_ci  # noqa: E402

SEED, KEY = 20261203, "facts_and_names"
ANS, OUT = Path(sys.argv[1]), Path(sys.argv[2])
CLASSES = ("MONEY", "DATETIME", "ID", "NUMBER")
GROUPS = [("Headline repeats (the shipped system)", ["head_r1", "head_r2", "head_r3"]),
          ("Switch arms (one switch each, the rest shipped)", ["sense_off", "sense_l2r", "repairs_off", "names_table", "fb_off",
                                                               "attrs_off", "short_off", "xlit_top1", "xlit_none", "sanitize_off", "codes_native"]),
          ("Short-form readers", ["sense_pair6", "sense_l12base"]),
          ("Taggers", ["tg_C3", "tg_C8L", "tg_depth8", "tg_depth4", "tg_depth2"]),
          ("Heard (transcripts scored as text)", ["heard_asr_submitted", "heard_asr_5709", "heard_asr"])]


def load(run):
    spans, replies = defaultdict(list), defaultdict(dict)
    for r in csv.DictReader(open(ANS / run / "rows/spans.csv", encoding="utf-8")):
        spans[r["system"]].append(r)
    for r in csv.DictReader(open(ANS / run / "rows/replies.csv", encoding="utf-8")):
        if r["reply"] not in ("", "nan"):
            replies[r["system"]][r["id"]] = float(r["reply"])
    return spans, replies


def pct(rows):
    return f"{100 * sum(r['text_ok'] == 'True' for r in rows) / len(rows):.1f}" if rows else "—"


def f1(x):
    return f"{100 * x:.1f}"


def f1s(x):
    return f"{100 * x:+.1f}"


def main():
    head_s, head_r = load("head_r1")
    ref = head_r["spans@e2e"]
    out = ["| run | system | facts | MONEY | DATETIME | ID | NUMBER | names | hi-en | ta-en | reply score [95 % CI] | vs baseline@e2e | vs head_r1 spans@e2e |",
           "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for title, runs in GROUPS:
        out.append(f"| **{title}** | | | | | | | | | | | | |")
        for run in runs:
            if not (ANS / run / "rows/replies.csv").exists():
                out.append(f"| {run} | (not scored) | | | | | | | | | | | |"); continue
            spans, replies = load(run)
            systems = ["spans@e2e", "rules@e2e", "baseline@e2e"] if run in ("head_r1",) or run.startswith("heard") else ["spans@e2e"]
            for s in systems:
                if s not in replies:
                    continue
                rows, rep = spans[s], replies[s]
                facts = [r for r in rows if r["group"] == "fact"]
                cl = [pct([r for r in facts if r["cls"] == c]) for c in CLASSES]
                pair = {p: [v for i, v in rep.items() if next(r["pair"] for r in rows if r["id"] == i) == p] for p in ("hi-en", "ta-en")}
                m, lo, hi = ci(SEED, KEY, rep)
                vb = ""
                if s != "baseline@e2e" and "baseline@e2e" in replies:
                    d, dl, dh = paired_ci(SEED, KEY, rep, replies["baseline@e2e"])
                    vb = f"{f1s(d)} [{f1s(dl)}, {f1s(dh)}]"
                vh = ""
                if s == "spans@e2e" and run != "head_r1" and not run.startswith("heard"):
                    d, dl, dh = paired_ci(SEED, KEY, rep, ref)
                    vh = f"{f1s(d)} [{f1s(dl)}, {f1s(dh)}]"
                ph = [f1(sum(v) / len(v)) if v else "—" for v in pair.values()]
                out.append(f"| {run} | {s} | {pct(facts)} | {' | '.join(cl)} | {pct([r for r in rows if r['group'] == 'name'])} | "
                           f"{ph[0]} | {ph[1]} | {f1(m)} [{f1(lo)}, {f1(hi)}] | {vb} | {vh} |")
    n_f = len([r for r in head_s["spans@e2e"] if r["group"] == "fact"])
    n_n = len([r for r in head_s["spans@e2e"] if r["group"] == "name"])
    by = {c: len([r for r in head_s["spans@e2e"] if r["group"] == "fact" and r["cls"] == c]) for c in CLASSES}
    OUT.write_text(f"Gold: {n_f} facts ({', '.join(f'{c} {by[c]}' for c in CLASSES)}) and {n_n} names over "
                   f"{len(ref)} replies.\n\n" + "\n".join(out) + "\n", encoding="utf-8")
    print(OUT.read_text(encoding="utf-8"))


if __name__ == "__main__":
    main()

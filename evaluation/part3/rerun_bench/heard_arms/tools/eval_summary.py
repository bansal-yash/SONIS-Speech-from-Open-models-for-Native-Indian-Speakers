"""Eval heard column: full system - arm by ear on the 50 released replies, reply score (facts and names) by strict match against the
organisers' readings, paired by reply, Appendix A CI (seed 20261203, measure facts_and_names), as the eval text column
(the bundle's summarise_ans.py). Names (N) is the share of name spans heard right, pooled over the replies.

    python eval_summary.py <er_released_heard_arms_ans> <arm> [...]"""
import csv
import sys
from pathlib import Path

from eval.scoring.appendix_a import paired_ci

SEED, KEY = 20261203, "facts_and_names"


def load(d):
    rep = {r["id"]: float(r["reply"]) for r in csv.DictReader(open(d / "rows/replies.csv", encoding="utf-8"))
           if r["system"] == "spans@e2e" and r["reply"] not in ("", "nan")}
    names = [r["text_ok"] == "True" for r in csv.DictReader(open(d / "rows/spans.csv", encoding="utf-8"))
             if r["system"] == "spans@e2e" and r["group"] == "name"]
    return rep, names


A = Path(sys.argv[1]); ours, on = load(A / "ours")
m, lo, hi = paired_ci(SEED, KEY, ours)
print(f"ours by ear: reply score {100 * m:.1f} [{100 * lo:.1f}, {100 * hi:.1f}] over {len(ours)} replies; names {100 * sum(on) / len(on):.1f} of {len(on)}")
print("| arm | full - arm, reply score [95% CI] | arm reply score | names: ours - arm |")
print("|---|---|---|---|")
for arm in sys.argv[2:]:
    rep, n = load(A / arm)
    d, dl, dh = paired_ci(SEED, KEY, ours, rep)
    print(f"| {arm} | {100 * d:+.1f} [{100 * dl:+.1f}, {100 * dh:+.1f}] | {100 * sum(rep.values()) / len(rep):.1f} | "
          f"{100 * (sum(on) / len(on) - sum(n) / len(n)):+.1f} |")

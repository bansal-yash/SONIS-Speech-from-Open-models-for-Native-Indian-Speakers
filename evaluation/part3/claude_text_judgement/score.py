"""Score the Claude text judgements of the 50 released Part 3 replies (judgements.csv, language.csv).

Reply order n = 1..50 is the order of the locked Part 3 manifest (../locked_part3_manifest.csv). CIs: Appendix A bootstrap
(part3/eval/scoring/appendix_a.py of code.zip; set RIME to that part3/ folder).

    RIME=<code.zip>/part3 python score.py > scores.txt"""
import csv
import os
import sys
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, os.environ["RIME"])
from eval.scoring.appendix_a import ci, paired_ci  # noqa: E402

SEED = 20261203
man = list(csv.DictReader(open(HERE.parent / "locked_part3_manifest.csv", encoding="utf-8")))
ids = list(dict.fromkeys(r["pooled_id"] for r in man))
pair = {r["pooled_id"]: r["pair"] for r in man}
assert len(ids) == 50

items = list(csv.DictReader(open(HERE / "judgements.csv", encoding="utf-8")))
lang = {int(r["n"]): r for r in csv.DictReader(open(HERE / "language.csv", encoding="utf-8"))}
by = defaultdict(list)
for r in items:
    by[int(r["n"])].append(r)
assert sorted(by) == list(range(1, 51)) and sorted(lang) == list(range(1, 51))


def reply_scores(sysname, kinds=None, subset=None):
    out = {}
    for n in range(1, 51):
        pid = ids[n - 1]
        if subset and pair[pid] != subset:
            continue
        rs = [r for r in by[n] if kinds is None or r["kind"] in kinds]
        if rs:
            out[pid] = sum(int(r[sysname]) for r in rs) / len(rs)
    return out


def fmt(t, scale=100):
    v, lo, hi = (x * scale for x in t)
    return f"{v:.1f} [{lo:.1f}, {hi:.1f}]"


PS = {"amount", "date", "time", "id", "name"}
print(f"items: {len(items)} ({sum(r['kind'] in PS for r in items)} amount/date/time/ID/name, "
      f"{sum(r['kind'] == 'number' for r in items)} other numbers)")
for label, kinds in (("facts and names (PS kinds)", PS), ("all items incl. other numbers", None)):
    for sub in (None, "hi-en", "ta-en"):
        o, b = reply_scores("ours", kinds, sub), reply_scores("baseline", kinds, sub)
        m = f"facts_and_names{'' if sub is None else '_' + sub}"
        print(f"{label:32s} {sub or 'all':6s} n={len(o):2d}  ours {fmt(ci(SEED, m, o))}  "
              f"baseline {fmt(ci(SEED, m, b))}  diff {fmt(paired_ci(SEED, m, o, b))}")

print("\nper kind (items correct / items):")
for k in ("amount", "date", "time", "id", "name", "number"):
    rs = [r for r in items if r["kind"] == k]
    print(f"  {k:7s} n={len(rs):3d}  ours {sum(int(r['ours']) for r in rs):3d}  "
          f"baseline {sum(int(r['baseline']) for r in rs):3d}")
for sub in ("hi-en", "ta-en"):
    rs = [r for r in items if pair[ids[int(r["n"]) - 1]] == sub]
    print(f"  {sub}  n={len(rs):3d}  ours {sum(int(r['ours']) for r in rs):3d}  "
          f"baseline {sum(int(r['baseline']) for r in rs):3d}")

print("\nreplies with every item right:")
for sub in (None, "hi-en", "ta-en"):
    o, b = reply_scores("ours", None, sub), reply_scores("baseline", None, sub)
    print(f"  {sub or 'all':6s} ours {sum(v == 1 for v in o.values())}/{len(o)}  "
          f"baseline {sum(v == 1 for v in b.values())}/{len(b)}")

print("\nlanguage and script check (replies passed):")
for sub in (None, "hi-en", "ta-en"):
    o = {ids[n - 1]: float(lang[n]["ours"]) for n in lang if sub is None or pair[ids[n - 1]] == sub}
    b = {ids[n - 1]: float(lang[n]["baseline"]) for n in lang if sub is None or pair[ids[n - 1]] == sub}
    m = f"mixed_language_reading{'' if sub is None else '_' + sub}"
    print(f"  {sub or 'all':6s} ours {sum(o.values()):.0f}/{len(o)} {fmt(ci(SEED, m, o))}  "
          f"baseline {sum(b.values()):.0f}/{len(b)} {fmt(ci(SEED, m, b))}  diff {fmt(paired_ci(SEED, m, o, b))}")

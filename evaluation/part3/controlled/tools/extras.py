"""Internal-set numbers the report quotes outside the tables, for the evaluation bundle: LLM fallback calls and the spans it fixes
and breaks, the tagger trained on 1/8 of the data against C3, the test set's misses by stage.
    python -m eval.experiments.endterm_rerun.extras <holy_out>"""
import csv, json, sys, collections
from pathlib import Path
from eval.experiments.endterm_rerun.pooled import fmt, per_reply, pool_ids, strata, weighted
root = Path(sys.argv[1]); ids = pool_ids()
pool = {s: {i for p in ids[s] for i in ids[s][p]} for s in ids}
print("## LLM fallback calls (meta_spans@e2e.json of head_r1)\n")
for s, run in (("test", "er_test_head_r1"), ("hard (all 5,502)", "er_devs_head_r1"), ("eval", "er_released_head_r1")):
    m = json.load(open(root / run / "meta_spans@e2e.json")); fb = {k: v for k, v in m.items() if "fallback" in k.lower() or "fb" in k.lower()}
    print(f"- {s}: {json.dumps(fb, ensure_ascii=False)[:400]}")
print("\n## Spans the fallback fixes and breaks (text verdict, head_r1 spans@e2e against fb_off spans@e2e)\n")
for scope in ("pool", "all"):
    fix = brk = 0
    for s, pre in (("test", "er_test_"), ("hard", "er_devs_")):
        def load(run):
            return {(r["id"], r["group"], r["cls"], r["surface"]): r["text_ok"] == "True" for r in csv.DictReader(open(root / f"{pre}{run}" / "rows" / "spans.csv", encoding="utf-8"))
                    if r["system"] == "spans@e2e" and (scope == "all" or r["id"] in pool[s])}
        a, b = load("head_r1"), load("fb_off")
        for k in a.keys() & b.keys():
            fix += a[k] and not b[k]; brk += b[k] and not a[k]
    print(f"- {scope} (test + hard): fixed {fix}, broken {brk}")
print("\n## Tagger on 1/8 of the data (tg_depth8) against C3 (tg_C3), internal reply score\n")
run = lambda name: {s: per_reply(root / f"{pre}{name}", "spans@e2e") for s, pre in (("test", "er_test_"), ("hard", "er_devs_"))}
for name in ("tg_depth8", "tg_C3", "head_r1"):
    A = run(name); common = {s: set(A[s]["reply"]) for s in ("test", "hard")}
    print(f"- {name}: {fmt(weighted(strata(ids, common, ('test', 'hard')), lambda s, i: A[s]['reply'][i], 'reply'))}")
print("\n## Test misses by stage (head_r1 spans@e2e, facts and names)\n")
c = collections.Counter(); reps = set()
for r in csv.DictReader(open(root / "er_test_head_r1" / "rows" / "spans.csv", encoding="utf-8")):
    if r["system"] == "spans@e2e" and r["group"] in ("fact", "name") and r["text_ok"] != "True":
        c[(r["group"], r.get("lost_at", ""))] += 1; reps.add(r["id"])
print(f"- {sum(c.values())} misses in {len(reps)} replies: {dict(c)}")

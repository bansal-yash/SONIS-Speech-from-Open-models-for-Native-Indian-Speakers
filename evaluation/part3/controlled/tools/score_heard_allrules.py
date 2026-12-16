"""Table 11 eval heard rules-only: run 11's heard_ours against the heard all-rules controls (part X), judge_more.py's scoring.
A fact keeps run 11's heard_ours verdict when the control's transcript says it in the same words: the whole transcript equals ours,
or both adjudications wrote the same words for the fact (said_as). Other facts use auto_match, else part X's verdict.
    python score_heard_allrules.py <evaluation/part3> adjudicator/judge_run11.jsonl adjudicator/judge_heard_allrules.jsonl ../rerun_bench/runs/heard_asr_5709/trace_spans@e2e.jsonl transcripts/indicconformer_allrules_fallback_off.jsonl transcripts/indicconformer_allrules_fallback_on.jsonl"""
import json, sys
from pathlib import Path
B = Path(sys.argv[1]); sys.path.insert(0, str(B / "tools"))
from auto_match import auto_match
import importlib.util as _u                 # appendix_a.py alone: eval.scoring's __init__ needs numpy
_s = _u.spec_from_file_location("appendix_a", "eval/scoring/appendix_a.py"); _m = _u.module_from_spec(_s); _s.loader.exec_module(_m)
ci, paired_ci = _m.ci, _m.paired_ci
facts = [json.loads(x) for x in open(B / "answers_normalised" / "facts.jsonl", encoding="utf-8")]
V, S = {}, {}
for p in sys.argv[2:4]:
    for r in map(json.loads, open(p, encoding="utf-8")):
        if "error" in r: print("ERROR ROW", r["candidate"], r["fact_id"])
        V[(r["candidate"], r["pooled_id"], r["fact_id"])] = r.get("verdict"); S[(r["candidate"], r["pooled_id"], r["fact_id"])] = r.get("said_as")
tr = lambda p: {r["id"]: (r["output"] or "") for r in map(json.loads, open(p, encoding="utf-8"))}
T = {"heard_ours": tr(sys.argv[4]), "heard_allrules_nofb": tr(sys.argv[5]), "heard_allrules_fbon": tr(sys.argv[6])}
def score(name):
    per, reused, newcalls, miss = {}, 0, 0, 0
    for f in facts:
        pid = f["pooled_id"]; cand = T[name].get(pid, "")
        same = S.get(("heard_ours", pid, f["fact_id"])) and S.get(("heard_ours", pid, f["fact_id"])) == S.get((name, pid, f["fact_id"]))
        src = "heard_ours" if name == "heard_ours" or cand == T["heard_ours"].get(pid, "") or same else name
        cand = T[src].get(pid, "")
        am = auto_match(f, cand)[0]
        if not am:
            v = V.get((src, pid, f["fact_id"]))
            if v is None: miss += 1
            if src != name: reused += 1
            else: newcalls += 1
        ok = am or V.get((src, pid, f["fact_id"])) in ("listed", "unlisted_correct")
        per.setdefault(pid, []).append(ok)
    return {i: sum(v) / len(v) for i, v in per.items()}, reused, newcalls, miss
fm = lambda t, s=False: ("{:+.1f} [{:+.1f}, {:+.1f}]" if s else "{:.1f} [{:.1f}, {:.1f}]").format(*(100 * x for x in t))
ours = score("heard_ours")[0]
print("heard_ours", fm(ci(20261203, "facts_and_names", ours)), len(ours), "replies")
for name in ("heard_allrules_nofb", "heard_allrules_fbon"):
    if not Path(sys.argv[5 if name.endswith("nofb") else 6]).exists(): continue
    s, reused, newc, miss = score(name)
    ch = sum(T[name].get(i, "") != T["heard_ours"].get(i, "") for i in ours)
    print(name, fm(ci(20261203, "facts_and_names", s)), "| ours - it", fm(paired_ci(20261203, "facts_and_names", ours, s), True),
          f"| replies changed {ch}/50 | judged facts reused {reused}, new {newc}, missing verdicts {miss}")
if len(sys.argv) > 7:                       # heard baseline (raw adjudication, no reuse): its transcripts are never ours
    T["heard_baseline"] = tr(sys.argv[7])
    pb = {}
    for f in facts:
        pid = f["pooled_id"]; cand = T["heard_baseline"].get(pid, "")
        pb.setdefault(pid, []).append(auto_match(f, cand)[0] or V.get(("heard_baseline", pid, f["fact_id"])) in ("listed", "unlisted_correct"))
    pb = {i: sum(v) / len(v) for i, v in pb.items()}
    print("heard_baseline", fm(ci(20261203, "facts_and_names", pb)), "| ours - it", fm(paired_ci(20261203, "facts_and_names", ours, pb), True))

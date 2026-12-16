"""Table 11, eval text row: ours and the baseline from the bundle's own verdicts (verdicts.csv), and the all-rules control
(fallback off, as the report's control; fallback on beside it) by the same method. A fact keeps the bundle's verdict for ours when
the control says it in the same words: the whole reply equals ours (the locked manifest's text, stripped), or run 11's
adjudicator wrote the same words for the fact in both (said_as). Otherwise the fact is scored by tools/auto_match.py, else by
run 11's verdict (judge_more.py, candidates text_rules_allrules_nofb / text_rules_allrules_fbon). So the adjudicator's
run-to-run noise (2 of 142 facts differ between the bundle's run and run 11 on identical words) cannot move a fact both systems
said alike. Run from part3/ of code.zip (eval/scoring/appendix_a.py).
    python score_text_rules.py <evaluation/part3> adjudicator/judge_run11.jsonl texts/allrules_fallback_off.jsonl texts/allrules_fallback_on.jsonl"""
import csv, json, sys
import importlib.util as _u
from pathlib import Path
B = Path(sys.argv[1]); sys.path.insert(0, str(B / "tools"))
from auto_match import auto_match
_s = _u.spec_from_file_location("appendix_a", "eval/scoring/appendix_a.py"); _m = _u.module_from_spec(_s); _s.loader.exec_module(_m)
ci, paired_ci = _m.ci, _m.paired_ci
facts = [json.loads(x) for x in open(B / "answers_normalised" / "facts.jsonl", encoding="utf-8")]
bund = {(r["system"], r["pooled_id"], r["fact_id"]): r["correct"] == "1"
        for r in csv.DictReader(open(B / "verdicts.csv", encoding="utf-8")) if r["channel"] == "text"}
ours_text = {r["pooled_id"]: r["text"].strip() for r in csv.DictReader(open(B / "locked_part3_manifest.csv", encoding="utf-8")) if r["system"] == "ours"}
J = {(r["candidate"], r["pooled_id"], r["fact_id"]): r for r in map(json.loads, open(sys.argv[2], encoding="utf-8"))}
V = {k: r.get("verdict") for k, r in J.items()}
tr = lambda p: {r["id"]: (r["output"] or "").strip() for r in map(json.loads, open(p, encoding="utf-8"))}
def per_reply(f_ok):
    per = {}
    for f in facts: per.setdefault(f["pooled_id"], []).append(f_ok(f))
    return {i: sum(v) / len(v) for i, v in per.items()}
ours = per_reply(lambda f: bund[("ours", f["pooled_id"], f["fact_id"])])
base = per_reply(lambda f: bund[("baseline", f["pooled_id"], f["fact_id"])])
fm = lambda t, s=False: ("{:+.1f} [{:+.1f}, {:+.1f}]" if s else "{:.1f} [{:.1f}, {:.1f}]").format(*(100 * x for x in t))
print("ours", fm(ci(20261203, "facts_and_names", ours)), "| baseline", fm(ci(20261203, "facts_and_names", base)),
      "| ours - baseline", fm(paired_ci(20261203, "facts_and_names", ours, base), True))
for name, path in (("text_rules_allrules_nofb", sys.argv[3]), ("text_rules_allrules_fbon", sys.argv[4])):
    T = tr(path)
    def ok(f):
        pid = f["pooled_id"]; t = T.get(pid, "")
        if t == ours_text[pid]: return bund[("ours", pid, f["fact_id"])]
        a, b = J.get(("text_ours", pid, f["fact_id"])), J.get((name, pid, f["fact_id"]))
        if a and b and a.get("said_as") and a.get("said_as") == b.get("said_as"): return bund[("ours", pid, f["fact_id"])]
        return auto_match(f, t)[0] or V.get((name, pid, f["fact_id"])) in ("listed", "unlisted_correct")
    s = per_reply(ok); ch = sum(T.get(i, "") != ours_text[i] for i in ours)
    print(name, fm(ci(20261203, "facts_and_names", s)), "| ours - it", fm(paired_ci(20261203, "facts_and_names", ours, s), True), f"| replies changed {ch}/50")

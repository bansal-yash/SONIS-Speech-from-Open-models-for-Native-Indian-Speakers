"""The bundle's Part 3 fact adjudication (evaluation.zip part3/tools: auto_match.py, judge_facts.py), on inputs the bundle does
not hold. The prompt, JSON schema, model, decoding and the rule "correct = an automatic match, else the adjudicator says
listed or unlisted_correct" are imported from the bundle's own files, unchanged; only the candidates differ.

    RIME=<frozen part3> JUDGE_URL=... python judge_more.py BUNDLE_P3 CANDIDATES_JSON OUT_DIR       (judge)
    RIME=<frozen part3> python judge_more.py BUNDLE_P3 CANDIDATES_JSON OUT_DIR --score             (score only, from the cache)

CANDIDATES_JSON: {"<channel>_<system>": {"channel": "text"|"heard", "file": <trace jsonl or manifest csv>, "system": ...}}.
The bundle's ours and baseline text are judged again first, as the check that this run reproduces the bundle (93.0, 76.6)."""
import csv, json, os, sys, time
from pathlib import Path

B = Path(sys.argv[1]); sys.path.insert(0, str(B / "tools")); sys.path.insert(0, os.environ["RIME"])
import judge_facts as JF                      # the bundle's prompt, schema, sources, verdicts
from auto_match import auto_match             # the bundle's deterministic match
from eval.scoring.appendix_a import ci, paired_ci

cands = json.loads(Path(sys.argv[2]).read_text()); out = Path(sys.argv[3]); out.mkdir(parents=True, exist_ok=True)
facts = [json.loads(x) for x in open(B / "answers_normalised" / "facts.jsonl", encoding="utf-8")]
reply = {r["pooled_id"]: r["text"] for r in csv.DictReader(open(B / "inputs_replies.csv", encoding="utf-8"))}   # released inputs; the bundle replies.csv holds scores


def texts(c):
    p = Path(c["file"])
    if p.suffix == ".csv": return {r["pooled_id"]: r["text"] for r in csv.DictReader(open(p, encoding="utf-8")) if r["system"] == c["system"]}
    return {r["id"]: (r["output"] or "") for r in map(json.loads, open(p, encoding="utf-8"))}


T = {name: texts(c) for name, c in cands.items()}
jobs = []
for name, c in cands.items():
    for f in facts:
        cand = T[name].get(f["pooled_id"], "")
        if auto_match(f, cand)[0]: continue                 # the bundle sends only unmatched facts to the adjudicator
        jobs.append((name, f, c["channel"], cand))

if "--score" not in sys.argv:
    from eval.generator.llm import Client, parse_json
    from eval.scoring.llm_judge import rules_text
    rules = rules_text()
    client = Client(os.environ["JUDGE_URL"], out / "llm_cache_fact_judge.jsonl", workers=int(os.environ.get("JUDGE_WORKERS", "48")))
    def prompt(name, f, chan, cand):
        return JF.PROMPT.format(langs=JF.LANGS[f["pair"]], lang_words=JF.LANG_WORDS[f["pair"]], rules=rules, reply=reply[f["pooled_id"]],
                                span=f["span"], type=f["type"], readings="\n".join(f["readings"]), source=JF.SOURCE[chan][0],
                                candidate=cand, what=JF.SOURCE[chan][1])
    def one(job):
        raw = client.chat([{"role": "user", "content": prompt(*job)}], max_tokens=900, schema=JF.SCHEMA)
        v = parse_json(raw) if not isinstance(raw, dict) else raw
        if not isinstance(v, dict) or v.get("verdict") not in JF.VERDICTS: raise ValueError(f"bad answer: {str(raw)[:200]!r}")
        return v
    print(f"adjudicator: {len(jobs)} calls over {len(cands)} candidates", flush=True); t0 = time.time(); bad = 0
    with open(out / "judge.jsonl", "w", encoding="utf-8") as fh:
        for job, res in zip(jobs, client.map(one, jobs)):
            row = {"candidate": job[0], "pooled_id": job[1]["pooled_id"], "fact_id": job[1]["fact_id"]}
            if isinstance(res, Exception): bad += 1; row["error"] = str(res)[:300]
            else: row.update(res)
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"-> {out/'judge.jsonl'} ({bad} errors) in {time.time() - t0:.0f} s", flush=True)

V = {(r["candidate"], r["pooled_id"], r["fact_id"]): r.get("verdict") for r in map(json.loads, open(out / "judge.jsonl", encoding="utf-8"))}
score = {}
for name in cands:
    per = {}
    for f in facts:
        cand = T[name].get(f["pooled_id"], "")
        ok = auto_match(f, cand)[0] or V.get((name, f["pooled_id"], f["fact_id"])) in ("listed", "unlisted_correct")
        per.setdefault(f["pooled_id"], []).append(ok)
    score[name] = {i: sum(v) / len(v) for i, v in per.items()}
fm = lambda t, s=False: ("{:+.1f} [{:+.1f}, {:+.1f}]" if s else "{:.1f} [{:.1f}, {:.1f}]").format(*(100 * x for x in t))
lines = ["| candidate | facts right, per reply [95 % CI] | minus ours, same channel |", "|---|---|---|"]
for name in cands:
    chan = cands[name]["channel"]; base = f"{chan}_ours"
    d = fm(paired_ci(20261203, "facts_and_names", score[base], score[name]), True) if name != base and base in score else ""
    lines.append(f"| {name} | {fm(ci(20261203, 'facts_and_names', score[name]))} | {('ours - it ' + d) if d else ''} |")
(out / "REPORT.md").write_text("\n".join(lines) + "\n"); print("\n".join(lines))
json.dump(score, open(out / "scores.json", "w"), indent=1)

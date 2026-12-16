"""Part 3 facts on the locked end-term outputs: the verdicts per fact, the per-reply scores, the measure with PS Appendix A
95 % CIs (seed = the released seed) for ours, the Appendix C baseline and ours - baseline (paired, identical draws).

    python score_facts.py FACTS_JSONL MANIFEST_CSV TRANSCRIPTS_JSONL JUDGE_JSONL NAMES_JSONL OUT_DIR --seed 20261203

A fact is correct on a channel when auto_match finds an accepted reading in the text (rule ps_text or sound), else when the
adjudicator (judge_facts.py, Gemma 4 31B) says "listed" or "unlisted_correct". Reply score = correct facts / facts of the
reply; measure = mean over the 50 replies; "points" = 3 x measure, as PS 4.6 computes facts and names. Names are left out
(they are judged by ear against a recording), so this is the facts half of the official measure, read by a proxy instead of
five listeners. Channels: text (what the system sent to the voice) and heard (Whisper-large-v3 transcript of its WAV).
Also reported: the deterministic rules alone (a lower bound) and the adjudicator alone, and how often the adjudicator agrees
with an automatic match.
-> OUT_DIR/verdicts.csv, replies.csv, measures.csv, REPORT.md
"""
import argparse
import csv
import json
import os
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, os.environ.get("RIME") or str(Path(__file__).resolve().parents[2] / "part3"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from auto_match import auto_match  # noqa: E402
from eval.scoring.appendix_a import paired_ci  # noqa: E402

SYSTEMS = ("ours", "baseline")
CHANNELS = ("text", "heard")
CORRECT = {"listed", "unlisted_correct"}
NONE = {"none", "", "-", "n/a"}
RULES = ("correct", "correct_fields_enforced", "correct_auto_only", "correct_judge_only")
KEY = "facts_and_names"


def main():
    ap = argparse.ArgumentParser()
    for a in ("facts", "manifest", "transcripts", "judge", "names", "out"):
        ap.add_argument(a)
    ap.add_argument("--seed", type=int, required=True)
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    facts = [json.loads(x) for x in open(a.facts, encoding="utf-8")]
    names = [json.loads(x) for x in open(a.names, encoding="utf-8")]
    src = {"text": {(r["system"], r["pooled_id"]): r["text"] for r in csv.DictReader(open(a.manifest, encoding="utf-8"))},
           "heard": {(r["system"], r["pooled_id"]): r["transcript"] for r in map(json.loads, open(a.transcripts, encoding="utf-8"))}}
    judge = {(r["channel"], r["pooled_id"], r["fact_id"]): r for r in map(json.loads, open(a.judge, encoding="utf-8"))}
    pair = {f["pooled_id"]: f["pair"] for f in facts}

    rows = []
    for ch in CHANNELS:
        for s in SYSTEMS:
            for f in facts:
                ok, rule, reading = auto_match(f, src[ch][(s, f["pooled_id"])])
                j = judge.get((f"{ch}_{s}", f["pooled_id"], f["fact_id"]), {})
                jv = j.get("verdict", "error" if j else "absent")
                final = "listed" if ok else jv
                clean = all(str(j.get(k, "none")).strip().strip(".").lower() in NONE
                            for k in ("other_language_words", "missing_or_changed_parts"))
                rows.append({"channel": ch, "system": s, "pooled_id": f["pooled_id"], "pair": f["pair"], "fact_id": f["fact_id"],
                             "type": f["type"], "span": f["span"], "auto": rule or "", "auto_reading": reading,
                             "judge": jv, "judge_said_as": j.get("said_as", ""),
                             "judge_closest": j.get("closest_reading", ""),
                             "judge_other_language": j.get("other_language_words", ""),
                             "judge_parts": j.get("missing_or_changed_parts", ""),
                             "judge_reason": j.get("reason", ""), "verdict": final,
                             "correct": int(final in CORRECT), "correct_auto_only": int(ok), "correct_judge_only": int(jv in CORRECT),
                             "correct_fields_enforced": int(ok or (jv in CORRECT and clean))})
    with open(out / "verdicts.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, list(rows[0]))
        w.writeheader()
        w.writerows(rows)

    per = defaultdict(list)
    for r in rows:
        per[(r["channel"], r["system"], r["pooled_id"])].append(r)
    replies = sorted({f["pooled_id"] for f in facts}, key=lambda x: x.encode("utf-8"))
    score = {}
    rep_rows = []
    for ch in CHANNELS:
        for s in SYSTEMS:
            for v in RULES:
                score[(ch, s, v)] = {p: sum(r[v] for r in per[(ch, s, p)]) / len(per[(ch, s, p)]) for p in replies}
            for p in replies:
                rr = per[(ch, s, p)]
                rep_rows.append({"channel": ch, "system": s, "pooled_id": p, "pair": pair[p], "facts": len(rr),
                                 "names_not_scored": sum(n["pooled_id"] == p for n in names),
                                 "correct": sum(r["correct"] for r in rr), "score": round(score[(ch, s, "correct")][p], 4)})
    with open(out / "replies.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, list(rep_rows[0]))
        w.writeheader()
        w.writerows(rep_rows)

    meas = []
    for ch in CHANNELS:
        for v in RULES:
            for sub in ("all", "hi-en", "ta-en"):
                ids = [p for p in replies if sub == "all" or pair[p] == sub]
                x = {p: score[(ch, "ours", v)][p] for p in ids}
                b = {p: score[(ch, "baseline", v)][p] for p in ids}
                mo, lo_o, hi_o = paired_ci(a.seed, KEY, x, 0.0)
                mb, lo_b, hi_b = paired_ci(a.seed, KEY, b, 0.0)
                md, lo_d, hi_d = paired_ci(a.seed, KEY, x, b)
                nf = sum(1 for f in facts if f["pooled_id"] in set(ids))
                meas.append({"channel": ch, "rule": v, "replies": sub, "n_replies": len(ids), "n_facts": nf,
                             "ours": mo, "ours_lo": lo_o, "ours_hi": hi_o, "baseline": mb, "baseline_lo": lo_b,
                             "baseline_hi": hi_b, "diff": md, "diff_lo": lo_d, "diff_hi": hi_d})
    with open(out / "measures.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, list(meas[0]))
        w.writeheader()
        w.writerows(meas)

    def pc(v):
        return f"{100 * v:.1f}"

    def line(m):
        return (f"| {m['replies']} | {m['n_replies']} | {m['n_facts']} | {pc(m['ours'])} [{pc(m['ours_lo'])}, {pc(m['ours_hi'])}] | "
                f"{pc(m['baseline'])} [{pc(m['baseline_lo'])}, {pc(m['baseline_hi'])}] | "
                f"{pc(m['diff']):s} [{pc(m['diff_lo'])}, {pc(m['diff_hi'])}] | {3 * m['ours']:.2f} | {3 * m['baseline']:.2f} |")
    head = ["| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |",
            "|---|---|---|---|---|---|---|---|"]
    label = {"correct": "deterministic match, else the adjudicator (primary)",
             "correct_fields_enforced": "deterministic match, else the adjudicator, counted wrong whenever its own fields list an "
                                        "other-language word or a missing or changed part (strict)",
             "correct_auto_only": "deterministic match only (lower bound: every cross-script or unlisted reading counts as wrong)",
             "correct_judge_only": "adjudicator only"}
    md = ["# Part 3: facts on the locked outputs, against the released accepted readings", "",
          f"Replies: {len(replies)} (25 hi-en, 25 ta-en); facts: {len(facts)} (amounts, dates, times, IDs and other facts with "
          f"accepted readings, from the shared Part 3 answers); names listed: {len(names)} (not scored here: a name is judged "
          "by ear against its reference recording). Systems: ours = our frontend's text, spoken by Part 2's final system; "
          "baseline = the Appendix C prompted LLM's completion, spoken by the same voice. Scores are the share of a reply's "
          "facts said correctly, averaged over replies, in percent. 95 % CIs: PS Appendix A over replies, key "
          f"`{KEY}`, seed {a.seed}, 1,000 replicates, positions 24 and 974; ours - baseline paired with identical draws. "
          "\"x 3\" is the measure times the 3 points of PS 4.6.", "",
          "This is a proxy for the organisers' listening test, not the official measure: the official one uses five native "
          "listeners per reply, includes names, and marks unlisted readings by hand.", ""]
    for ch, title in (("text", "Text channel: the words each system sent to the voice"),
                      ("heard", "Heard channel: Whisper-large-v3 transcript of each system's WAV (language forced to hi or ta)")):
        md += [f"## {title}", ""]
        for v in RULES:
            md += [f"**{label[v]}**", ""] + head + [line(m) for m in meas if m["channel"] == ch and m["rule"] == v] + [""]
    md += ["## How the verdicts were reached", "", "| channel | system | deterministic (ps_text / sound) | adjudicator: listed / "
           "unlisted_correct / wrong / missing (on facts with no deterministic match) | adjudicator agrees with a deterministic "
           "match |", "|---|---|---|---|---|"]
    for ch in CHANNELS:
        for s in SYSTEMS:
            rr = [r for r in rows if r["channel"] == ch and r["system"] == s]
            au = Counter(r["auto"] for r in rr if r["auto"])
            jv = Counter(r["judge"] for r in rr if not r["auto"])
            agree = sum(r["judge"] in CORRECT for r in rr if r["auto"])
            md.append(f"| {ch} | {s} | {au.get('ps_text', 0)} / {au.get('sound', 0)} | "
                      f"{jv.get('listed', 0)} / {jv.get('unlisted_correct', 0)} / {jv.get('wrong', 0)} / {jv.get('missing', 0)}"
                      f"{' / errors ' + str(sum(v for k, v in jv.items() if k not in CORRECT | {'wrong', 'missing'})) if any(k not in CORRECT | {'wrong', 'missing'} for k in jv) else ''} | "
                      f"{agree} of {sum(au.values())} |")
    md += ["", "## Facts ours gets wrong (text channel; * = wrong only under the strict rule)", "",
           "| reply | type | fact | adjudicator | said as | other-language words | missing or changed parts | reason |",
           "|---|---|---|---|---|---|---|---|"]
    for r in rows:
        if r["channel"] == "text" and r["system"] == "ours" and not r["correct_fields_enforced"]:
            star = "" if not r["correct"] else " *"
            md.append(f"| {r['pooled_id']} | {r['type']} | {r['span']} | {r['verdict']}{star} | {r['judge_said_as']} | "
                      f"{r['judge_other_language']} | {r['judge_parts']} | {r['judge_reason']} |")
    (out / "REPORT.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    for m in meas:
        if m["rule"] == "correct" and m["replies"] == "all":
            print(f"{m['channel']:>5}: ours {pc(m['ours'])} [{pc(m['ours_lo'])}, {pc(m['ours_hi'])}], baseline {pc(m['baseline'])} "
                  f"[{pc(m['baseline_lo'])}, {pc(m['baseline_hi'])}], diff {pc(m['diff'])} [{pc(m['diff_lo'])}, {pc(m['diff_hi'])}]")


if __name__ == "__main__":
    main()

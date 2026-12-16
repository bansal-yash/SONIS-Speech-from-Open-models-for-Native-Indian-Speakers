"""The organisers' Part 3 answers (normalised by normalise_answers.py from each contributor's own format)
-> the bench's gold fields of the eval set: {pooled id: {"facts": [...], "names": [...]}} for items.json of an er_released_* run.

    python answers_to_gold.py FACTS_JSONL NAMES_JSONL REPLIES_CSV OUT_JSON

Fact: surface = the answer's span, readings = its accepted readings, forbidden = [] (the answers list none), cls from the
answer's type (amount with a currency -> MONEY; date / time -> DATETIME; id -> ID; any other number -> NUMBER: no
class-specific rule). Name: native = the name as the contributor wrote it, surface = the same name as the reply writes it
(when the reply has it in another script, the contributor's form); the bench judges a name by sound key, in native script.
"""
import csv
import json
import re
import sys
from collections import defaultdict

CURRENCY = re.compile(r"₹|\bRs\.?|\bINR\b|rupee|रु|ரூ", re.I)


def cls_of(f):
    t = f["type"]
    if t == "amount":
        return "MONEY" if CURRENCY.search(f["span"]) else "NUMBER"
    if t in ("date", "time"):
        return "DATETIME"
    if t in ("id", "identifier"):
        return "ID"
    return "NUMBER"


def main():
    facts_p, names_p, replies_p, out_p = sys.argv[1:5]
    reply = {r["pooled_id"]: r["text"] for r in csv.DictReader(open(replies_p, encoding="utf-8"))}
    gold = defaultdict(lambda: {"facts": [], "names": []})
    for f in map(json.loads, open(facts_p, encoding="utf-8")):
        assert f["span"] in reply[f["pooled_id"]], f
        gold[f["pooled_id"]]["facts"].append({"cls": cls_of(f), "surface": f["span"], "readings": f["readings"], "forbidden": [],
                                              "value": None, "answer_type": f["type"], "answer_id": f["fact_id"], "source": "ps_answers"})
    missing = []
    for n in map(json.loads, open(names_p, encoding="utf-8")):
        text, native = reply[n["pooled_id"]], n["name"]
        forms = [native]
        if (two := re.fullmatch(r"(.+?)\s*\((.+)\)", native)):     # "அறிவு (Arivu)": native form, then the reply's spelling
            native, forms = two.group(1), [two.group(2), two.group(1)]
        m = next((m for f in forms if (m := re.search(re.escape(f), text, re.I))), None)
        if not m:
            missing.append((n["pooled_id"], n["name"]))
        gold[n["pooled_id"]]["names"].append({"native": native, "surface": m.group(0) if m else native, "ref_wav": None,
                                              "source": "ps_answers"})
    for p in reply:
        gold[p]
    json.dump(gold, open(out_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    nf = sum(len(g["facts"]) for g in gold.values())
    nn = sum(len(g["names"]) for g in gold.values())
    print(f"{len(gold)} replies, {nf} facts, {nn} names; classes "
          f"{dict(sorted(__import__('collections').Counter(x['cls'] for g in gold.values() for x in g['facts']).items()))}; "
          f"names not found verbatim in the reply: {missing}")


if __name__ == "__main__":
    main()

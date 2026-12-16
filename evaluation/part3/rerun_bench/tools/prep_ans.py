"""Put the organisers' answers (answers_gold.json, from answers_to_gold.py) into a COPY of an er_released_* run folder,
so the bench's `score` stage can run there. Run with OUT_DIR=<the copy>, PYTHONPATH=<the rerun checkout>.

    python prep_ans.py GOLD_JSON RELEASED_FINAL_JSONL

items.json: the run's gold-free items (items.no_gold.json when the run has it), with facts / names from the answers and
gold_labels recomputed from them (eval.runner.data.gold_labels, as the items stage does).
"""
import json
import os
import sys
from pathlib import Path

from eval.runner.data import gold_labels

OUT = Path(os.environ["OUT_DIR"])
gold = json.load(open(sys.argv[1], encoding="utf-8"))
rows = {r["id"]: r for r in map(json.loads, open(sys.argv[2], encoding="utf-8"))}
base = OUT / ("items.no_gold.json" if (OUT / "items.no_gold.json").exists() else "items.json")
doc = json.load(open(base, encoding="utf-8"))
assert sorted(it["id"] for it in doc["items"]) == sorted(gold), "the run's items are not the 50 released replies"
for it in doc["items"]:
    assert not it["facts"] and not it["names"], f"{base.name} already has gold for {it['id']}"
    g = gold[it["id"]]
    it["facts"], it["names"] = g["facts"], g["names"]
    it["gold_labels"] = gold_labels(dict(rows[it["id"]], facts=g["facts"], names=g["names"], others=it["others"]))
    assert len(it["gold_labels"]) == len(it["words"])
json.dump(doc, open(OUT / "items.json", "w", encoding="utf-8"), ensure_ascii=False)
print(f"{OUT.name}: items.json from {base.name}: {sum(len(i['facts']) for i in doc['items'])} facts, "
      f"{sum(len(i['names']) for i in doc['items'])} names")


"""Per-reply scores of the internal set (pooled.py's pool: test 511 + hard replies with a gold fact or name 2,579) for the evaluation
bundle: text (bench strict scorer) and heard (IndicConformer core transcripts), one row per reply and system.
    python -m eval.experiments.endterm_rerun.export_internal <holy_out> <out dir>"""
import csv, gzip, sys
from pathlib import Path
from eval.experiments.endterm_rerun.pooled import per_reply, pool_ids
from eval.experiments.endterm_rerun.arms_heard.pooled_heard import per_reply_heard

ARMS = "xlit_none xlit_top1 names_table sense_off sense_l2r repairs_off attrs_off short_off fb_off sanitize_off codes_native".split()
TEXT = [("ours", "head_r1", "spans@e2e"), ("baseline", "head_r1", "baseline@e2e"), ("gold_tags", "head_r1", "spans@decode"),
        ("allrules_fallback_off", "allrules_nofb", "rules@e2e"), ("allrules_fallback_on", "allrules", "rules@e2e")] + [(a, a, "spans@e2e") for a in ARMS]
HEARD = [("ours", "heardv2", "spans@e2e"), ("baseline", "heardv2", "baseline@e2e"), ("gold_text", "heardv2", "oracle"),
         ("allrules_fallback_off", "hearm_allrules", "rules@e2e"), ("gold_tags", "hearm_gold", "spans@decode")] + [(a, f"hearm_{a}", "spans@e2e") for a in ARMS]
root, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
ids = pool_ids()
for kind, systems, pre, fn in (("text", TEXT, {"test": "er_test_", "hard": "er_devs_"}, per_reply),
                               ("heard", HEARD, {"test": "er_test_", "hard": "er_hard_"}, per_reply_heard)):
    with gzip.open(out / f"per_reply_{kind}.csv.gz", "wt", encoding="utf-8", newline="") as f:
        w = csv.writer(f); w.writerow(["set", "pair", "id", "system", "reply", "names", "others"]); n = 0
        for label, run, sysn in systems:
            for s in ("test", "hard"):
                m = fn(root / f"{pre[s]}{run}", sysn)
                for pair in sorted(ids[s]):
                    for i in ids[s][pair]:
                        if i not in m["reply"] and i not in m["names"] and i not in m["others"]: continue
                        g = lambda k: "" if i not in m[k] else f"{m[k][i]:.6f}"
                        w.writerow([s, pair, i, label, g("reply"), g("names"), g("others")]); n += 1
        print(kind, n, "rows")

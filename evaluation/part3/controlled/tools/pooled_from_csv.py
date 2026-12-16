"""Internal-set numbers of Tables 11 and 13 from the per-reply exports (internal/per_reply_{text,heard}.csv.gz): pooled.py's weights
(each (set, pair) stratum of test 511 and hard 2,579 replies weighs 1/4; replies without the measure drop out and the weights
renormalise) and stratified Appendix A bootstrap (seed 20261203, key <measure>/<set>/<pair>, 1,000 replicates, positions 24 / 974).
Run from part3/ of code.zip (eval/scoring/appendix_a.py).
    python pooled_from_csv.py internal/per_reply_text.csv.gz [internal/per_reply_heard.csv.gz]"""
import collections, csv, gzip, sys
import importlib.util as _u
_s = _u.spec_from_file_location("appendix_a", "eval/scoring/appendix_a.py"); _m = _u.module_from_spec(_s); _s.loader.exec_module(_m)
SEED, REPS, draws = 20261203, _m.REPS, _m.draws
MEAS = {"reply": "R", "names": "N", "others": "O"}
ARMS = [("xlit_none", "reply"), ("xlit_top1", "reply"), ("names_table", "names"), ("sense_off", "others"), ("sense_l2r", "others"),
        ("repairs_off", "others"), ("attrs_off", "others"), ("short_off", "others"), ("fb_off", "reply"), ("sanitize_off", "others"),
        ("codes_native", "others"), ("gold_tags", "reply")]


def load(p):
    d = collections.defaultdict(dict)                 # (system, measure) -> {(set, pair, id): score}
    order = collections.defaultdict(list)             # (set, pair) -> ids in file order (sorted, as pooled.py)
    for r in csv.DictReader(gzip.open(p, "rt", encoding="utf-8")):
        k = (r["set"], r["pair"], r["id"])
        if r["system"] == "ours" and k[2] not in order[k[:2]]: order[k[:2]].append(k[2])
        for m in MEAS:
            if r[m] != "": d[(r["system"], m)][k] = float(r[m])
    return d, order


def weighted(d, order, m, a, b=None):
    A, B = d[(a, m)], d[(b, m)] if b else None
    cells = [(s, p, [i for i in order[(s, p)] if (s, p, i) in A and (B is None or (s, p, i) in B)]) for s, p in sorted(order)]
    cells = [c for c in cells if c[2]]
    per_set = collections.Counter(s for s, _, _ in cells); nsets = len(per_set)
    val = (lambda s, p, i: A[(s, p, i)]) if B is None else (lambda s, p, i: A[(s, p, i)] - B[(s, p, i)])
    point = sum(sum(val(s, p, i) for i in v) / len(v) / (nsets * per_set[s]) for s, p, v in cells)
    reps = [0.0] * REPS
    for s, p, v in cells:
        w = 1 / (nsets * per_set[s])
        for r, dr in enumerate(draws(SEED, f"{m}/{s}/{p}", len(v))): reps[r] += w * sum(val(s, p, v[j]) for j in dr) / len(dr)
    reps.sort()
    return point, reps[24], reps[974]


fm = lambda t, sg=False: ("{:+.1f} [{:+.1f}, {:+.1f}]" if sg else "{:.1f} [{:.1f}, {:.1f}]").format(*(100 * x for x in t))
for path in sys.argv[1:]:
    d, order = load(path); kind = "heard" if "heard" in path else "text"
    print(f"## internal, {kind} ({sum(map(len, order.values()))} replies)\n")
    for sysn in ("ours", "baseline", "allrules_fallback_off", "allrules_fallback_on", "gold_text"):
        if (sysn, "reply") in d: print(f"- {sysn}: R {fm(weighted(d, order, 'reply', sysn))}" + ("" if sysn == "ours" else f"; ours - it {fm(weighted(d, order, 'reply', 'ours', sysn), True)}"))
    print("\n| arm | measure | full - arm |\n|---|---|---|")
    for a, m in ARMS:
        if (a, m) in d: print(f"| {a} | {MEAS[m]} | {fm(weighted(d, order, m, 'ours', a), True)} |")
    print()

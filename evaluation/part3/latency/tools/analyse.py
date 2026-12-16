"""Tables of the two studies, from run folders pulled back from the cluster.

    python -m eval.experiments.endterm_rerun.latency_robust.analyse latency DIR [DIR ...]   # $W/latency/er_lat_<set>_r<k> folders
    python -m eval.experiments.endterm_rerun.latency_robust.analyse robust SAN RAW [--name test] [--seed 20261203]

latency: per folder and pooled per set (the folder name without ``_r<k>``): ours ``total_ms`` and the baseline's ``first_token_ms``
and ``total_ms``, median and p90 by linear interpolation (numpy's default, as in the run report), mean; the fallback's spans and
ms per span; whether ours gave the same text in every repeat.
robust: SAN / RAW are the ``er_rob_<name>_san`` / ``_raw`` run folders. With gold (``rows/replies.csv``): the ``spans@e2e`` reply
score per perturbation, sanitizer on and off, against the clean reply under the shipped system (san) on the same replies, paired
Appendix A CI. Always: the share of perturbed rows whose output differs from the clean reply's san output, exactly and in words
(``input_robustness.fuzz.words_of``), and the share carrying format residue to the TTS (``fuzz._RESIDUE``).
"""
from __future__ import annotations

import argparse
import collections
import csv
import json
import math
import re
import sys
from pathlib import Path

import numpy as np

from eval.experiments.input_robustness.fuzz import _RESIDUE, words_of
from eval.experiments.input_robustness.perturb import PERTURBATIONS
from eval.scoring import appendix_a


def q(v, p):
    return float(np.percentile(v, p)) if len(v) else float("nan")


def st(v):
    v = [x for x in v if x is not None]
    return {"n": len(v), "median": q(v, 50), "p90": q(v, 90), "mean": float(np.mean(v)) if v else float("nan")}


def fmt(s):
    return f"{s['median']:.1f} / {s['p90']:.1f} / {s['mean']:.1f}" if s["n"] else "-"


# ------------------------------------------------------------------------------------------------------------ latency
def latency(dirs):
    groups = collections.defaultdict(list)
    for d in map(Path, dirs):
        groups[re.sub(r"_r\d+$", "", d.name)].append(d)
    lines = ["| run | n | ours total ms (median / p90 / mean) | baseline first token ms | baseline whole completion ms | fallback spans | ms per span (timer) | ms per span (reader) |",
             "|---|---|---|---|---|---|---|---|"]
    notes = []
    for g, ds in sorted(groups.items()):
        pool = {"ours": [], "ft": [], "tot": [], "fb_ms": 0.0, "fb_n": 0, "rd_ms": 0.0, "rd_n": 0}
        outs = []
        for d in sorted(ds):
            o = json.loads((d / "latency_ours.json").read_text()) if (d / "latency_ours.json").exists() else None
            s = json.loads((d / "latency_sarvam.json").read_text()) if (d / "latency_sarvam.json").exists() else None
            ours = [r["total_ms"] for r in o["rows"]] if o else []
            ft = [r["first_token_ms"] for r in s["rows"]] if s else []
            tot = [r["total_ms"] for r in s["rows"]] if s else []
            fb_ms = sum(r["fallback_ms"] for r in o["rows"]) if o else 0.0
            fb_n = sum(r["fallback_spans"] for r in o["rows"]) if o else 0
            rd = o["fallback"] if o else {}
            rd_n, rd_per = rd.get("spans_sent") or 0, rd.get("ms_per_span")
            lines.append(f"| {d.name} | {len(ours)}/{len(tot)} | {fmt(st(ours))} | {fmt(st(ft))} | {fmt(st(tot))} | {fb_n} | "
                         f"{fb_ms / fb_n:.1f} | {rd_per if rd_per is not None else '-'} |" if fb_n else
                         f"| {d.name} | {len(ours)}/{len(tot)} | {fmt(st(ours))} | {fmt(st(ft))} | {fmt(st(tot))} | 0 | - | - |")
            pool["ours"] += ours; pool["ft"] += ft; pool["tot"] += tot; pool["fb_ms"] += fb_ms; pool["fb_n"] += fb_n
            if rd_per is not None: pool["rd_ms"] += rd_per * rd_n; pool["rd_n"] += rd_n
            if o:
                outs.append({r["id"]: r["output"] for r in o["rows"]})
                notes.append(f"{d.name}: gpu {o['environment'].get('gpu')}, load {o['load_seconds']} s, fallback warm-up {o['fallback'].get('warmup_s')} s, "
                             f"same_as_scored ours {o.get('same_as_scored')}/{o.get('scored_compared')}" + (f", sarvam {s.get('same_as_scored')}/{s.get('scored_compared')}" if s else ""))
            for pair in ("hi-en", "ta-en"):
                if o: notes.append(f"  {d.name} {pair}: ours {fmt(st([r['total_ms'] for r in o['rows'] if r['pair'] == pair]))}"
                                   + (f"; baseline first {fmt(st([r['first_token_ms'] for r in s['rows'] if r['pair'] == pair]))}, whole {fmt(st([r['total_ms'] for r in s['rows'] if r['pair'] == pair]))}" if s else ""))
        lines.append(f"| **{g} pooled** | {len(pool['ours'])}/{len(pool['tot'])} | {fmt(st(pool['ours']))} | {fmt(st(pool['ft']))} | {fmt(st(pool['tot']))} | "
                     f"{pool['fb_n']} | {pool['fb_ms'] / pool['fb_n']:.1f} | {pool['rd_ms'] / pool['rd_n']:.1f} |" if pool["fb_n"] and pool["rd_n"] else
                     f"| **{g} pooled** | {len(pool['ours'])}/{len(pool['tot'])} | {fmt(st(pool['ours']))} | {fmt(st(pool['ft']))} | {fmt(st(pool['tot']))} | {pool['fb_n']} | - | - |")
        if len(outs) > 1:
            ids = set.intersection(*(set(x) for x in outs))
            same = sum(len({x[i] for x in outs}) == 1 for i in ids)
            notes.append(f"{g}: ours gave the same text in every repeat for {same}/{len(ids)} replies")
    print("\n".join(lines)); print(); print("\n".join(notes))


# ------------------------------------------------------------------------------------------------------------ robust
def trace(d):
    out = {}
    for line in open(Path(d) / "trace_spans@e2e.jsonl", encoding="utf-8"):
        if line.strip():
            r = json.loads(line); out[r["id"]] = r["output"]
    return out


def replies(d):
    p = Path(d) / "rows" / "replies.csv"
    if not p.exists(): return None
    out = {}
    with open(p, encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r["system"] == "spans@e2e" and r["reply"] not in ("", "nan"):
                v = float(r["reply"])
                if not math.isnan(v): out[r["id"]] = v
    return out


def split_id(i):
    base, _, pert = i.rpartition("~")
    return base, pert


def robust(san, raw, name, seed):
    T = {"san": trace(san), "raw": trace(raw)}
    R = {"san": replies(san), "raw": replies(raw)}
    perts = ["clean", *PERTURBATIONS]
    by = collections.defaultdict(set)
    for i in T["san"]:
        b, p = split_id(i); by[p].add(b)
    ref = {b: T["san"][f"{b}~clean"] for b in by["clean"]}
    gold = R["san"] is not None and R["raw"] is not None
    head = "| perturbation | rows | out changed san | raw | words changed san | raw | residue san | raw |"
    if gold:
        head += " replies scored | clean (san) | perturbed san | perturbed raw | san - clean (CI) | raw - clean (CI) |"
    lines = [head, "|" + "---|" * (head.count("|") - 1)]
    pooled = collections.Counter()
    for p in perts:
        bs = sorted(b for b in by.get(p, ()) if b in ref)             # replies whose clean output is in the run (all of them, but a smoke)
        if by.get(p) and len(bs) < len(by[p]): pooled["no_clean_ref"] += len(by[p]) - len(bs)
        if not bs: lines.append(f"| {p} | 0 | not applicable |"); continue
        c = collections.Counter()
        for b in bs:
            for arm in ("san", "raw"):
                o = T[arm].get(f"{b}~{p}")
                if o is None: c[f"missing_{arm}"] += 1; continue
                c[f"n_{arm}"] += 1
                c[f"ch_{arm}"] += o != ref[b]
                c[f"w_{arm}"] += words_of(o) != words_of(ref[b])
                c[f"res_{arm}"] += bool(_RESIDUE.search(o))
        if p != "clean": pooled.update(c)
        pc = lambda k, arm: f"{100 * c[f'{k}_{arm}'] / c[f'n_{arm}']:.1f}%" if c[f"n_{arm}"] else "-"
        row = f"| {p} | {len(bs)} | {pc('ch', 'san')} | {pc('ch', 'raw')} | {pc('w', 'san')} | {pc('w', 'raw')} | {pc('res', 'san')} | {pc('res', 'raw')} |"
        if gold:
            ids = [b for b in bs if f"{b}~clean" in R["san"] and f"{b}~{p}" in R["san"] and f"{b}~{p}" in R["raw"]]
            if ids:
                clean = {b: R["san"][f"{b}~clean"] for b in ids}
                ps, pr = ({b: R[a][f"{b}~{p}"] for b in ids} for a in ("san", "raw"))
                ds = appendix_a.paired_ci(seed, f"rob/{name}/{p}/san-clean", ps, clean)
                dr = appendix_a.paired_ci(seed, f"rob/{name}/{p}/raw-clean", pr, clean)
                m = lambda x: 100 * sum(x.values()) / len(x)
                row += (f" {len(ids)} | {m(clean):.1f} | {m(ps):.1f} | {m(pr):.1f} | {100 * ds[0]:+.1f} ({100 * ds[1]:+.1f} to {100 * ds[2]:+.1f}) |"
                        f" {100 * dr[0]:+.1f} ({100 * dr[1]:+.1f} to {100 * dr[2]:+.1f}) |")
            else:
                row += " 0 | | | | | |"
        lines.append(row)
    pc = lambda k, arm: f"{100 * pooled[f'{k}_{arm}'] / pooled[f'n_{arm}']:.1f}%" if pooled[f"n_{arm}"] else "-"
    lines.append(f"| **all perturbed** | {pooled['n_san']} | {pc('ch', 'san')} | {pc('ch', 'raw')} | {pc('w', 'san')} | {pc('w', 'raw')} | {pc('res', 'san')} | {pc('res', 'raw')} |")
    if gold:
        # pooled per reply: each reply's mean over its perturbations (a reply's rows are not independent draws), CI over replies
        acc = collections.defaultdict(lambda: [[], []])
        for i, v in R["san"].items():
            b, p = split_id(i)
            if p != "clean" and i in R["raw"] and f"{b}~clean" in R["san"]:
                acc[b][0].append(v); acc[b][1].append(R["raw"][i])
        x = {b: sum(a[0]) / len(a[0]) for b, a in acc.items()}
        xr = {b: sum(a[1]) / len(a[1]) for b, a in acc.items()}
        cl = {b: R["san"][f"{b}~clean"] for b in acc}
        ds = appendix_a.paired_ci(seed, f"rob/{name}/all/san-clean", x, cl)
        dr = appendix_a.paired_ci(seed, f"rob/{name}/all/raw-clean", xr, cl)
        m = lambda d: 100 * sum(d.values()) / len(d)
        lines[-1] += (f" {len(x)} replies | {m(cl):.1f} | {m(x):.1f} | {m(xr):.1f} | {100 * ds[0]:+.1f} ({100 * ds[1]:+.1f} to {100 * ds[2]:+.1f}) |"
                      f" {100 * dr[0]:+.1f} ({100 * dr[1]:+.1f} to {100 * dr[2]:+.1f}) |")
    missing = {k: v for k, v in pooled.items() if k.startswith("missing") or k == "no_clean_ref"}
    print("\n".join(lines))
    if missing: print(f"\nmissing outputs: {missing}")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    a1 = sub.add_parser("latency"); a1.add_argument("dirs", nargs="+")
    a2 = sub.add_parser("robust"); a2.add_argument("san"); a2.add_argument("raw"); a2.add_argument("--name", default="test")
    a2.add_argument("--seed", type=int, default=20261203)
    a = ap.parse_args(argv)
    latency(a.dirs) if a.cmd == "latency" else robust(a.san, a.raw, a.name, a.seed)


if __name__ == "__main__":
    main(sys.argv[1:])

"""The shared Part 3 answers (one layout per contributing team) -> one table of the facts of OUR 50 released replies.

    python normalise_answers.py ANSWERS_DIR INDEX_CSV REPLIES_CSV OUT_DIR

ANSWERS_DIR = part3_answers/ of the shared release, INDEX_CSV = our answers package's part3/index.csv (pooled_id,
source_team, reply_id, language_pair), REPLIES_CSV = our released part3/replies.csv (the written replies).
-> OUT_DIR/facts.jsonl: {pooled_id, pair, fact_id, type, span, readings}; one row per amount, date, time, ID or other
   fact with accepted readings. Names are judged by ear against a recording (PS 4.6) and are counted, not matched:
-> OUT_DIR/names.jsonl: {pooled_id, name, recording} where the team's files list them.
-> OUT_DIR/normalise_report.json: per team, the file read and the counts.
A row with no accepted reading (e.g. an abbreviation the team only tagged) is not a fact here.
"""
import csv
import json
import re
import sys
import zipfile
from collections import defaultdict
from pathlib import Path


def rcsv(p):
    return list(csv.DictReader(open(p, encoding="utf-8-sig", newline="")))


def rjsonl(p):
    return [json.loads(x) for x in open(p, encoding="utf-8") if x.strip()]


def bars(s):
    return [x.strip() for x in (s or "").split("|") if x.strip()]


def jlist(s):
    s = (s or "").strip()
    if not s:
        return []
    v = json.loads(s)
    return [x.strip() for x in v if isinstance(x, str) and x.strip()]


def docx_tables(p):
    """[[row cells, each cell = list of paragraph texts]] of every table of a .docx (no library needed)."""
    x = zipfile.ZipFile(p).read("word/document.xml").decode("utf-8")
    out = []
    for tbl in re.findall(r"<w:tbl>.*?</w:tbl>", x, re.S):
        rows = []
        for tr in re.findall(r"<w:tr[ >].*?</w:tr>", tbl, re.S):
            cells = []
            for tc in re.findall(r"<w:tc>.*?</w:tc>", tr, re.S):
                paras = ["".join(re.findall(r"<w:t(?: [^>]*)?>([^<]*)</w:t>", pp)) for pp in re.findall(r"<w:p[ >].*?</w:p>", tc, re.S)]
                cells.append([q.strip() for q in paras if q.strip()])
            rows.append(cells)
        out.append(rows)
    return out


def team_facts(t, d):
    """[(reply_id, fact_id, type, span, readings)], [(reply_id, name, recording)], files read"""
    F, N = [], []
    if t == "6522":
        for r in rcsv(d / "accepted_readings.csv"):
            F.append((r["reply_id"], r["item_id"], r["item_type"], r["item_text"], bars(r["accepted_readings"])))
        for r in rcsv(d / "names.csv"):
            N.append((r["reply_id"], r["name"], r["recording_path"]))
        return F, N, ["accepted_readings.csv", "names.csv"]
    if t == "9984":
        files = ["accepted_readings_hi.jsonl", "accepted_readings_ta.jsonl"]
        for f in files:
            for r in rjsonl(d / f):
                for e in r["entities"]:
                    if e.get("type") == "name":
                        N.append((r["reply_id"], e.get("surface"), e.get("name_recording_path")))
                    else:
                        F.append((r["reply_id"], e["entity_id"], e["type"], e["surface"], e.get("accepted_readings") or []))
        return F, N, files
    if t == "4860":
        reply = None
        for tbl in docx_tables(d / "answers.docx"):
            if not tbl or [c[0] if c else "" for c in tbl[0]][:2] != ["item_id", "#"]:
                continue
            for cells in tbl[1:]:
                c = [x for x in cells]
                if c[0]:
                    reply = c[0][0]
                F.append((reply, f"{reply}_{c[1][0]}", c[3][0] if c[3] else "", " ".join(c[2]), c[4]))
        return F, N, ["answers.docx (table 2)"]
    if t == "1960":
        files = ["rime_part3_hinglish_50_reviewed.csv", "rime_part3_tanglish_50_reviewed.csv"]
        for f in files:
            for r in rcsv(d / f):
                for i, e in enumerate(json.loads(r["accepted_readings_json"] or "[]"), 1):
                    if e.get("type") == "name":
                        N.append((r["reply_id"], e.get("raw"), ""))
                    else:
                        F.append((r["reply_id"], f"{r['reply_id']}_f{i}", e.get("type"), e.get("raw"), e.get("accepted_readings") or []))
        return F, N, files
    if t == "5709":
        files = sorted(p.name for p in d.glob("*.json"))
        for f in files:
            j = json.load(open(d / f, encoding="utf-8"))
            for i, e in enumerate(j.get("entities", []), 1):
                if e.get("type") == "name":
                    N.append((j["id"], e.get("text"), e.get("audio_file")))
                elif e.get("accepted_readings"):
                    F.append((j["id"], f"{j['id']}_e{i}", e["type"], e["text"], e["accepted_readings"]))
        return F, N, [f"{len(files)} per-reply .json files"]
    if t == "7669":
        for r in rcsv(d / "readings.csv"):
            if r["item_type"] == "name" or r.get("name_audio"):
                N.append((r["reply_id"], r["span"], r.get("name_audio")))
            else:
                F.append((r["reply_id"], r["item_id"], r["item_type"], r["span"], jlist(r["accepted_readings"])))
        return F, N, ["readings.csv"]
    if t == "5624":
        files = ["facts_hi-en.jsonl", "facts_ta-en.jsonl"]
        for f in files:
            for r in rjsonl(d / f):
                for e in r.get("facts", []):
                    F.append((r["item_id"], e["fact_id"], e["type"], e["span"], e.get("accepted_readings") or []))
                for e in r.get("names", []):
                    N.append((r["item_id"], e.get("span") or e.get("name"), e.get("recording")))
        return F, N, files
    if t == "2152":
        for r in rcsv(d / "accepted_readings.csv"):
            F.append((r["reply_id"], r["fact_id"], r["entity_type"], r["text_span"], jlist(r["accepted_readings"])))
        for r in rcsv(d / "name_pronuciations.csv"):
            N.append((r["reply_id"], r["name_text"], r["audio_path"]))
        return F, N, ["accepted_readings.csv", "name_pronuciations.csv"]
    if t == "2259":
        for r in rcsv(d / "accepted_readings.csv"):
            F.append((r["reply_id"], r["fact_id"], r["fact_type"], r["span"], bars(r["accepted_readings"])))
        for p in sorted(d.glob("*_name.wav")):
            N.append((re.match(r"((?:hien|taen)_\d+)", p.name).group(1), p.stem, p.name))
        return F, N, ["accepted_readings.csv", "*_name.wav"]
    if t == "8914":
        grp = defaultdict(list)
        for r in rcsv(d / "accepted_readings.csv"):
            grp[(r["item_id"], r["entity_type"], r["surface_form"])].append(r["reading"].strip())
        for i, ((rid, typ, span), rs) in enumerate(grp.items()):
            F.append((rid, f"{rid}_{span}", typ, span, [x for x in rs if x]))
        for r in rcsv(d / "names.csv"):
            N.append((r["item_id"], r["name"], r["recording_path"]))
        return F, N, ["accepted_readings.csv", "names.csv"]
    if t == "3089":
        for r in rcsv(d / "readings.csv"):
            if r["type"] == "name":
                N.append((r["reply_id"], r["span"], ""))
            else:
                F.append((r["reply_id"], r["item_id"], r["type"], r["span"], bars(r["accepted_readings"])))
        return F, N, ["readings.csv"]
    if t == "9309":
        for r in rcsv(d / "accepted_readings.csv"):
            if r["entity_type"] == "name":
                N.append((r["reply_id"], r["canonical_span"], ""))
            else:
                F.append((r["reply_id"], r["entity_id"], r["entity_type"], r["canonical_span"], bars(r["accepted_readings"])))
        return F, N, ["accepted_readings.csv"]
    if t == "3962":
        seen = defaultdict(int)
        for r in rcsv(d / "accepted_readings.csv"):
            if r["entity_type"] == "name":
                N.append((r["reply_id"], r["raw_entity"], ""))
                continue
            seen[r["reply_id"]] += 1
            F.append((r["reply_id"], f"{r['reply_id']}_f{seen[r['reply_id']]}", r["entity_type"], r["raw_entity"], bars(r["accepted_readings"])))
        return F, N, ["accepted_readings.csv"]
    if t == "7114":
        for r in rjsonl(d / "readings" / "accepted_readings.jsonl"):
            for i, e in enumerate(r.get("focus", []), 1):
                if e.get("type") == "name":
                    N.append((r["reply_id"], e.get("literal"), ""))
                else:
                    F.append((r["reply_id"], f"{r['reply_id']}_f{i}", e["type"], e["literal"], e.get("accepted_readings") or []))
            for n in r.get("name_reference_recordings") or []:
                N.append((r["reply_id"], n if isinstance(n, str) else json.dumps(n, ensure_ascii=False), ""))
        return F, N, ["readings/accepted_readings.jsonl"]
    raise SystemExit(f"no reader for team {t}")


def main():
    answers, index, replies, out = map(Path, sys.argv[1:5])
    idx = rcsv(index)
    text = {r["pooled_id"]: r["text"] for r in rcsv(replies)}
    want = defaultdict(set)
    for r in idx:
        want[r["source_team"]].add(r["reply_id"])
    out.mkdir(parents=True, exist_ok=True)
    facts, names, report = [], [], {}
    for t in sorted(want):
        F, N, files = team_facts(t, answers / t)
        have = {f[0] for f in F} | {n[0] for n in N}
        missing = sorted(want[t] - {f[0] for f in F})
        report[t] = {"files": files, "replies_selected": len(want[t]), "facts_in_team_file": len(F),
                     "selected_replies_without_facts": missing,
                     "selected_replies_absent_from_files": sorted(want[t] - have)}
        for rid, fid, typ, span, rs in F:
            if rid not in want[t]:
                continue
            if (typ or "").lower() == "name":
                names.append({"pooled_id": f"{t}/{rid}", "name": span, "recording": " ".join(rs)})
                continue
            if not rs:
                report[t].setdefault("facts_without_readings", []).append(f"{rid}:{span}")
                continue
            pid = f"{t}/{rid}"
            pair = next(r["language_pair"] for r in idx if r["pooled_id"] == pid)
            if span and span.replace(" ", "") not in text[pid].replace(" ", ""):
                report[t].setdefault("span_not_in_reply_text", []).append(f"{rid}:{span}")
            facts.append({"pooled_id": pid, "pair": pair, "fact_id": fid, "type": typ, "span": span, "readings": rs})
        for rid, name, rec in N:
            if rid in want[t]:
                names.append({"pooled_id": f"{t}/{rid}", "name": name, "recording": rec})
        if t == "9309":                                              # names only as recordings, <name words>.wav: a name the reply writes
            for wav in sorted((answers / t).glob("*.wav")):
                name = wav.stem.replace("_", " ")
                for rid in sorted(want[t]):
                    if re.search(rf"\b{re.escape(name)}\b", text[f"{t}/{rid}"], re.I):
                        names.append({"pooled_id": f"{t}/{rid}", "name": name, "recording": wav.name})
    with open(out / "facts.jsonl", "w", encoding="utf-8") as fh:
        for f in facts:
            fh.write(json.dumps(f, ensure_ascii=False) + "\n")
    with open(out / "names.jsonl", "w", encoding="utf-8") as fh:
        for n in names:
            fh.write(json.dumps(n, ensure_ascii=False) + "\n")
    json.dump(report, open(out / "normalise_report.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    per = defaultdict(int)
    for f in facts:
        per[f["pooled_id"]] += 1
    nofact = [r["pooled_id"] for r in idx if r["pooled_id"] not in per]
    print(f"{len(facts)} facts over {len(per)} of {len(idx)} replies; {len(names)} names; replies with no fact: {nofact}")


if __name__ == "__main__":
    main()

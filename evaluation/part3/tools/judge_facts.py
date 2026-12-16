"""Adjudicator for the Part 3 facts on the locked outputs: Gemma 4 31B (open model, vLLM, xgrammar JSON schema, greedy)
decides for every fact of the 50 released replies whether a text says it as an accepted reading, as a reading the
contributor did not list but Appendix B allows, wrongly, or not at all. The rules text is PS Appendix B and the facts rule
of PS 4.6, verbatim (eval/scoring/appendix_b.md of the frozen Part 3 code).

    RIME=<frozen part3> JUDGE_URL=http://127.0.0.1:PORT/v1 python judge_facts.py FACTS_JSONL REPLIES_CSV MANIFEST_CSV \
        TRANSCRIPTS_JSONL OUT_JSONL

Channels: text_<system> = the text the system sent to the voice (manifest column `text`; for the baseline its
completion), heard_<system> = Whisper-large-v3's transcript of the system's WAV. Calls are cached next to OUT_JSONL.
"""
from __future__ import annotations

import csv
import json
import os
import sys
import time
from pathlib import Path

sys.path.insert(0, os.environ["RIME"])

LANGS = {"hi-en": "Hindi and English", "ta-en": "Tamil and English"}
LANG_WORDS = {"hi-en": "Hindi", "ta-en": "Tamil"}
VERDICTS = ["listed", "unlisted_correct", "wrong", "missing"]
SCHEMA = {"type": "object",
          "properties": {"said_as": {"type": "string", "maxLength": 300},
                         "closest_reading": {"type": "string", "maxLength": 300},
                         "other_language_words": {"type": "string", "maxLength": 200},
                         "missing_or_changed_parts": {"type": "string", "maxLength": 200},
                         "verdict": {"type": "string", "enum": VERDICTS},
                         "reason": {"type": "string", "maxLength": 200}},
          "required": ["said_as", "closest_reading", "other_language_words", "missing_or_changed_parts", "verdict", "reason"],
          "additionalProperties": False}
SOURCE = {"text": ("A text-to-speech frontend rewrote the reply into the exact words a voice says. Its rewrite:",
                   "the rewrite"),
          "heard": ("A voice read the reply aloud and an automatic speech recogniser wrote down what it heard. The "
                    "recogniser may write numbers as digits or symbols, which a listener would not do: if it shows this fact "
                    "in digits or symbols, judge whether its digits and words give the same value and the same parts in the "
                    "same order as an accepted reading. Its transcript:", "the transcript")}
PROMPT = """You are the adjudicator of a listening test for a customer-service voice agent in India. The written reply mixes {langs}. Decide whether ONE fact of the reply is said correctly.

The rules:
{rules}

Written reply:
{reply}

The fact: "{span}" (type: {type})

Accepted readings listed by the contributor, one per line:
{readings}

{source}
{candidate}

Work in this order and fill every field:
1. said_as: copy the words of {what} that say this fact, exactly as written there (empty if the fact is not said). Case endings or particles that the written reply itself joins to the fact (for example Tamil -க்குள் "by" or Hindi "तक") belong to the sentence: leave them out.
2. closest_reading: the accepted reading closest to said_as, copied from the list.
3. other_language_words: every word of said_as that is neither {lang_words} nor English, or "none". English words count as English in any script (for example फाइव or ஃபைவ் is "five"). A Hindi word in a Tamil and English reply, or a Tamil word in a Hindi and English reply, is another language: a listener of this pair would not understand it.
4. missing_or_changed_parts: compare said_as with closest_reading part by part (each number, the currency word, each unit such as feet or inches, the day, the month, the year, each character of an ID). Write every part that is missing, added, changed in value or moved, or "none". A different word for the same part in the other language of the pair, or in a policy-allowed form (a cardinal for an ordinal day, natural digit groups of two in an ID), is not a change.
5. verdict:
- "listed": other_language_words is none, missing_or_changed_parts is none, and said_as is the same words in the same order as closest_reading. Script, spelling, spacing and punctuation do not matter: a Hindi or Tamil word in Roman letters is the same word in its own script, and an English word written in Devanagari or Tamil letters is that English word.
- "unlisted_correct": other_language_words is none, missing_or_changed_parts is none, the words differ from every listed reading, and they follow the accepted readings policy above.
- "wrong": any other-language word, any missing, added, changed or moved part, or anything the policy above does not accept.
- "missing": the fact is not said at all.
6. reason: one short sentence."""


def main() -> int:
    facts_p, replies_p, man_p, tr_p, out_p = sys.argv[1:6]
    from eval.generator.llm import Client, parse_json
    from eval.generator.const import MODEL
    from eval.scoring.llm_judge import rules_text

    facts = [json.loads(x) for x in open(facts_p, encoding="utf-8")]
    reply = {r["pooled_id"]: r["text"] for r in csv.DictReader(open(replies_p, encoding="utf-8"))}
    text = {(r["system"], r["pooled_id"]): r["text"] for r in csv.DictReader(open(man_p, encoding="utf-8"))}
    heard = {(r["system"], r["pooled_id"]): r["transcript"] for r in map(json.loads, open(tr_p, encoding="utf-8"))}
    rules = rules_text()
    jobs = []
    for chan, src in (("text", text), ("heard", heard)):
        for system in ("ours", "baseline"):
            for f in facts:
                cand = src[(system, f["pooled_id"])]
                prompt = PROMPT.format(langs=LANGS[f["pair"]], lang_words=LANG_WORDS[f["pair"]], rules=rules, reply=reply[f["pooled_id"]], span=f["span"],
                                       type=f["type"], readings="\n".join(f["readings"]), source=SOURCE[chan][0],
                                       candidate=cand, what=SOURCE[chan][1])
                jobs.append((f"{chan}_{system}", f, prompt))
    out = Path(out_p)
    client = Client(os.environ["JUDGE_URL"], out.parent / "llm_cache_fact_judge.jsonl", workers=int(os.environ.get("JUDGE_WORKERS", "48")))
    print(f"fact judge: {len(jobs)} calls, model {MODEL}", flush=True)
    t0 = time.time()

    def one(job):
        raw = client.chat([{"role": "user", "content": job[2]}], max_tokens=900, schema=SCHEMA)
        v = parse_json(raw) if not isinstance(raw, dict) else raw
        if not isinstance(v, dict) or v.get("verdict") not in VERDICTS:
            raise ValueError(f"bad answer: {str(raw)[:200]!r}")
        return v

    bad = 0
    with open(out, "w", encoding="utf-8") as fh:
        for job, res in zip(jobs, client.map(one, jobs)):
            f = job[1]
            row = {"channel": job[0], "pooled_id": f["pooled_id"], "fact_id": f["fact_id"]}
            if isinstance(res, Exception):
                bad += 1
                row["error"] = str(res)[:300]
            else:
                row.update(res)
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")
    json.dump({"model": MODEL, "temperature": 0, "thinking": False, "decoding": "json_schema (xgrammar, disable_any_whitespace)", "max_tokens": 900,
               "calls": len(jobs), "errors": bad, "seconds": round(time.time() - t0, 1), "prompt": PROMPT, "sources": SOURCE},
              open(out.with_suffix(".settings.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"-> {out} ({bad} errors) in {time.time() - t0:.0f} s")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())

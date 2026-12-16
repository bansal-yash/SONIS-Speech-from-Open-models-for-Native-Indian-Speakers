"""Deterministic fact check: is one of a fact's accepted readings said in a text (a system's spoken text or a transcript)?

    auto_match(fact, text) -> (matched, rule, reading)

Two rules, both containment of a whole reading, word by word, never fuzzy:
  ps_text   the frozen Part 3 scorer's eval.scoring.text.appears_in (NFC, lowercase, punctuation and spacing ignored, English
            words written in Devanagari or Tamil letters folded to the English word, digits of an ID in either language,
            capitals spelled out); for amounts also the reading with the currency word at the other end, for dates the
            ordinal day as a cardinal (Appendix B)
  sound     both sides romanised (eval.scoring.p3_score.sound_key: Devanagari and Tamil to Latin, sound-alike spellings
            merged), single Latin letters written as their letter names, then exact equality of every word
A fact that neither rule finds goes to the adjudicator (judge_facts.py). Neither rule can turn one number into another:
every word of the reading must be in the text, in order.
"""
import os
import re
import sys
from pathlib import Path

sys.path.insert(0, os.environ.get("RIME") or str(Path(__file__).resolve().parents[2] / "part3"))

from eval.scoring import p3_score as P  # noqa: E402
from eval.scoring import text as T  # noqa: E402

ID_TYPES = {"id", "identifier", "phone", "code", "account", "pin", "otp", "reference", "email", "upi", "url"}
LETTER = dict(zip("abcdefghijklmnopqrstuvwxyz", ["e", "bi", "si", "di", "i", "ef", "ji", "ech", "ai", "je", "ke", "el", "em",
                                                 "en", "o", "pi", "kiu", "ar", "es", "ti", "iu", "vi", "dabliu", "eks", "vai", "jed"]))
SPELLED = {"ay": "e", "ee": "i", "bee": "bi", "see": "si", "cee": "si", "dee": "di", "eff": "ef", "gee": "ji", "jee": "ji",
           "aitch": "ech", "eich": "ech", "eye": "ai", "jay": "je", "kay": "ke", "ell": "el", "emm": "em", "enn": "en",
           "oh": "o", "pee": "pi", "queue": "kiu", "cue": "kiu", "are": "ar", "ess": "es", "tee": "ti", "you": "iu",
           "vee": "vi", "double-u": "dabliu", "ex": "eks", "why": "vai", "zed": "jed", "zee": "jed"}


def _sound_words(s):
    s = T.spell_capitals(s)
    out = []
    for w in T.norm(s).split():
        if len(w) == 1 and w in LETTER:
            out.append(LETTER[w])
        elif w in SPELLED:
            out.append(SPELLED[w])
        else:
            out.append(P.sound_key(w).replace(" ", ""))
    return [w for w in out if w]


def sound_in(reading, text):
    r, t = _sound_words(reading), _sound_words(text)
    return bool(r) and any(t[i:i + len(r)] == r for i in range(len(t) - len(r) + 1))


def readings_of(fact):
    rs = list(fact["readings"])
    if fact["type"] in ("amount", "money", "currency"):
        rs += [m for r in fact["readings"] if (m := T.currency_moved(r))]
    return rs


def auto_match(fact, text):
    digits = "id" if fact["type"].lower() in ID_TYPES else False
    date = fact["type"].lower() == "date"
    for r in readings_of(fact):
        if T.appears_in(r, text, False, digits) or (date and T.appears_in(T.cardinal_days(r), T.cardinal_days(text), False, digits)):
            return True, "ps_text", r
    for r in readings_of(fact):
        if sound_in(r, text):
            return True, "sound", r
    return False, "", ""


if __name__ == "__main__":
    import csv
    import json
    from collections import Counter
    facts = [json.loads(x) for x in open(sys.argv[1], encoding="utf-8")]
    man = {(r["system"], r["pooled_id"]): r["text"] for r in csv.DictReader(open(sys.argv[2], encoding="utf-8"))}
    for sysname in ("ours", "baseline"):
        c = Counter()
        for f in facts:
            ok, rule, _ = auto_match(f, man[(sysname, f["pooled_id"])])
            c[rule or "unmatched"] += 1
        print(sysname, dict(c))

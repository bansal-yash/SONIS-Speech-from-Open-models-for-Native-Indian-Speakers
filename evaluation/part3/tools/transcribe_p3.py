"""openai/whisper-large-v3 transcripts of the 100 locked Part 3 WAVs (both systems), with Part 2's frozen PS wrapper
(include.models.Whisper: language forced, greedy, <= 220 new tokens; clips > 28 s cut at silences by src.evaluation.segment).
The language is that of the pair's Indian language: hi for hi-en, ta for ta-en.

    cd <frozen part2> && python transcribe_p3.py MANIFEST_CSV WAV_ROOT OUT_JSONL TMP_DIR
"""
import csv
import json
import sys
from pathlib import Path

sys.path.insert(0, ".")

from include.models import Whisper  # noqa: E402
from src.evaluation.segment import seg_asr  # noqa: E402

LANG = {"hi-en": "hi", "ta-en": "ta"}


def main():
    man, root, out, tmp = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4])
    rows = list(csv.DictReader(open(man, encoding="utf-8")))
    asr = Whisper()
    with open(out, "w", encoding="utf-8") as fh:
        for r in rows:
            lang = LANG[r["pair"]]
            hyp = seg_asr(lambda q: asr(q, lang), root / r["wav"], tmp)
            fh.write(json.dumps({"system": r["system"], "pair": r["pair"], "pooled_id": r["pooled_id"], "wav": r["wav"],
                                 "sha256": r["sha256"], "whisper_language": lang, "transcript": hyp}, ensure_ascii=False) + "\n")
            print(r["system"], r["pooled_id"], hyp[:90], flush=True)
    print(f"{len(rows)} transcripts -> {out}")


if __name__ == "__main__":
    main()

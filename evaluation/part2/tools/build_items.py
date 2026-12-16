"""Builds the Part 2 scoring bundle for the frozen scorer (part2/src/evaluation/part2_score.py, ITEMS.csv form).

Joins the released inputs (TEAM_8511_inputs/part2/items.csv) with the released answers
(ANS_8511_endterm_answers/part2/references.csv) on pooled_id, and extracts the locked Part 2 WAVs from outputs.zip.
Bundle layout (paths in items_ps.csv are relative to the bundle):
  items_ps.csv                 item_id, lang, text, enrollment, reference, out
  inputs/enrollment/*.wav      the released enrollment clips (original, not denoised)
  answers/references/*.wav     the released real recordings
  outputs/part2/{final,zero_shot}/<team>/<item>.wav   byte copies from the locked outputs.zip
"""
import csv
import hashlib
import shutil
import sys
import unicodedata
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INPUTS = ROOT / 'TEAM_8511_inputs' / 'part2'
ANSWERS = ROOT / 'scratch' / 'answers' / 'ANS_8511_endterm_answers' / 'part2'
LOCKED = Path.home() / 'Documents' / 'github' / 'interiit-final-submission' / 'outputs.zip'
LOCKED_SHA = (LOCKED.parent / 'outputs_hash.txt').read_text().strip()
OUT = Path(__file__).resolve().parent / 'bundle'
SYSTEMS = ('final', 'zero_shot')


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    if sha(LOCKED) != LOCKED_SHA:
        sys.exit(f'{LOCKED} does not hash to outputs_hash.txt')
    items = list(csv.DictReader(open(INPUTS / 'items.csv', encoding='utf-8')))
    refs = {r['pooled_id']: r for r in csv.DictReader(open(ANSWERS / 'references.csv', encoding='utf-8'))}
    if set(refs) != {r['pooled_id'] for r in items}:
        sys.exit(f'inputs and answers differ: {sorted(set(refs) ^ {r["pooled_id"] for r in items})}')
    if OUT.exists():
        sys.exit(f'{OUT} exists')
    (OUT / 'inputs' / 'enrollment').mkdir(parents=True)
    (OUT / 'answers' / 'references').mkdir(parents=True)
    rows, text_diff = [], []
    for it in items:
        a = refs[it['pooled_id']]
        if unicodedata.normalize('NFC', a['text']) != unicodedata.normalize('NFC', it['text']):
            text_diff.append(it['pooled_id'])
        if a['target_language'] != it['target_language']:
            sys.exit(f"{it['pooled_id']}: language differs between inputs and answers")
        enr = Path(it['enrollment_audio']).name
        ref = Path(a['reference_recording']).name
        if not (OUT / 'inputs' / 'enrollment' / enr).exists():
            shutil.copy2(INPUTS / it['enrollment_audio'], OUT / 'inputs' / 'enrollment' / enr)
        shutil.copy2(ANSWERS / a['reference_recording'], OUT / 'answers' / 'references' / ref)
        rows.append({'item_id': it['pooled_id'], 'lang': it['target_language'], 'text': it['text'],
                     'enrollment': f'inputs/enrollment/{enr}', 'reference': f'answers/references/{ref}', 'out': ''})
    if text_diff:
        sys.exit(f'sentence text differs between inputs and answers: {text_diff}')
    with open(OUT / 'items_ps.csv', 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    want = {f'part2/{s}/{r["item_id"]}.wav' for s in SYSTEMS for r in rows}
    with zipfile.ZipFile(LOCKED) as z:
        names = {n for n in z.namelist() if n.startswith('part2/') and n.endswith('.wav')}
        if names != want:
            sys.exit(f'locked Part 2 WAVs differ from the items: {sorted(names ^ want)[:5]}')
        for n in sorted(names):
            dst = OUT / 'outputs' / n
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_bytes(z.read(n))
    with open(OUT / 'bundle_sha256.txt', 'w') as fh:
        for p in sorted(x for x in OUT.rglob('*') if x.is_file() and x.name != 'bundle_sha256.txt'):
            fh.write(f'{sha(p)}  {p.relative_to(OUT).as_posix()}\n')
    print(f'{len(rows)} items ({", ".join(f"{l} {sum(r["lang"] == l for r in rows)}" for l in ("hi", "ta", "en"))}), '
          f'{len(names)} locked WAVs from outputs.zip {LOCKED_SHA[:8]} -> {OUT}')


if __name__ == '__main__':
    main()

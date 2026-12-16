# Controlled comparison (report Table 11): regenerated from this folder

Run from `part3/` of `code.zip` (it reads `eval/scoring/appendix_a.py`); `B` = this bundle's `part3/`.

## eval, text (facts; matcher, else Gemma 4 31B adjudicator)

`python $B/controlled/tools/score_text_rules.py $B $B/controlled/adjudicator/judge_run11.jsonl $B/controlled/texts/allrules_fallback_off.jsonl $B/controlled/texts/allrules_fallback_on.jsonl`
```
ours 93.0 [86.8, 97.6] | baseline 76.6 [67.3, 84.4] | ours - baseline +16.4 [+9.3, +24.2]
text_rules_allrules_nofb 92.7 [87.5, 96.7] | ours - it +0.4 [-5.2, +4.8] | replies changed 35/50
text_rules_allrules_fbon 90.7 [83.7, 95.8] | ours - it +2.4 [-0.1, +5.3] | replies changed 35/50
```

## eval, heard (IndicConformer core transcripts; same method)

`python $B/controlled/tools/score_heard_allrules.py $B $B/controlled/adjudicator/judge_run11.jsonl $B/controlled/adjudicator/judge_heard_allrules.jsonl $B/rerun_bench/runs/heard_asr_5709/trace_spans@e2e.jsonl $B/controlled/transcripts/indicconformer_allrules_fallback_off.jsonl $B/controlled/transcripts/indicconformer_allrules_fallback_on.jsonl $B/rerun_bench/runs/heard_asr_5709/trace_baseline@e2e.jsonl`
```
heard_ours 90.3 [83.1, 95.9] 50 replies
heard_allrules_nofb 86.3 [78.7, 92.6] | ours - it +4.0 [+0.5, +8.2] | replies changed 32/50 | judged facts reused 44, new 31, missing verdicts 0
heard_allrules_fbon 87.3 [79.5, 93.3] | ours - it +3.0 [-0.1, +6.9] | replies changed 32/50 | judged facts reused 46, new 29, missing verdicts 0
heard_baseline 73.0 [64.0, 81.2] | ours - it +17.3 [+8.7, +25.8]
```

## internal (development set; `python $B/controlled/tools/pooled_from_csv.py $B/controlled/internal/per_reply_text.csv.gz $B/controlled/internal/per_reply_heard.csv.gz`)

## internal, text (3090 replies)

- ours: R 90.7 [89.9, 91.6]
- baseline: R 62.0 [60.2, 63.8]; ours - it +28.7 [+26.9, +30.6]
- allrules_fallback_off: R 83.6 [82.2, 84.9]; ours - it +7.1 [+6.0, +8.3]
- allrules_fallback_on: R 84.3 [82.9, 85.5]; ours - it +6.5 [+5.3, +7.7]

| arm | measure | full - arm |
|---|---|---|
| xlit_none | R | +5.5 [+4.8, +6.2] |
| xlit_top1 | R | -0.0 [-0.0, +0.0] |
| names_table | N | +2.2 [+1.4, +3.0] |
| sense_off | O | +4.2 [+3.6, +4.9] |
| sense_l2r | O | +3.6 [+3.0, +4.2] |
| repairs_off | O | +0.1 [+0.0, +0.3] |
| attrs_off | O | +0.2 [-0.0, +0.5] |
| short_off | O | +0.4 [+0.1, +0.7] |
| fb_off | R | +0.8 [+0.5, +1.2] |
| sanitize_off | O | +0.1 [-0.1, +0.3] |
| codes_native | O | -0.1 [-0.5, +0.2] |
| gold_tags | R | -3.0 [-3.6, -2.4] |

## internal, heard (3090 replies)

- ours: R 87.1 [85.8, 88.4]
- baseline: R 62.5 [60.8, 64.2]; ours - it +24.6 [+22.7, +26.5]
- allrules_fallback_off: R 79.7 [78.2, 81.2]; ours - it +7.4 [+6.2, +8.6]
- gold_text: R 94.1 [93.2, 95.0]; ours - it -7.0 [-8.4, -5.7]

| arm | measure | full - arm |
|---|---|---|
| xlit_none | R | +0.8 [+0.3, +1.3] |
| xlit_top1 | R | -0.0 [-0.3, +0.2] |
| names_table | N | +0.5 [-0.0, +1.0] |
| sense_off | O | +3.8 [+3.2, +4.4] |
| sense_l2r | O | +3.3 [+2.8, +3.9] |
| repairs_off | O | +0.1 [+0.0, +0.2] |
| attrs_off | O | +0.1 [-0.1, +0.4] |
| short_off | O | +0.4 [+0.1, +0.8] |
| fb_off | R | +1.0 [+0.6, +1.5] |
| sanitize_off | O | +0.3 [-0.0, +0.6] |
| codes_native | O | +0.8 [-0.2, +1.8] |
| gold_tags | R | -2.4 [-3.1, -1.7] |


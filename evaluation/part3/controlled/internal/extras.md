## LLM fallback calls (meta_spans@e2e.json of head_r1)

- test: {"fallback": {"reader": "gemma-4-e4b+fuzzy+xlit", "spans_sent": 34, "spans_read": 33, "ms_per_span": 41.8, "warmup_s": 8.9}}
- hard (all 5,502): {"fallback": {"reader": "gemma-4-e4b+fuzzy+xlit", "spans_sent": 357, "spans_read": 340, "ms_per_span": 30.1, "warmup_s": 8.6}}
- eval: {"fallback": {"reader": "gemma-4-e4b+fuzzy+xlit", "spans_sent": 11, "spans_read": 11, "ms_per_span": 52.8, "warmup_s": 9.2}}

## Spans the fallback fixes and breaks (text verdict, head_r1 spans@e2e against fb_off spans@e2e)

- pool (test + hard): fixed 59, broken 14
- all (test + hard): fixed 71, broken 17

## Tagger on 1/8 of the data (tg_depth8) against C3 (tg_C3), internal reply score

- tg_depth8: 89.4 [88.4, 90.4]
- tg_C3: 90.1 [89.2, 91.1]
- head_r1: 90.7 [89.9, 91.6]

## Test misses by stage (head_r1 spans@e2e, facts and names)

- 47 misses in 44 replies: {('fact', 'normaliser'): 21, ('fact', 'tagger'): 7, ('name', 'normaliser'): 2, ('name', 'tagger'): 17}

# Part 4: coverage of the locked scores against the released clip list

Released clips (answers part4/clip_metadata.csv): 3620 (hi 1813, ta 1807), 14 contributing teams.
The answers contain no listener ratings and no heard words, so agreement with listeners, word identification and pairwise ranking cannot be computed by the team; the organisers score them.

| file in outputs.zip | criterion | clips scored | missing | not in the clip list | blank scores |
|---|---|---|---|---|---|
| part4/system/part4_scores.csv | naturalness | 3620 | 0 | 0 | 0 |
| part4/system/part4_scores.csv | pronunciation | 3620 | 0 | 0 | 0 |
| part4/system/part4_scores.csv | speaker_similarity | 3620 | 0 | 0 | 0 |
| part4/baseline/part4_baseline_scores.csv | naturalness | 3620 | 0 | 0 | 0 |
| part4/baseline/part4_baseline_scores.csv | pronunciation | 3620 | 0 | 0 | 0 |
| part4/baseline/part4_baseline_scores.csv | speaker_similarity | 3620 | 0 | 0 | 0 |

## Checks of the PS 4.7 rules that the released metadata allows

- constant score: a criterion with one score for every clip of a contributed set and language gets correlation 0;
- tie: a pair of clips with the same `text_id` and language and different `system_id` (same set) that gets equal scores is wrong in pairwise ranking (naturalness and speaker similarity);
- word: on minimal-pair clips (`target_word` set in the inputs), `predicted_word` must be the target, the contrast or `unclear`.

| scores | set x criterion x language groups | constant | candidate pairs (both criteria) | predicted ties | minimal-pair clips | predicted_word valid |
|---|---|---|---|---|---|---|
| system | 84 | 0 | 8244 | 0 | 1987 | 1987 |
| baseline | 84 | 0 | 8244 | 1 | 1987 | 1987 |

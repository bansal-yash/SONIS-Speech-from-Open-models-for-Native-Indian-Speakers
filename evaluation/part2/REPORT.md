# Part 2: PS automatic measures (ratios to the real recordings)

Items: 75. Bootstrap: PS Appendix A, seed 20261203, 1000 replicates, positions 24 / 974; each language resampled under its own key with the same draws for every system and the real recordings. Tools: microsoft/wavlm-base-plus-sv (cosine, enrollment vs clip), openai/whisper-large-v3 (language forced; CER after NFC, lowercase, punctuation removed, whitespace collapsed). Ratios kept in [0, 1]; a reference value <= 0 is replaced by the system's own value.

## Points

| system | measure | points [95 % CI] | mean ratio | languages | items | missing outputs | baseline points [95 % CI] | system - baseline [95 % CI] |
|---|---|---|---|---|---|---|---|---|
| final | speaker_similarity | 2.000 [1.993, 2.000] | 1.000 | 3 | 75 | 0 | 2.000 [2.000, 2.000] | -0.0003 [-0.0072, 0.0000] |
| final | intelligibility | 1.495 [1.459, 1.500] | 0.996 | 3 | 75 | 0 | 1.468 [1.426, 1.493] | 0.0270 [-0.0127, 0.0637] |
| zero_shot | speaker_similarity | 2.000 [2.000, 2.000] | 1.000 | 3 | 75 | 0 |  |  |
| zero_shot | intelligibility | 1.468 [1.426, 1.493] | 0.978 | 3 | 75 | 0 |  |  |

## Per language

| system | measure | language | n | system value [95 % CI] | real recordings [95 % CI] | ratio [95 % CI] | baseline ratio [95 % CI] | ratio diff [95 % CI] |
|---|---|---|---|---|---|---|---|---|
| final | speaker_similarity (mean cosine) | hi | 25 | 0.967 [0.962, 0.971] | 0.954 [0.945, 0.961] | 1.000 [1.000, 1.000] | 1.000 [1.000, 1.000] | 0.0000 [0.0000, 0.0000] |
| final | speaker_similarity (mean cosine) | ta | 25 | 0.961 [0.955, 0.967] | 0.961 [0.953, 0.968] | 0.999 [0.989, 1.000] | 1.000 [1.000, 1.000] | -0.0005 [-0.0108, 0.0000] |
| final | speaker_similarity (mean cosine) | en | 25 | 0.962 [0.951, 0.971] | 0.950 [0.936, 0.962] | 1.000 [1.000, 1.000] | 1.000 [1.000, 1.000] | 0.0000 [0.0000, 0.0000] |
| final | intelligibility (mean CER) | hi | 25 | 0.099 [0.057, 0.150] | 0.136 [0.100, 0.171] | 1.000 [1.000, 1.000] | 0.973 [0.905, 1.000] | 0.0266 [0.0000, 0.0913] |
| final | intelligibility (mean CER) | ta | 25 | 0.146 [0.068, 0.247] | 0.162 [0.115, 0.220] | 1.000 [0.932, 1.000] | 1.000 [0.982, 1.000] | 0.0000 [-0.0680, 0.0076] |
| final | intelligibility (mean CER) | en | 25 | 0.039 [0.012, 0.074] | 0.029 [0.014, 0.049] | 0.989 [0.957, 1.000] | 0.962 [0.914, 0.999] | 0.0275 [-0.0153, 0.0738] |
| zero_shot | speaker_similarity (mean cosine) | hi | 25 | 0.973 [0.964, 0.979] | 0.954 [0.945, 0.961] | 1.000 [1.000, 1.000] |  |  |
| zero_shot | speaker_similarity (mean cosine) | ta | 25 | 0.977 [0.972, 0.981] | 0.961 [0.953, 0.968] | 1.000 [1.000, 1.000] |  |  |
| zero_shot | speaker_similarity (mean cosine) | en | 25 | 0.974 [0.968, 0.979] | 0.950 [0.936, 0.962] | 1.000 [1.000, 1.000] |  |  |
| zero_shot | intelligibility (mean CER) | hi | 25 | 0.159 [0.097, 0.229] | 0.136 [0.100, 0.171] | 0.973 [0.905, 1.000] |  |  |
| zero_shot | intelligibility (mean CER) | ta | 25 | 0.104 [0.056, 0.171] | 0.162 [0.115, 0.220] | 1.000 [0.982, 1.000] |  |  |
| zero_shot | intelligibility (mean CER) | en | 25 | 0.066 [0.022, 0.122] | 0.029 [0.014, 0.049] | 0.962 [0.914, 0.999] |  |  |

# Part 3: facts on the locked outputs, against the released accepted readings

Replies: 50 (25 hi-en, 25 ta-en); facts: 142 (amounts, dates, times, IDs and other facts with accepted readings, from the shared Part 3 answers); names listed: 23 (not scored here: a name is judged by ear against its reference recording). Systems: ours = our frontend's text, spoken by Part 2's final system; baseline = the Appendix C prompted LLM's completion, spoken by the same voice. Scores are the share of a reply's facts said correctly, averaged over replies, in percent. 95 % CIs: PS Appendix A over replies, key `facts_and_names`, seed 20261203, 1,000 replicates, positions 24 and 974; ours - baseline paired with identical draws. "x 3" is the measure times the 3 points of PS 4.6.

This is a proxy for the organisers' listening test, not the official measure: the official one uses five native listeners per reply, includes names, and marks unlisted readings by hand.

## Text channel: the words each system sent to the voice

**deterministic match, else the adjudicator (primary)**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 93.0 [86.8, 97.6] | 76.6 [67.3, 84.4] | 16.4 [9.3, 24.2] | 2.79 | 2.30 |
| hi-en | 25 | 73 | 91.5 [80.3, 98.0] | 84.9 [73.7, 94.0] | 6.6 [-0.9, 14.6] | 2.75 | 2.55 |
| ta-en | 25 | 69 | 94.5 [87.3, 100.0] | 68.3 [54.9, 80.8] | 26.2 [14.1, 38.9] | 2.84 | 2.05 |

**deterministic match, else the adjudicator, counted wrong whenever its own fields list an other-language word or a missing or changed part (strict)**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 93.0 [86.8, 97.6] | 70.9 [61.3, 79.4] | 22.1 [14.3, 30.6] | 2.79 | 2.13 |
| hi-en | 25 | 73 | 91.5 [80.3, 98.0] | 79.6 [68.0, 89.3] | 11.9 [3.8, 20.9] | 2.75 | 2.39 |
| ta-en | 25 | 69 | 94.5 [87.3, 100.0] | 62.2 [48.4, 76.3] | 32.3 [18.6, 46.4] | 2.84 | 1.87 |

**deterministic match only (lower bound: every cross-script or unlisted reading counts as wrong)**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 68.3 [57.6, 78.4] | 38.5 [28.5, 48.9] | 29.8 [19.4, 40.9] | 2.05 | 1.15 |
| hi-en | 25 | 73 | 61.2 [46.0, 76.9] | 41.5 [26.7, 56.9] | 19.7 [4.7, 35.2] | 1.84 | 1.24 |
| ta-en | 25 | 69 | 75.3 [63.1, 86.4] | 35.5 [21.7, 51.1] | 39.9 [24.7, 55.4] | 2.26 | 1.06 |

**adjudicator only**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 93.0 [86.8, 97.6] | 76.0 [66.5, 84.1] | 17.1 [9.4, 24.9] | 2.79 | 2.28 |
| hi-en | 25 | 73 | 91.5 [80.3, 98.0] | 84.9 [73.7, 94.0] | 6.6 [-0.9, 14.6] | 2.75 | 2.55 |
| ta-en | 25 | 69 | 94.5 [87.3, 100.0] | 67.0 [53.5, 79.9] | 27.5 [14.9, 41.2] | 2.84 | 2.01 |

## Heard channel: Whisper-large-v3 transcript of each system's WAV (language forced to hi or ta)

**deterministic match, else the adjudicator (primary)**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 79.5 [70.0, 88.0] | 70.2 [59.7, 80.6] | 9.3 [-2.0, 19.4] | 2.39 | 2.11 |
| hi-en | 25 | 73 | 79.6 [65.7, 91.5] | 76.1 [61.7, 88.3] | 3.5 [-9.2, 16.3] | 2.39 | 2.28 |
| ta-en | 25 | 69 | 79.4 [65.4, 90.5] | 64.4 [50.2, 78.7] | 15.0 [-2.7, 31.4] | 2.38 | 1.93 |

**deterministic match, else the adjudicator, counted wrong whenever its own fields list an other-language word or a missing or changed part (strict)**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 79.5 [70.0, 88.0] | 68.6 [58.3, 78.9] | 10.9 [-0.7, 21.6] | 2.39 | 2.06 |
| hi-en | 25 | 73 | 79.6 [65.7, 91.5] | 74.1 [59.0, 86.8] | 5.5 [-7.8, 18.5] | 2.39 | 2.22 |
| ta-en | 25 | 69 | 79.4 [65.4, 90.5] | 63.1 [48.3, 77.5] | 16.3 [-1.5, 32.4] | 2.38 | 1.89 |

**deterministic match only (lower bound: every cross-script or unlisted reading counts as wrong)**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 2.1 [0.0, 4.9] | 0.4 [0.0, 1.2] | 1.7 [0.0, 4.3] | 0.06 | 0.01 |
| hi-en | 25 | 73 | 2.8 [0.0, 7.6] | 0.8 [0.0, 2.4] | 2.0 [0.0, 6.0] | 0.08 | 0.02 |
| ta-en | 25 | 69 | 1.3 [0.0, 4.0] | 0.0 [0.0, 0.0] | 1.3 [0.0, 4.0] | 0.04 | 0.00 |

**adjudicator only**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 79.5 [70.0, 88.0] | 70.2 [59.7, 80.6] | 9.3 [-2.0, 19.4] | 2.39 | 2.11 |
| hi-en | 25 | 73 | 79.6 [65.7, 91.5] | 76.1 [61.7, 88.3] | 3.5 [-9.2, 16.3] | 2.39 | 2.28 |
| ta-en | 25 | 69 | 79.4 [65.4, 90.5] | 64.4 [50.2, 78.7] | 15.0 [-2.7, 31.4] | 2.38 | 1.93 |

## How the verdicts were reached

| channel | system | deterministic (ps_text / sound) | adjudicator: listed / unlisted_correct / wrong / missing (on facts with no deterministic match) | adjudicator agrees with a deterministic match |
|---|---|---|---|---|
| text | ours | 89 / 4 | 33 / 7 / 9 / 0 | 93 of 93 |
| text | baseline | 47 / 3 | 40 / 13 / 39 / 0 | 49 of 50 |
| heard | ours | 1 / 2 | 98 / 15 / 26 / 0 | 3 of 3 |
| heard | baseline | 0 / 1 | 78 / 17 / 41 / 5 | 1 of 1 |

## Facts ours gets wrong (text channel; * = wrong only under the strict rule)

| reply | type | fact | adjudicator | said as | other-language words | missing or changed parts | reason |
|---|---|---|---|---|---|---|---|
| 1960/HI065 | id | XFER-09A/0009 | wrong | X F E R, zero nine A, zero zero zero nine | none | dash, slash | The speaker omitted the 'dash' and 'slash' characters, but the policy requires every character of an ID to be read. |
| 1960/HI091 | id | EXP-6022/09 | wrong | E X P, six zero two two, zero nine | none | dash, slash | The speaker omitted the 'dash' and 'slash' characters, but the policy requires every character of an ID to be read. |
| 1960/TA078 | time | 00:00:09.900 | wrong | zero zero colon zero zero colon nine point nine | none | colon, colon, zero zero | The speaker read the punctuation 'colon' and omitted the trailing zeros, which is forbidden by the Dates and times policy. |
| 1960/TA078 | id | PA/0099/INR | wrong | P A, zero zero nine nine, I N R | none | slash | The speaker omitted the 'slash' characters, and the policy for IDs requires every character to be read. |
| 1960/TA106 | id | QP7A/026491 | wrong | Q P seven A, zero two six four nine one | none | slash | The speaker omitted the 'slash' character, and the policy requires every character of an ID to be read. |
| 2152/h_49 | amount | ₹8⅓ lakh | wrong | आठ रुपये एक तिहाई लाख | none | the word 'and' (और) is missing | The speaker said 'eight rupees one third lakh' instead of 'eight and one third lakh rupees', changing the meaning of the amount. |
| 5624/hien-049 | amount | 4'10" | wrong | चार और दस | none | और (added), फुट (missing) | The speaker said 'four and ten' instead of 'four foot ten', omitting the unit and adding an incorrect conjunction. |
| 5624/taen-018 | amount | 5'2" | wrong | five two | none | feet | The speaker omitted the unit 'feet' (or 'foot'), which is a required part of the amount. |
| 9309/R012 | date | 12/12 | wrong | बारह | none | December | The speaker said the day ('baarah') but omitted the month ('December') for the first date. |

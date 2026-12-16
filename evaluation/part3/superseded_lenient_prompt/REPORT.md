# Part 3: facts on the locked outputs, against the released accepted readings

Replies: 50 (25 hi-en, 25 ta-en); facts: 142 (amounts, dates, times, IDs and other facts with accepted readings, from the shared Part 3 answers); names listed: 20 (not scored here: a name is judged by ear against its reference recording). Systems: ours = our frontend's text, spoken by Part 2's final system; baseline = the Appendix C prompted LLM's completion, spoken by the same voice. Scores are the share of a reply's facts said correctly, averaged over replies, in percent. 95 % CIs: PS Appendix A over replies, key `facts_and_names`, seed 20261203, 1,000 replicates, positions 24 and 974; ours - baseline paired with identical draws. "x 3" is the measure times the 3 points of PS 4.6.

This is a proxy for the organisers' listening test, not the official measure: the official one uses five native listeners per reply, includes names, and marks unlisted readings by hand.

## Text channel: the words each system sent to the voice

**deterministic match, else the adjudicator (primary)**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 94.0 [88.4, 97.9] | 84.6 [77.7, 90.8] | 9.3 [4.7, 14.4] | 2.82 | 2.54 |
| hi-en | 25 | 73 | 93.9 [82.9, 100.0] | 87.6 [76.0, 96.0] | 6.3 [-0.5, 14.0] | 2.82 | 2.63 |
| ta-en | 25 | 69 | 94.1 [88.4, 98.4] | 81.7 [72.9, 90.0] | 12.4 [5.6, 19.4] | 2.82 | 2.45 |

**deterministic match only (lower bound: every cross-script or unlisted reading counts as wrong)**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 68.3 [57.6, 78.4] | 38.5 [28.5, 48.9] | 29.8 [19.4, 40.9] | 2.05 | 1.15 |
| hi-en | 25 | 73 | 61.2 [46.0, 76.9] | 41.5 [26.7, 56.9] | 19.7 [4.7, 35.2] | 1.84 | 1.24 |
| ta-en | 25 | 69 | 75.3 [63.1, 86.4] | 35.5 [21.7, 51.1] | 39.9 [24.7, 55.4] | 2.26 | 1.06 |

**adjudicator only**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 93.5 [87.6, 97.4] | 84.6 [77.7, 90.8] | 8.8 [3.9, 14.3] | 2.80 | 2.54 |
| hi-en | 25 | 73 | 93.9 [82.9, 100.0] | 87.6 [76.0, 96.0] | 6.3 [-0.5, 14.0] | 2.82 | 2.63 |
| ta-en | 25 | 69 | 93.1 [87.3, 97.9] | 81.7 [72.9, 90.0] | 11.4 [4.1, 18.6] | 2.79 | 2.45 |

## Heard channel: Whisper-large-v3 transcript of each system's WAV (language forced to hi or ta)

**deterministic match, else the adjudicator (primary)**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 81.9 [72.4, 89.6] | 74.2 [64.4, 83.4] | 7.7 [-2.2, 17.4] | 2.46 | 2.23 |
| hi-en | 25 | 73 | 79.9 [65.7, 92.4] | 77.4 [62.4, 90.2] | 2.5 [-10.3, 15.3] | 2.40 | 2.32 |
| ta-en | 25 | 69 | 83.9 [72.7, 92.8] | 71.1 [57.7, 83.0] | 12.8 [-2.1, 27.8] | 2.52 | 2.13 |

**deterministic match only (lower bound: every cross-script or unlisted reading counts as wrong)**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 2.1 [0.0, 4.9] | 0.4 [0.0, 1.2] | 1.7 [0.0, 4.3] | 0.06 | 0.01 |
| hi-en | 25 | 73 | 2.8 [0.0, 7.6] | 0.8 [0.0, 2.4] | 2.0 [0.0, 6.0] | 0.08 | 0.02 |
| ta-en | 25 | 69 | 1.3 [0.0, 4.0] | 0.0 [0.0, 0.0] | 1.3 [0.0, 4.0] | 0.04 | 0.00 |

**adjudicator only**

| replies | n | facts | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] | ours x 3 | baseline x 3 |
|---|---|---|---|---|---|---|---|
| all | 50 | 142 | 81.9 [72.4, 89.6] | 74.2 [64.4, 83.4] | 7.7 [-2.2, 17.4] | 2.46 | 2.23 |
| hi-en | 25 | 73 | 79.9 [65.7, 92.4] | 77.4 [62.4, 90.2] | 2.5 [-10.3, 15.3] | 2.40 | 2.32 |
| ta-en | 25 | 69 | 83.9 [72.7, 92.8] | 71.1 [57.7, 83.0] | 12.8 [-2.1, 27.8] | 2.52 | 2.13 |

## How the verdicts were reached

| channel | system | deterministic (ps_text / sound) | adjudicator: listed / unlisted_correct / wrong / missing (on facts with no deterministic match) | adjudicator agrees with a deterministic match |
|---|---|---|---|---|
| text | ours | 89 / 4 | 30 / 11 / 8 / 0 | 92 of 93 |
| text | baseline | 47 / 3 | 41 / 25 / 26 / 0 | 50 of 50 |
| heard | ours | 1 / 2 | 96 / 17 / 26 / 0 | 3 of 3 |
| heard | baseline | 0 / 1 | 83 / 18 / 35 / 5 | 1 of 1 |

## Facts ours gets wrong (text channel)

| reply | type | fact | adjudicator | said as | reason |
|---|---|---|---|---|---|
| 1960/HI065 | id | XFER-09A/0009 | wrong | X F E R, zero nine A, zero zero zero nine | The speaker omitted the 'dash' and 'slash' characters. According to the IDs policy in Appendix B, 'Every character must be read, in order'. |
| 1960/TA078 | time | 00:00:09.900 | wrong | zero zero colon zero zero colon nine point nine | The speaker read the punctuation ('colon'), which is explicitly forbidden under the Dates and times policy in Appendix B. |
| 2152/h_49 | amount | ₹8⅓ lakh | wrong | आठ रुपये एक तिहाई लाख | The voice agent says 'aath rupaye ek tihai lakh' (eight rupees one third lakh), which changes the value and order compared to the accepted readings (eight and one third lakh rupees). It places the 'ru |
| 2152/t_35 | amount | 1¾ மணி நேரம் | wrong | ஒன்று நான்கில் மூன்று மணி நேரம் | The rewrite says 'ஒன்று நான்கில் மூன்று' (one three-fourths), which is a literal translation of the fraction but not a natural way a fluent bilingual speaker says '1¾' in a customer-service context. A |
| 5624/hien-049 | amount | 4'10" | wrong | चार और दस | The voice agent says 'char aur das' (four and ten), which is a literal reading of the symbols/numbers without the units 'foot' or 'inch'. This changes the meaning and does not match any accepted読み or' |
| 5624/taen-018 | amount | 5'2" | wrong | five two | The speaker says 'five two', omitting the units (feet/inches). According to the accepted readings and the nature of the fact (height), the units are necessary to convey the value correctly. |
| 5709/ta-en-029 | date | 2026-27 | wrong | two zero two six, two seven | The speaker read the digits of the year individually ('two zero two six') rather than as a cardinal number or a natural group (e.g., 'twenty twenty-six'), which does not match the listed readings nor' |
| 6522/ta-en_04 | date | 25-ஆம் தேதி | wrong | இருபத்தைந்தாம் தேதிக்குள்ள | The speaker says 'இருபத்தைந்தாம் தேதிக்குள்ள' (by the 25th date), which adds the suffix '-க்குள்ள' (within/by). According to the rules, a written answer is correct when it has the same words in the *同 |

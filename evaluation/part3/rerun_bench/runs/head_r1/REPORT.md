# Holy bench: released/all, 50 replies

FAKE=False. TTS clips 0, failed 0, voice bridge off. ASR views: none; `@oracle` and `oracle` use None.
Levels and verdicts: see `eval/runner/README.md`. All numbers are %.

## 1. Summary

`facts` = an accepted reading is said, word for word after spelling folds (the strict, Appendix B verdict). THIS IS THE SCORE.

`reply score` = a SEPARATE number, not a pooled one. For each reply, the share of its facts and names that are right (`others` do not count; a reply with neither is left out); then the average over replies, so a reply with one fact weighs as much as one with eight, and a missed name costs as much as a missed fact. The CI is a bootstrap over replies. Use `facts` for 'how many facts are right', `reply score` for 'how much of a typical reply is right'.

`numbers (control)` = the fact's numbers can be parsed back out of the text, in order, whatever the wording or language (`fact_said`). It is an UPPER BOUND, not an accuracy: it does not check units, currency, symbols (`10₹` read as `ten` passes, `*121*2#` with a star missing passes), whether a range was read as clock times, or ID punctuation; it skips EMAIL, foreign currencies and year-only dates (blank = not judged); on wrong-fact controls it accepts about 0.5 %. (For audio rows an email is also judged by this same lenient name-match on the transcript, 3.9 % false accepts, because the ASR writes it in native script: treat the EMAIL audio numbers as an upper bound.) Read the gap strict vs control as 'wrong wording or something the control cannot see', never as 'right'.

| system | facts | numbers (control) | names | reply score (95% CI) | others | ms/reply | errors |
|---|---|---|---|---|---|---|---|
| tagger | 81.3 | — | 95.7 | — | — | — | 0 |
| spans@e2e | 62.7 | — | 73.9 | 65.8 (55.2–76.6) | — | 16.5 | 0 |
| spans_noplan@e2e | 62.7 | — | 73.9 | 65.8 (55.2–75.6) | — | 15.8 | 0 |
| rules@e2e | 63.4 | — | 73.9 | 66.4 (56.2–76.7) | — | 8.6 | 0 |
| baseline@e2e | 33.1 | — | 60.9 | 39.5 (30.0–49.1) | — | 184.9 | 0 |
| baseline_clean@e2e | 33.1 | — | 60.9 | 39.5 (30.4–48.5) | — | 0.2 | 0 |
| raw | 0.7 | — | 52.2 | 7.6 (3.9–11.7) | — | — | 0 |

## 2. Every class

|  | class | n | tagger | spans@e2e | spans_noplan@e2e | rules@e2e | baseline@e2e | baseline_clean@e2e | raw |
|---|---|---|---|---|---|---|---|---|---|
| fact | MONEY | 36 | 100.0 | 47.2 | 47.2 | 52.8 | 22.2 | 22.2 | 2.8 |
| fact | DATETIME | 49 | 89.6 | 59.2 | 59.2 | 59.2 | 24.5 | 24.5 | 0.0 |
| fact | ID | 39 | 87.2 | 84.6 | 84.6 | 79.5 | 46.2 | 46.2 | 0.0 |
| name | NAME | 23 | 95.7 | 73.9 | 73.9 | 73.9 | 60.9 | 60.9 | 52.2 |

## 3. hi-en

| system | facts | names | reply score |
|---|---|---|---|
| tagger | 84.5 | 90.9 | — |
| spans@e2e | 52.1 | 72.7 | 55.3 |
| spans_noplan@e2e | 52.1 | 72.7 | 55.3 |
| rules@e2e | 54.8 | 72.7 | 59.1 |
| baseline@e2e | 38.4 | 63.6 | 41.1 |
| baseline_clean@e2e | 38.4 | 63.6 | 41.1 |
| raw | 0.0 | 0.0 | 0.0 |

## 3. ta-en

| system | facts | names | reply score |
|---|---|---|---|
| tagger | 77.9 | 100.0 | — |
| spans@e2e | 73.9 | 75.0 | 76.3 |
| spans_noplan@e2e | 73.9 | 75.0 | 76.3 |
| rules@e2e | 72.5 | 75.0 | 73.7 |
| baseline@e2e | 27.5 | 58.3 | 37.9 |
| baseline_clean@e2e | 27.5 | 58.3 | 37.9 |
| raw | 1.4 | 100.0 | 15.3 |

## 4. By slice

facts:

| system | released |
|---|---|
| tagger | 81.3 |
| spans@e2e | 62.7 |
| spans_noplan@e2e | 62.7 |
| rules@e2e | 63.4 |
| baseline@e2e | 33.1 |
| baseline_clean@e2e | 33.1 |
| raw | 0.7 |

reply score:

| system | released |
|---|---|
| tagger | — |
| spans@e2e | 65.8 |
| spans_noplan@e2e | 65.8 |
| rules@e2e | 66.4 |
| baseline@e2e | 39.5 |
| baseline_clean@e2e | 39.5 |
| raw | 7.6 |

## 5. Tagger, per token

917 tokens: type 88.3, language 38.6.

| gold type | type accuracy |
|---|---|
| DATETIME | 85.3 |
| ID | 78.4 |
| MONEY | 100.0 |
| NAME | 93.5 |
| NUMBER | 0.0 |
| PLAIN | 92.1 |

## 6. Where facts are lost (share of all facts)

tagger: the span got no run of its class. normaliser: tagged right, no accepted reading. frontend: an LLM got it wrong.
tts_asr: right in text, no ASR view heard it (only for systems sent to audio).

| system | facts | tagger | normaliser | frontend | tts_asr | survive |
|---|---|---|---|---|---|---|
| spans@e2e | 142 | 8.5 | 28.9 | 0.0 | 0.0 | 62.7 |
| spans_noplan@e2e | 142 | 8.5 | 28.9 | 0.0 | 0.0 | 62.7 |
| rules@e2e | 142 | 6.3 | 30.3 | 0.0 | 0.0 | 63.4 |
| baseline@e2e | 142 | 0.0 | 0.0 | 66.9 | 0.0 | 33.1 |
| baseline_clean@e2e | 142 | 0.0 | 0.0 | 66.9 | 0.0 | 33.1 |
| oracle | 142 | 0.0 | 0.0 | 99.3 | 0.0 | 0.7 |

## 8. Paired differences (reply score, Appendix A 95% CI)

| comparison | difference |
|---|---|
| spans@e2e − baseline@e2e | +26.3 (+15.1 to +37.7) |

## 9. First 25 spans@e2e fact failures (full trace in joined.jsonl)

| id | class | surface | tagger types | lost at |
|---|---|---|---|---|
| 6522/hi-en_10 | MONEY | ₹10,000 | MONEY | normaliser |
| 6522/hi-en_10 | NUMBER | 1 air mile | CARDINAL | tagger |
| 4860/hi_en_019 | MONEY | ₹3,00,000 | MONEY | normaliser |
| 4860/hi_en_019 | DATETIME | 15/08/2027 | DATETIME | normaliser |
| 1960/HI065 | MONEY | ₹9,09,090.09 | MONEY | normaliser |
| 1960/HI065 | ID | XFER-09A/0009 | ID | normaliser |
| 6522/hi-en_39 | DATETIME | FY 2025-26 | SHORT|RANGE | tagger |
| 6522/hi-en_39 | MONEY | ₹2,04,899 | MONEY | normaliser |
| 6522/hi-en_39 | DATETIME | 20th Apr | DATETIME | normaliser |
| 6522/hi-en_39 | NUMBER | 5% | MEASURE | tagger |
| 5709/hi-en-003 | MONEY | ₹499 | MONEY | normaliser |
| 2152/h_49 | MONEY | ₹8⅓ lakh | MONEY | normaliser |
| 2259/hien_045 | DATETIME | 30 November | DATETIME | normaliser |
| 5709/hi-en-024 | MONEY | ₹1,23,456.78 | MONEY | normaliser |
| 5709/hi-en-024 | MONEY | ₹6,173 | MONEY | normaliser |
| 5709/hi-en-024 | DATETIME | 18/12/2026 | DATETIME | normaliser |
| 5709/hi-en-024 | MONEY | ₹750 | MONEY | normaliser |
| 8914/HE_019 | ID | LAB-A804 | ID | normaliser |
| 5709/hi-en-015 | NUMBER | 2 hafte | MEASURE | tagger |
| 5709/hi-en-015 | MONEY | ₹6,800 | MONEY | normaliser |
| 5709/hi-en-015 | MONEY | ₹1,500 | MONEY | normaliser |
| 5709/hi-en-015 | DATETIME | 20/12/2026 | DATETIME | normaliser |
| 1960/HI091 | MONEY | ₹6.022 crore | MONEY | normaliser |
| 1960/HI091 | MONEY | ₹6 crore 22 lakh | MONEY | normaliser |
| 1960/HI091 | ID | EXP-6022/09 | ID | normaliser |

## 11. PS automatic measures

CER = whisper-large-v3 transcript (language forced to the reply's, stage `asr whisper_v3`) against the text sent to the TTS (`CER vs TTS text`) or the item's gold spoken text (`CER vs gold text`), after NFC, lowercase, no punctuation, one space. `speaker similarity` = cosine of the clip and the speaker's enrollment wav, WavLM-base-plus-sv (stage `sv`). Mean over replies, x100, with the Appendix A 95 % CI (seed 20261203). CI keys: `<measure>/<system>/<pair>`, measure = `ps_cer_tts`, `ps_cer_gold` or `sv`; the other CIs in this report use `reply_score/<system>`, `reply_heard/<system>` and, paired, `reply_score/<a>-<b>`.

CER vs TTS text: not run (stage `asr whisper_v3`).

CER vs gold text: not run (stage `asr whisper_v3`).

speaker similarity: not run (stage `sv`).


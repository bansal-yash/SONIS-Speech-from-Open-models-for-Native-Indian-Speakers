# Holy bench: released/all, 50 replies

FAKE=False. TTS clips 0, failed 0, voice bridge off. ASR views: none; `@oracle` and `oracle` use None.
Levels and verdicts: see `eval/runner/README.md`. All numbers are %.

## 1. Summary

`facts` = an accepted reading is said, word for word after spelling folds (the strict, Appendix B verdict). THIS IS THE SCORE.

`reply score` = a SEPARATE number, not a pooled one. For each reply, the share of its facts and names that are right (`others` do not count; a reply with neither is left out); then the average over replies, so a reply with one fact weighs as much as one with eight, and a missed name costs as much as a missed fact. The CI is a bootstrap over replies. Use `facts` for 'how many facts are right', `reply score` for 'how much of a typical reply is right'.

`numbers (control)` = the fact's numbers can be parsed back out of the text, in order, whatever the wording or language (`fact_said`). It is an UPPER BOUND, not an accuracy: it does not check units, currency, symbols (`10₹` read as `ten` passes, `*121*2#` with a star missing passes), whether a range was read as clock times, or ID punctuation; it skips EMAIL, foreign currencies and year-only dates (blank = not judged); on wrong-fact controls it accepts about 0.5 %. (For audio rows an email is also judged by this same lenient name-match on the transcript, 3.9 % false accepts, because the ASR writes it in native script: treat the EMAIL audio numbers as an upper bound.) Read the gap strict vs control as 'wrong wording or something the control cannot see', never as 'right'.

| system | facts | numbers (control) | names | reply score (95% CI) | others | ms/reply | errors |
|---|---|---|---|---|---|---|---|
| tagger | 0.0 | — | 0.0 | — | — | — | 0 |
| spans@e2e | 50.0 | — | 60.9 | 52.2 (41.2–62.6) | — | — | 0 |
| rules@e2e | 46.5 | — | 60.9 | 48.8 (38.0–59.3) | — | — | 0 |
| baseline@e2e | 28.2 | — | 60.9 | 35.7 (26.4–45.6) | — | — | 0 |
| raw | 0.7 | — | 52.2 | 7.6 (3.9–11.7) | — | — | 0 |

## 2. Every class

|  | class | n | tagger | spans@e2e | rules@e2e | baseline@e2e | raw |
|---|---|---|---|---|---|---|---|
| fact | MONEY | 36 | 0.0 | 33.3 | 36.1 | 22.2 | 2.8 |
| fact | DATETIME | 49 | 0.0 | 51.0 | 46.9 | 22.4 | 0.0 |
| fact | ID | 39 | 0.0 | 59.0 | 51.3 | 33.3 | 0.0 |
| name | NAME | 23 | 0.0 | 60.9 | 60.9 | 60.9 | 52.2 |

## 3. hi-en

| system | facts | names | reply score |
|---|---|---|---|
| tagger | 0.0 | 0.0 | — |
| spans@e2e | 47.9 | 63.6 | 48.5 |
| rules@e2e | 42.5 | 63.6 | 44.0 |
| baseline@e2e | 34.2 | 63.6 | 37.7 |
| raw | 0.0 | 0.0 | 0.0 |

## 3. ta-en

| system | facts | names | reply score |
|---|---|---|---|
| tagger | 0.0 | 0.0 | — |
| spans@e2e | 52.2 | 58.3 | 55.9 |
| rules@e2e | 50.7 | 58.3 | 53.6 |
| baseline@e2e | 21.7 | 58.3 | 33.7 |
| raw | 1.4 | 100.0 | 15.3 |

## 4. By slice

facts:

| system | released |
|---|---|
| tagger | 0.0 |
| spans@e2e | 50.0 |
| rules@e2e | 46.5 |
| baseline@e2e | 28.2 |
| raw | 0.7 |

reply score:

| system | released |
|---|---|
| tagger | — |
| spans@e2e | 52.2 |
| rules@e2e | 48.8 |
| baseline@e2e | 35.7 |
| raw | 7.6 |

## 5. Tagger, per token

0 tokens: type 0.0, language 0.0.

| gold type | type accuracy |
|---|---|

## 6. Where facts are lost (share of all facts)

tagger: the span got no run of its class. normaliser: tagged right, no accepted reading. frontend: an LLM got it wrong.
tts_asr: right in text, no ASR view heard it (only for systems sent to audio).

| system | facts | tagger | normaliser | frontend | tts_asr | survive |
|---|---|---|---|---|---|---|
| spans@e2e | 142 | 0.0 | 0.0 | 50.0 | 0.0 | 50.0 |
| rules@e2e | 142 | 0.0 | 0.0 | 53.5 | 0.0 | 46.5 |
| baseline@e2e | 142 | 0.0 | 0.0 | 71.8 | 0.0 | 28.2 |
| oracle | 142 | 0.0 | 0.0 | 99.3 | 0.0 | 0.7 |

## 8. Paired differences (reply score, Appendix A 95% CI)

| comparison | difference |
|---|---|
| spans@e2e − baseline@e2e | +16.5 (+8.1 to +25.4) |

## 9. First 25 spans@e2e fact failures (full trace in joined.jsonl)

| id | class | surface | tagger types | lost at |
|---|---|---|---|---|
| 6522/hi-en_10 | MONEY | ₹10,000 |  | frontend |
| 6522/hi-en_10 | NUMBER | 1 air mile |  | frontend |
| 4860/hi_en_019 | MONEY | ₹3,00,000 |  | frontend |
| 4860/hi_en_019 | DATETIME | 15/08/2027 |  | frontend |
| 1960/HI065 | MONEY | ₹9,09,090.09 |  | frontend |
| 1960/HI065 | ID | XFER-09A/0009 |  | frontend |
| 1960/HI065 | ID | 0000000009 |  | frontend |
| 6522/hi-en_39 | DATETIME | FY 2025-26 |  | frontend |
| 6522/hi-en_39 | MONEY | ₹2,04,899 |  | frontend |
| 6522/hi-en_39 | DATETIME | 20th Apr |  | frontend |
| 6522/hi-en_39 | NUMBER | 5% |  | frontend |
| 5709/hi-en-003 | MONEY | ₹499 |  | frontend |
| 7669/hi-en-027 | ID | customer.care@airtel.in |  | frontend |
| 5624/hien-008 | ID | karthik.nair80@okaxis |  | frontend |
| 2152/h_49 | MONEY | ₹8⅓ lakh |  | frontend |
| 2259/hien_045 | DATETIME | 30 November |  | frontend |
| 5709/hi-en-024 | MONEY | ₹1,23,456.78 |  | frontend |
| 5709/hi-en-024 | MONEY | ₹6,173 |  | frontend |
| 5709/hi-en-024 | DATETIME | 18/12/2026 |  | frontend |
| 5709/hi-en-024 | MONEY | ₹750 |  | frontend |
| 8914/HE_019 | ID | LAB-A804 |  | frontend |
| 5709/hi-en-015 | NUMBER | 2 hafte |  | frontend |
| 5709/hi-en-015 | MONEY | ₹6,800 |  | frontend |
| 5709/hi-en-015 | MONEY | ₹1,500 |  | frontend |
| 5709/hi-en-015 | DATETIME | 20/12/2026 |  | frontend |

## 11. PS automatic measures

CER = whisper-large-v3 transcript (language forced to the reply's, stage `asr whisper_v3`) against the text sent to the TTS (`CER vs TTS text`) or the item's gold spoken text (`CER vs gold text`), after NFC, lowercase, no punctuation, one space. `speaker similarity` = cosine of the clip and the speaker's enrollment wav, WavLM-base-plus-sv (stage `sv`). Mean over replies, x100, with the Appendix A 95 % CI (seed 20261203). CI keys: `<measure>/<system>/<pair>`, measure = `ps_cer_tts`, `ps_cer_gold` or `sv`; the other CIs in this report use `reply_score/<system>`, `reply_heard/<system>` and, paired, `reply_score/<a>-<b>`.

CER vs TTS text: not run (stage `asr whisper_v3`).

CER vs gold text: not run (stage `asr whisper_v3`).

speaker similarity: not run (stage `sv`).


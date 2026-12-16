# evaluation.zip: team 8511, Track 1, end-term

Measurements of the **locked outputs** (`outputs.zip`, SHA-256 `2ed26c02cfb4…`, equal to `outputs_hash.txt`) against
the released answers (seed **20261203**). Nothing was generated again: every WAV and every text scored here is a byte copy
from the locked `outputs.zip`, and each run checked the hashes before it measured anything (`*/hashes/`). Two
exceptions were generated again with the frozen code: the Part 2 ablation arms (`part2/ablations/`) and the Part 3
bench rerun (`part3/rerun_bench/`, whose headline texts equal the locked ones). All runs
used one A100-SXM4-80GB GPU of a PBS cluster. 95 % CIs follow PS Appendix A (SHA-256 draws, 1,000 replicates,
sorted positions 24 and 974); differences against a baseline are paired (identical draws).

| part | what is measured here | status |
|---|---|---|
| Part 1 | nothing: every Part 1 measure is a listening test run by the organizers (`part1/voice_lock/` = the item selection of the locked Part 1 voice outputs) | – |
| Part 2 | the PS automatic measures (speaker similarity, intelligibility) of the final system and the zero-shot baseline; the same measures on six ablation arms | complete |
| Part 3 | facts against the released accepted readings, read by a deterministic matcher and an open-model adjudicator; facts and names by the development bench's strict scorer on a rerun of the frozen frontend, its ablation arms and taggers | proxy; the official measure is the organizers' listening test |
| Part 4 | coverage of the locked scores (the answers hold no listener ratings or heard words, so no Part 4 measure can be computed by the team) | coverage only |

## Part 2 (`part2/`)

Frozen scorer `part2/src/evaluation/part2_score.py` of `code.zip` (hashes of the code and of both checkpoints in
`part2/hashes/`), fresh environment (`part2/environment/pip_freeze.txt`). Tools as the PS fixes them:
`openai/whisper-large-v3` (language forced; CER after NFC, lowercase, punctuation removed, one space) and
`microsoft/wavlm-base-plus-sv` (cosine, enrollment against clip). 75 items (25 each of hi, ta, en); 0 missing outputs.

| system | speaker similarity (2 pts) [95 % CI] | intelligibility (1.5 pts) [95 % CI] |
|---|---|---|
| final (submitted system) | 2.000 [1.993, 2.000] | 1.495 [1.459, 1.500] |
| zero-shot (baseline) | 2.000 [2.000, 2.000] | 1.468 [1.426, 1.493] |
| final - zero-shot | -0.0003 [-0.0072, 0.0000] | +0.0270 [-0.0127, +0.0637] |

Mean WavLM cosine of both systems is at or above the real recordings' in every language, so both ratios are capped at
1. Per-language values, real-recording references and per-item rows: `part2/REPORT.md`, `ps_measures.csv`,
`details_{final,zero_shot,real}.csv` (paths relative to the scoring bundle). `part2/items_ps.csv` is the item list
(released inputs joined with the released answers on `pooled_id`); `part2/tools/build_items.py` builds the bundle
(enrollments, real recordings, locked WAVs) and `part2/hashes/bundle_sha256.txt` lists every bundle file. Re-run, from
`part2/` of `code.zip`:

```
python -m src.evaluation.part2_score measure --items <bundle>/items_ps.csv --out <out>/ps \
    --system final=<bundle>/outputs/part2/final --system zero_shot=<bundle>/outputs/part2/zero_shot
python -m src.evaluation.part2_score aggregate --items <bundle>/items_ps.csv --out <out>/ps --seed 20261203
```

**Output lock records (`part2/lock/`, `part1/voice_lock/`).** The locked Part 2 WAVs come from the first of three
repeats of each system, run with the frozen code (`9c55388`) on 4 Dec 2026. `part2/lock/items.csv` is that run's item
list (75 items, the same keys as `items_ps.csv`; enrollment paths rewritten relative to the released inputs folder).
`part2/lock/<system>/rep{1,2,3}/wav_sha256.txt` hash every WAV of each repeat: all 75 of each repeat, for both systems,
equal the locked `outputs.zip` byte for byte, and `fallbacks.txt` is empty in all six (no item fell back). That run
wrote these records instead of the `check_outputs` manifests that `part2/README.md` describes, which do not exist.
`part1/voice_lock/` has the Appendix A selection of the 30 Part 1 voice sentences (`items.csv`, `report.json`, seed
20261203), unchanged since that run.

### Ablations (`part2/ablations/`)

Each arm is the frozen Part 2 inference (`9c55388`) with one component switched off at run time
(`tools/abl_cli.py`; the code on disk is not edited, seeds are the same per item). The arms ran on the same 75 items on
4 Dec 2026, one repeat each. `voice_gain_baseline` is the submitted system mode that the PS defines: it differs from
final only in its Part 1 training data. `base_seedvc` uses the released Seed-VC DiT weights, put under the trained
checkpoint's config by `tools/make_base_seedvc.py` (strict load). The scorer is the same as above, with final and
zero-shot from the locked `outputs.zip`, and points with paired CIs against zero-shot (`ps/`) and against final
(`ps_vs_final/`). `arms/<arm>_sha256.txt` hashes every scored WAV, and the run checked them before measuring. No arm is
missing an output. In `no_donor`, every item took the frozen fallback path, which is how that arm switches the donor
part off (`arms/no_donor_fallbacks.txt`). The other arms had no fallbacks.

| arm | what changes against final | speaker similarity (2 pts) | intelligibility (1.5 pts) | intelligibility − final | CER hi / ta / en |
|---|---|---|---|---|---|
| final (submitted) | – | 2.000 [1.993, 2.000] | 1.495 [1.459, 1.500] | – | 0.099 / 0.146 / 0.039 |
| zero-shot (PS baseline) | base OmniVoice cloning the original enrollment, no pipeline | 2.000 [2.000, 2.000] | 1.468 [1.426, 1.493] | −0.027 [−0.064, +0.012] | 0.159 / 0.104 / 0.066 |
| voice-gain baseline | Part 1 baseline manifest instead of our pipeline's | 1.999 [1.992, 2.000] | 1.489 [1.436, 1.500] | −0.006 [−0.048, +0.019] | 0.122 / 0.180 / 0.017 |
| zero-shot cascade (`zs_cascade`) | no trained weight: base OmniVoice and released Seed-VC | 2.000 [1.993, 2.000] | 1.480 [1.417, 1.500] | −0.014 [−0.064, +0.019] | 0.115 / 0.194 / 0.023 |
| trained Seed-VC, untrained OmniVoice (`no_lora`) | OmniVoice adapter and language prompt vectors off | 1.999 [1.993, 2.000] | 1.477 [1.407, 1.500] | −0.018 [−0.065, +0.013] | 0.132 / 0.200 / 0.020 |
| trained OmniVoice, released Seed-VC (`base_seedvc`) | Seed-VC fine-tune replaced by the released weights | 2.000 [1.996, 2.000] | 1.497 [1.465, 1.500] | +0.003 [−0.011, +0.021] | 0.114 / 0.143 / 0.034 |
| final without the donor bank (`no_donor`) | no donor-joined prompt: enrollment and its transcript alone | 2.000 [2.000, 2.000] | 1.475 [1.442, 1.497] | −0.020 [−0.047, +0.018] | 0.117 / 0.087 / 0.077 |
| final without chunking (`no_chunk`) | whole text in one generation, no join | 2.000 [1.993, 2.000] | 1.495 [1.459, 1.500] | 0.000 [−0.001, 0.000] | 0.099 / 0.147 / 0.039 |
| real recordings | – | – | – | – | 0.136 / 0.162 / 0.029 |

CER is whisper-large-v3 against the reference text (lower is better). Every system's mean WavLM cosine (0.960–0.977)
is at or above the real recordings' (0.950–0.961), so speaker similarity is capped at 2 points for all of them. Its
difference against final is at most 0.0006 points in every arm. No arm differs from final in intelligibility points
beyond its 95 % CI. The PS ratios cap at 1, so the raw CERs show more than the points do. Without the OmniVoice
adapter (`no_lora`, `zs_cascade`), Tamil CER rises from 0.146 to 0.200 and 0.194. Without the donor bank, Tamil CER
falls to 0.087 and English CER rises to 0.077. On 75 items these per-language shifts are not significant, and the
per-language intervals are in `ps/REPORT.md`. `no_chunk` changes almost nothing on these items. `run.log` is the
scoring run. Re-run from `part2/` of `code.zip`, with each arm's WAVs in a folder:

```
python -m src.evaluation.part2_score measure --items <bundle>/items_ps.csv --out <out>/ps --system final=<bundle>/outputs/part2/final \
    --system zero_shot=<bundle>/outputs/part2/zero_shot --system zs_cascade=<arms>/zs_cascade ...   # one --system per arm
python -m src.evaluation.part2_score aggregate --items <bundle>/items_ps.csv --out <out>/ps --seed 20261203 --baseline zero_shot
```

The emotion-control experiment (`part2/experiments/31_emotion_lora_ea4/`) produced no outputs on these items and is not
measured here.

## Part 3 (`part3/`)

**What this is.** The PS scores facts and names by five listeners per reply. We cannot run that test, so this is a
proxy for the facts half only: 142 facts (amounts, dates, times, IDs) of the 50 released replies (25 hi-en, 25 ta-en),
with the accepted readings of the shared Part 3 answers. The 23 names are not scored (a name is judged by ear against a
recording). Systems: **ours** = our frontend's text spoken by Part 2's final voice; **baseline** = the Appendix C
prompted LLM's completion spoken by the same voice. Two channels: **text** (the words each system sent to the voice,
`text` column of the locked manifest) and **heard** (a Whisper-large-v3 transcript of each locked WAV, language forced
to hi or ta).

**How a fact is judged.** (1) A deterministic matcher (`tools/auto_match.py`) looks for an accepted reading in the text
(PS 4.6 rule: same words, same order; script, spelling, spacing and punctuation ignored, through romanised sound keys).
(2) Facts it cannot match go to an open-model adjudicator, Gemma 4 31B-it (greedy, JSON schema, `tools/judge_facts.py`,
prompt and settings in `run/judge.settings.json`). It is given Appendix B verbatim, the reply, the fact, the accepted
readings and the candidate, and must write the words that say the fact, the closest accepted reading, any words outside
the pair's languages, any missing or changed parts, then a verdict (listed / unlisted_correct / wrong / missing). The
same prompt judges both systems.

Score of a reply = its correct facts ÷ its facts; measure = mean over replies; CI key `facts_and_names`.

| channel | rule | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] |
|---|---|---|---|---|
| text | matcher, else adjudicator (primary) | 93.0 [86.8, 97.6] | 76.6 [67.3, 84.4] | +16.4 [+9.3, +24.2] |
| text | same, wrong whenever the adjudicator lists an other-language word or a changed part (strict) | 93.0 [86.8, 97.6] | 70.9 [61.3, 79.4] | +22.1 [+14.3, +30.6] |
| text | matcher only (lower bound) | 68.3 [57.6, 78.4] | 38.5 [28.5, 48.9] | +29.8 [+19.4, +40.9] |
| heard | matcher, else adjudicator | 79.5 [70.0, 88.0] | 70.2 [59.7, 80.6] | +9.3 [-2.0, +19.4] |

By pair (text, primary): hi-en ours 91.5 [80.3, 98.0] vs baseline 84.9 [73.7, 94.0]; ta-en ours 94.5 [87.3, 100.0] vs
baseline 68.3 [54.9, 80.8]. Ours is wrong on 9 of 142 facts on the text channel: four IDs said without their "slash" or
"dash", a timestamp read with "colon", ₹8⅓ lakh reordered, 4'10" and 5'2" without feet and inches, and "12/12 se 19/12"
said as "बारह से उन्नीस दिसंबर" (month once; the adjudicator counts the first date wrong). Every fact verdict with the
adjudicator's fields is in `verdicts.csv`; per-reply scores in `replies.csv`; all rules, channels and pairs in
`measures.csv` and `REPORT.md`.

**Limits.** The heard channel runs through a recogniser that writes numbers as digits, which a listener would not, so
there the matcher finds almost nothing and the adjudicator decides nearly every fact; its gap is not significant. The
adjudicator agrees with the matcher on 142 of 143 matched facts (text channel), but it is a model: in spot checks it
sometimes accepts a reading that its own fields flag, which the strict rule removes. The first prompt
(`superseded_lenient_prompt/`, same models and data) did not ask for the language and part checks; it accepted Hindi
number words in Tamil-English replies and readings without the currency word, and gave ours 94.0 [88.4, 97.9], baseline
84.6 [77.7, 90.8]. A first attempt before that produced unparseable answers (whitespace loops in constrained decoding)
and was discarded; `disable_any_whitespace` fixed it.

**Files.** `answers_normalised/facts.jsonl` (the 142 facts and their accepted readings, read from each contributor's own
answer format by `tools/normalise_answers.py`; `normalise_report.json` gives the counts and checks: every span is found
in its reply), `names.jsonl`, `locked_part3_manifest.csv` (the locked manifest), `run/transcripts.jsonl`,
`run/judge.jsonl`, `run.log`, `hashes/bundle_sha256.txt`. Re-run: `tools/transcribe_p3.py` (from `part2/` of `code.zip`),
`tools/judge_facts.py` (against a vLLM server of Gemma 4 31B-it, `part3/` of `code.zip` on the path), then

```
RIME=<code.zip>/part3 python tools/score_facts.py answers_normalised/facts.jsonl locked_part3_manifest.csv run/transcripts.jsonl \
    run/judge.jsonl answers_normalised/names.jsonl <out> --seed 20261203
```

(needs `rapidfuzz`, `numpy`, `regex`, `indic_transliteration`); run from `part3/` of this zip, it reproduces `measures.csv`,
`replies.csv`, `verdicts.csv` and `REPORT.md` byte for byte.

### Bench rerun with the answers (`part3/rerun_bench/`)

**What this is.** On 6 Dec 2026 the frozen Part 3 frontend (every code and data file identical to `part3/` of
`code.zip`) was run again on the 50 released replies. Each run has its own folder in `runs/`: three repeats of the
submitted system (`head_r1..3`, with the rules-only control and the Appendix C baseline), each text ablation arm of the
development bench, two other short-form readers and five other taggers. The development bench's own scorer (`python -m
eval.runner.bench score`, `part3/` of `code.zip`) then scored every run with the released answers as gold. The gold is
`answers_gold.json`, converted from `answers_normalised/` by `tools/answers_to_gold.py`: 142 facts (36 MONEY, 49
DATETIME, 39 ID, 18 NUMBER) and 23 names. The scorer's verdict is strict: a fact is right only when an accepted
reading appears word for word after spelling folds, with no adjudicator. A name is right when it is written in the
reply's native script and matches the answer's name by sound key. Names count here, unlike in the proxy above, and the
reply score averages the share of each reply's facts and names said right. CIs follow PS Appendix A (key
`facts_and_names`, seed 20261203). Each arm is compared, paired, with `head_r1`.

**Same texts as locked.** `locked_text_check.txt` (`tools/check_locked.py`): in all three repeats our texts equal the
locked manifest in 50 of 50 replies. The baseline completions (Sarvam-M on vLLM, temperature 0, parallel requests)
differ in 6, 8 and 6 of 50. So `head_r1`'s ours row scores exactly the locked texts.

| run | system | facts | names | hi-en | ta-en | reply score [95 % CI] | − baseline [95 % CI] |
|---|---|---|---|---|---|---|---|
| head_r1 | ours | 62.7 | 73.9 | 55.3 | 76.3 | 65.8 [55.3, 75.7] | +26.3 [+15.0, +38.1] |
| head_r1 | rules-only control | 63.4 | 73.9 | 59.1 | 73.7 | 66.4 [56.3, 75.6] | +26.9 [+14.6, +39.7] |
| head_r1 | baseline (Appendix C) | 33.1 | 60.9 | 41.1 | 37.9 | 39.5 [30.3, 48.5] | – |
| heard_asr_submitted | ours, heard | 50.0 | 60.9 | 48.5 | 55.9 | 52.2 [40.4, 62.4] | +16.5 [+8.4, +25.2] |
| heard_asr_submitted | baseline, heard | 28.2 | 60.9 | 37.7 | 33.7 | 35.7 [26.6, 45.0] | – |

Repeats 2 and 3 give the same scores for ours. Per class, ours gets MONEY 47.2, DATETIME 59.2, ID 84.6 and NUMBER 55.6;
the baseline gets 22.2, 24.5, 46.2 and 50.0. Against `head_r1` (ours, paired), eight of the eleven text arms change no
score. `xlit_none` (`RIME_XLIT=none`) gives +2.8 [+0.7, +5.7], all from names (95.7 against 73.9). `fb_off` (no
fallback model) gives +0.7 [+0.0, +2.0], and `names_table` gives +0.5 [+0.0, +1.5]. None of the 50 replies triggers a
short-form decision (`forms` = 0 in every run's `meta_spans@e2e.json`). So both other short-form readers (six fine-tuned
MuRIL scorers, `sense_pair6`; twelve LoRA adapters on MuRIL-base, `sense_l12base`) and the `sense_*` arms leave our texts
unchanged. The other taggers (C3 = MuRIL-base fine-tuned, C8L = MuRIL-large fine-tuned, `depth_8/4/2` = MuRIL-base on 1/8,
1/4, 1/2 of the data) differ by −0.9 [−2.3, +0.0] (`tg_C8L`) to +1.9 [−0.2, +4.6] (`tg_depth8`), and no tagger's
interval excludes zero. Every run, system and class is in `SUMMARY.md` (`tools/summarise_ans.py`) and in each run's
`REPORT.md` and `rows/` (verdict per fact and name in `spans.csv`, per reply in `replies.csv`).

**Heard.** `heard_asr_submitted` scores IndicConformer transcripts of the locked WAVs (Part 2's voice, the released
speaker) as text. `heard_asr_5709` adds the rules-only control spoken in the same voice, which gives 48.8 [37.6, 58.8]. Ours
was re-spoken there too, and its 50 WAVs equal the locked ones byte for byte (`speak.json`, `ours_identical`). `heard` spoke
each system's rerun text through Part 2's final voice with Part 2's development enrollees (not the released speaker). Its
heard rows (`@oracle` in its `REPORT.md`) give ours 51.9, rules-only 50.7 and baseline 37.7. `heard_asr` scores the same
transcripts as text and gives 50.3, 49.4 and 36.0. Every system scores lower heard than as text.

**Limits.** These numbers come from a strict string match on the text sent to the voice or on a transcript, with no
listener, no Whisper and no adjudicator. A correct reading that the answers do not list counts as wrong. The proxy's
matcher-only row above (68.3, facts only) is the closest comparison. Each arm and tagger was run once. The other
taggers' and readers' checkpoints are not in `code.zip`. In the run files the tagger paths are written as
`tagger_arms/...`, the shipped tagger as `weights/...`, and the `heard` run's enrollees as `part2_dev_enrollees/...`.

**Re-run.** Run this from `part3/` of `code.zip` on a copy of a run folder. It uses the CPU, takes a few seconds per run
and rewrites `rows/` and `REPORT.md`:

```
OUT_DIR=<copy of runs/<run>> SET=released SPLIT=all CI_SEED=20261203 PYTHONPATH=. python -m eval.runner.bench score
RIME=<code.zip>/part3 python tools/summarise_ans.py runs SUMMARY.md
```

`sanitize_off` also needs `SANITIZE=0`; no other run needs a switch to be scored. Done this way for all 25 runs,
`rows/` and `REPORT.md` came out byte-identical, except 41 cells of the `cer_core_native` column of
`heard/rows/replies.csv`, which no score here uses. `tools/prep_ans.py` wrote each run's `items.json`: the gold-free
items with the answers' facts and names, and the gold tags derived from them.

### Controlled comparison: rules-only control, IndicConformer heard, internal set (`part3/controlled/`)

The report's controlled table (ours, Appendix C baseline, rules-only control; text and heard; eval and internal). Every
number below is regenerated by the files of this folder into `controlled/REPORT.md` (commands at its end).

**Rules-only control.** Every trained part replaced by a simple alternative (regular expressions for the tagger,
IndicXlit's first spelling for the ranker, rules for short forms), LLM fallback off (fallback on reported beside it).
Its eval texts: `texts/allrules_fallback_{off,on}.jsonl` (the frozen frontend run with those switches on the 50
released replies; 35 of 50 differ from ours).

**Eval, text and heard, same method as the proxy above** (matcher, else the Gemma 4 31B adjudicator of
`tools/judge_facts.py`; facts only). Ours and the baseline on text are the proxy's own verdicts (`verdicts.csv`). The
rules-only control was adjudicated by `tools/judge_more.py` (the proxy's prompt, schema and settings imported unchanged;
only the candidates differ; `adjudicator/judge_run11.jsonl`, run 6 Dec 2026). Heard uses IndicConformer core
transcripts: ours and the baseline from the locked WAVs (`rerun_bench/runs/heard_asr_5709/`), the control from its texts
spoken in the same voice and speaker with the submitted seed and transcribed the same way (`transcripts/`; clips in
`rerun_bench/heard_arms/wav_sha256.txt`, `heard_arms/tools/speak_arms.py`); heard ours and baseline are adjudicated in
`judge_run11.jsonl`, the control in `adjudicator/judge_heard_allrules.jsonl`. A control fact keeps ours' verdict when the
control says it in the same words (whole reply or transcript equal, or the adjudicator wrote the same words for the fact
in both), so the adjudicator's run-to-run noise (2 of 142 facts differ between two runs on identical words) cannot move
a fact both systems said alike.

| eval (50 replies, 142 facts) | ours [95 % CI] | baseline | rules-only (fallback off) | ours - baseline | ours - rules-only |
|---|---|---|---|---|---|
| text | 93.0 [86.8, 97.6] | 76.6 [67.3, 84.4] | 92.7 [87.5, 96.7] | +16.4 [+9.3, +24.2] | +0.4 [-5.2, +4.8] |
| heard (IndicConformer) | 90.3 [83.1, 95.9] | 73.0 [64.0, 81.2] | 86.3 [78.7, 92.6] | +17.3 [+8.7, +25.8] | +4.0 [+0.5, +8.2] |

With the fallback on, rules-only scores 90.7 (+2.4 [-0.1, +5.3]) in text and 87.3 (+3.0 [-0.1, +6.9]) heard. Whisper
heard (the proxy's row) is 79.5 against 70.2: Whisper writes numbers as digits, which the matcher cannot read.

**Internal set** (development data, not released): every test reply (511, hand-reviewed accepted readings) and every
hard reply with a gold fact or name (2,579 of 5,502; gold by Gemma 4 31B with the test set's prompts), 3,090 replies.
Each (set, pair) stratum weighs one quarter; intervals are Appendix A stratified by stratum (seed 20261203). Scorer: the
development bench's strict matcher (`eval.runner.bench score`, `part3/` of `code.zip`), reply score = facts and names;
heard = IndicConformer core transcripts of Part 2's submitted voice with Part 2's development enrollees. Per-reply
scores of every system are in `internal/per_reply_{text,heard}.csv.gz`; `tools/pooled_from_csv.py` recomputes every
internal number of the report's controlled and ablation tables from them.

| internal (3,090) | ours | baseline | rules-only | ours - baseline | ours - rules-only |
|---|---|---|---|---|---|
| text | 90.7 [89.9, 91.6] | 62.0 [60.2, 63.8] | 83.6 [82.2, 84.9] | +28.7 [+26.9, +30.6] | +7.1 [+6.0, +8.3] |
| heard | 87.1 [85.8, 88.4] | 62.5 [60.8, 64.2] | 79.7 [78.2, 81.2] | +24.6 [+22.7, +26.5] | +7.4 [+6.2, +8.6] |

The gold spoken text, read by the same voice and recogniser, is heard at 94.1 [93.2, 95.0], 7.0 [5.7, 8.4] above ours.

### Ablations by ear (`part3/rerun_bench/heard_arms/`)

The report's ablation table has text and heard columns, each on eval and internal (full system - arm, paired by reply;
R reply score, N names, O other spans). Eval text is `rerun_bench/` above. **Eval heard:** each arm's texts that differ from
ours were spoken in the submitted voice and speaker with the submitted seed (105 clips, `wav_sha256.txt`, `speak.json`;
`tools/speak_arms.py`), transcribed by IndicConformer core, and scored as text against the answers by the same strict
scorer as `rerun_bench/` (`runs/<arm>/`, same `items.json` as `runs/heard_asr_5709/`); a reply whose text equals ours keeps
our locked WAV's transcript. `SUMMARY.md` (`tools/eval_summary.py`): ours by ear 52.2 [40.4, 62.4]; full - arm reply score
+0.7 [-0.7, +2.3] without transliteration, +0.2 [-1.7, +1.8] with codes in native digits, 0.0 for the other nine.
**Internal text and heard:** `controlled/internal/` and `controlled/tools/pooled_from_csv.py` (heard arms spoken the same
way for the replies each arm changes, every other reply keeping our clip and speaker).

| arm | measure | text, eval | text, internal | heard, eval | heard, internal |
|---|---|---|---|---|---|
| No transliteration | R | -2.8 | +5.5 [+4.8, +6.2] | +0.7 | +0.8 [+0.3, +1.3] |
| IndicXlit top-1, no ranker | R | 0.0 | 0.0 [-0.0, +0.0] | 0.0 | 0.0 [-0.3, +0.2] |
| Name tables, no name reader | N | -0.5 | +2.2 [+1.4, +3.0] | 0.0 | +0.5 [-0.0, +1.0] |
| No short-form reader | O | 0.0 | +4.2 [+3.6, +4.9] | 0.0 | +3.8 [+3.2, +4.4] |
| Masked-LM short-form reader | O | 0.0 | +3.6 [+3.0, +4.2] | 0.0 | +3.3 [+2.8, +3.9] |
| No planner tag repairs | O | 0.0 | +0.1 [+0.0, +0.3] | 0.0 | +0.1 [+0.0, +0.2] |
| No context attributes | O | 0.0 | +0.2 [-0.0, +0.5] | 0.0 | +0.1 [-0.1, +0.4] |
| No plain short-form rule | O | 0.0 | +0.4 [+0.1, +0.7] | 0.0 | +0.4 [+0.1, +0.8] |
| No LLM fallback | R | -0.7 | +0.8 [+0.5, +1.2] | 0.0 | +1.0 [+0.6, +1.5] |
| No sanitizer | O | 0.0 | +0.1 [-0.1, +0.3] | 0.0 | +0.3 [-0.0, +0.6] |
| Codes in native digits | O | 0.0 | -0.1 [-0.5, +0.2] | +0.2 | +0.8 [-0.2, +1.8] |
| Gold tags, no tagger | R | – | -3.0 [-3.6, -2.4] | – | -2.4 [-3.1, -1.7] |

Eval text and heard use the reply score (R) for every arm (the answers hold facts and names only). Eval text is the
strict match of `rerun_bench/` (ours 65.8), with the sign flipped to full - arm.

### Latency on the same replies (`part3/latency/`)

Ours (the whole frontend) and the Appendix C baseline (Sarvam-M on vLLM, streamed) timed on the same replies, one reply at
a time, warm, on one A100-SXM4-80GB, three repeats in one job: the 50 released replies and the 511 test replies.
`runs/er_lat_<set>_r<k>/latency_{ours,sarvam}.json` hold every reply's timings; `REPORT.md` (`tools/analyse.py latency
runs/*`, run from `part3/` of `code.zip`) pools the repeats (median and p90 by linear interpolation).

| set (repeats pooled) | ours total ms, median / p90 | baseline first token ms, median / p90 | baseline whole completion ms, median / p90 |
|---|---|---|---|
| eval (150) | 19.8 / 106.7 | 61.9 / 65.3 | 2,310.8 / 3,972.3 |
| test (1,533) | 18.5 / 81.4 | 62.1 / 65.5 | 2,590.2 / 4,781.6 |

On eval ours is 116.7 times faster than the baseline's completion at the median and 37.2 times at p90. 11 fallback
spans in 8 replies per repeat; ours gave the same text in every repeat for 50 of 50 replies.

### Other internal-set numbers (`part3/controlled/internal/extras.md`)

`tools/extras.py` on the internal runs: LLM fallback calls (spans sent / read by the grammar: test 34 / 33, hard 357 / 340,
eval 11 / 11; ms per span 41.8, 30.1, 52.8), the spans the fallback fixes and breaks on the internal set (59 / 14), the
tagger trained on 1/8 of the data against MuRIL-base C3 (89.4 [88.4, 90.4] against 90.1 [89.2, 91.1]) and the test set's
47 misses in 44 replies by stage (tagger 24, rules 23). `tools/export_internal.py` wrote the per-reply exports.

### Claude text judgement of the released replies (`part3/claude_text_judgement/`)

Before the answers were released (5 Dec 2026), Claude Opus 5.5, a closed model used only as an evaluator, judged the
same texts (`text` column of the locked manifest, both systems) against the written reply and Appendix B; the report's
released-set Part 3 numbers come from it. No audio, no listeners, one judge, and no accepted readings or name recordings
yet (a name counts as right when its written form gives the same sound). Every amount, date, time, ID and name is one
item (145), plus 22 other numbers; strict calls: a missing or extra digit or letter, a dropped currency word, feet and
inches as bare numbers, or a Tamil-English item in Hindi is wrong. `judgements.csv` has one row per item with a note on
every miss (reply `n` = row order of `locked_part3_manifest.csv`), `language.csv` a per-reply language and script check,
`score.py` the Appendix A CIs (seed 20261203; `RIME=<code.zip>/part3 python score.py` reproduces `scores.txt` byte for
byte).

| measure | ours [95 % CI] | baseline [95 % CI] | ours - baseline [95 % CI] |
|---|---|---|---|
| facts and names (145 items) | 98.3 [95.7, 100.0] | 67.1 [57.5, 76.4] | +31.2 [+21.8, +41.2] |
| language and script check (50 replies) | 96.0 [90.0, 100.0] | 78.0 [66.0, 90.0] | +18.0 [+6.0, +30.0] |

It differs from the answer-based measure above mainly on IDs: it accepts an ID read without "slash" or "dash", which
one contributor's accepted readings require (4 of our 9 answer-based errors).

## Part 4 (`part4/`)

`COVERAGE.md`: the locked system and baseline scores cover all 3,620 released clips on all three criteria, with no
missing or blank scores. It also checks the PS rules the released metadata allows: no criterion is constant on any
contributed set and language (84 groups), the system predicts no tie on the 8,244 same-text pairs from different systems
(the baseline one), and all 1,987 minimal-pair clips get a valid `predicted_word`. Agreement with listeners, word identification and pairwise ranking need the listener ratings
and heard words, which the organizers hold.

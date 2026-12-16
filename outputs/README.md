# Team 8511: `outputs.zip`

The end-term outputs of our frozen systems and of every scored baseline, on the inputs released with seed `20261203`.

- Code: `code.zip` (SHA-256 `e90fa119…8848`) is commit `9c553884f75f59018a53600bf26180bae001f42f`.
- Commands: the root `README.md` of `code.zip` gives one command per part.
- Hardware: Parts 1–3 ran on A100-SXM4-80GB GPUs (PBS cluster); Part 4 ran on CPU.

## Layout

Every output is named after its pooled identifier `team/item`: `<team>/<item>.wav` under the folder of the system that
produced it. All WAVs are mono 16-bit PCM.

```
README.md                       this file
part1/
  sampled_pipeline_pairs.csv    the 200 pairs sampled from our pipeline manifest (selection part1_pipeline_pairs)
  sampled_baseline_pairs.csv    the 200 pairs sampled from the PS baseline manifest (selection part1_baseline_pairs)
  audio/                        the 400 clips of those pairs, clip_<id>.wav (16 kHz)
  voice/final/<team>/           the 30 pooled held-out Bhojpuri sentences read by our system (24 kHz)
  voice/voice_gain_baseline/<team>/   the same 30 sentences read by the voice-gain baseline (24 kHz)
part2/
  final/<team>/<item>.wav       our system on the 75 released items (24 kHz)
  zero_shot/<team>/<item>.wav   the PS baseline on the same 75 items (24 kHz)
part3/
  ours/<pair>/<team>/<reply>.wav       our frontend on the 50 released replies, spoken by Part 2's final system (24 kHz)
  baseline/<pair>/<team>/<reply>.wav   the Appendix C prompted baseline on the same replies, same voice (24 kHz)
  manifest.csv                  one row per WAV: system, pair, pooled id, path, SHA-256, length, seed, spoken text
  selection.json                the seed, the candidate replies and the excluded team behind the 25 + 25 picked
  baseline_completions.jsonl    the baseline LLM's raw completion for every reply
  generate_meta.json            models, prompt SHA-256s, settings, fallbacks (none taken) and commit of the run
  part2_run.json                the Part 2 call that produced the audio (system, seed rule, return code)
part4/
  system/                       our evaluator's scores on the 3,620 released clips
  baseline/                     the baselines' scores on the same clips
```

**Part 1.** Each pairs CSV has columns `rank, pipeline, pair_id, transcript, audio_path, audio_sha256`. The `pipeline`
column (`pipeline` or `baseline`) keeps each pair's pipeline identity. `audio_path` points into `audio/`. The voice
outputs use the pooled speaker `3962/3` from the released `part1/speaker.csv`. `final` is our Part 2 system trained on
our pipeline manifest. `voice_gain_baseline` is the same system trained on the PS baseline manifest instead.

**Part 2.** `<team>/<item>` is the `pooled_id` of the released `part2/items.csv`. Each item is spoken in the voice of its
`pooled_speaker_id` in its `target_language`. `final` is our system. `zero_shot` is the declared PS baseline: base
OmniVoice cloning the original enrollment.

**Part 3.** `<pair>` is `hi-en` or `ta-en`, and `<team>/<reply>` is the `pooled_id` of the released `part3/replies.csv`.
Both systems speak through Part 2's final system in the voice of the pooled speaker `5709/spk2` (`part3/speaker.csv`), so
only the text frontend differs. `manifest.csv` gives the text each system sent to the voice (column `text`; for the
baseline, its completion) and our frontend's time in milliseconds (`text_ms`).

**Part 4.** Scores are keyed by `clip_id` = the `pooled_id` of the released `part4/clips.csv`.
- `system/part4_scores.csv` and `baseline/part4_baseline_scores.csv` are the scored files: columns `clip_id, criterion,
  score, predicted_word`, three rows per clip (`naturalness`, `speaker_similarity`, `pronunciation`).
- `naturalness.csv`, `speaker_similarity.csv` and `pronunciation.csv` hold the same scores, one criterion per file.
- `pronunciation_details.csv` gives the engine and status behind each pronunciation score.
- `system/` also has `pronunciation_explanations.csv` (the words judged mispronounced, with the sound contrast and
  timing) and `speaker_similarity_explanations.csv` (a verdict and pitch, tone and timbre differences per clip).
- The baselines are one public evaluator per criterion: UTMOS22 strong (naturalness), `microsoft/wavlm-base-plus-sv`
  (speaker similarity) and an IndicConformer-600M goodness-of-pronunciation score (pronunciation).
- `run_info.json` in each folder records the commit, the package versions, the model revisions and the command.

## Steps a fresh machine needs beyond `bash setup_all.sh --parts 1,2,3,4 --with-vaani --inference-only`

1. **Part 2, Seed-VC environment:** run `$P2_SEEDVC_PYTHON -m pip install matplotlib==3.11.1`.
   - Seed-VC's BigVGAN imports matplotlib, so it must be installed beforehand.
   - Without it, the conversion step fails to import and the pipeline falls back silently.
2. **Part 3 environments:** install both requirement files with `pip install --no-deps`, leaving out the
   `flash_attn` and `radfact` lines.
   - `flash_attn` needs a source build, and Part 3 never imports it.
   - `radfact` is not on PyPI.
   - The pinned set is a `pip freeze`, which pip's resolver rejects (a `protobuf` conflict).
   - Then run `python -m eval.release.download_models --with-baseline`.
   - Part 3's Part 2 step needs the CUDA 13 runtime on the library path, for `torchcodec`.

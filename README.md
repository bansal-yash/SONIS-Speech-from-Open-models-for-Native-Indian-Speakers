# SONIS: Speech from Open Models for Native Indian Speakers

**Full codebase and experimentation for the Inter-IIT Tech Meet 15.0 Text-to-Speech and Voice Cloning problem statement by Rime AI Labs.**

SONIS is a multilingual speech generation pipeline built using open-source models, designed to enable natural and accurate voice interactions across Indian languages.

The project focuses on four key components:

### 1. Text Verbalization
A rule-based pipeline for converting complex, code-mixed text into speech-friendly representations. It uses trained entity tagging and linguistic rules to accurately verbalize numbers, dates, amounts, codes, and named entities, with a lightweight LLM fallback for unsupported cases.

### 2. Low-Resource Speech Data Generation
A data processing and transcription pipeline for generating large-scale audio-text datasets from untranscribed speech, with a focus on low-resource Indian languages such as Bhojpuri.

### 3. Multilingual Voice Cloning
A multilingual voice cloning system that generates speech in Hindi, Tamil, Indian English, and Bhojpuri using just 30 seconds of reference audio, while preserving the speaker's voice across languages.

### 4. Speech Quality Evaluation
An automatic evaluation framework for assessing speech naturalness, speaker similarity, and pronunciation in Indian languages, with an emphasis on reliable evaluation across different recording conditions.

---

## Repository

This repository contains the complete implementations, training pipelines, experiments, and evaluation code developed during the competition.

**Key areas:**
- Text verbalization and entity tagging
- Speech data processing and transcription
- Multilingual TTS and voice cloning
- Speech quality evaluation and benchmarking

## Acknowledgements

Developed as part of **Inter-IIT Tech Meet 15.0**, in collaboration with **Rime AI Labs**.

# demo_live: silent, presenter-driven demo (Team 8511)

Open `index.html` in Chrome (full screen, F11). No narration; you talk, it steps. Works offline: everything it uses is
in this folder.

Keys: `→` / Enter next step, `←` back, Space play/pause the slide's audio (only where a player is on screen),
Home/End. The URL hash (`#12`) is the current step, so a reload keeps your place.

Order (22 steps):
- Hindi enrollment (first 10.5 s)
- Part 2, from that enrollment: Bhojpuri, Hindi, Tamil
- Part 3, two Hindi+English replies. Each: raw text, tags (level 1 › level 2, language), one step per span
  (rules, parse tree, normalised words), final normalised text with the audio.
- Thank you

```
demo_live/
  index.html        the deck (generated; open this)
  audio/            the 6 clips it plays (samples only, no file metadata)
  fonts/            Barlow, Barlow Condensed, IBM Plex Mono, Noto Sans Devanagari/Tamil (the deck's type)
  src/template.html page layout, styles and behaviour
  src/data.json     every text, tag, rule, parse tree and waveform shown
  src/build.py      python3 src/build.py  ->  rebuilds index.html from the two files above
```

To ship the deck, `index.html`, `audio/` and `fonts/` are all that is needed.

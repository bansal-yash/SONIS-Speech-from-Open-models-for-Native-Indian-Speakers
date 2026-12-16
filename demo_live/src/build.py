#!/usr/bin/env python3
"""Rebuild ../index.html from template.html and data.json (both in this folder). Needs nothing outside demo_live/.

data.json holds every text, tag, rule, parse tree and waveform shown; the audio it points to is in ../audio/.
"""
import json
from pathlib import Path

SRC = Path(__file__).resolve().parent
ROOT = SRC.parent

data = json.loads((SRC / "data.json").read_text(encoding="utf-8"))
for a in [data["enroll"], *data["p2"], *data["p3"]]:
    assert (ROOT / a["audio"]).is_file(), a["audio"]

html = (SRC / "template.html").read_text(encoding="utf-8")
html = html.replace("__DATA__", json.dumps(data, ensure_ascii=False))
(ROOT / "index.html").write_text(html, encoding="utf-8")
print("wrote index.html")

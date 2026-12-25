#!/usr/bin/env python3
"""Generate one narration mp3 per scene with edge-tts, print durations."""
import asyncio
import json
import os
import subprocess
import sys

import edge_tts

ROOT = os.path.dirname(os.path.abspath(__file__))
cfg = json.load(open(os.path.join(ROOT, "scenes.json"), encoding="utf-8"))
only = sys.argv[1:]
total = 0.0


async def one(text, voice, out):
    await edge_tts.Communicate(text, voice).save(out)


for sc in cfg["scenes"]:
    if only and sc["id"] not in only:
        continue
    out = os.path.join(ROOT, "audio", f"{sc['id']}.mp3")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    asyncio.run(one(sc["text"], cfg["voice"], out))
    dur = float(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out],
        capture_output=True, text=True).stdout.strip())
    total += dur
    print(f"{sc['id']}: {dur:5.2f}s  {sc['title']}")
print(f"total narration: {total:.2f}s ({total/60:.2f} min)  + gaps: {len(cfg['scenes'])*0.55:.1f}s")

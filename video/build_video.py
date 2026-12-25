#!/usr/bin/env python3
"""Build the EasyRead demo video: narration (edge-tts) + real app captures.

    python3 build_video.py frames     # 1920x1080 title/caption frames (clip boxes empty)
    python3 build_video.py render     # still scenes (slow zoom) + recorded interaction scenes -> submission/demo.mp4
    python3 build_video.py all

Sources:
  shots/*.png   1728x700 screenshots captured from the live site (capture_shots.py, make_plates.py)
  clips/*.webm  real screen interactions recorded with Playwright (record_clips.py)
  audio/*.mp3   narration, one per scene (tts.py)
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
SHOTS = ROOT / "shots"
CLIPS = ROOT / "clips"
AUDIO = ROOT / "audio"
FRAMES = ROOT / "frames"
OUT = ROOT / "out"
W, H = 1920, 1080
BOX = (96, 196, W - 192, 700)  # x, y, w, h
BG = (16, 22, 18)
STRIP = (28, 36, 30)
PAPER = (244, 239, 227)
MUTED = (156, 160, 150)
ACCENT = (240, 194, 75)
LINE = (76, 88, 76)

FONT_DIR = Path("/usr/local/lib/python3.12/site-packages/matplotlib/mpl-data/fonts/ttf")


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_DIR / name), size)


def fonts() -> dict:
    return {
        "kicker": font("DejaVuSansMono-Bold.ttf", 25),
        "title": font("DejaVuSerif-Bold.ttf", 50),
        "caption": font("DejaVuSans.ttf", 31),
        "small": font("DejaVuSans.ttf", 22),
        "mono": font("DejaVuSansMono-Bold.ttf", 24),
    }


def probe(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True,
    ).stdout.strip()
    return float(out)


# ───────────── frames ─────────────

def fit(img: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    x, y, w, h = box
    ratio = max(w / img.width, h / img.height)
    resized = img.resize((max(1, int(img.width * ratio)), max(1, int(img.height * ratio))), Image.LANCZOS)
    left = (resized.width - w) // 2
    top = (resized.height - h) // 2
    return resized.crop((left, top, left + w, top + h))


def rounded_paste(canvas: Image.Image, img: Image.Image, box: tuple[int, int, int, int], radius: int = 18) -> None:
    x, y, w, h = box
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=radius, fill=255)
    canvas.paste(img, (x, y), mask)


def make_frame(scene: dict, f: dict, index: int, total: int) -> Path:
    canvas = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, W, 172), fill=STRIP)

    draw.text((96, 32), scene["kicker"], font=f["kicker"], fill=ACCENT)
    size = 50
    title_font = f["title"]
    while draw.textlength(scene["title"], font=title_font) > W - 192 and size > 30:
        size -= 2
        title_font = font("DejaVuSerif-Bold.ttf", size)
    draw.text((96, 66), scene["title"], font=title_font, fill=PAPER)

    x, y, w, h = BOX
    if scene.get("image"):
        shot = SHOTS / Path(scene["image"]).name
        if shot.exists():
            img = Image.open(shot).convert("RGB")
            rounded_paste(canvas, fit(img, BOX), BOX, radius=18)
            draw.rounded_rectangle((x, y, x + w - 1, y + h - 1), radius=18, outline=(96, 106, 94), width=2)
        else:
            draw.rounded_rectangle((x, y, x + w - 1, y + h - 1), radius=18, fill=(12, 18, 15), outline=LINE, width=2)
            draw.text((x + 40, y + 40), "(capture pending)", font=f["small"], fill=MUTED)
    else:
        draw.rounded_rectangle((x, y, x + w - 1, y + h - 1), radius=18, fill=(11, 17, 14), outline=(96, 106, 94), width=2)

    draw.rectangle((0, H - 190, W, H), fill=BG)
    draw.line((96, H - 190, W - 96, H - 190), fill=LINE, width=1)
    # caption: shrink to fit one line, wrap to two if still too long
    cap = scene["caption"]
    cap_font = f["caption"]
    if draw.textlength(cap, font=cap_font) > W - 192:
        cap_font = font("DejaVuSans.ttf", 26)
    draw.text((96, H - 148), cap, font=cap_font, fill=PAPER)
    draw.text((96, H - 86), f["footer"], font=f["small"], fill=MUTED)
    draw.text((W - 190, H - 86), f"{index:02d}/{total:02d}", font=f["mono"], fill=MUTED)

    FRAMES.mkdir(exist_ok=True)
    path = FRAMES / f"{scene['id']}.png"
    canvas.save(path)
    return path


def cmd_frames() -> None:
    cfg = json.loads((ROOT / "scenes.json").read_text(encoding="utf-8"))
    f = fonts()
    f["footer"] = cfg.get("footer", "")
    scenes = cfg["scenes"]
    for i, scene in enumerate(scenes, start=1):
        print(make_frame(scene, f, i, len(scenes)))


# ───────────── render ─────────────

def cmd_render() -> None:
    OUT.mkdir(exist_ok=True)
    cfg = json.loads((ROOT / "scenes.json").read_text(encoding="utf-8"))
    parts = []
    for scene in cfg["scenes"]:
        sid = scene["id"]
        frame = FRAMES / f"{sid}.png"
        audio = AUDIO / f"{sid}.mp3"
        if not frame.exists() or not audio.exists():
            raise SystemExit(f"missing frame or audio for {sid}")
        dur = probe(audio) + 0.55
        clip = OUT / f"{sid}.mp4"

        if scene.get("clip"):
            clip_src = CLIPS / Path(scene["clip"]).name
            if not clip_src.exists():
                raise SystemExit(f"missing clip {clip_src}")
            head = scene.get("head", 0.9)
            fc = (
                f"[0:v]scale={W}:{H},fps=30[bg];"
                f"[1:v]scale=1722:-2,fps=30,setpts=PTS-STARTPTS[cv];"
                f"[bg][cv]overlay=99:197:eof_action=repeat,"
                f"tpad=stop_mode=clone:stop_duration=40,trim=duration={dur:.3f},format=yuv420p[v];"
                f"[2:a]apad[a]"
            )
            cmd = [
                "ffmpeg", "-y", "-loglevel", "error",
                "-loop", "1", "-framerate", "30", "-i", str(frame),
                "-ss", f"{head:.2f}", "-i", str(clip_src),
                "-i", str(audio),
                "-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-t", f"{dur:.3f}",
                "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "2",
                str(clip),
            ]
            subprocess.run(cmd, check=True)
        else:
            zoom = scene.get("zoom", "in")
            if zoom == "in":
                zexpr = "min(zoom+0.00030,1.07)"
            else:
                zexpr = "if(lte(zoom,1.0),1.07,max(1.001,zoom-0.00030))"
            vf = (
                f"scale={W * 2}:{H * 2},"
                f"zoompan=z='{zexpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
                f":d=1:s={W}x{H}:fps=30,format=yuv420p"
            )
            cmd = [
                "ffmpeg", "-y", "-loglevel", "error",
                "-loop", "1", "-framerate", "30", "-i", str(frame), "-i", str(audio),
                "-t", f"{dur:.3f}", "-vf", vf, "-af", "apad",
                "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "2",
                str(clip),
            ]
            subprocess.run(cmd, check=True)
        parts.append(clip)
        print(f"{clip.name}: {probe(clip):5.1f}s  {scene['title']}")

    listing = OUT / "concat.txt"
    listing.write_text("\n".join(f"file '{p.name}'" for p in parts))
    final = ROOT.parent / "submission" / "demo.mp4"
    final.parent.mkdir(exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing), "-c", "copy", str(final)],
        check=True, cwd=OUT,
    )
    print(f"final: {final} ({probe(final):.1f}s, {final.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    if mode in ("frames", "all"):
        cmd_frames()
    if mode in ("render", "all"):
        cmd_render()

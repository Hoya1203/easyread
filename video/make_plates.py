#!/usr/bin/env python3
"""Compose the non-screenshot video plate (1728x700): tests summary."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
SHOTS = ROOT / "shots"
FONT_DIR = Path("/usr/local/lib/python3.12/site-packages/matplotlib/mpl-data/fonts/ttf")
W, H = 1728, 700
INK = (18, 24, 20)
PANEL = (28, 34, 30)
PAPER = (244, 239, 227)
MUTED = (158, 160, 148)
ACCENT = (240, 194, 75)
GREEN = (126, 217, 160)
LINE = (74, 84, 74)


def mono(size, bold=False):
    return ImageFont.truetype(str(FONT_DIR / ("DejaVuSansMono-Bold.ttf" if bold else "DejaVuSansMono.ttf")), size)


def panel(d, box, title):
    x0, y0, x1, y1 = box
    d.rounded_rectangle(box, radius=18, fill=PANEL, outline=LINE, width=2)
    d.rounded_rectangle((x0, y0, x0 + 12, y0 + 14), radius=4, fill=ACCENT)
    d.text((x0 + 22, y0 - 2), title, font=mono(19, True), fill=ACCENT)


def make_tests_plate():
    img = Image.new("RGB", (W, H), INK)
    d = ImageDraw.Draw(img)

    d.text((48, 30), "VERIFIED LOCALLY AND AGAINST THE LIVE URL", font=mono(18, True), fill=ACCENT)
    d.text((48, 58), "$ npm test   &&   $ python3 e2e/e2e.py https://easyread-5v2.pages.dev/", font=mono(26, True), fill=PAPER)

    lx0, ly0, lx1, ly1 = 44, 118, 856, 616
    panel(d, (lx0, ly0, lx1, ly1), "1 · unit tests — node --test")
    rows = [
        ("sentences", "EN + KO splitting · abbreviations · decimals", "15"),
        ("features", "8 features · syllables · Flesch–Kincaid", "14"),
        ("glossary", "≈140 terms · longest match · tooltips", "11"),
        ("rewriter", "EN + KO rules · sentence splitting", "18"),
        ("diff", "word-level LCS diff", "7"),
        ("model", "logit = bias + Σ contributions · samples", "16"),
    ]
    y = ly0 + 48
    for name, desc, n in rows:
        d.text((lx0 + 24, y), "✔", font=mono(21, True), fill=GREEN)
        d.text((lx0 + 52, y), name.ljust(10), font=mono(20, True), fill=PAPER)
        d.text((lx0 + 190, y + 2), desc, font=mono(16), fill=MUTED)
        d.text((lx1 - 56, y), n.rjust(3), font=mono(20, True), fill=PAPER)
        y += 50
    d.line((lx0 + 24, ly1 - 92, lx1 - 24, ly1 - 92), fill=LINE, width=2)
    d.text((lx0 + 24, ly1 - 72), "tests 81   ·   pass 81   ·   fail 0", font=mono(25, True), fill=GREEN)

    rx0, ry0, rx1, ry1 = 880, 118, 1684, 616
    panel(d, (rx0, ry0, rx1, ry1), "2 · end-to-end — Playwright, live URL")
    passes = [
        "city notice scores 98.1 Very hard · 5 of 5 hard",
        "tap a dotted term → tooltip: pursuant to → under + why",
        "why-breakdown: 8 features + total + probability",
        "plain version 98.1 → 56.7 · copy + download .txt",
        "Korean notice detected · 5 translations on toggle",
        "Korean rewrite: -ha-si-gi ba-ram-ni-da → -hae ju-se-yo",
        "phone layout: single column · no overflow · tooltip fits",
        "zero console errors · zero third-party requests",
    ]
    y = ry0 + 46
    for p in passes:
        d.text((rx0 + 24, y), "PASS", font=mono(17, True), fill=GREEN)
        d.text((rx0 + 88, y), p, font=mono(16), fill=PAPER)
        y += 42
    d.line((rx0 + 24, ry1 - 92, rx1 - 24, ry1 - 92), fill=LINE, width=2)
    d.text((rx0 + 24, ry1 - 72), "checks 82   ·   pass 82   ·   fail 0", font=mono(25, True), fill=GREEN)

    d.rounded_rectangle((36, 632, 606, 680), radius=12, fill=ACCENT)
    d.text((48, 640), "LIVE  https://easyread-5v2.pages.dev", font=mono(22, True), fill=INK)
    d.rounded_rectangle((622, 632, 1204, 680), radius=12, fill=PAPER)
    d.text((634, 640), "CODE  github.com/Hoya1203/easyread", font=mono(22, True), fill=INK)
    d.rounded_rectangle((1220, 632, 1484, 680), radius=12, fill=PANEL, outline=LINE, width=2)
    d.text((1232, 640), "JS · MIT · no build", font=mono(22, True), fill=PAPER)

    out = SHOTS / "s10-tests.png"
    img.save(out)
    print("wrote", out)


if __name__ == "__main__":
    make_tests_plate()

#!/usr/bin/env python3
"""End-to-end check of EasyRead in a real Chromium browser.

    python3 e2e/e2e.py                              # against the local public/ folder
    python3 e2e/e2e.py https://easyread.pages.dev/  # against the live deployment

Drives every flow a visitor or judge would try: the four samples, the difficulty
summary, glossary tooltips, the "Why this score?" breakdown, the plain-version
panel, copy / download, translations for the Korean samples, pasting custom text,
language override, clear + reload persistence, the model card page, a phone-sized
layout and a same-origin-only network audit (nothing leaves the browser).
Screenshots for the README land in docs/screenshots/.
"""
from __future__ import annotations

import functools
import os
import pathlib
import sys
import tempfile
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "screenshots"
CHROME = os.environ.get("CHROME_PATH", "/workspace/.cache/chrome/chrome-linux64/chrome")
os.environ.setdefault(
    "LD_LIBRARY_PATH",
    ":".join(["/workspace/.cache/aptsys/lib", "/workspace/.cache/aptsys/root/usr/lib/x86_64-linux-gnu"])
    + ":" + os.environ.get("LD_LIBRARY_PATH", ""),
)

RESULTS: list[tuple[str, bool, str]] = []


def check(name: str, condition, detail="") -> None:
    ok = bool(condition)
    RESULTS.append((name, ok, str(detail)))
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f"  [{detail}]"))


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve_local():
    handler = functools.partial(Quiet, directory=str(ROOT / "public"))
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}/"


def main() -> int:
    from playwright.sync_api import sync_playwright

    live = len(sys.argv) > 1
    url = sys.argv[1] if live else None
    httpd = None
    if not live:
        httpd, url = serve_local()
    base = url.rstrip("/") + "/"
    origin = urlparse(base).netloc
    print(f"target: {base}\n" + "-" * 72)
    SHOTS.mkdir(parents=True, exist_ok=True)
    console_errors: list[str] = []
    foreign_requests: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--hide-scrollbars"])
        ctx = browser.new_context(
            viewport={"width": 1440, "height": 900},
            accept_downloads=True,
            permissions=["clipboard-read", "clipboard-write"],
        )
        pg = ctx.new_page()
        pg.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: console_errors.append(f"pageerror: {e}"))
        pg.on("request", lambda r: foreign_requests.append(r.url) if urlparse(r.url).scheme in ("http", "https") and urlparse(r.url).netloc != origin else None)

        # ── 1. first load (default sample: English city notice) ──────────────
        pg.goto(base, wait_until="domcontentloaded")
        pg.wait_for_selector("#doc-score", timeout=20000)
        pg.wait_for_timeout(500)
        check("title mentions EasyRead", "EasyRead" in pg.title(), pg.title())
        check("html lang is en", pg.locator("html").get_attribute("lang") == "en")
        check("skip link present", pg.locator("a.skip-link").count() == 1)
        check("default sample loaded into textarea", "Pursuant to Section 14.2" in pg.locator("#doc-input").input_value())
        check("summary visible with a score", pg.locator("#doc-score").is_visible())
        score0 = float(pg.locator("#doc-score").inner_text())
        check("city notice scores very hard (> 90)", score0 > 90, score0)
        check("band badge says Very hard", pg.locator("#doc-band").inner_text().strip() == "Very hard", pg.locator("#doc-band").inner_text())
        check("five sentence cards rendered", pg.locator(".sentence").count() == 5, pg.locator(".sentence").count())
        check("all five sentences rated hard", "5 of 5" in pg.locator(".stat-grid").inner_text(), pg.locator(".stat-grid").inner_text())
        check("after-suggestion score box shown", pg.locator("#after-box").is_visible() and "56.7" in pg.locator("#after-box").inner_text(), pg.locator("#after-box").inner_text())
        check("Flesch–Kincaid grade shown for English", "Flesch" in pg.locator(".stat-grid").inner_text())
        check("active sample chip is pressed", pg.locator('.sample-chip[aria-pressed="true"]').get_attribute("data-sample") == "en-notice")
        check("translation toggle hidden for English sample", not pg.locator("#translation-bar").is_visible())
        check("ruler marker positioned at the score", pg.locator("#ruler-marker").count() == 1)
        pg.screenshot(path=str(SHOTS / "01-home.png"))

        # ── 2. sentence card: terms, chips, rewrite, edits ────────────────────
        first = pg.locator(".sentence").first
        pill = first.locator(".score-pill").inner_text()
        check("first card shows score pill", "·" in pill and "Very hard" in pill, pill)
        check("dotted glossary terms rendered in sentence 1", first.locator(".term").count() >= 4, first.locator(".term").count())
        check("plain version block present", "PLAIN VERSION" in first.locator(".s-plain-head").inner_text().upper())
        check("rule chips listed under suggestion", first.locator(".edits li").count() >= 4, first.locator(".edits li").count())
        txt1 = first.locator(".s-plain-text").inner_text()
        check("suggestion replaces shall → must", "must" in txt1 and "shall" not in txt1.replace("shall", ""), txt1[:80])
        check("sentence chips present", first.locator(".chip").count() >= 3)

        # ── 3. glossary tooltip ────────────────────────────────────────────────
        first.locator(".term").first.click()
        pg.wait_for_timeout(200)
        tip = pg.locator("#tooltip")
        check("tooltip opens on term click", tip.is_visible())
        check("tooltip shows term, plain word and reason", "pursuant to" in tip.inner_text() and "under" in tip.inner_text() and "legal" in tip.inner_text().lower(), tip.inner_text()[:90])
        pg.screenshot(path=str(SHOTS / "02-tooltip.png"))
        pg.mouse.click(700, 60)
        pg.wait_for_timeout(200)
        check("tooltip closes on outside click", not tip.is_visible())

        # ── 4. "Why this score?" breakdown ────────────────────────────────────
        first.locator("details.why summary").click()
        pg.wait_for_timeout(250)
        rows = first.locator(".contrib-row").count()
        check("why breakdown lists 8 features + 2 total rows", rows == 10, rows)
        check("breakdown has a legal-wording row", "Legal / official wording" in first.locator(".contrib").inner_text())
        check("breakdown shows probability row", "probability" in first.locator(".contrib").inner_text())
        pg.screenshot(path=str(SHOTS / "03-why-score.png"))

        # ── 5. read-aloud controls exist and are clickable ────────────────────
        check("read-all buttons rendered", pg.locator("#read-all-btn").count() == 1 and pg.locator("#read-orig-btn").count() == 1)
        pg.locator("#read-all-btn").click()
        pg.wait_for_timeout(200)
        check("clicking read aloud does not break the page", pg.locator("#doc-score").is_visible())

        # ── 6. plain-version panel ─────────────────────────────────────────────
        pg.locator("#plain-btn").click()
        pg.wait_for_timeout(300)
        check("plain-version panel opens", pg.locator("#plain-panel").is_visible())
        panel = pg.locator("#plain-panel").inner_text()
        check("panel has the whole plain document", "Under Section 14.2" in panel and "must be submitted by December 31, 2026" in panel, panel[:120])
        check("panel states the after score", "56.7" in panel, panel[-80:])
        check("plain button aria-pressed true", pg.locator("#plain-btn").get_attribute("aria-pressed") == "true")
        pg.screenshot(path=str(SHOTS / "04-plain-version.png"))
        pg.locator("#plain-btn").click()
        pg.wait_for_timeout(200)
        check("plain-version panel closes", not pg.locator("#plain-panel").is_visible())

        # ── 7. copy + download ─────────────────────────────────────────────────
        pg.locator("#copy-btn").click()
        pg.wait_for_timeout(250)
        check("copy shows toast", "copied" in pg.locator("#toast").inner_text().lower(), pg.locator("#toast").inner_text())
        clip = pg.evaluate("navigator.clipboard.readText()")
        check("clipboard holds the plain document", clip.startswith("Under Section 14.2") and "must be submitted by December 31, 2026" in clip, clip[:60])

        with pg.expect_download() as dl:
            pg.locator("#download-btn").click()
        download = dl.value
        check("download filename is easyread-plain.txt", download.suggested_filename == "easyread-plain.txt", download.suggested_filename)
        with tempfile.NamedTemporaryFile(suffix=".txt", delete=False) as tf:
            tmp_path = tf.name
        download.save_as(tmp_path)
        data = pathlib.Path(tmp_path).read_text(encoding="utf-8")
        check("downloaded file contains the plain text", "Under Section 14.2" in data and "must be submitted" in data, data[:60])
        os.unlink(tmp_path)

        # ── 8. other samples: privacy, Korean notice, Korean insurance ────────
        pg.locator('.sample-chip[data-sample="en-privacy"]').click()
        pg.wait_for_timeout(500)
        check("privacy sample scores hard (> 80)", float(pg.locator("#doc-score").inner_text()) > 80, pg.locator("#doc-score").inner_text())
        check("privacy sample has 4 sentences", pg.locator(".sentence").count() == 4, pg.locator(".sentence").count())
        priv_plain = pg.locator(".sentence").nth(1).locator(".s-plain-text").inner_text()
        check("privacy rewrite keeps the sentence intact (no broken split)", "correction of, your personal information" in priv_plain, priv_plain[:100])

        pg.locator('.sample-chip[data-sample="ko-notice"]').click()
        pg.wait_for_timeout(500)
        check("Korean notice detected as 한국어", "한국어" in pg.locator("#summary .note").inner_text(), pg.locator("#summary .note").inner_text())
        check("Korean notice scores very hard (> 90)", float(pg.locator("#doc-score").inner_text()) > 90, pg.locator("#doc-score").inner_text())
        check("Korean notice has 5 sentences", pg.locator(".sentence").count() == 5, pg.locator(".sentence").count())
        check("Korean notice after-score in bottom half", "33.2" in pg.locator("#after-box").inner_text(), pg.locator("#after-box").inner_text())
        check("translation toggle visible for Korean sample", pg.locator("#translation-bar").is_visible())
        check("translations hidden until toggled", pg.locator(".s-translation").count() == 0)
        ko_text = pg.locator(".sentence").first.locator(".s-text").inner_text()
        check("Korean sentence text is Hangul", any("\uac00" <= ch <= "\ud7a3" for ch in ko_text), ko_text[:30])
        ko_plain = pg.locator(".sentence").first.locator(".s-plain-text").inner_text()
        check("Korean rewrite contains 제출해 주세요", "제출해 주세요" in ko_plain, ko_plain[:80])
        check("Korean stats use eojeol wording", "eojeol" in pg.locator(".stat-grid").inner_text())
        pg.locator("#translation-toggle").check()
        pg.wait_for_timeout(300)
        check("toggling shows 5 English translations", pg.locator(".s-translation").count() == 5, pg.locator(".s-translation").count())
        check("translation text is English", "heating bill support" in pg.locator(".s-translation").first.inner_text())
        pg.screenshot(path=str(SHOTS / "05-korean.png"))
        pg.locator("#translation-toggle").uncheck()
        pg.wait_for_timeout(200)

        pg.locator('.sample-chip[data-sample="ko-insurance"]').click()
        pg.wait_for_timeout(500)
        check("Korean insurance sample loads with 4 sentences", pg.locator(".sentence").count() == 4, pg.locator(".sentence").count())
        check("insurance rewrite turns 지급됩니다 into 나옵니다", "나옵니다" in pg.locator(".sentence").first.locator(".s-plain-text").inner_text())
        pg.locator('#sentence-list .term').first.click()
        pg.wait_for_timeout(200)
        tip_ko = pg.locator("#tooltip").inner_text()
        check("Korean tooltip includes Korean explanation", "뜻입니다" in tip_ko, tip_ko[:90])
        pg.mouse.click(700, 60)

        # ── 9. paste custom text: plain English scores easy ────────────────────
        custom = "You can apply by Friday. Bring your ID and a recent pay stub."
        pg.locator("#doc-input").fill(custom)
        pg.wait_for_timeout(700)
        check("custom plain text scores easy (< 25)", float(pg.locator("#doc-score").inner_text()) < 25, pg.locator("#doc-score").inner_text())
        check("custom text renders 2 sentences", pg.locator(".sentence").count() == 2, pg.locator(".sentence").count())
        check("custom text summary says Plain", pg.locator("#doc-band").inner_text().strip() in ("Plain", "Mostly clear"), pg.locator("#doc-band").inner_text())
        check("no sample chip pressed for custom text", pg.locator('.sample-chip[aria-pressed="true"]').count() == 0)

        # ── 10. language override ──────────────────────────────────────────────
        pg.locator("#lang-select").select_option("ko")
        pg.wait_for_timeout(400)
        check("forcing 한국어 switches the summary language", "한국어" in pg.locator("#summary .note").inner_text())
        pg.locator("#lang-select").select_option("auto")
        pg.wait_for_timeout(400)
        check("auto language returns to English", "English" in pg.locator("#summary .note").inner_text())

        # ── 11. persistence across reload ──────────────────────────────────────
        pg.reload(wait_until="domcontentloaded")
        pg.wait_for_selector("#doc-score", timeout=20000)
        pg.wait_for_timeout(300)
        check("custom text survives a reload (localStorage)", pg.locator("#doc-input").input_value() == custom)

        # ── 12. clear ──────────────────────────────────────────────────────────
        pg.locator("#clear-btn").click()
        pg.wait_for_timeout(300)
        check("clear empties the textarea", pg.locator("#doc-input").input_value() == "")
        check("empty state shown after clear", pg.locator("#empty-state").is_visible())
        check("summary hidden after clear", not pg.locator("#summary").is_visible())
        check("copy/download disabled when empty", pg.locator("#copy-btn").is_disabled() and pg.locator("#download-btn").is_disabled())

        # ── 13. keyboard: Escape closes tooltip ────────────────────────────────
        pg.locator('.sample-chip[data-sample="en-notice"]').click()
        pg.wait_for_timeout(500)
        pg.locator(".term").first.click()
        pg.wait_for_timeout(150)
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(150)
        check("Escape closes tooltip", not pg.locator("#tooltip").is_visible())

        # ── 14. every interactive control has an accessible name ──────────────
        unnamed = pg.evaluate("""() => [...document.querySelectorAll('button, a, select, textarea')]
            .filter(el => !(el.innerText || '').trim() && !el.getAttribute('aria-label') && !el.getAttribute('title') && !el.getAttribute('aria-labelledby') && !(el.labels && el.labels.length) && !el.getAttribute('placeholder'))
            .map(el => el.outerHTML.slice(0, 80))""")
        check("all controls have accessible names", len(unnamed) == 0, unnamed[:3])

        # ── 15. model card page ────────────────────────────────────────────────
        pg.goto(base + "model.html", wait_until="domcontentloaded")
        pg.wait_for_selector("#metrics .metric", timeout=20000)
        pg.wait_for_timeout(400)
        check("model card title", "Model card" in pg.title(), pg.title())
        check("4 headline metrics rendered", pg.locator("#metrics .metric").count() == 4)
        mtext = pg.locator("#metrics").inner_text()
        check("model card shows 96.7% accuracy and 0.989 AUC", "96.7%" in mtext and "0.989" in mtext, mtext)
        check("model card shows perfect pairwise ordering", "60/60" in mtext, mtext)
        check("cross-validation table has EN and KO rows", pg.locator("#cv-table tbody tr").count() == 3)
        check("weights table lists 8 features + bias", pg.locator("#weights-table tbody tr").count() == 9)
        check("weights table mentions legal wording", "Legal / official wording" in pg.locator("#weights-table").inner_text())
        check("limitations section present", "Limitations and ethics" in pg.locator("#model-card").inner_text())
        pg.screenshot(path=str(SHOTS / "06-model-card.png"), full_page=True)
        pg.goto(base, wait_until="domcontentloaded")
        pg.wait_for_selector("#doc-score", timeout=20000)
        pg.wait_for_timeout(300)

        # ── 16. phone-sized layout ─────────────────────────────────────────────
        mob = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = mob.new_page()
        mp.on("console", lambda m: console_errors.append("mobile: " + m.text) if m.type == "error" else None)
        mp.on("pageerror", lambda e: console_errors.append(f"mobile pageerror: {e}"))
        mp.goto(base, wait_until="domcontentloaded")
        mp.wait_for_selector("#doc-score", timeout=20000)
        mp.wait_for_timeout(500)
        check("mobile: summary score visible", mp.locator("#doc-score").is_visible())
        overflow = mp.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check("mobile: no horizontal overflow", overflow <= 1, overflow)
        cols = mp.evaluate("getComputedStyle(document.querySelector('.desk')).gridTemplateColumns.split(' ').length")
        check("mobile: desk is a single column", cols == 1, cols)
        mp.locator('.sample-chip[data-sample="ko-notice"]').tap()
        mp.wait_for_timeout(500)
        check("mobile: tap sample chip loads Korean notice", "한국어" in mp.locator("#summary .note").inner_text())
        mp.locator(".term").first.tap()
        mp.wait_for_timeout(250)
        box = mp.locator("#tooltip").bounding_box()
        check("mobile: tooltip stays inside the viewport", box is not None and box["x"] >= 0 and box["x"] + box["width"] <= 391, box)
        mp.screenshot(path=str(SHOTS / "07-mobile.png"))
        mp.mouse.click(200, 40)
        mob.close()

        # ── 17. console + network audit ────────────────────────────────────────
        check("zero console errors", len(console_errors) == 0, console_errors[:3])
        check("zero third-party network requests (privacy)", len(foreign_requests) == 0, foreign_requests[:3])

        browser.close()

    passed = sum(1 for _, ok, _ in RESULTS if ok)
    total = len(RESULTS)
    print("-" * 72)
    print(f"{passed}/{total} checks passed")
    if passed != total:
        for name, ok, detail in RESULTS:
            if not ok:
                print("  FAILED:", name, detail)
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(main())

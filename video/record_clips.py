#!/usr/bin/env python3
"""Record three real screen-interaction clips (Playwright video, 1728x700) on the live app.

   s4-why.webm     open "Why this score?" → the per-feature contribution bars
   s5-plain.webm   press "Plain version" → the whole rewritten document + after-score
   s7-korean.webm  load the Korean notice → show English translations → tap a Korean term

All clicks go through the mouse at on-screen coordinates. Clip lengths follow the
narration audio (audio + 0.55 s) so the renderer can trim cleanly.
"""
import asyncio
import json
import os
import shutil
import subprocess
import sys
import time

from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
CLIPS = os.path.join(ROOT, "clips")
os.makedirs(CLIPS, exist_ok=True)
URL = sys.argv[1] if len(sys.argv) > 1 else "https://easyread-5v2.pages.dev/"
CHROME = os.environ.get("CHROME_PATH", "/workspace/.cache/chrome/chrome-linux64/chrome")
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.cache/aptsys/lib:/workspace/.cache/aptsys/root/usr/lib/x86_64-linux-gnu:" + os.environ.get("LD_LIBRARY_PATH", ""))

CURSOR_JS = """
(() => {
  const ready = () => {
    if (document.getElementById('er-cursor')) return;
    const st = document.createElement('style');
    st.textContent = `#er-cursor{position:fixed;left:-100px;top:-100px;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(29,27,22,.78);border:3px solid #F0C24B;box-shadow:0 4px 12px rgba(0,0,0,.35);z-index:2147483647;pointer-events:none;transition:width .07s,height .07s,margin .07s}`;
    document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'er-cursor'; document.body.appendChild(c);
    window.addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    window.addEventListener('mousedown', () => { c.style.width = '17px'; c.style.height = '17px'; c.style.margin = '-8.5px 0 0 -8.5px'; }, true);
    window.addEventListener('mouseup', () => { c.style.width = '26px'; c.style.height = '26px'; c.style.margin = '-13px 0 0 -13px'; }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
"""


def audio_target(sid: str) -> float:
    audio = os.path.join(ROOT, "audio", f"{sid}.mp3")
    dur = float(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio],
        capture_output=True, text=True).stdout.strip())
    return dur + 0.55


async def goto_fresh(pg):
    await pg.goto(URL, wait_until="domcontentloaded")
    await pg.wait_for_selector("#doc-score", timeout=20000)
    await pg.evaluate("localStorage.clear()")
    await pg.goto(URL, wait_until="domcontentloaded")
    await pg.wait_for_selector("#doc-score", timeout=20000)
    await pg.wait_for_timeout(500)


async def scroll_to(pg, selector, offset=-60, smooth=True, locator=None):
    await pg.evaluate(
        """([sel, off, smooth]) => { const el = sel === ':first-sentence' ? document.querySelector('.sentence') : document.querySelector(sel);
            if (!el) return; const y = el.getBoundingClientRect().top + window.scrollY + off;
            window.scrollTo({ top: Math.max(0, y), behavior: smooth ? 'smooth' : 'auto' }); }""",
        [selector, offset, smooth],
    )
    await pg.wait_for_timeout(900 if smooth else 260)


async def click_at(pg, locator, hover_ms=420, settle_ms=300):
    box = await locator.bounding_box()
    x = box["x"] + box["width"] / 2
    y = box["y"] + box["height"] / 2
    await pg.mouse.move(x, y, steps=12)
    await pg.wait_for_timeout(hover_ms)
    await pg.mouse.down()
    await pg.wait_for_timeout(70)
    await pg.mouse.up()
    await pg.wait_for_timeout(settle_ms)


async def wait_until(t0, target):
    remain = target - (time.time() - t0)
    if remain > 0:
        await asyncio.sleep(remain)


async def new_recording(browser, sub):
    d = os.path.join(ROOT, f"_rec_{sub}")
    shutil.rmtree(d, ignore_errors=True)
    ctx = await browser.new_context(viewport={"width": 1728, "height": 700}, device_scale_factor=1,
                                    record_video_dir=d, record_video_size={"width": 1728, "height": 700})
    await ctx.add_init_script(CURSOR_JS)
    pg = await ctx.new_page()
    return ctx, pg


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--hide-scrollbars"])

        # ── s4: open "Why this score?" ──────────────────────────────────────
        ctx, pg = await new_recording(b, "s4")
        t0 = time.time()
        target = audio_target("s4")
        await goto_fresh(pg)
        await pg.evaluate("window.scrollTo(0, 0)")
        await pg.wait_for_timeout(1200)
        first = pg.locator(".sentence").first
        # scroll so the sentence + its "Why" summary are on screen
        await pg.evaluate("""() => { const el = document.querySelector('.sentence'); const y = el.getBoundingClientRect().top + window.scrollY - 130; window.scrollTo({top: y, behavior: 'smooth'}); }""")
        await pg.wait_for_timeout(1300)
        await click_at(pg, first.locator("details.why summary"), hover_ms=700, settle_ms=800)
        # bring the contribution bars into view
        await pg.evaluate("""() => { const el = document.querySelector('.sentence .contrib'); const y = el.getBoundingClientRect().top + window.scrollY - 170; window.scrollTo({top: y, behavior: 'smooth'}); }""")
        await pg.wait_for_timeout(1500)
        # hover a few rows to draw the eye down the bars
        rows = pg.locator(".sentence").first.locator(".contrib-row")
        for i in (0, 1, 2, 3, 4, 8):
            try:
                box = await rows.nth(i).bounding_box()
                if box:
                    await pg.mouse.move(box["x"] + 300, box["y"] + box["height"] / 2, steps=10)
                    await pg.wait_for_timeout(650)
            except Exception:
                pass
        await wait_until(t0, target)
        video = pg.video
        await ctx.close()
        shutil.copyfile(await video.path(), os.path.join(CLIPS, "s4-why.webm"))
        print("s4 recorded", round(time.time() - t0, 2), "s (target", round(target, 2), ")")

        # ── s5: Plain version panel ─────────────────────────────────────────
        ctx, pg = await new_recording(b, "s5")
        t0 = time.time()
        target = audio_target("s5")
        await goto_fresh(pg)
        await scroll_to(pg, ".results-head", -56, smooth=False)
        await pg.wait_for_timeout(1300)
        await click_at(pg, pg.locator("#plain-btn"), hover_ms=650, settle_ms=1600)
        # the panel has scrollIntoView('nearest'); make sure it is fully in view
        await pg.evaluate("""() => { const el = document.querySelector('.results-head'); const y = el.getBoundingClientRect().top + window.scrollY - 56; window.scrollTo({top: y, behavior: 'smooth'}); }""")
        await pg.wait_for_timeout(1200)
        panel = pg.locator("#plain-panel")
        await click_at(pg, panel.locator(".edits li").first if False else pg.locator(".sentence").first.locator(".edits li").first, hover_ms=600, settle_ms=500)
        await pg.wait_for_timeout(600)
        await pg.evaluate("window.scrollBy({top: 210, behavior: 'smooth'})")
        await pg.wait_for_timeout(1400)
        await pg.mouse.move(1200, 520, steps=14)
        await wait_until(t0, target)
        video = pg.video
        await ctx.close()
        shutil.copyfile(await video.path(), os.path.join(CLIPS, "s5-plain.webm"))
        print("s5 recorded", round(time.time() - t0, 2), "s (target", round(target, 2), ")")

        # ── s7: Korean notice + translations + Korean tooltip ───────────────
        ctx, pg = await new_recording(b, "s7")
        t0 = time.time()
        target = audio_target("s7")
        await goto_fresh(pg)
        await pg.wait_for_timeout(1000)
        await click_at(pg, pg.locator('.sample-chip[data-sample="ko-notice"]'), hover_ms=650, settle_ms=1200)
        await scroll_to(pg, ".results-head", -56, smooth=True)
        await pg.wait_for_timeout(600)
        await click_at(pg, pg.locator("#translation-toggle"), hover_ms=700, settle_ms=1100)
        await pg.evaluate("window.scrollBy({top: 60, behavior: 'smooth'})")
        await pg.wait_for_timeout(1400)
        await click_at(pg, pg.locator(".sentence").first.locator(".term").first, hover_ms=750, settle_ms=1600)
        await pg.wait_for_timeout(1800)
        await pg.mouse.move(1250, 90, steps=10)
        await pg.mouse.click(1250, 90)
        await pg.wait_for_timeout(500)
        await pg.evaluate("window.scrollBy({top: 300, behavior: 'smooth'})")
        await pg.wait_for_timeout(1500)
        await wait_until(t0, target)
        video = pg.video
        await ctx.close()
        shutil.copyfile(await video.path(), os.path.join(CLIPS, "s7-korean.webm"))
        print("s7 recorded", round(time.time() - t0, 2), "s (target", round(target, 2), ")")

        await b.close()


asyncio.run(main())

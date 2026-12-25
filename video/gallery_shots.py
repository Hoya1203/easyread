#!/usr/bin/env python3
"""Capture 3:2 gallery screenshots (1200x800 CSS px @1.25 = 1500x1000) from the live app."""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://easyread-5v2.pages.dev/"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "submission")
CHROME = os.environ.get("CHROME_PATH", "/workspace/.cache/chrome/chrome-linux64/chrome")
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.cache/aptsys/lib:/workspace/.cache/aptsys/root/usr/lib/x86_64-linux-gnu:" + os.environ.get("LD_LIBRARY_PATH", ""))


async def scroll_to(pg, sel, off=-60):
    await pg.evaluate(
        """([s, o]) => { const e = document.querySelector(s); if (e) window.scrollTo(0, Math.max(0, e.getBoundingClientRect().top + window.scrollY + o)); }""",
        [sel, off],
    )
    await pg.wait_for_timeout(300)


async def fresh(pg):
    await pg.goto(URL, wait_until="domcontentloaded")
    await pg.wait_for_selector("#doc-score", timeout=20000)
    await pg.evaluate("localStorage.clear()")
    await pg.goto(URL, wait_until="domcontentloaded")
    await pg.wait_for_selector("#doc-score", timeout=20000)
    await pg.wait_for_timeout(500)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--hide-scrollbars"])
        ctx = await b.new_context(viewport={"width": 1200, "height": 800}, device_scale_factor=1.25)
        pg = await ctx.new_page()
        await fresh(pg)

        # 1 — home
        await pg.evaluate("window.scrollTo(0, 0)")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(OUT, "gallery-1-home.png"))
        await pg.screenshot(path=os.path.join(OUT, "thumbnail.png"))

        # 2 — sentence-by-sentence analysis with plain suggestions
        await fresh(pg)
        await scroll_to(pg, ".desk", -54)
        await pg.screenshot(path=os.path.join(OUT, "gallery-2-analysis.png"))

        # 3 — "Why this score?" breakdown + tooltip
        await fresh(pg)
        await pg.locator(".sentence").first.locator("details.why summary").click()
        await pg.wait_for_timeout(400)
        await scroll_to(pg, ".sentence .contrib", -230)
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(OUT, "gallery-3-why.png"))

        # 4 — plain version: whole document + after-score
        await fresh(pg)
        await scroll_to(pg, ".results-head", -54)
        await pg.locator("#plain-btn").click()
        await pg.wait_for_timeout(600)
        await scroll_to(pg, ".results-head", -54)
        await pg.screenshot(path=os.path.join(OUT, "gallery-4-plain.png"))

        # 5 — Korean notice with English translations
        await fresh(pg)
        await pg.locator('.sample-chip[data-sample="ko-notice"]').click()
        await pg.wait_for_timeout(600)
        await pg.locator("#translation-toggle").check()
        await pg.wait_for_timeout(400)
        await scroll_to(pg, ".results-head", -54)
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(OUT, "gallery-5-korean.png"))

        await b.close()
    print("gallery shots saved to", os.path.abspath(OUT))


asyncio.run(main())

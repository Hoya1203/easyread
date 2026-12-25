#!/usr/bin/env python3
"""Capture the 1728x700 app screenshots used in the demo video (live site)."""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://easyread-5v2.pages.dev/"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME_PATH", "/workspace/.cache/chrome/chrome-linux64/chrome")
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.cache/aptsys/lib:/workspace/.cache/aptsys/root/usr/lib/x86_64-linux-gnu:" + os.environ.get("LD_LIBRARY_PATH", ""))


async def scroll_to(pg, selector, offset=-60):
    await pg.evaluate(
        """([sel, off]) => { const el = document.querySelector(sel); if (!el) return;
            const y = el.getBoundingClientRect().top + window.scrollY + off;
            window.scrollTo(0, Math.max(0, y)); }""",
        [selector, offset],
    )
    await pg.wait_for_timeout(260)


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
        ctx = await b.new_context(viewport={"width": 1728, "height": 700}, device_scale_factor=1)
        pg = await ctx.new_page()
        await fresh(pg)

        # s1 — hero (top of the landing page)
        await pg.evaluate("window.scrollTo(0, 0)")
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=f"{OUT}/s1-hero.png")

        # s2 — the notice in the document panel with the first sentence card
        await scroll_to(pg, ".desk", -48)
        await pg.screenshot(path=f"{OUT}/s2-notice.png")

        # s3 — the difficulty summary card
        await scroll_to(pg, "#summary", -110)
        await pg.screenshot(path=f"{OUT}/s3-score.png")

        # s6 — glossary tooltip on "pursuant to"
        await scroll_to(pg, ".desk", -48)
        await pg.locator(".sentence").first.locator(".term").first.click()
        await pg.wait_for_timeout(350)
        await pg.screenshot(path=f"{OUT}/s6-tooltip.png")
        await pg.mouse.click(900, 40)

        # s8 — summary bottom: after-score box and read-aloud buttons
        await scroll_to(pg, "#after-box", -470)
        await pg.evaluate("document.querySelector('.doc-panel').scrollTop = 99999")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{OUT}/s8-read.png")

        # s9 — model card metrics
        await pg.goto(URL.rstrip("/") + "/model.html", wait_until="domcontentloaded")
        await pg.wait_for_selector("#metrics .metric", timeout=20000)
        await pg.wait_for_timeout(400)
        await scroll_to(pg, "#metrics", -330)
        await pg.screenshot(path=f"{OUT}/s9-model.png")

        await b.close()
    print("shots saved to", OUT)


asyncio.run(main())

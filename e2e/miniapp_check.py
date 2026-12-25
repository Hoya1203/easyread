import asyncio, os
from playwright.async_api import async_playwright

CHROME = "/workspace/.cache/chrome/chrome-linux64/chrome"
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.cache/aptsys/lib:/workspace/.cache/aptsys/root/usr/lib/x86_64-linux-gnu:" + os.environ.get("LD_LIBRARY_PATH", ""))


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        await pg.goto("file:///workspace/mini-apps/global-hackathons/index.html", wait_until="load")
        await pg.wait_for_timeout(600)
        txt = await pg.locator("body").inner_text()
        print("errors:", errs[:3])
        print("has submitted label:", "✅ 제출 완료 · EasyRead · AI for People (2026.12.25 15:50)" in txt)
        print("chips:", "제출 완료 (20)" in txt, "참가 등록 (15)" in txt)
        print("kpi 20건:", "20건" in txt, "15건:" , "15건" in txt)
        print("devpost link:", "devpost.com/software/easyread" in await pg.content())
        # aggregate count from JS data
        n = await pg.evaluate("HACKATHONS.filter(h=>h.status==='submitted').length")
        r = await pg.evaluate("HACKATHONS.filter(h=>h.status==='registered').length")
        print("js counts submitted/registered:", n, r)
        card = pg.locator("text=12 days of AI").first
        await card.scroll_into_view_if_needed()
        await pg.wait_for_timeout(300)
        await pg.screenshot(path="/workspace/tmp/gh-card.png")
        await b.close()


asyncio.run(main())

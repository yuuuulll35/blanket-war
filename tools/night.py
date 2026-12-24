#!/usr/bin/env python3
"""Render index.local.html at several night times. usage: python3 tools/night.py 0,130,245,365,475 -> shots/night_<t>.png"""
import asyncio, os, sys
from playwright.async_api import async_playwright
TS = [int(x) for x in (sys.argv[1] if len(sys.argv) > 1 else '0,130,245,365,475').split(',')]
CHROME = os.environ.get('CHROME') or next((c for c in ('/usr/bin/google-chrome', '/opt/pw-browsers/chromium') if os.path.exists(c)), None); os.makedirs('shots', exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1360, 'height': 820})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8811/index.local.html'); await pg.wait_for_timeout(9000)
        await pg.click('#start'); await pg.click('#sample'); await pg.click('#next'); await pg.click('#next'); await pg.click('#play')
        for t in TS:
            await pg.evaluate(f"(()=>{{const r=document.getElementById('time');r.value={t};r.dispatchEvent(new Event('input'))}})()")
            await pg.wait_for_timeout(2500); await pg.screenshot(path=f'shots/night_{t}.png'); print('saved shots/night_%d.png' % t)
        print('page errors:', errs[:5]); await b.close()
asyncio.run(main())

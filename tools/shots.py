#!/usr/bin/env python3
"""Multi-angle check renders for review.local.html (front / side / back / 3-quarter) per pajama type.
usage: python3 -m http.server 8811 &   then   python3 tools/shots.py shirt,tee  -> shots/all_<type>.png
Needs: pip install playwright pillow, a Chrome/Chromium (set CHROME env), npm i (three@0.160.0)."""
import asyncio, os, sys
from playwright.async_api import async_playwright
from PIL import Image
TYPES = (sys.argv[1] if len(sys.argv) > 1 else 'none,shirt,tee,hood,gown,onesie').split(',')
CHROME = os.environ.get('CHROME') or next((c for c in ('/usr/bin/google-chrome', '/opt/pw-browsers/chromium') if os.path.exists(c)), None)
os.makedirs('shots', exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 760}, device_scale_factor=1.5)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8811/review.local.html'); await pg.wait_for_timeout(2500)
        await pg.click('#spin'); await pg.mouse.move(640, 480)
        for _ in range(5): await pg.mouse.wheel(0, -200); await pg.wait_for_timeout(100)
        for T in TYPES:
            await pg.click(f'#ptype button[data-v={T}]'); await pg.wait_for_timeout(600)
            ims = []
            for dx in [0, 170, 170, 170]:
                if dx:
                    await pg.mouse.move(640, 700); await pg.mouse.down(); await pg.mouse.move(640 + dx, 700, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(500)
                await pg.screenshot(path='/tmp/_s.png', clip={'x': 340, 'y': 180, 'width': 600, 'height': 470}); ims.append(Image.open('/tmp/_s.png').copy())
            for _ in range(3):
                await pg.mouse.move(640, 700); await pg.mouse.down(); await pg.mouse.move(470, 700, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(200)
            w, h = ims[0].size; c = Image.new('RGB', (w * 2, h * 2), 'white')
            for i, im in enumerate(ims): c.paste(im, ((i % 2) * w, (i // 2) * h))
            c.save(f'shots/all_{T}.png'); print('saved shots/all_%s.png' % T)
        print('page errors:', errs[:5]); await b.close()
asyncio.run(main())

#!/usr/bin/env python3
"""Assemble the pages: src/*.tpl.html + src/chars.js -> index.html, review.html.
Also writes *.local.html copies that load three.js from node_modules (for headless tests, gitignored)."""
from pathlib import Path
root = Path(__file__).resolve().parent.parent
chars = (root / 'src/chars.js').read_text(encoding='utf-8')
meshes = (root / 'src/meshes.json').read_text(encoding='utf-8').strip()
assert '/*MESHES*/' in chars
chars = chars.replace('/*MESHES*/', meshes)
CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/'
for tpl, out in [('index.tpl.html', 'index.html'), ('review.tpl.html', 'review.html')]:
    html = (root / 'src' / tpl).read_text(encoding='utf-8')
    assert '/*CHARS*/' in html, tpl
    page = html.replace('/*CHARS*/', chars)
    (root / out).write_text(page, encoding='utf-8')
    (root / out.replace('.html', '.local.html')).write_text(page.replace(CDN, '/node_modules/three/'), encoding='utf-8')
    print('built', out)

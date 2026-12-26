"""Install the new About page. Run from the website folder:
    python3 about_page/install_about.py
It checks index.html first and changes nothing if that is not the version it expects. Safe to run twice.
The old page is kept as about_page/index_old.html."""
import re, shutil, sys
from pathlib import Path
here, root = Path(__file__).resolve().parent, Path.cwd(); page = root/'index.html'
if not page.exists() or not (root/'js'/'sidebar.js').exists(): sys.exit(f'Nothing was changed: {root} is not the website folder.')
s = page.read_bytes().decode('utf-8'); new = (here/'new_about_section.html').read_text(encoding='utf-8')
if 'id="kwhero"' in s:
    s, n = re.subn(r'<main id="kwhero">.*?</main>\s*<script[^>]*about_hero\.js[^"]*"></script>', lambda m: new, s, flags=re.S)
else:
    if not ('class="portrait"' in s and 'class="home_intro"' in s): sys.exit('Nothing was changed: index.html is not the version I expected.')
    shutil.copy(page, here/'index_old.html')
    s, n = re.subn(r'<div class="page">.*</div>(?=\s*</body>)', lambda m: new, s, flags=re.S)
if n != 1: sys.exit('Nothing was changed: could not find the part of index.html to replace.')
s = re.sub(r'about_hero\.css(\?v=\d+)?"', 'about_hero.css?v=3"', s)
if 'about_hero.css' not in s: s = s.replace('</head>', '  <link rel="stylesheet" href="/css/about_hero.css?v=3" type="text/css" />\n  </head>', 1)
for d in ('css', 'js', 'image/about'):
    (root/d).mkdir(parents=True, exist_ok=True)
    for f in (here/d).iterdir():
        if f.is_file(): shutil.copy(f, root/d/f.name); print('added', f'{d}/{f.name}')
page.write_bytes(s.encode('utf-8')); print('updated index.html')

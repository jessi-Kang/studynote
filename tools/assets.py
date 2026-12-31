"""완성본 PDF에서 쪽 그림을 뽑고, 화면에 쓰는 글자만 담은 폰트를 만든다.
사용: python3 tools/assets.py <완성본 폴더> <폰트 폴더(print/template)>
필요: poppler(pdftoppm), pillow, fonttools, brotli"""
import hashlib, re, subprocess, sys, tempfile, pathlib
from PIL import Image
src, fonts = map(pathlib.Path, sys.argv[1:3])
root = pathlib.Path(__file__).resolve().parent.parent
img = root / 'public/img'
S = {'shokudo': '食堂で使う韓国語', 'drama': 'ドラマで聞く韓国語', 'cafe': 'カフェで使う韓国語', 'note': '韓国語ノート', 'study': '韓国語の学習ノート'}
with tempfile.TemporaryDirectory() as t:
    t = pathlib.Path(t)
    for k, n in S.items():
        subprocess.run(['pdftoppm', '-r', '110', '-png', src / f'{n}.pdf', t / k], check=True)
        for i, p in enumerate(sorted(t.glob(f'{k}-*.png')), 1):
            Image.open(p).convert('RGB').resize((560, 792), Image.LANCZOS).save(img / f'{k}-{i}.webp', quality=78, method=6)
    subprocess.run(['pdftoppm', '-r', '200', '-f', '1', '-l', '1', '-png', src / '韓国語ノート.pdf', t / 'h'], check=True)
    h = Image.open(next(t.glob('h-*.png'))).convert('RGB').crop((92, 696, 1562, 1486))
    h.save(img / 'hero.webp', quality=86, method=6)
    og = Image.new('RGB', (1200, 630), 'white'); w = h.resize((1172, 630), Image.LANCZOS); og.paste(w, (14, 0)); og.save(img / 'og.png', optimize=True)
    h.crop((200, 60, 700, 560)).resize((96, 96), Image.LANCZOS).save(img / 'icon.png', optimize=True)
text = ''.join((root / 'public' / f).read_text() for f in ('index.html', 'stats.html', 'stats.js')) + (root / 'lib.js').read_text()
text += ''.join(map(chr, range(32, 127)))
for out, f in {'title': 'MPLUSRounded1c-Black.ttf', 'extra': 'MPLUSRounded1c-ExtraBold.ttf', 'bold': 'MPLUSRounded1c-Bold.ttf', 'body': 'KosugiMaru-Regular.ttf',
               'ko': 'TmoneyRoundWindRegular.woff', 'ko-bold': 'TmoneyRoundWindExtraBold.woff'}.items():
    x = ''.join(sorted(c for c in set(text) if out[:2] != 'ko' or c < '\x7f' or c == '©' or '가' <= c <= '힣'))
    subprocess.run(['pyftsubset', fonts / f, f'--text={x}', '--flavor=woff2', f'--output-file={root}/public/fonts/{out}.woff2'], check=True)
# 폰트는 브라우저가 1년 동안 저장한다. 내용이 바뀌면 주소도 바뀌도록 해시를 붙인다.
css = root / 'public/style.css'
css.write_text(re.sub(r'/fonts/([a-z-]+)\.woff2(\?v=\w+)?', lambda m: f'/fonts/{m[1]}.woff2?v=' + hashlib.sha256((root / f'public/fonts/{m[1]}.woff2').read_bytes()).hexdigest()[:8], css.read_text()))

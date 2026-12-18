"""Generează iconițele aplicațiilor (Android mipmap + .ico Windows). Rulează: python3 scripts/gen-icons.py
Rezultatul se comite în apps/<app>/icons/ ; build-ul Android îl copiază cu scripts/apply-icons.mjs."""
import os
from PIL import Image, ImageDraw
S = 1024; K = 3  # supraeșantionare
W = (255, 255, 255, 255); CUT = (0, 0, 0, 0)

def glyph_cashier(d):
    d.rounded_rectangle((372, 250, 652, 420), 36, fill=W)               # afișaj
    d.rounded_rectangle((372, 270, 652, 330), 0, fill=CUT) if False else None
    d.rounded_rectangle((300, 450, 724, 790), 56, fill=W)               # corp casă
    d.rounded_rectangle((410, 292, 614, 378), 18, fill=CUT)             # ecran
    for r in range(2):
        for c in range(3): d.ellipse((380 + c * 100, 520 + r * 92, 436 + c * 100, 576 + r * 92), fill=CUT)
    d.rounded_rectangle((380, 700, 644, 744), 22, fill=CUT)             # sertar

def glyph_kitchen(d):
    for cx, cy, r in ((392, 430, 118), (512, 360, 134), (632, 430, 118)): d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=W)
    d.rectangle((394, 430, 630, 650), fill=W)
    d.rounded_rectangle((384, 690, 640, 780), 36, fill=W)               # bandă

def glyph_console(d):
    d.rounded_rectangle((250, 280, 774, 670), 52, fill=W)               # monitor
    d.rounded_rectangle((300, 330, 724, 620), 24, fill=CUT)             # ecran
    for i, h in enumerate((90, 150, 210)): d.rounded_rectangle((372 + i * 100, 590 - h, 436 + i * 100, 590), 14, fill=W)
    d.rectangle((476, 670, 548, 740), fill=W); d.rounded_rectangle((360, 730, 664, 790), 30, fill=W)

APPS = {
  'cashier': (glyph_cashier, (0x14, 0xB8, 0xA6), (0x0E, 0x74, 0x90)),   # turcoaz -> albastru petrol
  'kitchen': (glyph_kitchen, (0xFB, 0x92, 0x3C), (0xE1, 0x1D, 0x48)),   # portocaliu -> coral
  'console': (glyph_console, (0x38, 0xBD, 0xF8), (0x1E, 0x40, 0xAF)),   # azur -> albastru închis
}

def grad(c1, c2):
    g = Image.new('RGBA', (S, S)); px = g.load()
    for y in range(S):
        for x in range(S):
            t = (x + y) / (2 * S - 2); px[x, y] = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)) + (255,)
    return g

def glyph_layer(fn, scale):
    big = Image.new('RGBA', (S * K, S * K), CUT); d = ImageDraw.Draw(big)
    # desenăm la scară K, apoi scalăm glifa față de centru
    tmp = Image.new('RGBA', (S, S), CUT)
    fn_d = ImageDraw.Draw(tmp)
    fn(fn_d)
    tmp = tmp.resize((int(S * scale), int(S * scale)), Image.LANCZOS)
    out = Image.new('RGBA', (S, S), CUT); o = (S - tmp.width) // 2; out.paste(tmp, (o, o)); return out

def glyph_hi(fn, scale):
    # desen la rezoluție mare pentru margini netede
    big = Image.new('RGBA', (S * K, S * K), CUT); d = ImageDraw.Draw(big)
    class Sc:  # proxy care înmulțește coordonatele cu K
        def rounded_rectangle(s, b, r, **kw): d.rounded_rectangle(tuple(v * K for v in b), r * K, **kw)
        def ellipse(s, b, **kw): d.ellipse(tuple(v * K for v in b), **kw)
        def rectangle(s, b, **kw): d.rectangle(tuple(v * K for v in b), **kw)
    fn(Sc()); g = big.resize((S, S), Image.LANCZOS)
    if scale != 1:
        n = int(S * scale); g = g.resize((n, n), Image.LANCZOS); o = Image.new('RGBA', (S, S), CUT); o.paste(g, ((S - n) // 2, (S - n) // 2)); g = o
    return g

def mask(kind):
    m = Image.new('L', (S * K, S * K), 0); d = ImageDraw.Draw(m)
    if kind == 'round': d.ellipse((0, 0, S * K - 1, S * K - 1), fill=255)
    else: d.rounded_rectangle((0, 0, S * K - 1, S * K - 1), int(S * K * 0.23), fill=255)
    return m.resize((S, S), Image.LANCZOS)

DENS = {'mdpi': (48, 108), 'hdpi': (72, 162), 'xhdpi': (96, 216), 'xxhdpi': (144, 324), 'xxxhdpi': (192, 432)}
for app, (fn, c1, c2) in APPS.items():
    base = f'apps/{app}/icons'; bg = grad(c1, c2)
    full = bg.copy(); full.alpha_composite(glyph_hi(fn, 1.12)); sq = full.copy(); sq.putalpha(mask('sq')); rd = full.copy(); rd.putalpha(mask('round'))
    fg = glyph_hi(fn, 0.82)  # în zona sigură a iconiței adaptive
    for dn, (leg, ad) in DENS.items():
        p = f'{base}/android/mipmap-{dn}'; os.makedirs(p, exist_ok=True)
        sq.resize((leg, leg), Image.LANCZOS).save(f'{p}/ic_launcher.png'); rd.resize((leg, leg), Image.LANCZOS).save(f'{p}/ic_launcher_round.png')
        fg.resize((ad, ad), Image.LANCZOS).save(f'{p}/ic_launcher_foreground.png')
    os.makedirs(f'{base}/android/values', exist_ok=True)
    open(f'{base}/android/values/ic_launcher_background.xml', 'w').write(f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#{c1[0]:02X}{c1[1]:02X}{c1[2]:02X}</color>\n</resources>\n')
    sq.save(f'{base}/icon-1024.png')
    if app == 'console':
        os.makedirs('apps/console/build', exist_ok=True)
        sq.save('apps/console/build/icon.ico', sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
        sq.resize((512, 512), Image.LANCZOS).save('apps/console/build/icon.png')
print('ok')

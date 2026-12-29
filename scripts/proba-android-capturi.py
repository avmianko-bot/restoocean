"""Ajutor pentru proba-android.sh.
  mica <captură.raw> <imagine.jpg>          imagine mică din captura brută (adb exec-out screencap)
  margini <a.raw> <b.raw> <înălțime în px>  compară fâșia de sus și cea de jos: „fel …” sau „schimbat …”
  fond <captură.raw> <înălțime în px>       fondul fâșiei de sus: „închis …” sau „deschis …”
  bare <dumpsys window.txt>                 barele Android vizibile: sus, jos, jos+sus sau -
"""
import re, struct, sys


def pixeli(cale):
    b = open(cale, 'rb').read()
    w, h = struct.unpack('<II', b[:8])
    return w, h, b[len(b) - w * h * 4:]   # antetul are 12 sau 16 octeți, după versiunea de Android


def mica(cale, iesire):
    from PIL import Image
    w, h, d = pixeli(cale)
    im = Image.frombytes('RGBA', (w, h), d).convert('RGB')
    im.thumbnail((800, 800))
    im.save(iesire, quality=62)


def margini(a, b, n):
    (w, h, x), (w2, h2, y) = pixeli(a), pixeli(b)
    if (w, h) != (w2, h2):
        return 'schimbat', [100, 100]
    r = []
    for sus in (0, h - n):
        p, q = x[sus * w * 4:(sus + n) * w * 4], y[sus * w * 4:(sus + n) * w * 4]
        r.append(100 * sum(max(abs(p[i] - q[i]), abs(p[i + 1] - q[i + 1]), abs(p[i + 2] - q[i + 2])) > 12 for i in range(0, len(p), 4)) / (w * n))
    return ('schimbat' if max(r) > 1 else 'fel'), r


def fond(cale, n):
    w, h, d = pixeli(cale)
    p = sorted(max(d[i:i + 3]) for i in range(0, n * w * 4, 4))
    return p[len(p) * 9 // 10]   # nouă din zece pixeli sunt cel mult atât de luminoși (0-255)


def bare(cale):
    t = open(cale, encoding='utf-8', errors='replace').read()
    on = set()
    for bar, nume in (('sus', r'statusBars|ITYPE_STATUS_BAR'), ('jos', r'navigationBars|ITYPE_NAVIGATION_BAR')):
        vazut = re.findall(r'InsetsSource[^\n]*?(?:type|mType)=(?:%s)[^\n]*?(?:visible|mVisible)=(true|false)' % nume, t)
        if vazut:
            if vazut[0] == 'true':
                on.add(bar)
        else:   # Android 10 și mai vechi: starea ferestrei barei
            w = re.search(r'Window #\d+ Window\{\w+ u\d+ %s\}:(.*?)(?=\n  Window #|\Z)' % ('StatusBar' if bar == 'sus' else 'NavigationBar0?'), t, re.S)
            if w and re.search(r'isOnScreen=true|isVisible=true', w.group(1)) and 'mHasSurface=false' not in w.group(1):
                on.add(bar)
    return '+'.join(sorted(on)) or '-'


if __name__ == '__main__':
    ce, *a = sys.argv[1:]
    if ce == 'mica':
        mica(*a)
    elif ce == 'margini':
        ce, r = margini(a[0], a[1], int(a[2]))
        print(ce, 'schimbat sus %.1f%%, jos %.1f%%' % tuple(r))
    elif ce == 'fond':
        c = fond(a[0], int(a[1]))
        print('închis' if c < 70 else 'deschis', c)
    elif ce == 'bare':
        print(bare(a[0]))

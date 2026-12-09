# Icono "O con flecha" (logo LOCO) en rojo sobre negro tiza
import os, sys
from PIL import Image, ImageDraw

RED, BG = '#d9163d', '#1c1b1a'
OUTER = [(230,47),(668,47),(705,92),(598,520),(530,578),(85,578),(47,520),(155,103)]
ARROW = [(290,82),(462,82),(462,320),(615,320),(377,552),(135,320),(290,320)]
CX, CY, GW = 376, 312.5, 658  # centro y ancho del glifo

def pts(poly, s, ox, oy):
    return ' '.join(f'{round(ox + (x - CX) * s, 2)},{round(oy + (y - CY) * s, 2)}' for x, y in poly)

def svg(size=512, glyph=0.6, rx=112, bg=True):
    s = size * glyph / GW; c = size / 2
    rect = f'<rect width="{size}" height="{size}" rx="{rx}" fill="{BG}"/>' if bg else ''
    path = f'M{pts(OUTER, s, c, c)}Z M{pts(ARROW, s, c, c)}Z'.replace(' ', ' L').replace('M', 'M').replace('Z L', 'Z ')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">{rect}<path fill="{RED}" fill-rule="evenodd" d="{path}"/></svg>'

def png(px, glyph, bg=None, round_=False, radius=0.0):
    ss = 4; S = px * ss
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if bg:
        if round_: d.ellipse([0, 0, S - 1, S - 1], fill=bg)
        elif radius: d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * radius), fill=bg)
        else: d.rectangle([0, 0, S, S], fill=bg)
    s = S * glyph / GW; c = S / 2
    f = lambda poly: [(c + (x - CX) * s, c + (y - CY) * s) for x, y in poly]
    d.polygon(f(OUTER), fill=RED)
    d.polygon(f(ARROW), fill=bg if bg else (0, 0, 0, 0))
    return img.resize((px, px), Image.LANCZOS)

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    open(f'{out}/icon.svg', 'w').write(svg())
    open(f'{out}/icon-maskable.svg', 'w').write(svg(glyph=0.5, rx=0))
    png(512, 0.6, BG, radius=0.22).save(f'{out}/icon-512.png')
    png(192, 0.6, BG, radius=0.22).save(f'{out}/icon-192.png')
    print('ok')

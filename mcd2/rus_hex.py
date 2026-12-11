# rejilla de hexágonos dentro de Rusia (1 hex = 10.000 km2) -> src/num/rus_hex.json
import json, re, math
import numpy as np
from matplotlib.path import Path
g = json.load(open('src/mcd/geo.json'))['RU']
d = g['dm'] or g['d']
polys = []
for part in d.split('Z'):
    pts = [tuple(map(float, p.split(','))) for p in re.findall(r'[-\d.]+,[-\d.]+', part)]
    if len(pts) > 2: polys.append(np.array(pts))
def parea(p): x, y = p[:, 0], p[:, 1]; return 0.5 * abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1)))
polys = [p for p in polys if parea(p) > 40]  # fuera islotes
paths = [Path(p) for p in polys]
x0, y0 = min(p[:, 0].min() for p in polys), min(p[:, 1].min() for p in polys)
x1, y1 = max(p[:, 0].max() for p in polys), max(p[:, 1].max() for p in polys)
TARGET = 1710
def grid(r):
    # hex de punta plana: columnas
    w = 1.5 * r; h = math.sqrt(3) * r; P = []
    i = 0; x = x0
    while x <= x1:
        y = y0 + (h / 2 if i % 2 else 0)
        while y <= y1: P.append((i, x, y)); y += h
        x += w; i += 1
    P = np.array(P); ins = np.zeros(len(P), bool)
    for pa in paths: ins |= pa.contains_points(P[:, 1:])
    return P[ins]
lo, hi = 2.0, 20.0
for _ in range(40):
    r = (lo + hi) / 2; n = len(grid(r))
    if n > TARGET: lo = r
    else: hi = r
r = hi; P = grid(r)
# orden de llenado: de oeste a este, columna a columna, de arriba abajo
o = np.lexsort((P[:, 2], P[:, 0])); P = P[o]
json.dump(dict(r=round(r, 3), n=len(P), xy=[[round(a, 1), round(b, 1)] for _, a, b in P], bb=[x0, y0, x1, y1]), open('src/num/rus_hex.json', 'w'), separators=(',', ':'))
print('r', r, 'n', len(P), 'bb', x0, y0, x1, y1)

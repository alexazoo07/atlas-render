# director de "rus": guion + voces -> src/num/rus.json (linea de tiempo) y mcd2/audio_rus.json (mezcla)
# si aun no hay voces, estima duraciones (para probar fotogramas)
import json, math, os, re, sys
import numpy as np
R = '/home/claude/atlas-render/'
S = json.load(open(R + 'mcd2/rus_script.json'))
VJ = R + 'mcd2/voice_rus.json'
V = json.load(open(VJ)) if os.path.exists(VJ) else {}
GEO = json.load(open(R + 'src/mcd/geo.json'))
HX = json.load(open(R + 'src/num/rus_hex.json'))
XY = np.array(HX['xy']); HR = HX['r']; HEXA = 1.5 * math.sqrt(3) * HR * HR

def vd(sid, text):
    if sid in V: return V[sid]['dur'], V[sid]['env']
    d = len(text) / 14.5 / 1.18 + 0.2
    return round(d, 3), '3' * int(d * 30)

def parea(d):
    tot = 0
    for part in d.split('Z'):
        p = np.array([tuple(map(float, q.split(','))) for q in re.findall(r'[-\d.]+,[-\d.]+', part)])
        if len(p) > 2: x, y = p[:, 0], p[:, 1]; tot += 0.5 * abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1)))
    return tot

def hexr(h0, h1):
    a = math.ceil(h0 - 0.5); b = math.ceil(h1 - 0.5)
    return a, b  # hexes a..b-1

def geo(c, h0, h1, nofit=False):
    a, b = hexr(h0, h1)
    if nofit: a, b = min(a, len(XY) - 1), len(XY)  # se queda flotando sobre lo que queda libre
    if b > a: tx, ty = XY[a:b].mean(0)
    else: tx, ty = XY[min(a, len(XY) - 1)]
    g = GEO.get(c)
    o = dict(tx=round(float(tx), 1), ty=round(float(ty), 1), ha=int(a), hb=int(b))
    if g:
        pa = parea(g['dm'] or g['d']); want = (h1 - h0) * HEXA
        o.update(k=round(float(math.sqrt(want / max(pa, 1e-6))), 4) if pa > 0 else 0, bm=g['bm'], cx=g['c'][0], cy=g['c'][1], shape=bool(pa > 0))
    else:
        o.update(k=0, bm=None, cx=float(tx), cy=float(ty), shape=False)
    return o

talks = []
def say(sid, who, t, text):
    d, e = vd(sid, text); talks.append(dict(id=sid, who=who, t0=round(t, 3), t1=round(t + d, 3), text=text, e=e)); return d

def build():
    t = 0.35; leg = []
    I = S['intro']
    t += say('I0', 'NARR', t, I[0]) + 0.15
    ru_t = t; t += say('S_RU', 'RU', t, S['RU_TALK'][1]) + 0.15
    hex_t = t; t += say('I1', 'NARR', t, I[1]) + 0.12
    for i in range(2, 7): leg.append(round(t, 3)); t += say(f'I{i}', 'NARR', t, I[i]) + 0.1
    ask_t = t; t += say('I7', 'NARR', t, I[7]) + 0.2
    intro_end = t
    C = []; RND = []
    for r in S['R']:
        k = r['k']; t0 = t
        d = say(f'R{k}', 'NARR', t + 0.35, r['say'])
        RND.append(dict(k=k, name=r['name'], t0=round(t0, 3), t1=round(t0 + 0.35 + d + 0.35, 3)))
        t = t0 + 0.35 + d + 0.3
        for row in [x for x in S['C'] if x['round'] == k]:
            c = row['c']; start = t
            if row.get('newrus'): start += 0.2
            fly = 0.45; tl = start + fly
            ns = start + 0.1; d = say('N_' + c, 'NARR', ns, row['say'])
            txt = row['say']; head = txt.split(':')[0] if not txt.startswith('¡Rusia') else txt.split('. ')[2].split(':')[0] if txt.count('. ') >= 2 else c
            hpos = txt.find(':'); frac = (hpos + 2) / max(len(txt), 1)
            if txt.startswith('¡Rusia'): frac = (txt.find(':', 40) + 2) / len(txt)
            td = max(tl + 0.2, ns + frac * d + 0.15); td = min(td, ns + d - 0.2)
            end = ns + d + 0.06
            if row.get('newrus'):
                # "¡Rusia está llena! Abrimos otra Rusia." -> vaciado durante esa frase
                row['drain'] = round(ns + 0.2, 3); tl = max(tl, ns + frac * d - 0.3); td = max(td, tl + 0.2)
            if c in S['T']:
                st = end + 0.08; d2 = say('S_' + c, c, st, S['T'][c][1]); end = st + d2 + 0.3
            end = max(end, start + 1.35)
            g = geo(c, row['h0'], row['h1']) if row['fit'] else geo(c, row['pct'] * len(XY) / 100, row['pct'] * len(XY) / 100 + row['area'] / 10000, True)
            o = dict(c=c, n=row['n'], st=row['st'], v=row['v'], sub=row['sub'], round=k, russ=row['russ'], fit=row['fit'], pct=round(row['pct'], 2), nin=row['nin'],
                     t0=round(start, 3), tl=round(tl, 3), td=round(td, 3), t1=round(end, 3), **g)
            if row['fit']: o.update(h0=row['h0'], h1=row['h1'])
            else: o['free'] = round(row['free'] / S['C'][0]['area'] * 0 + row['free'], 0); o['freep'] = round(100 - row['pct'])
            if row.get('drain'): o['drain'] = row['drain']
            if c == 'VA': o['big'] = ['38.859.650', 'VECES']
            if c == 'MC': o['big'] = ['8.549.123', 'VECES']
            C.append(o); t = end
        e = S['RE'].get(str(k), '')
        if e: t += 0.15; t += say(f'E{k}', 'NARR', t, e) + 0.25
        RND[-1]['end'] = round(t, 3)
    # ronda final
    fin = S['fin']; F = S['final']
    tF = t; d0 = say('F0', 'NARR', tF + 0.35, F[0]); t = tF + 0.35 + d0 + 0.15
    t1s = t; d1 = say('F1', 'NARR', t, F[1]); t += d1 + 0.5
    t2s = t; d2 = say('F2', 'NARR', t, F[2]); t += d2 + 0.6
    t3s = t; d3 = say('F3', 'NARR', t, F[3]); t3e = t + d3
    FR = []
    rows = fin['rows']
    def span(a, b, ta, tb):
        for i in range(a, b): FR.append(dict(c=rows[i]['c'], h0=rows[i]['h0'], h1=rows[i]['h1'], tl=round(ta + (tb - ta) * (i - a) / max(1, b - a), 3)))
    span(0, 50, tF + 0.35 + d0 * 0.75, t1s + d1 * 0.85)
    span(50, 100, t1s + d1 * 0.9, t2s + d2 * 0.9)
    span(100, len(rows), t2s + d2 + 0.05, t3s + d3 * 0.22)
    stop = fin['stop']
    es = dict(c=stop, t0=round(t3s + d3 * 0.36, 3), td=round(t3s + d3 * 0.78, 3), freep=round(100 - fin['pct'], 1), free=fin['free'], **geo(stop, fin['pct'] * len(XY) / 100, fin['pct'] * len(XY) / 100 + 50.537, True))
    st = t3e + 0.1; d4 = say('S_ESF', stop, st, S['TF'][1]); es['t1'] = round(st + d4 + 0.2, 3)
    t = st + d4 + 0.35
    ans_t = t; t += say('F4', 'NARR', t, F[4]) + 0.5
    out0 = t; t += say('O0', 'NARR', t, S['outro'][0]) + 0.6
    dur = t
    FIN = dict(t0=round(tF, 3), t1=round(tF + 0.35 + d0 + 0.3, 3), rows=FR, n=fin['n'], pct=fin['pct'], es=es, ans=round(ans_t, 3))
    talks.sort(key=lambda x: x['t0'])
    return dict(dur=round(dur, 3), intro_end=round(intro_end, 3), ru_t=round(ru_t, 3), hex_t=round(hex_t, 3), ask_t=round(ask_t, 3), leg=leg,
                out0=round(out0, 3), C=C, R=RND, FIN=FIN, talks=talks, cfg=S['cfg'], hexr=HR)

def audio(T):
    sfx = []
    snd = {'A': 'boop', 'B': 'boop', 'C': 'ding', 'D': 'ding', 'E': 'ding'}
    for c in T['C']:
        sfx.append([c['t0'] + 0.05, 'whoosh', 0.3])
        if c['fit']: sfx.append([c['tl'], 'pop', 0.45]); sfx.append([c['td'], snd[c['st']], 0.45])
        else: sfx.append([c['td'], 'thud', 0.7])
        if c.get('big'): sfx.append([c['td'] + 0.35, 'cash', 0.6])
        if c.get('drain'): sfx.append([c['drain'], 'whoosh', 0.45])
    for r in T['R']: sfx.append([r['t0'] + 0.05, 'whoosh', 0.45]); sfx.append([r['t0'] + 0.35, 'pop', 0.5])
    for t in T['leg']: sfx.append([t, 'pop', 0.5])
    for i, r in enumerate(T['FIN']['rows']):
        if i % 3 == 0: sfx.append([r['tl'], 'pop', 0.18])
    es = T['FIN']['es']; sfx.append([es['t0'], 'whoosh', 0.35]); sfx.append([es['td'], 'thud', 0.75])
    sfx.append([T['FIN']['ans'], 'reveal', 0.6]); sfx.append([T['FIN']['t0'] + 0.05, 'whoosh', 0.45])
    rt = [r['t0'] for r in T['R']]
    cuts = [(0, 'newsroom'), (rt[1] - 0.2, 'drive'), (rt[3] - 0.2, 'chip'), (rt[4] - 0.2, 'chase'), (rt[6] - 0.2, 'drive'), (T['FIN']['t0'] - 0.2, 'tension'), (T['FIN']['ans'] - 0.3, 'triumph')]
    music = [[round(t0, 2), round(cuts[k + 1][0] if k + 1 < len(cuts) else T['dur'], 2), name] for k, (t0, name) in enumerate(cuts)]
    voices = [[tk['t0'], f'rus/{tk["id"]}'] for tk in T['talks']]
    return dict(dur=T['dur'], music=music, sfx=sfx, voices=voices)

if __name__ == '__main__':
    T = build()
    json.dump(T, open(R + 'src/num/rus.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    json.dump(audio(T), open(R + 'mcd2/audio_rus.json', 'w'), indent=0)
    print('rus duración', round(T['dur'], 1), 's =', round(T['dur'] / 60, 2), 'min · intro', T['intro_end'], '· voces reales' if V else '· ESTIMADO')
    for r in T['R']: print(' ronda', r['k'], r['name'], round(r['t0'], 1))
    print(' final', T['FIN']['t0'], 'respuesta', T['FIN']['ans'], 'cierre', T['out0'])

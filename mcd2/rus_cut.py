# corte de las tomas de ElevenLabs con los tiempos por letra -> mcd2/voice/rus/<id>.wav + voice_rus.json
# el narrador (El Faraón) se acelera x1,18; las voces de los países no
import json, os, sys, subprocess
import numpy as np
sys.path.insert(0, '/home/claude/atlas-render/mcd2')
from split2 import load, save, env30, SR
R = '/home/claude/atlas-render/mcd2/'
EL = '/home/claude/el/rus1/'
B = json.load(open(R + 'batches_rus.json'))
os.makedirs(R + 'voice/rus', exist_ok=True)
NARR = 'w495jEjc73YEWOkc3VLu'
out = {}
def rmsw(x, a, b, mid=None):
    # punto más silencioso; si hay silencio de verdad (<3 %), el más cercano al centro de la pausa
    a = max(0, int(a * SR)); b = min(len(x), int(b * SR)); hop = int(0.01 * SR)
    if b - a < hop * 2: return (a + b) / 2 / SR
    seg = x[a:b]; n = len(seg) // hop; e = np.sqrt((seg[:n * hop].reshape(n, hop) ** 2).mean(1))
    pk = np.percentile(np.sqrt((x[:len(x) // hop * hop].reshape(-1, hop) ** 2).mean(1)), 95) + 1e-9
    q = np.where(e / pk < 0.03)[0]
    if len(q) and mid is not None:
        tq = (a + (q + 0.5) * hop) / SR; return float(tq[np.abs(tq - mid).argmin()])
    return (a + (int(e.argmin()) + 0.5) * hop) / SR
def trim(y, thr_db=-42, pad=0.06):
    hop = int(0.01 * SR); n = len(y) // hop
    if n < 3: return y
    e = np.sqrt((y[:n * hop].reshape(n, hop) ** 2).mean(1)); thr = max(e.max() * 10 ** (thr_db / 20), 1e-4)
    on = np.where(e > thr)[0]
    if not len(on): return y
    a = max(0, on[0] * hop - int(pad * SR)); b = min(len(y), (on[-1] + 1) * hop + int(pad * SR)); y = y[a:b].copy()
    f = int(0.008 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); return y
for b in B:
    d = json.load(open(EL + b['id'] + '.json')); x = load(EL + b['id'] + '.mp3')
    txt = b['text']; st, en = d['start'], d['end']
    # límites de cada frase por posición de carácter
    pos = 0; spans = []
    for line in txt.split('\n'):
        i0 = pos; i1 = pos + len(line) - 1
        while i0 <= i1 and txt[i0] == ' ': i0 += 1
        spans.append((st[i0], en[i1])); pos += len(line) + 1
    cuts = [max(0, spans[0][0] - 0.08)]
    for k in range(len(spans) - 1):
        cuts.append(rmsw(x, spans[k][1] - 0.15, spans[k + 1][0] + 0.15, (spans[k][1] + spans[k + 1][0]) / 2))
    cuts.append(min(len(x) / SR, spans[-1][1] + 0.35))
    for k, sid in enumerate(b['ids']):
        y = trim(x[int(cuts[k] * SR):int(cuts[k + 1] * SR)])
        fn = R + f'voice/rus/{sid}.wav'
        if b['voice'] == NARR:
            save(fn, y)
            raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', fn, '-af', 'atempo=1.18', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
            y = np.frombuffer(raw, np.float32).copy()
        save(fn, y)
        out[sid] = dict(dur=round(len(y) / SR, 3), env=env30(y))
json.dump(out, open(R + 'voice_rus.json', 'w'))
ds = sorted((v['dur'], k) for k, v in out.items() if k.startswith('N_'))
print(len(out), 'cortes · más cortos', ds[:4], '· más largos', ds[-3:])

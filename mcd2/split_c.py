import json, os, sys
sys.path.insert(0, '/home/claude/atlas-render/mcd2')
import split2 as S
R = S.R; EL = S.EL
B = json.load(open(R + 'batches.json')); WD = json.load(open(os.path.expanduser('~/el2/words.json')))
for k in ['tkt', 'iai']: S.run_guided(k)
o = json.load(open(R + 'voice_tkt.json'))
y = S.tighten(S.trim(S.load(EL + 'tkt_fix.mp3'))); S.save(R + 'voice/tkt/N_KI.wav', y); o['N_KI'] = dict(dur=round(len(y) / S.SR, 3), env=S.env30(y))
json.dump(o, open(R + 'voice_tkt.json', 'w'))
for k in ['tkt', 'iai']: S.speedup(k, 1.18)
outs = {k: json.load(open(R + f'voice_{k}.json')) for k in ['tkt', 'iai']}
for b in B['talk3']:
    texts = b['text'].split(' [pause] '); x = S.load(EL + b['id'] + '.mp3')
    parts, info = ([x], []) if len(texts) == 1 else S.split_guided(x, texts, WD[b['id'] + '.wav'])
    if info: print('AVISO', b['id'], info)
    for sid, p in zip(b['ids'], parts):
        k, s = sid.split(':'); y = S.tighten(S.trim(p)); S.save(R + f'voice/{k}/{s}.wav', y)
        outs[k][s] = dict(dur=round(len(y) / S.SR, 3), env=S.env30(y)); print(sid, outs[k][s]['dur'])
for k, o in outs.items(): json.dump(o, open(R + f'voice_{k}.json', 'w'))

import re, os, json, urllib.request, urllib.parse, time, html
UA={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36'}
def get(u):
    for k in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
        except Exception as e:
            print('ERR',u,e)
            if '429' in str(e) or 'Too Many' in str(e): time.sleep(25*(k+1)); continue
            return b''
    return b''
os.makedirs('o/mixkit',exist_ok=True); os.makedirs('o/kenney',exist_ok=True); os.makedirs('o/pages',exist_ok=True)
import sys
terms=os.environ.get('TERMS','').split(',') if os.environ.get('TERMS') else ['volcano','eruption','explosion','lava','bubbles','boiling','sizzle','fire','fire whoosh','rock','stone','rocks falling','debris','earthquake','rumble','whoosh','swoosh','swish','transition','footsteps','running','cartoon','boing','bounce','jump','pop','bubble pop','ding','bell','elevator','doors','correct','wrong','buzzer','game show','crowd','cheer','gasp','scream','surprise','slot machine','casino','roulette','coins','jackpot','door slam','metal','clang','door knock','rattle','helicopter','extinguisher','spray','splash','water','washing machine','alarm','fire alarm','heartbeat','riser','suspense','impact','cinematic','hit','glass','cart','wheels','wind','microphone','feedback','pouring','liquid','frying','kitchen','typing','crack','crumble','punch','thud','falling','ambience','drone','tension','horror','comedy','funny','sad','fail','win','magic','spin']
slugs=set()
for t in terms:
    slugs.add(t.replace(' ','-'))
found={}
def scrape(url,tag):
    h=get(url).decode('utf-8','ignore')
    if not h: return 0
    n=0
    # items: find each preview mp3 and nearest preceding title
    for m in re.finditer(r'https://assets\.mixkit\.co/active_storage/sfx/(\d+)/\1-preview\.mp3',h):
        sid=m.group(1)
        if sid in found: found[sid]['tags'].add(tag); continue
        seg=h[max(0,m.start()-4000):m.end()+4000]
        tt=re.findall(r'(?:item-grid-card__title|sound-item__title|title)[^>]*>\s*([^<]{3,80})<',seg)
        title=html.unescape(tt[-1].strip()) if tt else ''
        found[sid]={'id':sid,'url':m.group(0),'title':title,'tags':{tag},'page':url}; n+=1
    return n
for s in sorted(slugs):
    for u in [f'https://mixkit.co/free-sound-effects/{s}/', f'https://mixkit.co/free-sound-effects/search/?q={urllib.parse.quote(s.replace("-"," "))}']:
        n=scrape(u,s); print(s,u,n, flush=True)
        if n: break
    time.sleep(4)
print('mixkit total',len(found))
for sid,f in found.items():
    p=f'o/mixkit/{sid}.mp3'
    if not os.path.exists(p):
        b=get(f['url'])
        if b: open(p,'wb').write(b)
json.dump([{**f,'tags':sorted(f['tags'])} for f in found.values()],open('o/mixkit/index.json','w'),indent=0)
# kenney
packs=['impact-sounds','interface-sounds','rpg-audio','casino-audio','digital-audio','ui-audio','sci-fi-sounds','voiceover-pack']
kl=[]
for p in packs:
    h=get(f'https://kenney.nl/assets/{p}').decode('utf-8','ignore')
    z=re.findall(r'href="([^"]+\.zip)"',h)
    print('kenney',p,z[:2])
    if z:
        u=z[0] if z[0].startswith('http') else 'https://kenney.nl'+z[0]
        b=get(u)
        if b:
            open(f'o/kenney/{p}.zip','wb').write(b); kl.append({'pack':p,'url':u,'license':'CC0 1.0'})
json.dump(kl,open('o/kenney/index.json','w'),indent=0)

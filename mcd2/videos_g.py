# rus = ¿Cuántas veces cabe tu país dentro de Rusia? (superficie total, Wikipedia nov 2026)
# formato nuevo: rondas por región llenando Rusia de hexágonos (1 hex = 10.000 km2) + tarjeta ×N
import sys, json
sys.path.insert(0, '/home/claude/atlas-render/mcd2')
sys.path.insert(0, '/home/claude/atlas-render/mcd')
from videos_b import cat, V, NARR, GREEN, YEL, ORA, RED, PUR
from data import NAMES
from rus_area import A
from num2words import num2words

RU = A['RU']; HEX = 10000
SP = {'DO': 'República Dominicana', 'CD': 'República Democrática del Congo', 'CF': 'República Centroafricana',
      'VC': 'San Vicente y las Granadinas', 'ST': 'Santo Tomé y Príncipe', 'BA': 'Bosnia y Herzegovina', 'AE': 'Emiratos Árabes Unidos'}
def nm(c): return SP.get(c, NAMES[c])
def w(n): return num2words(int(n), lang='es')
def wf(n):  # femenino (veces)
    t = w(n).replace('ientos', 'ientas')
    if t.endswith('uno'): t = t[:-3] + 'una'
    return t.replace('veintiuno', 'veintiuna').replace('uno mil', 'un mil')
def pt(x): return f'{x:,.0f}'.replace(',', '.')

ROUNDS = [
    ('NORTEAMÉRICA, CENTRO Y CARIBE', 'US CA MX PA CR NI HN SV GT BZ CU JM HT DO BS BB TT GD VC LC DM AG KN'),
    ('SUDAMÉRICA', 'CO VE EC PE BO CL AR UY PY BR GY SR'),
    ('EUROPA', 'GB IE FR ES PT AD IT SM VA MT MC CH LI AT DE LU BE NL DK NO SE FI IS PL CZ SK HU SI HR BA RS ME XK AL MK GR BG RO MD UA BY LT LV EE CY TR'),
    ('ORIENTE MEDIO Y ASIA CENTRAL', 'GE AM AZ KZ UZ TM KG TJ AF IR IQ SY LB IL PS JO SA YE OM AE QA BH KW'),
    ('ASIA', 'IN PK NP BT BD LK MV MM TH LA KH VN MY SG ID BN PH TL CN MN KP KR JP TW'),
    ('OCEANÍA', 'AU NZ PG SB VU FJ WS TO KI TV NR MH FM PW'),
    ('ÁFRICA', 'MA DZ TN LY EG SD SS ET ER DJ SO KE UG RW BI TZ MZ MW ZM ZW BW NA ZA LS SZ MG MU KM SC AO CD CG GA GQ CM CF TD NE NG BJ TG GH CI BF ML MR SN GM GW GN SL LR CV ST'),
]
RNAME_SAY = ['Ronda uno: Norteamérica, Centroamérica y el Caribe.', 'Ronda dos: Sudamérica.', 'Ronda tres: Europa.',
             'Ronda cuatro: Oriente Medio y Asia Central.', 'Ronda cinco: Asia.', 'Ronda seis: Oceanía.', 'Ronda siete: África.']

def ratio_txt(r):
    """(tarjeta, dicho) para r = veces que cabe"""
    if r < 10:
        e = int(r); d = int(round((r - e) * 10))
        if d == 10: e += 1; d = 0
        card = f'×{e},{d}' if d else f'×{e}'
        say = w(e) + (f' coma {w(d)}' if d else '') + ' veces'
        return card, say
    if r < 1000:
        n = int(round(r)); return f'×{n}', wf(n) + ' veces'
    if r < 1e6:
        n = int(round(r)); s = int(round(r, -2)) if r < 1e4 else int(round(r, -3))
        return f'×{pt(n)}', 'unas ' + wf(s) + ' veces'
    m = r / 1e6; e = int(m); fr = m - e
    if fr >= 0.8: sy = '¡casi ' + w(e + 1) + ' millones de veces!'
    else: sy = '¡más de ' + w(e).replace('uno', 'un') + (' millones y medio' if fr >= 0.5 else ' millones') + ' de veces!'
    return f'×{m:.1f} MILL.'.replace('.', ',', 1), sy

def cat_of(r): return 'A' if r < 3 else 'B' if r < 15 else 'C' if r < 100 else 'D' if r < 1000 else 'E'

# comentarios con gracia (solo países llamativos)
X = {'US': '¡Casi dos Estados Unidos enteros!',
     'CA': 'El segundo país más grande del mundo... y no llega ni a dos.',
     'CU': 'La isla más grande del Caribe.',
     'BR': 'El gigante de Sudamérica.',
     'AR': 'El octavo país más grande del mundo.',
     'FR': 'El país más grande de la Unión Europea.',
     'VA': 'El país más pequeño del mundo.',
     'MC': 'Un país más pequeño que muchos aeropuertos.',
     'UA': 'El país más grande que está entero en Europa.',
     'GB': 'Y eso que Gran Bretaña es la novena isla más grande del mundo.',
     'KZ': 'El país sin mar más grande del mundo.',
     'SA': 'El país sin ríos más grande del mundo.',
     'IN': 'Y aun así, tiene diez veces más habitantes que Rusia.',
     'MV': 'El país más bajo del planeta.',
     'SG': 'Una ciudad entera... que es un país.',
     'CN': 'El país más grande que está entero en Asia.',
     'JP': 'Un país de más de catorce mil islas.',
     'MN': 'Su vecina. Encajada entre Rusia y China.',
     'AU': 'Un continente entero... y Rusia es el doble.',
     'TV': 'Uno de los países más pequeños del mundo.',
     'NR': 'Más pequeño que muchas ciudades.',
     'DZ': 'El país más grande de África.',
     'CD': 'El segundo más grande de África.',
     'NG': 'El país con más gente de África.',
     'GM': 'El país más pequeño de África continental.',
     'SC': 'El país más pequeño de África.'}

# países que hablan (reacción, no repiten el dato)
T = {'US': (V['US'], '¡Eh! ¡Los primeros en entrar y ya ocupamos media Rusia!'),
     'CA': ('N2lVS1w4EtoT3dr4eOWO', '¿No entro? ¡Pero si soy el segundo más grande del mundo, eh!'),
     'MX': (V['MX'], '¡Órale, güey! ¿Y en cuál de todos pongo los tacos?'),
     'BR': (V['BR'], '¿Cómo que no quepo? ¡Si solo me sobra un pedacito!'),
     'AR': (V['AR'], '¡Che, mirá que yo no soy nada chiquito, eh!'),
     'ES': (V['ES'], '¿Tantas, tío? ¡Pues ahí caben muchas siestas!'),
     'FR': (V['FR'], 'Bueno, bueno... pero el queso es mejor aquí.'),
     'VA': (V['VA'], 'Pequeña, sí... ¡pero con mucha fe!'),
     'CN': (V['CN'], '¿No entro? Mmm... ya construiremos un muro.'),
     'JP': (V['JP'], 'Somos pequeños... ¡pero con mucha tecnología!'),
     'AU': (V['AU'], '¿Rusia es el doble que yo? ¡Pero yo tengo canguros, mate!'),
     'IN': (V['IN'], '¡Pero nosotros somos más de mil cuatrocientos millones!')}
RU_TALK = (V['RU'], '¡Pasen, pasen! Aquí hay sitio para todos.')

def rus():
    C = []; R = []
    for ri, (rname, codes) in enumerate(ROUNDS):
        cum = 0.0; nofit = 0; russ = 1; nin = 0
        R.append(dict(k=ri, name=rname, say=RNAME_SAY[ri]))
        for c in codes.split():
            a = A[c]; r = RU / a; card, said = ratio_txt(r); st = cat_of(r)
            row = dict(c=c, n=nm(c), st=st, area=a, ratio=r, v=card, vs=card, sub=f'{pt(a) if a >= 1 else str(a).replace(".", ",")} km²', round=ri, russ=russ)
            fits = cum + a <= RU
            if not fits and nofit >= 1:
                # segunda vez que no cabe: Rusia llena, abrimos otra
                russ += 1; cum = 0.0; nofit = 0; nin = 0; row['russ'] = russ; row['newrus'] = True; fits = True
            if fits:
                row['h0'] = cum / HEX; cum += a; row['h1'] = cum / HEX; nin += 1
                row['fit'] = True; row['pct'] = cum / RU * 100; row['nin'] = nin
                say = f'{nm(c)}: {said}.' if not said.endswith('!') else f'{nm(c)}: {said}'
                if c in X and X[c]: say += ' ' + X[c]
                if row.get('newrus'): say = '¡Rusia está llena! Abrimos otra Rusia. ' + say
            else:
                nofit += 1; free = (RU - cum) / RU * 100
                row['fit'] = False; row['pct'] = cum / RU * 100; row['nin'] = nin; row['free'] = RU - cum
                say = f'{nm(c)}: cabe {said}... ¡pero ahora ya no entra! Solo queda libre el {w(int(round(free)))} por ciento.'
            row['say'] = say
            C.append(row)
        # cierre de ronda
        last = [x for x in C if x['round'] == ri]
        R[-1]['pct'] = last[-1]['pct']; R[-1]['russ'] = last[-1]['russ']
    # ronda final: del más pequeño al más grande, todos a la vez
    order = sorted([c for c in A if c != 'RU'], key=lambda c: A[c])
    cum = 0; F = []
    for c in order:
        if cum + A[c] > RU: break
        F.append(dict(c=c, h0=cum / HEX, h1=(cum + A[c]) / HEX)); cum += A[c]
    stop = order[len(F)]
    fin = dict(rows=F, stop=stop, n=len(F), pct=cum / RU * 100, free=RU - cum)
    cats = [cat('A', 'MENOS DE 3 VECES', '×1-3', RED, '#a51f1f', 'sad'),
            cat('B', 'DE 3 A 15 VECES', '×3-15', ORA, '#b35a0c', 'curious'),
            cat('C', 'DE 15 A 100 VECES', '×15-100', YEL, '#b38e00', 'happy'),
            cat('D', 'DE 100 A 1.000 VECES', '×100-1.000', GREEN, '#17803d', 'happy'),
            cat('E', 'MÁS DE 1.000 VECES', '+×1.000', PUR, '#5e2ca5', 'happy')]
    cfg = dict(title='¿CUÁNTAS VECES CABE TU PAÍS EN RUSIA?', icon='ruler', t1='¿CUÁNTAS VECES CABE', t2='TU PAÍS EN RUSIA?', badge='17.098.246 km²',
               cats=cats, balls=['US', 'CN', 'BR', 'ES', 'MX', 'VA'], ballMoods=['curious', 'angry', 'sad', 'happy', 'happy', 'curious'],
               ask='¿CUÁNTAS VECES CABE TU PAÍS? ¡COMENTA!', head='RUSIA', hexkm=HEX)
    intro = ['Rusia mide más de diecisiete millones de kilómetros cuadrados. Dentro cabe casi dos veces Estados Unidos... ¡y el Vaticano, casi treinta y nueve millones de veces!',
             'Hoy metemos a todos los países del mundo dentro de Rusia, ronda a ronda. Cada hexágono son diez mil kilómetros cuadrados.',
             'Rojo: cabe menos de tres veces.', 'Naranja: de tres a quince.', 'Amarillo: de quince a cien.', 'Verde: de cien a mil.', 'Y morado: ¡más de mil veces!',
             'Y al final, la gran pregunta: ¿cuántos países caben a la vez dentro de Rusia? Deja tu número en los comentarios. ¡Vamos!']
    RE = {0: 'Norteamérica entera no cabe en una sola Rusia.', 1: 'Sudamérica casi la llena... pero Brasil se ha quedado fuera.',
          2: 'Y toda Europa junta... ¡no llena ni media Rusia!', 3: '', 4: '', 5: 'Toda Oceanía, en la mitad de Rusia.', 6: 'África necesita casi dos Rusias enteras.'}
    final = ['Ronda final. Metemos todos los países a la vez, del más pequeño al más grande.',
             'Los cincuenta más pequeños juntos... ¡no llegan ni al dos por ciento!',
             'Con cien países, no llenamos ni una cuarta parte.',
             f'{nm(F[-1]["c"])} entra justito... y entonces llega {nm(stop)}... ¡y ya no cabe!',
             f'La respuesta: ¡{w(len(F))} países caben a la vez dentro de Rusia!']
    TF = (V['ES'], '¿Otra vez fuera? ¡Venga ya, hombre!')
    outro = ['¿Y tu país, cuántas veces cabe? ¡Comenta!']
    return dict(key='rus', narr=NARR, C=C, R=R, RE=RE, T=T, RU_TALK=RU_TALK, fin=fin, cfg=cfg, intro=intro, final=final, TF=TF, outro=outro)

if __name__ == '__main__':
    S = rus(); from collections import Counter
    print(Counter(c['st'] for c in S['C']), len(S['C']))
    n = sum(len(c['say']) + 1 for c in S['C']) + sum(len(x) + 1 for x in S['intro'] + S['outro'] + S['final']) + sum(len(r['say']) + 1 for r in S['R']) + sum(len(x) + 1 for x in S['RE'].values())
    t = sum(len(x[1]) + 1 for x in S['T'].values()) + len(S['RU_TALK'][1]) + len(S['TF'][1])
    print('narrador', n, 'voces', t, 'total', n + t)
    for c in S['C']:
        if not c['fit'] or c.get('newrus') or c['c'] in ('ES', 'VA', 'MC', 'US', 'IN', 'SC', 'TV', 'LI', 'NR'): print(c['round'], c['c'], c['v'], '|', c['sub'], '|', c['say'], '| pct', round(c['pct'], 1))
    for r in S['R']: print(r['name'], round(r['pct'], 1), 'rusias', r['russ'])
    print('final', S['fin']['n'], S['fin']['stop'], round(S['fin']['pct'], 2))
    json.dump(S, open('/home/claude/atlas-render/mcd2/rus_script.json', 'w'), ensure_ascii=False, indent=0)

# alc = ¿Cuánto alcohol bebe cada país? (litros de alcohol puro por persona +15 años, OMS 2019)
import sys, json
sys.path.insert(0, '/home/claude/atlas-render/mcd2')
from videos_b import cat, nm, V, NARR, GREEN, YEL, ORA, RED, GRAY, PUR
sys.path.insert(0, '/home/claude/atlas-render/mcd'); from data import ORDER
from num2words import num2words
D = json.load(open('/home/claude/atlas-render/mcd2/alc_data.json'))
def w(n): return num2words(int(n), lang='es')
def wfem(n):
    t = w(n).replace('ientos', 'ientas')
    return t[:-3] + 'una' if t.endswith('uno') else t
def lit_say(v):
    e = int(v); d = int(round((v - e) * 10))
    if d == 10: e += 1; d = 0
    s = ('un' if e == 1 else w(e)) + (f' coma {w(d)}' if d else '')
    return s + (' litro' if v == 1 else ' litros')
def beers(v): return v / 0.0165  # una caña de 330 ml al 5 %

def alc():
    def st(c):
        if c not in D: return 'X'
        v = D[c]
        return 'A' if v >= 12 else 'B' if v >= 9 else 'C' if v >= 5 else 'D' if v >= 1 else 'E'
    cats = [cat('A', 'MÁS DE 700 CERVEZAS', '+700', RED, '#a51f1f', 'happy'),
            cat('B', 'MÁS DE 500 CERVEZAS', '+500', ORA, '#b35a0c', 'happy'),
            cat('C', 'MÁS DE 300 CERVEZAS', '+300', YEL, '#b38e00', 'happy'),
            cat('D', 'MENOS DE 300', '-300', GREEN, '#17803d', 'angry'),
            cat('E', 'CASI NADA', '-1 L', PUR, '#5e2ca5', 'sad'),
            cat('X', 'SIN DATOS', 'SIN DATOS', GRAY, '#5c5475', 'sad')]
    X = {'RO': '¡El país que más bebe del mundo!',
         'LV': 'El segundo del mundo.', 'GE': 'El país del vino más antiguo del mundo: ¡ocho mil años haciéndolo!',
         'SC': '¡El que más bebe de toda África! Unas islas paradisíacas... y muy fiesteras.',
         'CZ': 'Y son los que más cerveza beben del planeta: ¡casi una al día por persona!',
         'UG': '¡Sorpresa! Uno de los que más beben de África.', 'LA': 'El que más bebe de Asia.',
         'DE': 'El país del Oktoberfest... y aun así, no está en el podio.', 'FR': 'Y casi la mitad, en vino.',
         'IE': 'Y la fama no es mentira.', 'RU': 'Y aunque no lo parezca, ¡bebe menos que hace veinte años!',
         'ES': 'Más que Rusia... ¡aunque con tapas!', 'IT': 'Mucho menos de lo que parece: aquí el vino va con la comida.',
         'US': 'Un poco por debajo de la media de Europa.', 'NO': 'Aquí el alcohol solo se vende en tiendas del Estado.',
         'SE': 'Y aquí también: las tiendas son del Estado.', 'IS': '¡La cerveza estuvo prohibida aquí hasta 1989!',
         'KR': '¡Y gran parte, en soju!', 'JP': 'Y casi todo, cerveza y sake.', 'CN': 'Sobre todo, baijiu: un licor de más de cincuenta grados.',
         'IN': 'Y en algunos estados está totalmente prohibido.', 'MX': '¡Y aquí la cerveza es la reina!', 'BR': 'Con la caipiriña por bandera.',
         'AR': 'Y el malbec, claro.', 'TR': '¡Muy poco, para ser la tierra del raki!', 'IR': 'Prohibido desde 1979... aunque algo se bebe a escondidas.',
         'SA': 'Aquí está totalmente prohibido.', 'KW': 'Prohibido.', 'LY': 'Prohibido.', 'YE': 'Prácticamente prohibido.', 'SO': 'Prohibido.',
         'SD': 'Prohibido.', 'MR': 'Prohibido.', 'BD': 'Muy restringido.', 'PK': 'Solo pueden beber los que no son musulmanes, y con permiso.',
         'AF': 'Totalmente prohibido con los talibanes.', 'AE': 'Aquí sí se puede beber... pero en sitios con licencia.',
         'QA': 'Solo en hoteles, ¡como en el Mundial!', 'EG': 'Casi nada, aunque las pirámides vieron nacer la cerveza.',
         'ID': 'El país musulmán más poblado del mundo.', 'BT': '¡El país de la felicidad... casi sin alcohol!', 'NG': 'Y mucho, de vino de palma.',
         'AU': '¡Y casi todo, cerveza!', 'GB': 'El país de los pubs.', 'NZ': 'Casi igual que Australia, claro.'}
    XN = {'VA': 'sin datos oficiales... aunque según algunos estudios, ¡es donde más vino se bebe por persona del mundo!',
          'TW': 'sin datos de la OMS.', 'PS': 'sin datos.', 'XK': 'sin datos.', 'SM': 'sin datos.', 'MC': 'sin datos.', 'LI': 'sin datos.',
          'MH': 'sin datos.', 'PW': 'sin datos.', 'SS': 'sin datos.'}
    T = {'RO': (V['BALK'], '¡Somos los primeros del mundo! Vino, cerveza... y la țuica de la abuela.'),
         'CZ': (V['DE'], 'Aquí la cerveza es más barata que el agua. ¡Y no es broma!'),
         'RU': (V['RU'], '¿Solo diez litros? ¡Pensaba que ganábamos nosotros!'),
         'FR': (V['FR'], 'Una copa de vino en cada comida. ¡Es cultura, no alcohol!'),
         'ES': (V['ES'], 'Once litros, tío. ¡Pero repartidos en cañas y con tapa!'),
         'MX': (V['MX'], '¡Seis litros nomás, güey! Y la mitad, en tequila.'),
         'AR': (V['AR'], '¡Ocho litros, che! Y todos con asado.'),
         'US': (V['US'], '¡Y aquí no puedes beber hasta los veintiún años!'),
         'GB': (V['GB'], 'Diez litros. Lo que viene siendo... un viernes en el pub.'),
         'JP': (V['JP'], 'Bebemos poco... ¡pero los viernes, con el jefe, mucho!'),
         'IR': (V['IR'], 'Aquí está prohibido. Oficialmente... no bebemos nada.'),
         'IT': (V['IT'], '¡Vino sí, pero con la pasta! Nunca solo.'),
         'BR': (V['BR'], '¡Siete litros y medio! Y la mitad, en caipiriña.'),
         'AU': (V['AU'], '¿Diez litros? ¡Eso es una barbacoa, mate!'),
         'UG': (V['AF'], '¡Doce litros! Somos de los que más beben de África... ¡y lo celebramos!')}
    C = []; rx = 0
    for c in ORDER:
        s = st(c); n = nm(c)
        if s == 'X':
            C.append(dict(c=c, st=s, val=0, v='SIN DATOS', vs='?', sub='Sin datos de la OMS', say=f'{n}: {XN.get(c, "sin datos.")}')); continue
        v = D[c]; b = beers(v)
        if v < 0.1:
            say = f'{n}: prácticamente cero.'; vv = '0 L'; sub = 'Menos de 0,1 litros'
        elif v < 1:
            say = f'{n}: casi nada.'; vv = f'{v:.1f} L'.replace('.', ','); sub = f'≈ {int(round(b))} cervezas al año'
        else:
            br = int(round(b, -1))
            say = f'{n}: unas {wfem(br)} cervezas al año.'
            vv = f'{v:.1f} L'.replace('.', ','); sub = f'≈ {br:,} cervezas al año'.replace(',', '.')
        if c in X: say += ' ' + X[c]
        C.append(dict(c=c, st=s, val=v, v=vv, vs=vv, sub=sub, say=say))
    cfg = dict(title='¿CUÁNTO ALCOHOL BEBE CADA PAÍS?', icon='beer', t1='¿CUÁNTO ALCOHOL', t2='BEBE CADA PAÍS?', badge='197 PAÍSES', cats=cats,
               balls=['RO', 'CZ', 'RU', 'FR', 'SA', 'IR'], ballMoods=['happy', 'happy', 'happy', 'happy', 'sad', 'sad'],
               best=['RO', '16,9 LITROS', '+1.000 CERVEZAS'], worst=['SA', '0 LITROS', 'PROHIBIDO'], ask='¿Y EN TU PAÍS CUÁNTO SE BEBE? ¡COMENTA!', head='ALCOHOL')
    intro = ['En Rumanía se bebe el equivalente a más de mil cervezas por persona al año. En Arabia Saudí... prácticamente cero, porque está prohibido. Hoy vemos cuánto alcohol bebe de verdad cada uno de los ciento noventa y siete países.',
             'Para que se entienda, lo pasamos a cervezas.', 'Rojo: más de setecientas al año.', 'Naranja: más de quinientas.', 'Amarillo: más de trescientas.', 'Verde: menos de trescientas.', 'Y morado: casi nada. ¡Vamos!']
    outro = ['¿Y en tu país, cuánto se bebe? ¡Comenta!']
    return dict(key='alc', narr=NARR, C=C, T=T, cfg=cfg, intro=intro, outro=outro)

if __name__ == '__main__':
    S = alc(); from collections import Counter
    print(Counter(c['st'] for c in S['C']))
    n = sum(len(c['say']) + 1 for c in S['C']) + sum(len(x) + 1 for x in S['intro'] + S['outro'])
    t = sum(len(x[1]) + 1 for x in S['T'].values())
    print('narrador', n, 'voces', t, 'total', n + t)
    for c in S['C']:
        if c['c'] in ('RO', 'CZ', 'ES', 'SA', 'ID', 'VA', 'MD'): print(c['v'], '|', c['sub'], '|', c['say'])

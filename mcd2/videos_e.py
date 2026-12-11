# pen = La pena máxima en cada país
import sys
sys.path.insert(0, '/home/claude/atlas-render/mcd2')
from videos_b import cat, nm, V, NARR, GREEN, YEL, ORA, RED, GRAY, PUR
from bmc_data import ORDER
from num2words import num2words
def w(n): return num2words(int(n), lang='es')

# A: ejecuta (ejecuciones desde 2016) -> (métodos, última)
A = {'BW': ('h', 2021), 'EG': ('h', 2024), 'NG': ('h', 2016), 'SO': ('f', 2024), 'SS': ('h', 2025), 'SD': ('h', 2025), 'US': ('i', 2026),
     'AF': ('f', 2021), 'BH': ('f', 2019), 'BD': ('h', 2025), 'CN': ('i', 2026), 'IN': ('h', 2020), 'ID': ('f', 2016), 'IR': ('h', 2026),
     'IQ': ('h', 2026), 'JP': ('h', 2026), 'JO': ('h', 2026), 'KW': ('h', 2025), 'MY': ('h', 2017), 'MM': ('h', 2024), 'KP': ('f', 2025),
     'OM': ('f', 2024), 'PK': ('h', 2019), 'QA': ('f', 2020), 'SA': ('d', 2025), 'SG': ('h', 2025), 'SY': ('h', 2024), 'TW': ('f', 2025),
     'TH': ('i', 2018), 'AE': ('f', 2025), 'VN': ('i', 2024), 'YE': ('f', 2025), 'BY': ('f', 2024)}
MET = {'h': ('en la horca', 'Horca'), 'f': ('fusilado', 'Fusilamiento'), 'i': ('con inyección letal', 'Inyección letal'), 'd': ('decapitado', 'Decapitación')}
# B: existe en la ley pero no ejecuta desde hace +10 años -> última ejecución
B = {'KM': 1997, 'CD': 2003, 'ET': 2007, 'GM': 2012, 'LS': 1995, 'LY': 2010, 'UG': 2005, 'AG': 1991, 'BS': 2000, 'BB': 1984, 'BZ': 1985,
     'CU': 2003, 'DM': 1986, 'GY': 1997, 'JM': 1988, 'KN': 2008, 'LC': 1995, 'VC': 1995, 'TT': 1999, 'IL': 1962, 'PS': 2005, 'DZ': 1993,
     'CM': 1997, 'ER': 1989, 'SZ': 1983, 'KE': 1987, 'LR': 2000, 'MW': 1992, 'ML': 1980, 'MR': 1987, 'NE': 1976, 'TZ': 1994, 'TN': 1990,
     'MA': 1993, 'GD': 1978, 'BN': 1957, 'LA': 1989, 'MV': 1953, 'KR': 1997, 'LK': 1976, 'TJ': 2004, 'RU': 1996, 'TO': 1982, 'GH': 1993}
# D/E: sin cadena perpetua -> máximo de años
Y = {'NO': 21, 'PT': 25, 'AD': 25, 'CV': 25, 'GW': 25, 'ST': 25, 'MZ': 24, 'BR': 40, 'HR': 50, 'ME': 40, 'BA': 45, 'VA': 35, 'BO': 30,
     'PY': 30, 'UY': 30, 'VE': 30, 'EC': 40, 'CO': 60, 'CR': 50, 'PA': 50, 'DO': 40, 'MX': 60, 'GT': 50, 'AO': 35, 'TL': 30, 'MN': 30}

def pen():
    def st(c):
        if c in A: return 'A'
        if c in B: return 'B'
        if c in Y: return 'E' if Y[c] <= 25 else 'D'
        return 'C'
    cats = [cat('E', '25 AÑOS O MENOS', '-25 AÑOS', PUR, '#5e2ca5', 'happy'),
            cat('D', 'MÁS DE 25 AÑOS', '+25 AÑOS', GREEN, '#17803d', 'happy'),
            cat('C', 'CADENA PERPETUA', 'PERPETUA', YEL, '#b38e00', 'angry'),
            cat('B', 'PENA DE MUERTE (SIN USAR)', 'NO SE USA', ORA, '#b35a0c', 'angry'),
            cat('A', 'PENA DE MUERTE', 'MUERTE', RED, '#a51f1f', 'sad')]
    rotC = ['cadena perpetua.', 'perpetua.', 'cárcel de por vida.', 'cadena perpetua.', 'de por vida.', 'perpetua.']
    rotB = ['pena de muerte... pero no ejecuta desde {y}.', 'existe la pena de muerte, aunque la última ejecución fue en {y}.',
            'pena de muerte en la ley... sin usarla desde {y}.']
    X = {'NO': '¡Ni por el peor atentado de su historia hubo más! Aunque se puede alargar si el preso sigue siendo peligroso.',
         'PT': 'Fue de los primeros países del mundo en abolir la pena de muerte, en 1867.',
         'VA': 'El papa Francisco eliminó hasta la cadena perpetua, en 2013.',
         
         'CN': '¡El país que más ejecuta del mundo! Pero la cifra es secreto de Estado.',
         'IR': 'El país con más ejecuciones conocidas del mundo.', 'SA': '¡Aquí todavía se decapita con espada!',
         'KP': 'Y a veces, en público.', 'SG': 'Aquí te pueden ahorcar por traficar con medio kilo de marihuana.',
         'JP': 'Y al preso se lo dicen el mismo día de la ejecución.', 'BY': '¡El último país de Europa que todavía ejecuta!',
         'RU': 'Y en la ley, sigue ahí.', 'BR': 'La pena de muerte solo existe... en caso de guerra.',
         'FR': '¡Y la última ejecución fue con guillotina, en 1977!', 'GB': 'Y en los peores casos, perpetua de verdad: hasta morir en la cárcel.',
         'DE': 'Aunque normalmente, a los quince años puedes pedir salir.',
         'IL': 'El último ejecutado fue el nazi Adolf Eichmann.', 'CO': 'Y la cadena perpetua la tumbó su Corte Constitucional en 2021.', 'AF': 'Desde que volvieron los talibanes, en público.',
         'SO': 'E incluso por lapidación.', 'PH': 'La abolió en 2006.', 'TR': 'La abolió en 2004 para acercarse a Europa.',
         'AU': 'El último ahorcado fue en 1967.', 'CA': 'La abolió en 1976.', 'KR': 'Pero todavía tiene decenas de presos en el corredor de la muerte.',
         'EG': 'Uno de los que más ejecuta de África.', 'KZ': 'La abolió en 2021.', 'IN': 'Los últimos ahorcados fueron en 2020.',
         'IS': 'Aunque nunca nadie ha sido condenado a ella.',
         'SV': 'Desde 2025, para asesinos, violadores y terroristas.', 'ZW': 'La abolió en 2024.', 'ID': 'Con un pelotón de fusilamiento.',
         'VN': 'El país del sudeste asiático que más ejecuta.', 'TW': 'Con un solo disparo al corazón.', 'BW': 'El único del sur de África que sigue ejecutando.'}
    T = {'US': (V['US'], '¿Pena máxima? Depende del estado... ¡en Texas, ni lo intentes!'),
         'NO': ('tJDFCHyviItsYF1qqToS', 'Veintiún años como máximo. Y la cárcel tiene tele, cocina... y vistas al bosque.'),
         'ES': (V['ES'], 'Prisión permanente revisable, tío. Que suena a para siempre... pero se revisa.'),
         'AR': (V['AR'], '¡Perpetua, che! Y acá perpetua es perpetua.'),
         'MX': (V['MX'], 'Sesenta años, güey. ¡Sales a tiempo para jubilarte!'),
         'JP': (V['JP'], 'Aquí la horca. Somos de los pocos países ricos que todavía la usan.'),
         'CN': (V['CN'], '¿Cuántas ejecuciones? Lo siento... secreto de Estado.'),
         'RU': (V['RU'], 'Tenemos pena de muerte... pero la guardamos en un cajón desde 1996.'),
         'BR': (V['BR'], 'Cuarenta años, y la pena de muerte solo si hay guerra. ¡Así que tranquilos!'),
         'FR': (V['FR'], '¿La guillotina? ¡La inventamos nosotros... y ya la jubilamos!'),
         'VA': (V['VA'], 'Aquí ni pena de muerte ni perpetua. ¡El perdón es lo nuestro!'),
         'KP': (V['KP'], '¿Pena máxima? Aquí no preguntamos. Siguiente.'),
         'IR': (V['IR'], 'Somos de los que más ejecutan del mundo... y no lo escondemos.'),
         'GB': (V['GB'], 'Abolida en 1965. Pero cuidado: aquí perpetua puede ser de verdad para siempre.')}
    C = []; rc = rb = 0
    for c in ORDER:
        s = st(c); n = nm(c)
        if s == 'A':
            m, y = A[c]; say = f'{n}: pena de muerte, {MET[m][0]}.'; v = 'MUERTE'; sub = f'{MET[m][1]} · última: {y}'; val = 4
        elif s == 'B':
            y = B[c]; say = f'{n}: ' + rotB[rb % 3].format(y=y); rb += 1; v = 'MUERTE'; sub = f'Sin ejecuciones desde {y}'; val = 3
        elif s == 'C':
            say = f'{n}: ' + rotC[rc % len(rotC)]; rc += 1; v = 'PERPETUA'; sub = 'Cadena perpetua'; val = 2
        else:
            y = Y[c]; say = f'{n}: {w(y).replace("veintiuno", "veintiún")} años como máximo.'; v = f'{y} AÑOS'; sub = 'Sin cadena perpetua'; val = 1
        if c in X: say += ' ' + X[c]
        if c == 'US': say = f'{n}: pena de muerte. Y depende del estado: inyección letal, silla eléctrica, fusilamiento... o gas nitrógeno.'
        if c == 'ES': say = f'{n}: prisión permanente revisable, desde 2015.'
        C.append(dict(c=c, st=s, val=val, v=v, vs=v, sub=sub, say=say))
    cfg = dict(title='LA PENA MÁXIMA EN CADA PAÍS', icon='gavel', t1='LA PENA MÁXIMA', t2='EN CADA PAÍS', badge='197 PAÍSES', cats=cats,
               balls=['NO', 'VA', 'US', 'SA', 'KP', 'CN'], ballMoods=['happy', 'happy', 'angry', 'angry', 'angry', 'sad'],
               best=['NO', '21 AÑOS', 'COMO MÁXIMO'], worst=['SA', 'DECAPITACIÓN', 'CON ESPADA'], ask='¿Y EN TU PAÍS QUÉ TE PARECE? ¡COMENTA!', head='PENA MÁXIMA')
    intro = ['En Noruega, por el peor atentado de su historia, la pena máxima fue de veintiún años. En Arabia Saudí todavía decapitan con espada. Y en el Vaticano... ni siquiera existe la cadena perpetua. Hoy vemos la pena más dura que te pueden poner en cada uno de los ciento noventa y siete países.',
             'Morado: veinticinco años o menos.', 'Verde: más de veinticinco años, pero sin perpetua.', 'Amarillo: cadena perpetua.',
             'Naranja: pena de muerte... que ya no se usa.', 'Y rojo: pena de muerte. ¡Vamos!']
    outro = ['¿Te parece justa la pena de tu país? ¡Comenta!']
    return dict(key='pen', narr=NARR, C=C, T=T, cfg=cfg, intro=intro, outro=outro)

if __name__ == '__main__':
    S = pen(); from collections import Counter
    print(Counter(c['st'] for c in S['C']))
    n = sum(len(c['say']) + 1 for c in S['C']) + sum(len(x) + 1 for x in S['intro'] + S['outro'])
    t = sum(len(x[1]) + 1 for x in S['T'].values())
    print('narrador', n, 'voces', t, 'total', n + t)
    miss = [c for c in list(A) + list(B) + list(Y) if c not in ORDER]; print('no en ORDER', miss)

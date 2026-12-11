# bmc = ¿Cuántas horas trabajas para comprar un Big Mac? (país por país)
import sys
sys.path.insert(0, '/home/claude/atlas-render/mcd2')
from videos_b import cat, nm, V, NARR, GREEN, YEL, ORA, RED, GRAY, PUR
from bmc_data import P, W, NOMC, ORDER
from num2words import num2words

def w(n): return num2words(int(n), lang='es')
def wf(n):  # número con "un" delante de sustantivo
    s = w(n)
    return s[:-3] + 'ún' if s.endswith('veintiuno') else (s[:-1] if s.endswith('uno') else s)

# moneda: (singular, plural, femenino)
CUR = {'EUR': ('euro', 'euros', 0), 'USD': ('dólar', 'dólares', 0), 'GBP': ('libra', 'libras', 1), 'CHF': ('franco suizo', 'francos suizos', 0),
       'NOK': ('corona noruega', 'coronas noruegas', 1), 'SEK': ('corona sueca', 'coronas suecas', 1), 'DKK': ('corona danesa', 'coronas danesas', 1),
       'UYU': ('peso uruguayo', 'pesos uruguayos', 0), 'COP': ('peso colombiano', 'pesos colombianos', 0), 'ILS': ('séquel', 'séqueles', 0),
       'CRC': ('colón', 'colones', 0), 'TRY': ('lira turca', 'liras turcas', 1), 'MXN': ('peso mexicano', 'pesos mexicanos', 0),
       'PLN': ('esloti', 'eslotis', 0), 'AUD': ('dólar australiano', 'dólares australianos', 0), 'ARS': ('peso argentino', 'pesos argentinos', 0),
       'CAD': ('dólar canadiense', 'dólares canadienses', 0), 'SGD': ('dólar de Singapur', 'dólares de Singapur', 0), 'CZK': ('corona checa', 'coronas checas', 1),
       'CLP': ('peso chileno', 'pesos chilenos', 0), 'LBP': ('libra libanesa', 'libras libanesas', 1), 'HUF': ('florín', 'florines', 0),
       'HNL': ('lempira', 'lempiras', 0), 'AED': ('dírham', 'dírhams', 0), 'NZD': ('dólar neozelandés', 'dólares neozelandeses', 0),
       'NIO': ('córdoba', 'córdobas', 0), 'SAR': ('riyal', 'riyales', 0), 'PEN': ('sol', 'soles', 0), 'QAR': ('riyal', 'riyales', 0),
       'BHD': ('dinar', 'dinares', 0), 'BRL': ('real', 'reales', 0), 'MDL': ('leu', 'lei', 0), 'KWD': ('dinar', 'dinares', 0),
       'VES': ('bolívar', 'bolívares', 0), 'GTQ': ('quetzal', 'quetzales', 0), 'AZN': ('manat', 'manats', 0), 'THB': ('bat', 'bats', 0),
       'RON': ('leu', 'lei', 0), 'OMR': ('rial', 'riales', 0), 'CNY': ('yuan', 'yuanes', 0), 'PKR': ('rupia', 'rupias', 1),
       'KRW': ('won', 'wones', 0), 'MYR': ('ringgit', 'ringgits', 0), 'JOD': ('dinar', 'dinares', 0), 'ZAR': ('rand', 'rands', 0),
       'UAH': ('grivna', 'grivnas', 1), 'HKD': ('dólar de Hong Kong', 'dólares de Hong Kong', 0), 'JPY': ('yen', 'yenes', 0),
       'VND': ('dong', 'dongs', 0), 'EGP': ('libra egipcia', 'libras egipcias', 1), 'PHP': ('peso filipino', 'pesos filipinos', 0),
       'INR': ('rupia', 'rupias', 1), 'TWD': ('dólar taiwanés', 'dólares taiwaneses', 0), 'IDR': ('rupia', 'rupias', 1),
       'GEL': ('lari', 'laris', 0), 'RSD': ('dinar', 'dinares', 0), 'MAD': ('dírham', 'dírhams', 0), 'BND': ('dólar de Brunéi', 'dólares de Brunéi', 0),
       'PYG': ('guaraní', 'guaraníes', 0), 'DOP': ('peso dominicano', 'pesos dominicanos', 0), 'TTD': ('dólar de Trinidad', 'dólares de Trinidad', 0),
       'FJD': ('dólar fiyiano', 'dólares fiyianos', 0), 'WST': ('tala', 'talas', 0), 'SRD': ('dólar surinamés', 'dólares surinameses', 0),
       'MUR': ('rupia', 'rupias', 1)}
SHORT = {'EUR': '€', 'USD': '$', 'GBP': '£', 'CHF': 'francos', 'ARS': 'pesos', 'COP': 'pesos', 'CLP': 'pesos', 'MXN': 'pesos', 'UYU': 'pesos',
         'PHP': 'pesos', 'DOP': 'pesos', 'LBP': 'libras', 'EGP': 'libras', 'IDR': 'rupias', 'INR': 'rupias', 'PKR': 'rupias', 'MUR': 'rupias',
         'VND': 'dongs', 'KRW': 'wones', 'JPY': 'yenes', 'VES': 'bolívares', 'CRC': 'colones', 'HUF': 'florines', 'PYG': 'guaraníes',
         'BRL': 'reales', 'PEN': 'soles', 'CNY': 'yuanes', 'TRY': 'liras', 'RSD': 'dinares', 'KWD': 'dinares', 'BHD': 'dinares', 'JOD': 'dinares',
         'SAR': 'riyales', 'QAR': 'riyales', 'OMR': 'riales', 'AED': 'dírhams', 'MAD': 'dírhams', 'THB': 'bats', 'GEL': 'laris', 'ZAR': 'rands',
         'UAH': 'grivnas', 'NOK': 'coronas', 'SEK': 'coronas', 'DKK': 'coronas', 'CZK': 'coronas', 'PLN': 'eslotis', 'RON': 'lei', 'MDL': 'lei',
         'NIO': 'córdobas', 'HNL': 'lempiras', 'GTQ': 'quetzales', 'ILS': 'séqueles', 'AZN': 'manats', 'MYR': 'ringgits', 'TWD': 'dólares',
         'HKD': 'dólares', 'AUD': 'dólares', 'CAD': 'dólares', 'NZD': 'dólares', 'SGD': 'dólares', 'BND': 'dólares', 'TTD': 'dólares',
         'FJD': 'dólares', 'SRD': 'dólares', 'WST': 'talas'}

def price_say(lp, cur):
    s, p, fem = CUR[cur]
    ent = int(lp + 1e-9); dec = int(round((lp - ent) * 100))
    if ent == 1: base = ('una ' if fem else 'un ') + s
    else:
        n = wf(ent) if not fem else w(ent).replace('ientos', 'ientas').replace('uno', 'una').replace('ún', 'una')
        base = n + ' ' + p
    if dec: base += ' con ' + w(dec)
    return base

def fmt(n):
    if n >= 1000: return f'{int(round(n)):,}'.replace(',', '.')
    return (f'{n:.2f}'.rstrip('0').rstrip('.')).replace('.', ',')

# horas por hora de sueldo en los países sin sueldo mínimo legal (USD/h, aprox.: convenios o sueldo más bajo habitual)
HW = {'IT': 10.4, 'CH': 30.0, 'LI': 25.0, 'AT': 11.6, 'DK': 20.0, 'NO': 20.0, 'SE': 15.0, 'FI': 13.0, 'AE': 1.6, 'BH': 1.6, 'SG': 8.0, 'BN': 2.2}

def hours(c):
    usd = P[c][2]
    if c in HW: return usd / HW[c]
    return usd / (W[c] / 173.33)

def h_say(h):
    if h < 1:
        return f'{wf(int(round(h * 60)))} minutos'
    if h > 300: return f'unos {w(round(h / 173.33))} meses'
    if h > 40: return f'{w(round(h))} horas'
    q = round(h * 4) / 4; e = int(q); fr = q - e
    casi = fr == 0.75
    if casi: e += 1; fr = 0
    hs = ('casi ' if casi else '') + ('una hora' if e == 1 else f'{wf(e)} horas')
    if fr == 0.5: hs += ' y media'
    elif fr == 0.25: hs += ' y cuarto'
    return hs

def h_card(h):
    if h < 1: return f'{int(round(h * 60))} MIN'
    if h > 300: return f'{round(h / 173.33)} MESES'
    return (f'{h:.1f}'.replace('.', ',') + ' H') if h < 10 else f'{round(h)} H'

def bmc():
    def st(c):
        if c not in P: return 'X'
        h = hours(c)
        return 'E' if h < 0.5 else 'D' if h < 1 else 'C' if h < 3 else 'B' if h < 8 else 'A'
    cats = [cat('E', 'MENOS DE 30 MINUTOS', '-30 MIN', PUR, '#5e2ca5', 'happy'),
            cat('D', 'DE 30 MINUTOS A 1 HORA', '-1 H', GREEN, '#17803d', 'happy'),
            cat('C', 'DE 1 A 3 HORAS', '1–3 H', YEL, '#b38e00', 'happy'),
            cat('B', 'DE 3 A 8 HORAS', '3–8 H', ORA, '#b35a0c', 'angry'),
            cat('A', 'MÁS DE UN DÍA', '+1 DÍA', RED, '#a51f1f', 'sad'),
            cat('X', "NO HAY McDONALD'S", 'NO HAY', GRAY, '#5c5475', 'sad')]
    nox = ["no hay McDonald's.", 'ni un McDonald\'s.', 'sin Big Mac.', 'nada.', 'tampoco.', 'aquí no hay.']
    XX = {  # comentarios en países con McDonald's
        'US': '¡Y aquí nació el Big Mac, en 1967!', 'CA': 'Y aquí McDonald\'s inventó el McLobster.',
        'MX': 'Y eso que el sueldo mínimo ha subido muchísimo.', 'AR': 'Con tanta inflación, aquí los precios cambian casi cada mes.',
        'VE': '¡Con el sueldo mínimo oficial harían falta nueve meses! Aunque con los bonos, la gente cobra bastante más.',
        'CO': '¡De los Big Mac más caros del mundo en dólares!',
        'CH': '¡El Big Mac más caro del mundo! Pero con el sueldo mínimo de Ginebra, se paga en un momento.',
        'LB': '¡Por una hamburguesa! Con la crisis, la libra ya casi no vale nada.',
        'ID': '¡Y aun así es de los más baratos del mundo: dos dólares y medio!',
        'VN': '¡Aquí todos son millonarios... en dongs!',
        'KR': 'Con uno de los sueldos mínimos más altos de Asia.',
        'IN': 'Pero aquí no es de ternera: es el Maharaja Mac, de pollo.', 'GE': '¡El sueldo mínimo legal es de veinte laris al mes... y no se ha tocado desde 1999!',
        'JP': 'Uno de los Big Mac más baratos de los países ricos.', 'NO': '¡Ocho dólares! Pero allí los sueldos también son de los más altos.',
        'UY': '¡El más caro de Sudamérica!', 'AU': '¡Y con uno de los sueldos mínimos más altos del mundo!',
        'NZ': '¡De los que menos tiempo necesitan del mundo!', 'LU': 'Con el sueldo mínimo más alto del planeta.',
        'TW': '¡El Big Mac más barato del mundo en dólares!', 'EG': 'Y la libra egipcia no para de caer.',
        'PK': '¡Medio día de trabajo por una hamburguesa!', 
        
        'TR': 'Y el precio sube cada pocos meses por la inflación.', 'BR': 'Y ojo, que el menú completo cuesta casi el doble.',
        'ES': 'De los Big Mac más baratos de Europa occidental.', 'DE': 'Aunque aquí bajaron el IVA de la comida en 2026.',
        'FR': 'Y con el menú, más de nueve euros.', 'IT': 'Aquí no hay sueldo mínimo: lo fijan los convenios.',
        'SE': 'Aquí no hay sueldo mínimo: también por convenio.', 'DK': 'Sin sueldo mínimo... pero con sueldos altísimos.',
        'AE': 'Aquí no hay sueldo mínimo: contamos lo que cobran los que menos ganan.', 'SG': 'Aquí no hay sueldo mínimo general.',
        'CN': 'Aquí McDonald\'s se llama "Arcos Dorados".', 'NI': 'De los más caros de Centroamérica para su sueldo.',
        'WS': 'En medio del Pacífico, todo llega en barco.', 'MA': 'Uno de los pocos McDonald\'s de África.', 'ZA': 'El país de África con más McDonald\'s.',
        'PH': 'Aquí el rey no es McDonald\'s... ¡es Jollibee!', 'MY': 'Aquí lo llaman "Mekdi".', 'QA': 'Y es uno de los países más ricos del mundo.',
        'IL': 'Con McDonald\'s kosher, que cierran en sábado.', 'UA': 'Y siguen abiertos a pesar de la guerra.', 'TH': 'Aquí el Ronald McDonald saluda con las manos juntas.',
        'EC': 'En dólares, porque allí usan el dólar.',
        'SV': 'También en dólares.', 'PA': 'En dólares, como en Ecuador.', 'GB': 'Y con un sueldo mínimo de los más altos.'}
    XN = {  # países sin McDonald's
        'RU': '!se fue en 2022. Ahora tienen una copia: "Vkusno i tochka", que significa "rico y punto".', 'BY': '!se fue en 2022, junto con Rusia.',
        'KZ': '!se fue en 2023.', 'LK': '!se fue en 2024.', 'IS': '!se fue en 2009... y el último Big Mac sigue expuesto en una vitrina, ¡sin pudrirse!',
        'BO': '!se fue en 2002. Los bolivianos prefirieron sus salteñas.', 'JM': '!se fue en 2005.', 'BB': '!se fue en 1990.',
        'ME': '!se fue en 2007.', 'MK': '!se fue en 2013.', 'SM': '!se fue en 2019.', 'BA': '!se fue en 2022.',
        'CU': '!solo hay uno... ¡en la base americana de Guantánamo!', 'KP': '!nada. Aquí ni hamburguesas americanas, ni nada.',
        'IR': '!no hay. Pero tienen una copia: "Mash Donald\'s".', 'VA': '!no hay... ¡pero hay uno a pocos metros de la plaza de San Pedro!',
        'NG': '!¡doscientos millones de personas y ni un McDonald\'s!', 'KE': '!ni uno. Aquí manda KFC.', 'GH': '!tampoco. También gana KFC.',
        'ET': '!ni uno, en un país de más de cien millones.', 'BD': '!ni uno, en un país de ciento setenta millones.', 'MN': '!no hay. Pero sí KFC.',
        'IQ': '!no hay... aunque hay muchos con nombre parecido.', 'AF': '!nada.', 'YE': '!nada.', 'KH': '!no hay. Aquí ganó Burger King.',
        'LA': '!no hay.', 'MM': '!no hay.', 'NP': '!no hay.', 'TN': '!no hay.', 'DZ': '!no hay. Y es el país más grande de África.',
        'AL': '!no hay. Uno de los pocos de Europa.', 'AM': '!no hay.', 'UZ': '!no hay... aunque lleva años prometiéndolo.', 'XK': '!no hay.', 'AO': '!no hay. Pero sí KFC.', 'NA': '!no hay. Pero también tiene KFC.', 'UG': '!no hay. Otra vez gana KFC.', 'CD': '!ni uno, en un país de más de cien millones.', 'TZ': '!ni uno, en un país de casi setenta millones.', 'CI': '!no hay. Pero sí Burger King.'}
    T = {'CH': (V['DE'], '¡Tenemos el Big Mac más caro del planeta! Pero aquí se paga con menos de veinte minutos de trabajo.'),
         'AR': (V['AR'], '¡Ocho mil setecientos pesos, che! Acá para comprarte una hamburguesa necesitás un fajo de billetes.'),
         'US': (V['US'], '¡Aquí nació el Big Mac! Y aun así, los australianos lo pagan más rápido que nosotros.'),
         'MX': (V['MX'], '¡Dos horas de chamba por una hamburguesa, güey! Mejor me echo unos tacos al pastor.'),
         'ES': (V['ES'], '¡Treinta y nueve minutos, tío! Y eso que aquí el Big Mac es de los más baratos de Europa.'),
         'IN': (V['IN'], '¡Aquí no hay Big Mac de ternera! Lo hacemos de pollo... ¡el Maharaja Mac!'),
         'JP': (V['JP'], '¡Quinientos yenes! Barato, rápido... ¡y te lo sirven con una reverencia!'),
         'AU': (V['AU'], '¡Veintitrés minutos de trabajo, mate! Aquí lo llamamos Macca\'s.'),
         'BR': (V['BR'], '¡Veintitrés reales con noventa! Más de dos horas y media... ¡prefiero una picanha!'),
         'GB': (V['GB'], 'Siete dólares y cuarenta... pero lo pagamos en veintiséis minutos. ¡Brilliant!'),
         'FR': (V['FR'], '¡Aquí no es Big Mac... es "le Big Mac"! Y en París, ¡más caro!'),
         'IT': (V['IT'], '¿Big Mac? ¡En el país de la pizza, mejor una margarita!'),
         'CN': (V['CN'], '¡Veintiséis yuanes y medio! Y en China, a McDonald\'s lo llamamos "Arcos Dorados".'),
         'RU': (V['RU'], 'McDonald\'s se fue en 2022... ¡pero ahora tenemos "rico y punto"!'),
         'IR': (V['IR'], '¿McDonald\'s? Aquí tenemos "Mash Donald\'s". ¡Casi igual... pero no!'),
         'NG': (V['AF'], '¡Somos doscientos millones y ni un McDonald\'s! Aquí el rey es el arroz jollof.'),
         'IS': (V['IS'], '¡Nuestro último Big Mac es de 2009... y sigue en una vitrina, sin pudrirse!'),
         'KP': (V['KP'], '¿McDonald\'s? Aquí tenemos "pan doble con carne". Siguiente.'),
         'CU': (V['CU'], '¿Un Big Mac en Cuba? ¡Solo en Guantánamo, asere... y allí no entra nadie!'),
         'VA': (V['VA'], 'En el Vaticano no hay McDonald\'s... ¡pero a cien metros de San Pedro, sí!'),
         'CA': (V['CA'], '¡Media hora de trabajo! Y aquí tenemos el McLobster, ¡con langosta!'),
         'JM': (V['JM'], 'McDonald\'s se fue en 2005... ¡nuestro pollo jerk le ganó la batalla!'),
         'RS': (V['BALK'], '¡Quinientos ochenta dinares! Más de tres horas... ¡mejor una pljeskavica!')}
    BIG = {'LB', 'ID', 'VN', 'CO', 'PY', 'AR', 'KR', 'CL', 'VE', 'CR', 'HU', 'PK', 'JP'}
    C = []; rot = 0
    for c in ORDER:
        s = st(c)
        if s == 'X':
            x = XN.get(c, '')
            say = f'{nm(c)}: ' + (x[1:] if x.startswith('!') else nox[rot % len(nox)]); rot += 1
            sub = NOMC.get(c, 'Sin restaurantes')
            C.append(dict(c=c, st=s, val=0, v='NO HAY', vs='NO HAY', sub=sub, say=say)); continue
        lp, cur, usd, src = P[c]; h = hours(c)
        say = f'{nm(c)}: {price_say(lp, cur)}... {h_say(h)} de trabajo.'
        if c in XX: say += ' ' + XX[c]
        if c == 'VE': say = f'{nm(c)}: {price_say(lp, cur)}... ' + XX['VE']
        sub = f'{fmt(lp)} {SHORT[cur]} · ' + f'{usd:.2f}'.replace('.', ',') + ' $'
        if c in HW: sub += ' · sueldo aprox.'
        elif src == 'A': sub += ' · precio aprox.'
        row = dict(c=c, st=s, val=round(h, 3), v=h_card(h), vs=h_card(h), sub=sub, say=say)
        if c in BIG: row['big'] = [fmt(lp), CUR[cur][1].upper()]
        C.append(row)
    cfg = dict(title='¿CUÁNTO TRABAJAS POR UN BIG MAC?', icon='burger', t1='¿CUÁNTO TRABAJAS', t2='POR UN BIG MAC?', badge='197 PAÍSES', cats=cats,
               balls=['CH', 'US', 'AR', 'LB', 'VE', 'NG'], ballMoods=['happy', 'happy', 'angry', 'sad', 'sad', 'sad'],
               best=['CH', '18 MINUTOS', 'DE TRABAJO'], worst=['VE', '9 MESES', 'CON EL MÍNIMO'], ask='¿CUÁNTO CUESTA EN TU PAÍS? ¡COMENTA!', head='BIG MAC')
    intro = ['El Big Mac más caro del mundo está en Suiza... y aun así, allí se paga con menos de veinte minutos de trabajo. En Venezuela, con el sueldo mínimo, harían falta... ¡nueve meses! Hoy revisamos los ciento noventa y siete países: lo que cuesta un Big Mac en su moneda, y cuánto tienes que trabajar para comprarlo.',
             'Morado: menos de media hora.', 'Verde: menos de una hora.', 'Amarillo: de una a tres horas.', 'Naranja: de tres a ocho horas.', 'Rojo: ¡más de un día!',
             "Y gris... ¡no hay McDonald's! ¡Vamos!"]
    outro = ['¿Cuánto cuesta un Big Mac en tu ciudad? ¡Comenta!']
    return dict(key='bmc', narr=NARR, C=C, T=T, cfg=cfg, intro=intro, outro=outro)

if __name__ == '__main__':
    S = bmc()
    from collections import Counter
    print(Counter(c['st'] for c in S['C']))
    n = sum(len(c['say']) + 1 for c in S['C']) + sum(len(x) + 1 for x in S['intro'] + S['outro'])
    t = sum(len(x[1]) + 1 for x in S['T'].values())
    print('narrador', n, 'talkers', t, 'total', n + t)
    for c in S['C']:
        if c['c'] in ('CH', 'AR', 'VE', 'LB', 'ES', 'NZ', 'GE', 'KR', 'KW', 'BH', 'RU', 'ZW', 'IN', 'GB', 'BG'): print(c['c'], c['v'], '|', c['sub'], '|', c['say'])

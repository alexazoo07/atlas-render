# tkt = ¿Dónde está prohibido TikTok?   iai = ¿Dónde está prohibida la IA?
import sys
sys.path.insert(0, '/home/claude/atlas-render/mcd2')
from videos_b import rows, cat, nm, V, NARR, GREEN, YEL, ORA, RED, GRAY, PUR

def tkt():
    A = set('IN AF IR UZ JO SO KG'.split()); Cc = set('US NP AL PK GA SN ID'.split())
    B = set('CA GB AU NZ FR BE NL DK NO TW'.split()); E = {'CN'}; Xs = {'KP'}
    def st(c): return 'A' if c in A else 'C' if c in Cc else 'B' if c in B else 'E' if c in E else 'X' if c in Xs else 'D'
    cats = [cat('D', 'SE PUEDE USAR', 'SÍ', GREEN, '#17803d', 'happy'),
            cat('B', 'PROHIBIDO EN EL GOBIERNO', 'GOBIERNO', ORA, '#b35a0c', 'angry'),
            cat('C', 'LO PROHIBIÓ... Y VOLVIÓ', 'VOLVIÓ', YEL, '#b38e00', 'happy'),
            cat('E', 'TIENE SU PROPIO TIKTOK', 'DOUYIN', PUR, '#5e2ca5', 'happy'),
            cat('X', 'SIN INTERNET', 'SIN RED', GRAY, '#5c5475', 'sad'),
            cat('A', 'PROHIBIDO', 'PROHIBIDO', RED, '#a51f1f', 'sad')]
    phr = {'D': ['se puede usar.', 'sí.', 'sin problema.', 'adelante.'], 'B': ['prohibido en los móviles del gobierno.', 'fuera de los móviles del gobierno.'],
           'C': ['lo prohibió... y volvió.'], 'E': ['tiene su propio TikTok.'], 'X': ['sin internet.'], 'A': ['¡prohibido!']}
    X = {'US': '!lo prohibió... ¡y volvió! En enero de 2025 se apagó unas horas. Ahora lo controla una empresa americana.',
         'IN': '!¡prohibido! Desde 2020. Tenía más de doscientos millones de usuarios... y se quedaron sin él de un día para otro.',
         'CN': '!tiene su propio TikTok: Douyin. Del mismo dueño... pero con otras normas.',
         'KP': '!sin internet. Aquí ni TikTok ni nada.', 'AF': 'Desde 2022: los talibanes dicen que corrompe a los jóvenes.',
         'IR': 'Bloqueado, como casi todas las redes sociales.', 'UZ': 'Desde 2021, por su ley de datos personales.',
         'JO': 'Desde 2022, tras unas protestas.', 'SO': 'Desde 2023.', 'KG': 'Desde 2024: dicen que es malo para los niños.',
         'NP': 'Nueve meses sin TikTok, hasta 2024.', 'AL': 'Un año entero sin TikTok, hasta 2026.', 'PK': '¡Y no una vez... varias!',
         'GA': 'Ocho meses sin redes sociales, en 2026.', 'SN': 'En 2023, en plenas protestas.', 'ID': 'Una semana, en 2018.',
         'TW': 'Y en todo el sector público.', 'BR': 'Uno de los países que más lo usa del mundo.', 'DK': 'Y quiere prohibir las redes a los menores de quince.',
         'NO': 'Y quiere subir la edad mínima para las redes a quince.', 'BE': 'Desde 2023.', 'NL': 'Los funcionarios, sin TikTok.',
         'NZ': '!prohibido en los móviles del Parlamento.', 'BY': 'Aunque con mucha censura.', 'TM': 'Aunque aquí internet está muy vigilado.',
         'BD': 'Aunque ha tenido cortes de internet.', 'ET': 'Aunque con cortes de internet en algunas regiones.', 'MM': 'Aunque con internet muy controlado.'}
    T = {'US': (V['US'], '¡Estuvimos a punto de quedarnos sin TikTok! Ahora lo controlan empresas americanas... y aquí seguimos bailando.'),
         'MX': (V['MX'], '¡Aquí TikTok es religión, güey! Hasta las recetas de la abuela salen de ahí.'),
         'ES': (V['ES'], '¡Se puede usar, tío! Pero el gobierno quiere quitárselo a los menores de dieciséis.'),
         'IN': (V['IN'], '¡Teníamos más de doscientos millones de usuarios... y nos lo quitaron en una noche! Ahora estamos todos en Reels y Shorts.'),
         'CN': (V['CN'], 'Aquí no hay TikTok... ¡tenemos Douyin! Y los niños, máximo cuarenta minutos al día.'),
         'KP': (V['KP'], '¿TikTok? Aquí el único vídeo que se ve es el del líder. Siguiente.'),
         'BR': (V['BR'], '¡Aquí se baila todo el día! Brasil es de los países que más TikTok usa del mundo.'),
         'AU': (V['AU'], 'Los mayores podemos usarlo, mate... ¡pero desde 2025 los menores de dieciséis no!'),
         'FR': (V['FR'], 'Aquí se puede usar... pero Francia quiere prohibir las redes a los menores de quince.'),
         'GB': (V['GB'], 'Se puede usar... pero en los móviles del gobierno, prohibido desde 2023.'),
         'AR': (V['AR'], '¡Se puede usar, che! Y acá los que más bailan son los abuelos.'),
         'RU': (V['RU'], 'Se puede usar... pero desde 2022 solo vemos vídeos viejos de fuera.'),
         'IT': (V['IT'], '¡Se puede usar! Pero si tu nonna se entera de cuántas horas lo usas...'),
         'DE': (V['DE'], 'Se puede usar. Pero aquí lo vigilan con lupa. Todo muy alemán.'),
         'NG': (V['AF'], '¡Aquí TikTok va a tope! Y nuestros bailes se hacen virales en todo el mundo.'),
         'IR': (V['IR'], 'Aquí está bloqueado... pero media juventud lo usa con VPN.'),
         'JP': (V['JP'], 'Se puede usar... ¡y aquí los bailes de TikTok salen hasta en la tele!'),
         'CA': ('N2lVS1w4EtoT3dr4eOWO', 'Se puede usar... pero en los móviles del gobierno, ¡nada de bailes!'),
         'VA': (V['VA'], '¿TikTok en el Vaticano? Se puede... ¡pero aquí el baile más movido es el del incienso!')}
    SUB = {'_D': 'Disponible', '_B': 'Prohibido en móviles del gobierno', '_C': 'Bloqueado una temporada', '_E': 'Solo Douyin', '_X': 'Sin internet para la población',
           '_A': 'Bloqueado en todo el país', 'IN': 'Prohibido desde 2020', 'AF': 'Prohibido desde 2022', 'UZ': 'Bloqueado desde 2021', 'JO': 'Bloqueado desde 2022',
           'SO': 'Prohibido desde 2023', 'KG': 'Prohibido desde 2024', 'US': 'Apagón en 2025 · empresa nueva en 2026', 'NP': 'Bloqueado 2023 – 2024',
           'AL': 'Bloqueado 2025 – 2026', 'PK': 'Bloqueado varias veces', 'GA': 'Redes suspendidas en 2026', 'SN': 'Suspendido en 2023', 'ID': 'Bloqueado una semana en 2018',
           'AU': 'Prohibido a menores de 16 desde 2025', 'RU': 'Sin vídeos nuevos de fuera desde 2022', 'CN': 'Douyin, del mismo dueño'}
    VT = {'D': ('SÍ', 'SÍ'), 'B': ('GOBIERNO', 'MEDIO'), 'C': ('VOLVIÓ', 'SÍ'), 'E': ('DOUYIN', 'NO'), 'X': ('SIN RED', 'NO'), 'A': ('PROHIBIDO', 'NO')}
    C = rows(st, phr, X, SUB, VT)
    cfg = dict(title='¿DÓNDE ESTÁ PROHIBIDO TIKTOK?', icon='phone', t1='¿DÓNDE ESTÁ', t2='PROHIBIDO TIKTOK?', badge='197 PAÍSES', cats=cats,
               balls=['US', 'BR', 'MX', 'IN', 'CN', 'AF'], ballMoods=['happy', 'happy', 'happy', 'sad', 'happy', 'angry'],
               best=['BR', 'DE LOS QUE MÁS', 'LO USAN'], worst=['IN', 'PROHIBIDO', 'DESDE 2020'], ask='¿CUÁNTAS HORAS USAS TIKTOK? ¡COMENTA!', head='TIKTOK')
    intro = ['India, el país con más usuarios de TikTok del mundo, lo prohibió de un día para otro... y Estados Unidos estuvo a punto de hacer lo mismo. Hoy revisamos los ciento noventa y siete países, uno por uno.',
             'Verde: se puede usar.', 'Naranja: prohibido en los móviles del gobierno.', 'Amarillo: lo prohibió... y volvió.', 'Morado: tiene su propio TikTok.', 'Y rojo... ¡prohibido! ¡Vamos!']
    outro = ['¿Cuántas horas al día usas TikTok? ¡Comenta!']
    return dict(key='tkt', narr=NARR, C=C, T=T, cfg=cfg, intro=intro, outro=outro)

def iai():
    A = set('CN KP'.split()); Xs = set('RU BY IR SY CU VE'.split()); Cc = set('US AU TW KR IT CZ BE CA NL IN'.split())
    def st(c): return 'A' if c in A else 'X' if c in Xs else 'C' if c in Cc else 'D'
    cats = [cat('D', 'IA DISPONIBLE', 'SÍ', GREEN, '#17803d', 'happy'),
            cat('C', 'PROHÍBE ALGUNA IA', 'RESTRICCIONES', YEL, '#b38e00', 'angry'),
            cat('X', 'LAS EMPRESAS NO LA OFRECEN', 'NO LLEGA', GRAY, '#5c5475', 'sad'),
            cat('A', 'BLOQUEADA POR EL GOBIERNO', 'BLOQUEADA', RED, '#a51f1f', 'sad')]
    phr = {'D': ['disponible.', 'sí.', 'sin problema.', 'adelante.'], 'C': ['con restricciones.'], 'X': ['no disponible.'], 'A': ['¡bloqueada!']}
    X = {'US': '!con restricciones. Aquí nacieron ChatGPT, Gemini y Claude... pero DeepSeek, prohibido en el gobierno.',
         'CN': 'ChatGPT, Gemini y Claude, fuera. Pero tiene sus propias IA, como DeepSeek.', 'KP': 'Aquí casi no hay internet.',
         'RU': 'Las empresas no la ofrecen... y tiene su propia IA: GigaChat.', 'BY': 'Igual que Rusia.', 'IR': 'Por las sanciones.',
         'SY': 'Las sanciones se levantaron en 2025... pero la IA todavía no ha llegado.', 'CU': 'Por las sanciones.', 'VE': 'Ni ChatGPT ni Claude.',
         'IT': '!con restricciones. Bloqueó ChatGPT un mes en 2023... y luego, DeepSeek.', 'AU': 'DeepSeek, prohibido en el gobierno desde 2025.',
         'TW': 'DeepSeek, fuera de todo el sector público.', 'KR': 'DeepSeek, bloqueado en el ejército.', 'CZ': 'DeepSeek, fuera de la administración.',
         'BE': 'DeepSeek, fuera de los móviles del gobierno.', 'CA': 'DeepSeek, bloqueado en los móviles del gobierno.', 'NL': 'Los funcionarios, sin DeepSeek.',
         'IN': 'Hacienda prohibió ChatGPT y DeepSeek en sus ordenadores.', 'FR': 'Y tiene su propia IA: Mistral.', 'GB': 'Aquí nació DeepMind, la de Google.',
         'AE': '¡Tiene hasta un ministro de inteligencia artificial!', 'AL': '¡Y tiene una ministra hecha con IA: Diella!', 'EE': 'Uno de los países más digitales del mundo.',
         'SA': 'Invirtiendo miles de millones en IA.', 'IL': 'Uno de los países con más empresas de IA.', 'SG': 'Y con su propio plan nacional de IA.',
         'IE': 'Aquí tienen sus sedes europeas medio Silicon Valley.', 'ES': 'Y con la ley de IA europea, la primera del mundo.'}
    T = {'US': (V['US'], '¡Aquí nacieron ChatGPT, Gemini y Claude! Pero DeepSeek, en el gobierno... ¡ni hablar!'),
         'CN': (V['CN'], 'ChatGPT aquí está bloqueado... ¡pero tenemos DeepSeek, que asustó a medio Silicon Valley!'),
         'RU': (V['RU'], 'ChatGPT aquí no funciona... ¡así que tenemos nuestra propia IA, GigaChat!'),
         'KP': (V['KP'], '¿Inteligencia artificial? Aquí la única inteligencia es la del líder. Siguiente.'),
         'IT': (V['IT'], '¡Fuimos el primer país en bloquear ChatGPT, en 2023! Un mes... y volvió.'),
         'MX': (V['MX'], '¡Aquí la IA hace hasta los deberes, güey! Bueno... que no se entere la maestra.'),
         'ES': (V['ES'], '¡Disponible, tío! Y ojo: Europa tiene la primera ley de inteligencia artificial del mundo.'),
         'IN': (V['IN'], '¡Somos de los países que más usan ChatGPT del mundo! Pero en Hacienda, prohibido.'),
         'FR': (V['FR'], 'Disponible... ¡y aquí tenemos nuestra propia IA: Mistral!'),
         'GB': (V['GB'], 'Disponible... y en Londres nació DeepMind, la inteligencia artificial de Google.'),
         'CU': (V['CU'], 'Aquí ni ChatGPT ni nada, asere... ¡por las sanciones!'),
         'IR': (V['IR'], 'Las empresas no nos ofrecen sus IA, por las sanciones... pero los estudiantes se las arreglan.'),
         'JP': (V['JP'], 'Disponible... ¡y aquí los robots ya trabajan hasta en los hoteles!'),
         'AU': (V['AU'], 'Disponible, mate... pero DeepSeek, fuera de los ordenadores del gobierno.'),
         'AR': (V['AR'], '¡Disponible, che! Le pregunto hasta cómo hacer el asado.'),
         'DE': (V['DE'], 'Disponible, pero con la ley de IA europea. Todo muy regulado.'),
         'NG': (V['AF'], '¡Disponible! Y aquí los jóvenes ya montan negocios con la IA.'),
         'VA': (V['VA'], 'En el Vaticano la IA está permitida... pero el Papa pide usarla con ética.')}
    SUB = {'_D': 'ChatGPT, Gemini y Claude disponibles', '_C': 'Prohíbe alguna IA en el gobierno', '_X': 'ChatGPT y Claude no llegan', '_A': 'Bloqueada por el gobierno',
           'CN': 'Usa sus propias IA (DeepSeek)', 'KP': 'Sin internet para la población', 'RU': 'Usa su propia IA (GigaChat)', 'IR': 'Por las sanciones de EE. UU.',
           'CU': 'Por las sanciones de EE. UU.', 'SY': 'Sanciones levantadas en 2025', 'IT': 'Bloqueó ChatGPT en 2023 y DeepSeek en 2025',
           'US': 'Cuna de ChatGPT · DeepSeek prohibido en el gobierno', 'AL': 'Ministra virtual: Diella', 'AE': 'Ministro de IA desde 2017', 'FR': 'Su propia IA: Mistral',
           'IN': 'ChatGPT y DeepSeek, fuera de Hacienda'}
    VT = {'D': ('SÍ', 'SÍ'), 'C': ('LIMITADA', 'MEDIO'), 'X': ('NO LLEGA', 'NO'), 'A': ('BLOQUEADA', 'NO')}
    C = rows(st, phr, X, SUB, VT)
    cfg = dict(title='¿DÓNDE ESTÁ PROHIBIDA LA IA?', icon='robot', t1='¿DÓNDE ESTÁ', t2='PROHIBIDA LA IA?', badge='197 PAÍSES', cats=cats,
               balls=['US', 'CN', 'FR', 'RU', 'IR', 'KP'], ballMoods=['happy', 'happy', 'happy', 'angry', 'sad', 'angry'],
               best=['US', 'AQUÍ NACIÓ', 'CHATGPT'], worst=['CN', 'BLOQUEADA', 'PERO TIENE LA SUYA'], ask='¿QUÉ IA USAS TÚ? ¡COMENTA!', head='IA')
    intro = ['En China, ChatGPT está bloqueado... y aun así crearon una inteligencia artificial que asustó a medio Silicon Valley. Hoy revisamos los ciento noventa y siete países: dónde se puede usar la IA, y dónde no.',
             'Verde: disponible.', 'Amarillo: prohíbe alguna IA.', 'Gris: las empresas no la ofrecen.', 'Y rojo... ¡bloqueada! ¡Vamos!']
    outro = ['¿Y tú, qué IA usas? ¡Comenta!']
    return dict(key='iai', narr=NARR, C=C, T=T, cfg=cfg, intro=intro, outro=outro)

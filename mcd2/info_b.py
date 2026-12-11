import json, os
R = '/home/claude/atlas-render/'
def mmss(t): t = int(t); return f'{t//60}:{t%60:02d}'
REG = [('US', 'Norteamérica'), ('GB', 'Europa occidental'), ('PL', 'Europa del Este y los Balcanes'), ('CO', 'Sudamérica'), ('PA', 'Centroamérica'),
       ('CU', 'Caribe'), ('GE', 'Cáucaso, Asia Central y Oriente Medio'), ('IN', 'Sur y Sureste de Asia'), ('AU', 'Oceanía'), ('MA', 'África'), ('VA', 'El Vaticano')]
V = {
 'nav': dict(ch='El Mapa Curioso', folder='Donde esta prohibida la Navidad', name='¿DÓNDE ESTÁ PROHIBIDA LA NAVIDAD?', hook='¿Dónde está prohibida?',
   t=['¿Dónde está PROHIBIDA la Navidad? Los 197 países del mundo', 'En estos países celebrar la Navidad está PROHIBIDO', 'La Navidad en cada país del mundo (en uno te pueden meter en la cárcel)'],
   th=['miniatura-1 (Vaticano vs Corea del Norte)', 'miniatura-2 (PROHIBIDA en Somalia)', 'miniatura-3 (Festivo / Se trabaja / Prohibida)'],
   d='Hay países donde celebrar la Navidad está prohibido… y en alguno te puede costar hasta cinco años de cárcel. Recorremos los 197 países, uno por uno: dónde es festivo, dónde se celebra pero se trabaja, dónde casi no se nota… y dónde está prohibida.\n\nCorea del Norte, Brunéi, Somalia y Tayikistán la prohíben o la persiguen. Filipinas la empieza en septiembre. Y en Japón… se cena pollo frito.\n\n¿En tu país la Navidad es festivo? ¡Comenta!',
   src='Festivos nacionales de cada país (Wikipedia: Observance of Christmas by country) y noticias sobre las prohibiciones de Brunéi y Somalia (2015), Tayikistán (2013) y Corea del Norte. Rusia, Serbia, Georgia, Egipto, Etiopía y otros la celebran el 7 de enero.',
   hs='#navidad #mapas #paises #curiosidades #prohibido #ElMapaCurioso',
   tags='dónde está prohibida la navidad, países donde está prohibida la navidad, navidad prohibida, navidad en el mundo, navidad en cada país, corea del norte navidad, brunei navidad, somalia navidad, tayikistán navidad, navidad en japón kfc, navidad filipinas, festivos del mundo, mapa del mundo, mapas curiosos, curiosidades del mundo, 197 países, countryballs, datos curiosos, El Mapa Curioso'),
 'sbx': dict(ch='El Mapa Curioso', folder='Donde NO hay Starbucks', name='¿DÓNDE NO HAY STARBUCKS?', hook='¿Dónde no hay Starbucks?',
   t=['¿Dónde NO hay Starbucks? Los 197 países del mundo', 'En MÁS DE LA MITAD del mundo no hay ni un Starbucks', 'Starbucks en cada país (Italia no lo tuvo hasta 2018)'],
   th=['miniatura-1 (Estados Unidos vs Etiopía)', 'miniatura-4 (¿Dónde no hay ni uno?)', 'miniatura-2 (2018, llegó por fin a Italia)'],
   d='Starbucks tiene más de 40.000 cafeterías… y aun así, en más de la mitad de los países del mundo no hay ni una. Recorremos los 197 países, uno por uno.\n\nSe fue de Rusia y de Israel. A Italia no llegó hasta 2018. Y en Etiopía, donde nació el café… ni uno.\n\n¿Hay Starbucks en tu ciudad? ¡Comenta!',
   src='Mercados de Starbucks según sus informes del año fiscal 2025 y listas públicas por país (Mappr, Visual Capitalist, noviembre de 2026). Cuba: solo en la base de Guantánamo.',
   hs='#starbucks #mapas #paises #curiosidades #cafe #ElMapaCurioso',
   tags='dónde no hay starbucks, países sin starbucks, starbucks en el mundo, starbucks en cada país, cuántos starbucks hay, starbucks italia, starbucks rusia, starbucks israel, starbucks etiopía, café, mapa del mundo, mapas curiosos, curiosidades del mundo, 197 países, countryballs, datos curiosos, El Mapa Curioso'),
 'rbx': dict(ch='Atlas Loco', folder='Donde esta prohibido Roblox', name='¿DÓNDE ESTÁ PROHIBIDO ROBLOX?', hook='¿Dónde está prohibido?',
   t=['¿Dónde está PROHIBIDO Roblox? Los 197 países del mundo', 'Estos países han BLOQUEADO Roblox', 'Roblox en cada país del mundo (en algunos ya no se puede jugar)'],
   th=['miniatura-1 (Estados Unidos vs Turquía)', 'miniatura-3 (Se juega / Limitado / Prohibido)', 'miniatura-2 (BLOQUEADO en Turquía)'],
   d='Roblox lo juegan más de cien millones de personas al día… pero en algunos países, si entras, te lo encuentras bloqueado. Recorremos los 197 países, uno por uno.\n\nTurquía lo bloqueó en 2024. Después vinieron Catar, Omán, Irak, Palestina y Egipto. Rusia lo bloqueó seis meses… y lo devolvió.\n\n¿Tú juegas a Roblox? ¡Comenta tu usuario!',
   src='Bloqueos de gobiernos y reguladores publicados en prensa (Anadolu, rblxdb, Wikipedia: Censorship of Roblox), situación a noviembre de 2026. Irán y Cuba: sin servicio por las sanciones de EE. UU.',
   hs='#roblox #mapas #paises #curiosidades #prohibido #AtlasLoco',
   tags='dónde está prohibido roblox, países donde roblox está prohibido, roblox prohibido, roblox bloqueado, roblox turquía, roblox rusia, roblox egipto, roblox catar, roblox en el mundo, roblox en cada país, mapa del mundo, mapas curiosos, curiosidades del mundo, 197 países, countryballs, datos curiosos, Atlas Loco'),
 'tbl': dict(ch='Atlas Loco', folder='Donde NO hay Taco Bell', name='¿DÓNDE NO HAY TACO BELL?', hook='¿Dónde no hay Taco Bell?',
   t=['¿Dónde NO hay Taco Bell? Los 197 países del mundo', 'En México NO hay Taco Bell (y fracasó dos veces)', 'Taco Bell en cada país del mundo (España es el número 2)'],
   th=['miniatura-1 (España vs México)', 'miniatura-2 (0 Taco Bell en México)', 'miniatura-3 (+100 / Fracasó / Ni uno)'],
   d='Taco Bell es la cadena de tacos más grande del mundo… pero en México, el país de los tacos, no hay ni uno. Recorremos los 197 países, uno por uno.\n\nEn México fracasó dos veces. España es su mayor mercado fuera de Estados Unidos. Y ahora está llegando a Alemania, Polonia, Emiratos y Grecia.\n\n¿Has probado Taco Bell? ¡Comenta!',
   src='Mercados de Taco Bell según Yum! Brands y prensa especializada (QSR Magazine, Restaurant Business, noviembre de 2026).',
   hs='#tacobell #mapas #paises #curiosidades #tacos #AtlasLoco',
   tags='dónde no hay taco bell, países sin taco bell, taco bell en el mundo, taco bell en cada país, taco bell méxico, taco bell españa, taco bell fracasó en méxico, tacos, mapa del mundo, mapas curiosos, curiosidades del mundo, 197 países, countryballs, datos curiosos, Atlas Loco'),
}

V2 = {
 'tkt': dict(ch='Atlas Loco', folder='Donde esta prohibido TikTok', name='¿DÓNDE ESTÁ PROHIBIDO TIKTOK?', hook='¿Dónde está prohibido?',
   t=['¿Dónde está PROHIBIDO TikTok? Los 197 países del mundo', 'Estos países han PROHIBIDO TikTok (la India, de un día para otro)', 'TikTok en cada país del mundo: dónde se puede usar y dónde no'],
   th=['miniatura-1 (Brasil vs India)', 'miniatura-2 (PROHIBIDO en la India)', 'miniatura-3 (Volvió / -16 años / Prohibido)'],
   d='La India, uno de los países con más usuarios de TikTok, lo prohibió de un día para otro… y Estados Unidos estuvo a punto de hacer lo mismo. Recorremos los 197 países, uno por uno: dónde se puede usar, dónde está prohibido en los móviles del gobierno, quién lo prohibió y volvió… y dónde está prohibido del todo.\n\nIndia, Afganistán, Irán, Uzbekistán, Jordania, Somalia y Kirguistán lo bloquean. China tiene su propio TikTok: Douyin. Y en Australia, los menores de 16 ya no pueden usarlo.\n\n¿Cuántas horas al día usas TikTok? ¡Comenta!',
   src='Prohibiciones y restricciones publicadas en prensa y seguimientos por país (situación a noviembre de 2026). EE. UU.: TikTok USDS Joint Venture desde enero de 2026.',
   hs='#tiktok #mapas #paises #curiosidades #prohibido #AtlasLoco',
   tags='dónde está prohibido tiktok, países donde tiktok está prohibido, tiktok prohibido, tiktok india, tiktok estados unidos, tiktok prohibición, douyin, tiktok en el mundo, tiktok en cada país, redes sociales prohibidas, mapa del mundo, mapas curiosos, curiosidades del mundo, 197 países, countryballs, datos curiosos, Atlas Loco'),
 'iai': dict(ch='El Mapa Curioso', folder='Donde esta prohibida la IA', name='¿DÓNDE ESTÁ PROHIBIDA LA IA?', hook='¿Dónde está prohibida la IA?',
   t=['¿Dónde está PROHIBIDA la IA? Los 197 países del mundo', 'En estos países NO puedes usar ChatGPT', 'La inteligencia artificial en cada país del mundo (China la bloquea… y tiene la suya)'],
   th=['miniatura-1 (Estados Unidos vs China)', 'miniatura-2 (ChatGPT BLOQUEADA en China)', 'miniatura-3 (ChatGPT / No llega / Bloqueada)'],
   d='En China, ChatGPT está bloqueado… y aun así crearon una inteligencia artificial que asustó a medio Silicon Valley. Recorremos los 197 países, uno por uno: dónde puedes usar ChatGPT, Gemini o Claude, dónde se prohíbe alguna IA en el gobierno, dónde las empresas no la ofrecen… y dónde está bloqueada.\n\nRusia tiene su propia IA, Italia fue el primer país en bloquear ChatGPT y Albania tiene una ministra creada con IA.\n\n¿Y tú, qué IA usas? ¡Comenta!',
   src='Listas de países admitidos de OpenAI y Anthropic (noviembre de 2026) y restricciones a DeepSeek publicadas en prensa (2025–2026).',
   hs='#inteligenciaartificial #chatgpt #mapas #paises #curiosidades #ElMapaCurioso',
   tags='dónde está prohibida la ia, países donde chatgpt está prohibido, chatgpt prohibido, inteligencia artificial prohibida, deepseek prohibido, chatgpt china, chatgpt rusia, ia en el mundo, ia en cada país, mapa del mundo, mapas curiosos, curiosidades del mundo, 197 países, countryballs, datos curiosos, El Mapa Curioso'),
}
V3 = {
 'bmc': dict(ch='El Mapa Curioso', folder='Cuanto trabajas por un Big Mac', name='¿CUÁNTO TRABAJAS POR UN BIG MAC?', hook='¿Cuánto trabajas por un Big Mac?',
   t=['¿Cuánto tienes que TRABAJAR para comprar un Big Mac? Los 197 países', 'En Suiza 18 MINUTOS… en Venezuela 9 MESES: el precio del Big Mac en cada país', '480.000 LIBRAS por un Big Mac: lo que cuesta en cada país del mundo'],
   th=['miniatura-1 (Suiza 18 min vs Venezuela 9 meses)', 'miniatura-3 (18 min / 4 horas / 9 meses)', 'miniatura-2 (480.000 libras en el Líbano)'],
   d='La misma hamburguesa: en Suiza la pagas con 18 minutos de trabajo… y en Venezuela, con el sueldo mínimo oficial, harían falta 9 meses. Recorremos los 197 países, uno por uno: lo que cuesta un Big Mac en su moneda y cuántas horas tienes que trabajar con el sueldo mínimo para comprarlo.\n\n480.000 libras en el Líbano, 76.000 dongs en Vietnam, 8.700 pesos en Argentina… y en más de la mitad del mundo, ni siquiera hay McDonald\'s.\n\n¿Cuánto cuesta un Big Mac en tu ciudad? ¡Déjalo en los comentarios!',
   src='Precios: Índice Big Mac de The Economist (julio de 2026) para 54 países; para el resto, precios colaborativos de eatmyindex.com y estimaciones (marcados como "precio aprox." en el vídeo). Horas de trabajo: precio en dólares dividido entre el sueldo mínimo por hora (40 h/semana). En los países sin sueldo mínimo legal (Suiza, Italia, países nórdicos, Golfo, Singapur…) se usa el sueldo más bajo habitual por convenio ("sueldo aprox."). Venezuela: sueldo mínimo oficial sin bonos. Países con McDonald\'s: lista de Wikipedia (diciembre de 2026).',
   hs='#bigmac #mcdonalds #mapas #paises #curiosidades #ElMapaCurioso',
   tags='big mac, índice big mac, precio big mac, cuánto cuesta un big mac, big mac en cada país, horas de trabajo big mac, sueldo mínimo, mcdonalds, países sin mcdonalds, big mac argentina, big mac venezuela, big mac suiza, big mac líbano, precios en el mundo, mapa del mundo, mapas curiosos, curiosidades del mundo, 197 países, countryballs, el mapa curioso'),
}
V4 = {
 'pen': dict(ch='El Mapa Curioso', folder='La pena maxima en cada pais', name='LA PENA MÁXIMA EN CADA PAÍS', hook='La pena máxima en cada país',
   t=['La PENA MÁXIMA en cada país del mundo (los 197)', 'En Noruega 21 AÑOS… en Arabia Saudí te DECAPITAN: la pena máxima en cada país', 'Estos 33 países todavía EJECUTAN: la pena máxima en cada país'],
   th=['miniatura-1 (Noruega 21 años vs Arabia Saudí)', 'miniatura-4 (21 años por el peor atentado)', 'miniatura-2 (MUERTE en 33 países)'],
   d='En Noruega, por el peor atentado de su historia, la pena máxima fue de 21 años. En Arabia Saudí todavía decapitan con espada. Y en el Vaticano ni siquiera existe la cadena perpetua. Recorremos los 197 países, uno por uno: dónde el máximo son unos pocos años, dónde hay cadena perpetua, dónde existe la pena de muerte pero no se usa… y dónde todavía se ejecuta, y cómo.\n\n¿Te parece justa la pena de tu país? ¡Déjalo en los comentarios!\n\nVídeo informativo basado en datos públicos; no muestra imágenes de ejecuciones.',
   src='Pena de muerte: informes anuales de Amnistía Internacional y Wikipedia (Capital punishment by country), con el año de la última ejecución conocida. Rojo = ejecuciones en los últimos 10 años; naranja = existe en la ley pero sin ejecuciones en más de 10 años. Cadena perpetua y máximos de años: códigos penales de cada país y Wikipedia (Life imprisonment). Situación a diciembre de 2026.',
   hs='#penademuerte #cadenaperpetua #mapas #paises #curiosidades #ElMapaCurioso',
   tags='pena máxima en cada país, pena de muerte en el mundo, países con pena de muerte, cadena perpetua, países sin cadena perpetua, noruega 21 años, arabia saudí decapitación, prisión permanente revisable, pena de muerte estados unidos, china ejecuciones, corea del norte, vaticano, leyes del mundo, mapa del mundo, mapas curiosos, curiosidades del mundo, 197 países, countryballs, el mapa curioso'),
}
V5 = {
 'alc': dict(ch='El Mapa Curioso', folder='Cuanto alcohol bebe cada pais', name='¿CUÁNTO ALCOHOL BEBE CADA PAÍS?', hook='¿Cuánto alcohol bebe cada país?',
   t=['¿Cuánto ALCOHOL bebe cada país? (los 197)', 'En Rumanía +1.000 CERVEZAS al año… en Arabia Saudí, CERO: el alcohol en cada país', 'El país que MÁS BEBE del mundo no es el que crees: alcohol en cada país'],
   th=['miniatura-1 (Rumanía vs Arabia Saudí)', 'miniatura-2 (+1.000 cervezas al año)', 'miniatura-4 (1.020 cervezas por persona)'],
   d='En Rumanía se bebe el equivalente a más de mil cervezas por persona al año… y en Arabia Saudí, prácticamente cero, porque está prohibido. Recorremos los 197 países, uno por uno, y pasamos el alcohol que se bebe a cervezas para que se entienda.\n\n¿Y en tu país, cuánto se bebe? ¡Déjalo en los comentarios!\n\nVídeo informativo basado en datos de la OMS. Si bebes, hazlo con moderación.',
   src='Organización Mundial de la Salud (OMS), Global status report on alcohol and health 2024: litros de alcohol puro por persona de 15 años o más (media 2017-2019, consumo registrado + no registrado). Equivalencia: 1 cerveza = 330 ml al 5 % (16,5 ml de alcohol puro). Sin datos de la OMS: San Marino, Mónaco, Liechtenstein, Kosovo, Palestina, Taiwán, Islas Marshall, Palaos, Sudán del Sur y el Vaticano.',
   hs='#alcohol #cerveza #mapas #paises #curiosidades #ElMapaCurioso',
   tags='cuánto alcohol bebe cada país, alcohol en el mundo, país que más bebe, rumanía alcohol, cerveza por persona, consumo de alcohol por país, chequia cerveza, países donde está prohibido el alcohol, arabia saudí alcohol, oms alcohol, mapa del mundo, mapas curiosos, curiosidades del mundo, 197 países, countryballs, el mapa curioso'),
}
import sys
VV = V5 if 'f' in sys.argv else V4 if 'e' in sys.argv else V3 if 'd' in sys.argv else V2 if 'c' in sys.argv else V
for k, v in VV.items():
    T = json.load(open(R + f'src/num/{k}.json')); C = {c['c']: c for c in T['C']}
    S = json.load(open(R + f'mcd2/{k}_script.json'))
    talk = [c['n'] for c in T['C'] if c['kind'] == 's']
    chap = [f'0:00 {v["hook"]}'] + [f'{mmss(C[c]["t0"])} {n}' for c, n in REG]
    txt = f'''{v["ch"].upper()} · {v["name"]}
Duración: {mmss(T["dur"])} · 1920x1080 · 30 fps

=== 3 TÍTULOS (elige uno) ===
1) {v["t"][0]}
2) {v["t"][1]}
3) {v["t"][2]}

Miniatura recomendada por título:
  título 1 → {v["th"][0]}
  título 2 → {v["th"][1]}
  título 3 → {v["th"][2]}

=== DESCRIPCIÓN ===
{v["d"]}

⏱️ CAPÍTULOS
''' + '\n'.join(chap) + f'''

📊 FUENTES
{v["src"]}

{v["hs"]}

=== HASHTAGS (van en la descripción) ===
{v["hs"]}

=== ETIQUETAS (pegar en "Etiquetas") ===
{v["tags"]}

=== VOCES ===
Narrador: El Faraón (ElevenLabs), la misma voz que en los demás vídeos.
Hablan {len(talk)} países: {", ".join(talk)}.
'''
    d = R + f'out/entrega/{v["ch"]} - {v["folder"]}/'; os.makedirs(d, exist_ok=True)
    open(d + f'{v["folder"]} - info.txt', 'w').write(txt)
    print(d, mmss(T['dur']))

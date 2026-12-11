# Datos del vídeo bmc = ¿Cuántas horas trabajas para un Big Mac?
import csv, json, sys
sys.path.insert(0, '/home/claude/atlas-render/mcd')
from data import ORDER, NAMES
EC = '/tmp/bm/big-mac-data/output-data/big-mac-raw-index.csv'
A3 = {}  # iso3 -> iso2
import pycountry
for c in ORDER:
    try: A3[pycountry.countries.get(alpha_2=c).alpha_3] = c
    except Exception: pass
P = {}   # iso2 -> (local, cur, usd, src)
for x in csv.DictReader(open(EC)):
    if x['date'] != '2026-07-01' or x['iso_a3'] == 'EUZ': continue
    c = A3.get(x['iso_a3'], {'TWN': 'TW', 'HKG': 'HK'}.get(x['iso_a3']))
    if c: P[c] = (float(x['local_price']), x['currency_code'], float(x['dollar_price']), 'E')
EUR = 1.16
# eatmyindex (comunitario, dic 2026) y estimaciones -> 'A' = aproximado
EST = {'DE': (6.99, 'EUR'), 'FR': (6.54, 'EUR'), 'FI': (6.45, 'EUR'), 'IE': (6.40, 'EUR'), 'NL': (6.03, 'EUR'), 'IT': (6.00, 'EUR'),
       'LU': (5.95, 'EUR'), 'BE': (5.65, 'EUR'), 'AT': (5.60, 'EUR'), 'PT': (5.40, 'EUR'), 'ES': (5.15, 'EUR'), 'CY': (5.00, 'EUR'),
       'MT': (4.95, 'EUR'), 'GR': (4.90, 'EUR'), 'SK': (4.80, 'EUR'), 'HR': (4.70, 'EUR'), 'EE': (4.70, 'EUR'), 'LT': (4.45, 'EUR'),
       'SI': (4.40, 'EUR'), 'LV': (3.95, 'EUR'), 'BG': (5.45, 'EUR'), 'MC': (6.50, 'EUR'), 'AD': (6.00, 'EUR'),
       'GE': (15.95, 'GEL'), 'RS': (580, 'RSD'), 'MA': (51, 'MAD'), 'EC': (5.00, 'USD'), 'BN': (5.50, 'BND'),
       'PY': (30000, 'PYG'), 'DO': (320, 'DOP'), 'PA': (5.50, 'USD'), 'SV': (5.00, 'USD'), 'BS': (6.50, 'USD'),
       'TT': (40, 'TTD'), 'FJ': (12, 'FJD'), 'WS': (15, 'WST'), 'SR': (220, 'SRD'), 'MU': (230, 'MUR'), 'LI': (7.30, 'CHF')}
FX = {'EUR': 1 / EUR, 'GEL': 2.70, 'RSD': 100.5, 'MAD': 9.1, 'USD': 1, 'BND': 1.29, 'PYG': 7000, 'DOP': 63, 'TTD': 6.78, 'FJD': 2.25,
      'WST': 2.72, 'SRD': 37, 'MUR': 46, 'CHF': 0.807}
for c, (lp, cur) in EST.items():
    if c not in P: P[c] = (lp, cur, lp / FX[cur], 'A')
NOMC = {'RU': 'Se fue en 2022', 'BY': 'Se fue en 2022', 'KZ': 'Se fue en 2023', 'LK': 'Se fue en 2024', 'IS': 'Se fue en 2009',
        'BO': 'Se fue en 2002', 'JM': 'Se fue en 2005', 'BB': 'Se fue en 1990', 'ME': 'Se fue en 2007', 'MK': 'Se fue en 2013',
        'SM': 'Se fue en 2019', 'BA': 'Se fue en 2022', 'CU': 'Solo en la base de Guantánamo'}
RAW = json.load(open('/home/claude/atlas-render/mcd2/raw.json'))
W = dict(RAW['W'])
W.update({'LU': 3150, 'NL': 2950, 'GB': 2920, 'IE': 2840, 'DE': 2790, 'AU': 2710, 'BE': 2450, 'NZ': 2400, 'FR': 2110,
          'MC': 2220, 'AD': 1490, 'ES': 1600, 'CY': 1160, 'MX': 520, 'EC': 482, 'CU': 5, 'GE': 7, 'NG': 48, 'NA': 195, 'VE': 0.5, 'SD': 0.5, 'KP': None})
if __name__ == '__main__':
    out = []
    for c in ORDER:
        if c in P:
            lp, cur, usd, src = P[c]; wm = W.get(c)
            h = usd / (wm / 173.33) if wm else None
            out.append((c, NAMES[c], lp, cur, round(usd, 2), src, wm, None if h is None else round(h, 2)))
    for r in sorted(out, key=lambda r: (r[7] is None, r[7] or 0)): print(r)
    print(len(out), 'con McDonald\'s ·', len(ORDER) - len(out), 'sin')

"""Datos por circuito que no salen de las fuentes: numeración y nombres de curvas, anchos, escapatorias…

Convenciones: s en metros desde la línea de meta (cronometraje). + = izquierda de la marcha.
corners: (número, s aproximado del ápice, 'L'|'R'[, nombre]); el pipeline lo afina al pico de curvatura.
w: ancho total por defecto; wseg: tramos (s0, s1, ancho). so: metros de la meta a la línea de largada.
ro: escapatorias. base/out = tipo por defecto en rectas / exterior de curvas; c = {curva: (tipo, distancia)}.
"""
BAC = {
 'albert-park': 'au-1953', 'shanghai': 'cn-2004', 'suzuka': 'jp-1962', 'bahrain': 'bh-2002', 'jeddah': 'sa-2021', 'miami': 'us-2022',
 'montreal': 'ca-1978', 'monaco': 'mc-1929', 'barcelona': 'es-1991', 'red-bull-ring': 'at-1969', 'silverstone': 'gb-1948',
 'spa': 'be-1925', 'hungaroring': 'hu-1986', 'zandvoort': 'nl-1948', 'monza': 'it-1922', 'madring': 'es-2026', 'baku': 'az-2016',
 'singapore': 'sg-2008', 'cota': 'us-2012', 'mexico': 'mx-1962', 'interlagos': 'br-1940', 'las-vegas': 'us-2023', 'lusail': 'qa-2004',
 'yas-marina': 'ae-2009', 'portimao': 'pt-2008', 'istanbul': 'tr-2005', 'imola': 'it-1953', 'paul-ricard': 'fr-1969',
 'hockenheim': 'de-1932', 'nurburgring': 'de-1927', 'sepang': 'my-1999', 'buenos-aires': 'ar-1952', 'kyalami': 'za-1961',
 'estoril': 'pt-1972', 'mugello': 'it-1914', 'magny-cours': 'fr-1960', 'indianapolis': 'us-1909',
}
C = {
 'monza': dict(tum='Monza', L=5793, name='Autodromo Nazionale Monza', so=309, side='R',
   w=11, wseg=[(5600, 6680, 14)],
   corners=[(1, 901, 'R', 'Variante del Rettifilo'), (2, 939, 'L'), (3, 1460, 'R', 'Curva Grande'), (4, 2115, 'L', 'Variante della Roggia'), (5, 2157, 'R'),
            (6, 2525, 'R', 'Lesmo 1'), (7, 2854, 'R', 'Lesmo 2'), (8, 3925, 'L', 'Variante Ascari'), (9, 4030, 'R'), (10, 4114, 'L'), (11, 5150, 'R', 'Curva Alboreto (Parabólica)')],
   ro=dict(base='grass', out='gravel', c={1: ('asphalt', 70), 2: ('asphalt', 25), 4: ('gravel', 50), 8: ('gravel', 45), 11: ('gravel', 65)})),
 'monaco': dict(L=3337, name='Circuit de Monaco', so=0, side='R', street=True, axis='line',
   w=10, wseg=[(3100, 3500, 11), (1500, 1980, 10)],
   corners=[(1, 181, 'R', 'Sainte Dévote'), (2, 466, 'L', 'Beau Rivage'), (3, 680, 'L', 'Massenet'), (4, 873, 'R', 'Casino'), (5, 1104, 'R', 'Mirabeau Haute'),
            (6, 1238, 'L', 'Horquilla del Grand Hotel'), (7, 1327, 'R', 'Mirabeau Bas'), (8, 1415, 'R', 'Portier'), (9, 1800, 'R', 'Túnel'), (10, 2069, 'L', 'Nouvelle Chicane'),
            (11, 2099, 'R'), (12, 2359, 'L', 'Tabac'), (13, 2514, 'L', 'Louis Chiron'), (14, 2552, 'R'), (15, 2678, 'R', 'Piscine'), (16, 2707, 'L'), (17, 2842, 'L'),
            (18, 2901, 'R', 'La Rascasse'), (19, 2993, 'R', 'Antony Noghès')],
   garage='L', ro=dict(base='wall', out='wall', c={1: ('asphalt', 28), 5: ('asphalt', 9), 10: ('asphalt', 38), 18: ('asphalt', 6)})),
 'spa': dict(tum='Spa', L=7004, name='Circuit de Spa-Francorchamps', so=124, side='R',
   w=11, wseg=[(6860, 7320, 14), (390, 900, 12)],
   corners=[(1, 384, 'R', 'La Source'), (2, 1043, 'L', 'Eau Rouge'), (3, 1114, 'R', 'Raidillon'), (4, 1266, 'L'), (5, 2412, 'R', 'Les Combes'), (6, 2487, 'L'),
            (7, 2655, 'R', 'Malmedy'), (8, 3029, 'R', 'Bruxelles'), (9, 3285, 'L'), (10, 3826, 'L', 'Pouhon'), (11, 3990, 'L'), (12, 4527, 'R', 'Fagnes'), (13, 4665, 'L'),
            (14, 4930, 'R', 'Campus'), (15, 5170, 'R', 'Stavelot'), (16, 5880, 'L'), (17, 6194, 'L', 'Blanchimont'), (18, 6735, 'R', 'Chicane (Bus Stop)'), (19, 6790, 'L')],
   ro=dict(base='grass', out='gravel', c={1: ('asphalt', 60), 3: ('asphalt', 45), 4: ('gravel', 45), 5: ('asphalt', 55), 18: ('asphalt', 40)})),
}
for _k, _v in C.items():
    _v['b'] = BAC[_k]

"""Carga común: f1db (YAML) y vueltas de TracingInsights, con caché en la carpeta de trabajo.

Los archivos descargados son datos: sólo se leen con YAML BaseLoader / json, nunca se ejecutan.
"""
import glob, json, os, pickle, re, statistics as st
import yaml

Loader = getattr(yaml, 'CBaseLoader', yaml.BaseLoader)  # todo string: sin fechas ni sexagesimales mágicos

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(REPO, 'src/core/data/json')
F1DB_TAG = 'v2026.23.0'

# CircuitId del juego -> circuitId de f1db
CIRCUITS = {
    'albert-park': 'melbourne', 'shanghai': 'shanghai', 'suzuka': 'suzuka', 'bahrain': 'bahrain',
    'jeddah': 'jeddah', 'miami': 'miami', 'montreal': 'montreal', 'monaco': 'monaco',
    'barcelona': 'catalunya', 'red-bull-ring': 'spielberg', 'silverstone': 'silverstone',
    'spa': 'spa-francorchamps', 'hungaroring': 'hungaroring', 'zandvoort': 'zandvoort', 'monza': 'monza',
    'madring': 'madring', 'baku': 'baku', 'singapore': 'marina-bay', 'cota': 'austin',
    'mexico': 'mexico-city', 'interlagos': 'interlagos', 'las-vegas': 'las-vegas', 'lusail': 'lusail',
    'yas-marina': 'yas-marina', 'portimao': 'portimao', 'istanbul': 'istanbul', 'imola': 'imola',
    'paul-ricard': 'paul-ricard', 'hockenheim': 'hockenheimring', 'nurburgring': 'nurburgring',
    'sepang': 'sepang', 'buenos-aires': 'buenos-aires', 'kyalami': 'kyalami', 'estoril': 'estoril',
    'mugello': 'mugello', 'magny-cours': 'magny-cours', 'indianapolis': 'indianapolis',
}
CIRCUIT_OF = {v: k for k, v in CIRCUITS.items()}

# constructorId de f1db -> TeamId del juego
TEAMS = {
    'mercedes': 'mercedes', 'ferrari': 'ferrari', 'mclaren': 'mclaren', 'red-bull': 'redbull',
    'racing-bulls': 'racingbulls', 'alpine': 'alpine', 'haas': 'haas', 'audi': 'audi',
    'williams': 'williams', 'aston-martin': 'astonmartin', 'cadillac': 'cadillac',
}

# id de piloto en el juego (slug nombre-apellido) cuando difiere del de f1db
DRIVER_SLUG = {'carlos-sainz-jr': 'carlos-sainz'}
def slug(d): return DRIVER_SLUG.get(d, d)

GP_TI = {
    'australia': 'Australian', 'bahrain': 'Bahrain', 'china': 'Chinese', 'azerbaijan': 'Azerbaijan',
    'spain': 'Spanish', 'monaco': 'Monaco', 'canada': 'Canadian', 'france': 'French', 'austria': 'Austrian',
    'great-britain': 'British', 'germany': 'German', 'hungary': 'Hungarian', 'belgium': 'Belgian',
    'italy': 'Italian', 'singapore': 'Singapore', 'russia': 'Russian', 'japan': 'Japanese',
    'mexico': 'Mexico City', 'united-states': 'United States', 'brazil': 'Brazilian', 'abu-dhabi': 'Abu Dhabi',
    'styria': 'Styrian', '70th-anniversary': '70th Anniversary', 'tuscany': 'Tuscan', 'eifel': 'Eifel',
    'portugal': 'Portuguese', 'emilia-romagna': 'Emilia Romagna', 'turkey': 'Turkish', 'sakhir': 'Sakhir',
    'saudi-arabia': 'Saudi Arabian', 'miami': 'Miami', 'netherlands': 'Dutch', 'sao-paulo': 'São Paulo',
    'qatar': 'Qatar', 'las-vegas': 'Las Vegas', 'barcelona-catalunya': 'Barcelona',
}

def y(path):
    with open(path, encoding='utf-8') as f:
        return yaml.load(f, Loader=Loader) or []

def num(v):
    if v in (None, ''): return None
    f = float(v); return int(f) if f == int(f) else f

def secs(t):
    """'1:23:06.801' | '1:18.518' | '27.733' -> segundos"""
    if not t: return None
    s = 0.0
    for p in str(t).split(':'): s = s * 60 + float(p)
    return round(s, 3)

def load(work):
    cache = os.path.join(work, 'cache-f1db.pkl')
    if os.path.exists(cache):
        with open(cache, 'rb') as f: return pickle.load(f)  # caché propia, generada acá abajo
    root = os.path.join(work, 'f1db/src/data')
    db = {'seasons': {}, 'races': []}
    for k in ('drivers', 'constructors', 'countries', 'circuits', 'grands-prix'):
        db[k] = {}
        for p in glob.glob(f'{root}/{k}/*.yml'):
            d = y(p); db[k][d['id']] = d
    for sd in sorted(glob.glob(f'{root}/seasons/*')):
        yr = int(os.path.basename(sd))
        S = {}
        for k in ('driver-standings', 'constructor-standings', 'entrants'):
            p = f'{sd}/{k}.yml'
            S[k] = y(p) if os.path.exists(p) else []
        db['seasons'][yr] = S
        for rd in sorted(glob.glob(f'{sd}/races/*')):
            r = y(f'{rd}/race.yml'); r['year'] = yr; r['round'] = int(r['round'])
            for k in ('race-results', 'qualifying-results', 'starting-grid-positions', 'fastest-laps',
                      'pit-stops', 'sprint-race-results', 'driver-standings'):
                p = f'{rd}/{k}.yml'
                r[k] = y(p) if os.path.exists(p) else []
            db['races'].append(r)
    db['races'].sort(key=lambda r: (r['year'], r['round']))
    with open(cache, 'wb') as f: pickle.dump(db, f)
    return db

def nn(v): return None if v in (None, 'None', '', 'nan') else v

def load_ti(work, race, session='Race', drivers=None):
    """{driverId: dict de columnas por vuelta} para una carrera 2019-2026, o None."""
    yr = race['year']
    name = GP_TI.get(race['grandPrixId'])
    if yr == 2019 and race['grandPrixId'] == 'mexico': name = 'Mexican'
    d = os.path.join(work, 'ti', str(yr), f'{name} Grand Prix', session)
    if not os.path.isdir(d): return None
    src = race['race-results'] + race['qualifying-results']
    idof = {str(r['driverNumber']): r['driverId'] for r in src}
    numof = {}
    if os.path.exists(f'{d}/drivers.json'):
        for x in json.load(open(f'{d}/drivers.json', encoding='utf-8'))['drivers']:
            if x.get('dn') not in (None, 'None', ''): numof[x['driver']] = str(x['dn'])
    abbr = {drivers[r['driverId']]['abbreviation']: r['driverId'] for r in src} if drivers else {}
    out = {}
    for p in glob.glob(f'{d}/*/laptimes.json'):
        code = os.path.basename(os.path.dirname(p))
        did = idof.get(numof.get(code, '')) or abbr.get(code)
        if did is None:
            did = f'?{code}'
        out[did] = {k: [nn(x) for x in v] for k, v in json.load(open(p, encoding='utf-8')).items() if isinstance(v, list)}
    return out

def med(xs): xs = [x for x in xs if x is not None]; return st.median(xs) if xs else None
def mean(xs): xs = [x for x in xs if x is not None]; return st.fmean(xs) if xs else None
def pct(xs, q):
    xs = sorted(x for x in xs if x is not None)
    if not xs: return None
    i = (len(xs) - 1) * q; a = int(i); b = min(a + 1, len(xs) - 1)
    return xs[a] + (xs[b] - xs[a]) * (i - a)
def rnd(v, n=2):
    if v is None: return None
    v = round(v, n); return int(v) if v == int(v) else v

def dump(name, obj):
    p = os.path.join(OUT, name)
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    print(f'{name}: {os.path.getsize(p) / 1024:.1f} KB')

DNF_RX_ACC = re.compile(r'collision|accident|spun|crash|damage|puncture|debris', re.I)
def cause_type(reason):
    """accidente | mecanica | otra"""
    if not reason: return 'otra'
    if DNF_RX_ACC.search(reason): return 'accidente'
    if re.search(r'withdr|unwell|injur|illegal|underweight|skid|sample|assist|disq|shortage|safety switch|retire', reason, re.I): return 'otra'
    return 'mecanica'

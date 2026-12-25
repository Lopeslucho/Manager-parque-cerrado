"""Cola de renders finales. Un solo comando, reanudable: saltea lo que ya existe.
   nohup <venv>/bin/python tools/blender/cola.py > <tmp>/cola.log 2>&1 &
   HILOS=2 (hilos), --lista (muestra el estado), --solo=texto (filtra), --rehacer=texto (borra y repite)"""
import sys, os, subprocess, json, time, fcntl
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..')); IMG = os.path.join(RAIZ, 'public', 'img')
TMP = os.environ.setdefault('ARTE_TMP', '/tmp/claude-0/s/446207330628/scratchpad/arte')
EQ = ['mclaren', 'mercedes', 'redbull', 'ferrari', 'williams', 'racingbulls', 'astonmartin', 'haas', 'audi', 'alpine', 'cadillac']
def trabajos():
    """(salida relativa a public/img, guion, argumentos, calidad webp)"""
    J = [('car/%s-side.webp' % t, 'autos.py', [t, 'side', '1680', '160'], 86) for t in EQ]
    J += [('car/title.webp', 'autos.py', ['muletto', 'title', '2400', '260'], 84)]
    J += [('car/%s-34.webp' % t, 'autos.py', [t, '34', '1760', '160'], 86) for t in EQ]
    try: import ambientes; J += ambientes.trabajos()
    except ImportError: pass
    trof = ['constructores', 'pilotos', 'victoria', 'podio', 'pole', 'vuelta-rapida', 'f2', 'f3']; J += [('trofeos/%s.webp' % n, 'trofeos.py', [n, '900', '200'], 86) for n in trof]
    J += [('cascos/%s-%s.webp' % (n, v), 'cascos.py', [n, v, '560', '200'], 90) for v in ('34', 'frente') for n in ('base', 'bandas', 'alas', 'mitad', 'sol', 'rayo', 'corona', 'cuartos', 'ola')]
    J += [('car/%s-side-studio.webp' % t, 'autos.py', [t, 'side', 'studio', '1680', '160'], 84) for t in EQ]
    J += [('car/capa-%s-%s.webp' % (v, n), 'autos.py', [q, v, 'capa', '1680' if v == 'side' else '1760', '160'], 90) for v in ('side', '34') for n, q in [('base', 'negro')] + [(p, 'patron:%d' % i) for i, p in enumerate(['flecha', 'franjas', 'corte', 'clasica', 'ola', 'bloques', 'lomo', 'filo'])]]
    J += [('car/title-m.webp', 'autos.py', ['muletto', 'title-m', '1080', '220'], 82)]
    return J
def indice():
    [_indice(c) for c in ('car', 'ambientes', 'cascos', 'trofeos')]
def _indice(c):
    d = os.path.join(IMG, c); f = sorted(x for x in os.listdir(d) if x.endswith('.webp')) if os.path.isdir(d) else []
    if f: t = os.path.join(d, 'index.json'); open(t + '.tmp', 'w').write(json.dumps({'files': f})); os.replace(t + '.tmp', t)
def main():
    A = sys.argv[1:]; solo = [a[7:] for a in A if a.startswith('--solo=')]; J = [j for j in trabajos() if not solo or any(s in j[0] for s in solo)]
    for r in (a[10:] for a in A if a.startswith('--rehacer=')):
        for j in J:
            if r in j[0] and os.path.exists(os.path.join(IMG, j[0])): os.remove(os.path.join(IMG, j[0]))
    if '--lista' in A:
        for j in J: print('ok ' if os.path.exists(os.path.join(IMG, j[0])) else '-- ', j[0])
        return
    os.makedirs(TMP, exist_ok=True); L = open(os.path.join(TMP, 'cola.lock'), 'w')
    try: fcntl.flock(L, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError: print('ya hay una cola andando'); return
    from PIL import Image
    for sal, guion, arg, q in J:
        f = os.path.join(IMG, sal)
        if os.path.exists(f): continue
        t0 = time.time(); png = os.path.join(TMP, 'out', sal.replace('../', '').replace('/', '_').replace('.webp', '.png')); os.makedirs(os.path.dirname(png), exist_ok=True); os.makedirs(os.path.dirname(f), exist_ok=True)
        if os.path.exists(png): os.remove(png)
        r = subprocess.run([sys.executable, os.path.join(AQUI, guion), png, *arg], cwd=AQUI, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        if r.returncode or not os.path.exists(png): print('FALLA', sal, r.stdout[-1500:], flush=True); continue
        im = Image.open(png); im.save(f + '.tmp', 'WEBP', quality=q, method=6, exact=False); os.replace(f + '.tmp', f)
        indice()
        print('listo %s %.0f s %d KB' % (sal, time.time() - t0, os.path.getsize(f) // 1024), flush=True)
    indice(); print('cola terminada', flush=True)
if __name__ == '__main__': main()

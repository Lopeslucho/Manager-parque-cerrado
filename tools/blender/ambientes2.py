"""Segunda tanda de ambientes: directorio, prensa, simulador, montaje, garaje, cfd."""
from taller import *
import random

def carro():
    """carro de herramientas de cinco cajones"""
    G = liso('gab', (.035, .037, .04), .32, .3); al = liso('tapa_a', (.30, .31, .32), .3, .9); caja((0, 0, .50), (.95, .55, .80), G, bisel=.015); caja((0, 0, .92), (1.0, .60, .04), al, bisel=.008); [caja((0, -.283, .22 + k * .15), (.86, .016, .125), liso('frente', (.03, .032, .034), .4), bisel=.003) for k in range(5)]; [caja((0, -.296, .265 + k * .15), (.60, .014, .014), al) for k in range(5)]; [cil((sx * .38, sy * .2, .055), .055, .04, liso('goma_c', (.02, .02, .02), .8), (rad(90), 0, 0)) for sx in (-1, 1) for sy in (-1, 1)]; [caja((-.32 + q * .13, .02, .955), (.03, .26 - .02 * q, .018), al, .1 * q, .004) for q in range(5)]; cil((.36, .05, 1.02), .045, .16, liso('lata', (.45, .05, .03), .3))
def silla_dir(m=None):
    m = m or liso('cuero_d', (.030, .029, .028), .42); a = liso('alu', (.32, .33, .34), .32, 1.); cil((0, 0, .02), .27, .025, a, bisel=.006); cil((0, 0, .23), .028, .42, a); caja((0, 0, .47), (.54, .52, .09), m, bisel=.04); caja((0, .27, .80), (.52, .07, .66), m, (rad(-10), 0, 0), .035)
    for x in (-.30, .30): curva([(x * .85, -.1, .46), (x, -.14, .60), (x, .05, .67), (x * .92, .26, .66)], .016, a)

def directorio(v=''):
    """sala de directorio al atardecer"""
    cielo('qwantani_dusk_2_puresky', .075, rad(150)); piso = tex('dirty_carpet', 2.2, (.30, .31, .33), (.8, .95)) if False else tex('denim_fabric', 1.6, (.20, .205, .215), (.85, 1.), 1.4); osc = tex('dark_wood', 2.4, (.62, .50, .42), (.25, .5), .5); n = liso('perfil', (.015, .016, .017), .35, .6); gris = tex('grey_plaster_02', 3, (.30, .305, .31))
    caja((0, 3.6, -.05), (8.4, 13, .1), piso); caja((-4.2, 3.6, 1.6), (.1, 13, 3.2), osc); caja((0, 10.1, 1.6), (8.4, .1, 3.2), gris); caja((0, 3.6, 3.2), (8.4, 13, .06), liso('cielo_d', (.09, .092, .095), .9)); caja((0, -2.9, 1.6), (8.4, .1, 3.2), gris)
    for i in range(18): caja((-4.13, -2.6 + i * .74, 1.6), (.045, .05, 3.2), osc, bisel=.006)
    # ventanal corrido a la derecha, con cortina de lamas y paisaje bajo
    caja((4.2, 3.6, 1.6), (.012, 13, 3.2), vidrio()); [caja((4.2, -2.6 + i * 1.8, 1.6), (.12, .06, 3.2), n) for i in range(8)]; caja((4.2, 3.6, .05), (.14, 13, .1), n); caja((4.2, 3.6, 3.12), (.14, 13, .16), n); caja((60, 10, -9), (100, 120, .1), liso('campo', (.030, .040, .022), .95))
    R = random.Random(5); [caja((R.uniform(28, 60), R.uniform(-20, 60), -7), (R.uniform(6, 14), R.uniform(8, 18), R.uniform(3, 6)), liso('nave_l', (.06, .065, .07), .7)) for _ in range(16)]; [caja((R.uniform(16, 60), R.uniform(-20, 70), R.uniform(-8.5, -5)), (.25, .25, .25), luz('lucecita', (1, .75, .45), 30)) for _ in range(70)]
    # mesa: tapa de piedra oscura con alma de madera
    tp = tex('marble_01', 3.0, (.10, .10, .105), (.06, .22), .2, coat=.6)
    caja((.55, 3.9, .735), (1.65, 7.2, .045), tp, bisel=.010); caja((.55, 3.9, .69), (1.45, 6.9, .05), osc); [caja((.55, y, .34), (.75, .55, .66), osc, bisel=.01) for y in (1.6, 6.2)]; caja((.55, 3.9, .7605), (.16, 5.6, .006), n)
    S = nuevos(silla_dir)
    for i in range(6): y = .95 + i * 1.18; copiar(S, (-.62 + R.uniform(-.06, .03), y, 0), rad(90 + R.uniform(-9, 9))); copiar(S, (1.72 + R.uniform(-.03, .06), y, 0), rad(-90 + R.uniform(-9, 9)))
    grupo(S, (.55, 8.05, 0), rad(0))
    pap = liso('papel', (.74, .73, .69), .75); lap = liso('carpeta', (.02, .021, .023), .5); vi = vidrio('vaso', (.97, .98, .98))
    for i in range(6):
        for s, q in ((-.52, 1), (.52, -1)):
            y = .95 + i * 1.18; x = .55 + s; caja((x, y, .762), (.24, .33, .008), lap, R.uniform(-.1, .1), .002); caja((x + q * .02, y + .01, .768), (.21, .297, .004), pap, R.uniform(-.12, .12)); revol([(.0, .001), (.028, .001), (.034, .10), (.032, .10), (.026, .006), (0, .006)], vi, (x + q * .20, y + .24, .758), 32); tubo((x - .02, y - .13, .776), (x + .06, y - .12, .776), .0045, n, 10)
    caja((.55, 10.02, 1.72), (3.1, .05, 1.76), n, bisel=.008); monitor((.55, 9.98, 1.72), 3.0, 'barras', 3, 0, 0, 1.1, False); caja((-2.4, 9.80, .45), (1.9, .45, .9), osc, bisel=.006)
    from ambientes import copa; copa((-2.9, 9.78, .90), .42, 0); copa((-2.4, 9.78, .90), .34, 1); copa((-1.95, 9.78, .90), .38, 2)
    # lampara lineal y banio de pared
    caja((.55, 3.9, 2.32), (.07, 5.6, .06), n); caja((.55, 3.9, 2.286), (.05, 5.5, .008), luz('lin_d', (1, .85, .66), 16)); [tubo((.55, y, 2.35), (.55, y, 3.2), .003, n, 6) for y in (1.5, 6.3)]; placa('mesa', (.55, 3.9, 2.27), (.55, 3.9, 0), .14, 5.4, 6, (1, .85, .68)); placa('pared', (-3.75, 3.6, 3.12), (-4.15, 3.6, 0), .12, 11, 2.6, (1, .78, .54)); placa('fondo', (0, 9.6, 3.1), (0, 10.1, 1.0), 6, .12, 4.5, (1, .82, .62))
    placa('sol', (5.6, 4.5, 1.8), (0, 4, .8), 9, 1.6, .8, (1, .60, .36)); objeto('potted_plant_01', (3.5, 8.9, 0), .6, 1.0); camara((-1.95, -2.2, 1.50), (.95, 4.2, .98), 26, 5.2, 4)

def prensa(v=''):
    """sala de conferencias vista desde las filas del fondo"""
    world((.4, .5, .7), .02); osc = liso('pared_p', (.022, .023, .026), .75); caja((0, 3, -.05), (16, 18, .1), tex('denim_fabric', 1.6, (.13, .135, .15), (.85, 1.), 1.4)); caja((0, 9.6, 2.4), (16, .1, 4.8), osc); caja((-7, 3, 2.4), (.1, 18, 4.8), osc); caja((7, 3, 2.4), (.1, 18, 4.8), osc); caja((0, 3, 4.6), (16, 18, .1), liso('techo_p', (.012, .012, .013), .9))
    # tarima, fondo con la trama propia del juego (cheurones del precinto) y mesa
    caja((1.6, 7.9, .18), (8.4, 3.2, .36), tex('laminate_floor_02', 2.4, (.20, .19, .185), (.2, .5), .5), bisel=.01); caja((1.6, 6.28, .30), (8.4, .02, .03), luz('canto_p', (1, .92, .82), 1.4)); pn = liso('panel_p', (.030, .032, .037), .55); ln = liso('linea_p', (.16, .165, .17), .5); caja((1.6, 9.35, 2.35), (7.6, .10, 3.9), pn, bisel=.01)
    for i in range(9):
        for j in range(4):
            x = -1.75 + i * .84; z = .95 + j * .92
            for s in (-1, 1): caja((x + s * .09, 9.29, z), (.25, .015, .035), ln, (0, s * rad(38), 0))
    [caja((1.6 + s * 3.92, 9.30, 2.35), (.05, .12, 3.9), luz('lat_p', (1, .94, .86), 1.6)) for s in (-1, 1)]
    ma = liso('mesa_p', (.030, .031, .034), .35, 0, .4); caja((1.6, 7.55, .77), (3.9, .72, .05), ma, bisel=.008); caja((1.6, 7.24, .57), (3.9, .04, .42), ma, bisel=.006); caja((1.6, 7.215, .50), (3.6, .006, .02), luz('filo_p', (1, .92, .82), 1.2))
    S = nuevos(lambda: silla(liso('tapiz', (.05, .052, .057), .8))); [copiar(S, (1.6 + q * 1.2, 8.35, .36), rad(q * 6)) for q in (-1, 1)]; grupo(S, (1.6, 8.35, .36), 0)
    n = liso('plastico_neg', (.012, .012, .013), .42); g = liso('espuma', (.02, .02, .021), .95); bot = vidrio('botella', (.80, .90, .95))
    for q in (-1, 0, 1):
        x = 1.6 + q * 1.2; cil((x, 7.42, .803), .055, .014, n); curva([(x, 7.42, .81), (x, 7.44, .95), (x, 7.58, 1.10)], .005, n); esf((x, 7.61, 1.125), .024, g, (1, 1.5, 1)); caja((x + .26, 7.42, .85), (.26, .012, .10), liso('cartel', (.62, .62, .60), .6), (rad(-14), 0, 0)); revol([(0, .001), (.032, .001), (.032, .15), (.013, .19), (.013, .22), (0, .22)], bot, (x - .30, 7.52, .795), 32)
    [monitor((x, 6.95, .62), .62, 'tiempos', 7, rad(180), rad(40), 1.0, False) for x in (.6, 2.6)]
    # filas de sillas y camaras sobre tripode
    def sp(): t = liso('tapiz2', (.036, .038, .043), .8); c = liso('cromo', (.35, .36, .37), .22, 1.); caja((0, 0, .45), (.47, .44, .05), t, bisel=.02); caja((0, .22, .74), (.46, .035, .42), t, (rad(-10), 0, 0), .016); [curva([(s * .22, -.2, 0), (s * .22, -.18, .43), (s * .22, .20, .43), (s * .215, .27, .93)], .010, c) for s in (-1, 1)]; [tubo((s * .22, .16, .43), (s * .23, .26, 0), .010, c, 10) for s in (-1, 1)]
    F = nuevos(sp); R = random.Random(9)
    for j in range(5):
        for i in range(9):
            if j == 0 and i in (0, 1): continue
            copiar(F, (-3.6 + i * .66 + (.35 if i > 3 else -.35), -.4 + j * 1.05, 0), rad(180 + R.uniform(-4, 4)))
    [bpy.data.objects.remove(o) for o in F]
    def tri(cam):
        [tubo((0, 0, 1.18), (.42 * math.cos(a), .42 * math.sin(a), 0), .016, n, 10) for a in (.5, 2.6, 4.7)]; tubo((0, 0, 1.15), (0, 0, 1.42), .02, n); caja((0, .05, 1.52), (.15, .40, .19), n, bisel=.02); cil((0, .38, 1.53), .062, .28, n, (rad(90), 0, 0), bisel=.006); cil((0, .525, 1.53), .054, .01, liso('lente', (.02, .03, .06), .03, .4, 1.), (rad(90), 0, 0)); caja((0, .0, 1.68), (.05, .26, .03), n, bisel=.008); caja((-.17, -.10, 1.56), (.16, .02, .10), mat_pantalla('via', 3, .8)); caja((0, -.152, 1.60), (.012, .004, .012), luz('tally', (1, .05, .02), 30))
    for x, y, r in ((3.6, 4.1, 10), (4.35, 3.55, 16), (5.15, 4.0, 24), (-4.9, 3.2, -30)): grupo(nuevos(tri, 0), (x, y, 0), rad(r))
    # luz de escena
    tr = liso('truss', (.10, .105, .11), .4, .8); [tubo((-5, 5.1, z), (6.8, 5.1, z), .022, tr, 8) for z in (4.05, 4.32)]
    for i, x in enumerate((-1.2, .5, 2.7, 4.4)): cil((x, 5.0, 3.82), .10, .28, n, (rad(48), 0, 0)); placa('esp%d' % i, (x, 5.0, 3.72), (1.6 + (x - 1.6) * .5, 7.9, 1.0), .22, .22, 210, (1, .93, .84))
    placa('fondo_p', (1.6, 8.9, 4.4), (1.6, 9.35, 1.6), 7, .15, 2.6, (.74, .84, 1)); placa('sala', (0, 1, 4.5), (0, 1, 0), 9, 1.2, .55, (.70, .80, 1)); placa('filo_s', (-6.6, 5.5, 3.2), (0, 2, .6), 1, 3, 2.2, (.62, .76, 1)); camara((-3.1, -3.7, 1.72), (.95, 7.4, 1.16), 31, 10.6, 2.8)

def simulador(v=''):
    """simulador con pantalla envolvente y monocasco sobre plataforma movil"""
    world((.3, .4, .6), .008); n = liso('neg_s', (.014, .015, .016), .5); ac = liso('acero_s', (.20, .21, .22), .30, 1.); caja((0, 0, -.05), (16, 16, .1), tex('garage_floor', 4, (.10, .10, .11), (.10, .35), .5)); [caja((x, 1, 2.6), (.1, 16, 5.2), n) for x in (-7, 7)]; caja((0, 8, 2.6), (16, .1, 5.2), n)
    # pantalla cilindrica 200 grados: imagen propia, trompa a +Y
    Rr = 3.9; N = 96; V = []; F = []; U = []
    for i in range(N + 1):
        a = rad(-10 + 200 * i / N)
        for j in range(2): V.append((-Rr * math.cos(a), Rr * math.sin(a), .35 + j * 2.6)); U.append((i / N, j))
    F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(N)]; malla(V, F, mat_pantalla('via', 11, 1.25, 3200, 900), 'pantalla', True, U)
    for z in (.31, 2.99): curva([(-(Rr + .03) * math.cos(rad(-10 + 20 * i)), (Rr + .03) * math.sin(rad(-10 + 20 * i)), z) for i in range(11)], .035, n)
    # plataforma hexapoda
    cil((0, .1, .10), 1.35, .20, n, bisel=.02); curva([(1.3 * math.cos(q * math.pi / 8), .1 + 1.3 * math.sin(q * math.pi / 8), .215) for q in range(16)], .006, luz('aro_s', (.55, .78, 1), 9), True)
    for k in range(6):
        a = math.pi / 3 * (k // 2 * 2) + (.22 if k % 2 else -.22) + .5; b = math.pi / 3 * ((k + 1) // 2 * 2 - 1) + (.22 if k % 2 == 0 else -.22) + .5; p = Vector((1.08 * math.cos(a), .1 + 1.08 * math.sin(a), .22)); q = Vector((.62 * math.cos(b), .1 + .85 * math.sin(b), .86)); tubo(p, p.lerp(q, .58), .062, n); tubo(p.lerp(q, .5), q, .034, ac); esf(p, .07, ac); esf(q, .06, ac)
    caja((0, .1, .90), (1.25, 2.1, .07), ac, bisel=.02); caja((0, .1, .95), (.95, 1.9, .05), n, bisel=.01)
    f = lambda p: (np.zeros(len(p['F']), bool) if p['node'].startswith(('front_wing', 'fw_', 'rear_wing', 'rw_', 'wheel', 'hub', 'upright', 'arms', 'rain')) or p['chart'].startswith(('piso', 'tabla', 'bib', 'patin', 'ponton', 'difusor')) else (p['V'][p['F']][..., 0].min(1) > -.36))
    auto_en((0, .62, .80), rad(180), 'muletto', f, True); caja((0, .1, 1.05), (.42, 1.5, .18), n, bisel=.03); caja((0, -.0, 1.14), (.52, .74, .46), n, bisel=.05); caja((0, -.37, 1.30), (.30, .03, .30), ac, bisel=.01)
    [curva([(s * .4, -.9, .95), (s * .7, -1.5, .4), (s * .9, -2.3, .03), (s * 1.6, -3.4, .03)], .022, n) for s in (-1, 1)]
    # escalerilla y puesto del ingeniero al costado izquierdo
    def pst(): mesa(2.6, .8, .74, liso('tapa_s', (.03, .031, .033), .4), n); [monitor((-.85 + i * .72, .12, 1.08), .66, ('telemetria', 'barras', 'pista')[i], 30 + i, 0, 0, 1.2) for i in range(3)]; [monitor((-.85 + i * .72, .16, 1.50), .66, ('via', 'telemetria', 'tiempos')[i], 40 + i, 0, rad(-6), 1.0, False) for i in range(3)]; teclado((-.3, -.18, .74)); auricular((.62, -.15, .74), .5)
    grupo(nuevos(pst), (-3.95, -1.35, 0), rad(52)); grupo(nuevos(silla), (-3.15, -2.15, 0), rad(228))
    placa('pantalla_l', (0, 3.2, 1.7), (0, 0, 1.0), 5, 2, .9, (.72, .84, 1)); placa('cenital', (0, -.4, 4.2), (0, .1, .9), .5, 2.4, 5, (.85, .92, 1)); placa('contra_s', (4.2, -3.4, 2.6), (0, .3, 1.0), .7, 1.8, 9, (1, .72, .46)); placa('relleno_s', (-4.4, -4.8, 3.2), (0, 0, .8), 1.5, 1.5, .6, (.65, .78, 1)); camara((-4.35, -4.55, 1.80), (.25, .75, 1.20), 27, 6.3, 3.2)

def motor_v6(m1, m2, m3):
    """unidad de potencia y caja resumidas: bloque en V, plenum, escapes y turbo. En el marco del auto (trompa -Y)"""
    caja((0, 0, .26), (.34, .62, .24), m1, bisel=.02)
    for s in (-1, 1):
        caja((s * .17, 0, .43), (.18, .60, .17), m1, (0, s * rad(40), 0), .015); caja((s * .235, 0, .505), (.13, .58, .035), m3, (0, s * rad(40), 0), .008)
        for k in range(3): y = -.19 + k * .19; curva([(s * .25, y, .38), (s * .36, y + .05, .33), (s * .37, .30 + k * .03, .36 + k * .035), (s * .20, .48, .47), (s * .05, .56, .50)], .021, m2); cil((s * .20, y, .545), .022, .05, m2, (0, s * rad(40), 0))
    caja((0, -.02, .60), (.26, .52, .12), m3, bisel=.045); [cil((s * .06, -.19 + k * .19, .665), .036, .03, m2) for k in range(3) for s in (-1, 1)]; cil((0, .56, .47), .115, .10, m2, (rad(90), 0, 0), bisel=.02); cil((0, .43, .47), .10, .09, m1, (rad(90), 0, 0), bisel=.02); caja((0, .78, .30), (.22, .62, .26), m3, bisel=.03); caja((0, 1.10, .30), (.18, .22, .22), m3, bisel=.03)
    curva([(0, .60, .47), (0, .8, .50), (0, 1.15, .50)], .055, m2)
    for s in (-1, 1): R_ = liso('radiador', (.07, .072, .075), .55, .7); caja((s * .52, -.38, .34), (.045, .66, .36), R_, (rad(0), s * rad(-28), s * rad(12)), .006); [caja((s * .50, -.38, .20 + q * .035), (.05, .64, .004), m1, (0, s * rad(-28), s * rad(12))) for q in range(9)]; curva([(s * .47, -.05, .42), (s * .36, .08, .50), (s * .2, .12, .52)], .026, liso('manguera', (.03, .03, .032), .55)); curva([(s * .50, -.05, .22), (s * .35, .1, .2), (s * .18, .2, .2)], .022, liso('manguera', (.03, .03, .032), .55))

def montaje(v=''):
    """bahia de montaje: auto sin carroceria sobre caballetes, piezas alrededor"""
    world((.6, .68, .76), .05); caja((0, 4, -.05), (20, 22, .1), epoxi()); bl = liso('pared_m', (.50, .51, .51), .5); caja((0, 7.2, 2.2), (20, .2, 4.4), bl); caja((-8, 4, 2.2), (.2, 22, 4.4), bl); caja((9, 4, 2.2), (.2, 22, 4.4), bl); caja((0, 4, 4.4), (20, 22, .1), liso('techo_m', (.05, .052, .055), .8)); tubos_techo(-6, 8, -3, 7, 3.6, 5, 3, 11, (1, .98, .95), .14, 2.6, .8)
    G = liso('gab', (.035, .037, .04), .32, .3); al = liso('tapa_a', (.30, .31, .32), .3, .9); [(caja((-6.2 + i * .82, 6.75, .47), (.79, .65, .92), G, bisel=.012), [caja((-6.2 + i * .82, 6.415, .16 + k * .16), (.60, .018, .016), al) for k in range(5)]) for i in range(17)]; caja((.35, 6.75, .95), (14.0, .70, .035), al, bisel=.004); caja((.35, 7.07, 1.65), (14.0, .03, 1.2), liso('pared_h', (.10, .104, .11), .45)); caja((.35, 7.0, 2.38), (14, .34, .06), G); caja((.35, 6.88, 2.345), (13.8, .05, .01), luz('bajo_m', (1, .95, .88), 14))
    R = random.Random(4)
    for i in range(48): x = -6.0 + i * .27; h = R.uniform(.14, .34); caja((x, 7.045, 1.75), (R.uniform(.015, .04), .018, h), al if i % 3 else liso('mango', (.42, .06, .03), .4), (0, R.uniform(-.05, .05), 0), .004)
    monitor((2.6, 6.95, 1.68), .95, 'cad', 2, 0, 0, 1.6, False); monitor((3.7, 6.95, 1.68), .95, 'telemetria', 5, 0, 0, 1.6, False); objeto('bench_vice_01', (.2, 6.6, .97), 0); objeto('industrial_microscope', (4.9, 6.7, .97), 0)
    # auto: queda chasis, suspensiones, piso; fuera tapa motor, pontones, alas, trompa y ruedas
    f = lambda p: (np.zeros(len(p['F']), bool) if p['node'].startswith(('front_wing', 'fw_', 'rear_wing', 'rw_', 'wheel', 'driver', 'helmet', 'hands', 'rain')) or p['chart'].startswith(('ponton', 'borde')) else ((p['V'][p['F']][..., 0].max(1) < 2.28) & (p['V'][p['F']][..., 0].min(1) > -.42) if p['chart'].startswith(('nariz', 'cubierta')) else None))
    q = .32; auto_en((1.35, 1.25, q), rad(-84), 'muletto', f); m1 = liso('fundicion', (.36, .37, .38), .38, 1.); m2 = liso('inconel', (.42, .33, .26), .26, 1.); m3 = mat('fibra_p', (.020, .021, .023), .30, 0, .7, coatr=.10); g = nuevos(motor_v6, m1, m2, m3); grupo(g, (0, .78, .08), 0); grupo(g, (1.35, 1.25, q), rad(-84)); rj = liso('caballete', (.42, .05, .03), .35)
    def cab(): [tubo((s * .30, 0, 0), (s * .12, 0, q + .06), .018, rj, 10) for s in (-1, 1)]; tubo((-.30, 0, .02), (.30, 0, .02), .015, rj, 10); caja((0, 0, q + .05), (.40, .08, .05), liso('goma_c', (.02, .02, .02), .8), bisel=.01)
    c = nuevos(cab); a = nuevos(cab); grupo(c, (0, -1.35, 0)); grupo(a, (0, 1.45, 0)); grupo(c + a, (1.35, 1.25, 0), rad(-84))
    # piezas sobre carros: ala delantera y tapa motor, juego de ruedas
    f2 = lambda p: None if p['node'].startswith(('front_wing', 'fw_')) else np.zeros(len(p['F']), bool)
    def car1(): mesa(2.1, .8, .72, al, G, .03); auto_en((0, 2.62, .66), 0, 'muletto', f2)
    grupo(nuevos(car1), (-3.0, 3.4, 0), rad(24)); f3 = lambda p: None if p['node'].startswith('wheel_FL') else np.zeros(len(p['F']), bool)
    w, _ = auto_en((0, 0, 0), 0, 'muletto', f3); bpy.context.view_layer.update(); b = [o.matrix_world @ Vector(c) for o in w for c in o.bound_box]; ce = sum(b, Vector()) / len(b); grupo(w, -ce); copiar(w, (3.9, 4.5, .355), rad(-140)); copiar(w, (4.8, 4.5, .355), rad(-136)); copiar(w, (5.7, 4.4, .355), rad(-130)); grupo(w, (3.0, 4.6, .355), rad(-144))
    
    grupo(nuevos(carro), (-1.35, 2.3, 0), rad(28)); objeto('metal_tool_chest', (6.6, 3.8, 0), rad(-80)); objeto('industrial_storage_cart', (-4.8, 1.2, 0), rad(15)); grupo(nuevos(lambda: [caja((sx * 1.45, 0, .003), (.08, 6.0, .005), liso('raya_b', (.70, .70, .68), .5)) for sx in (-1, 1)]), (1.35, 1.25, 0), rad(-84))
    placa('llave', (-2.6, -3.0, 3.4), (1.1, 1.2, .5), 2.6, 1.4, 5.5, (1, .98, .95)); placa('contra', (4.4, 6.2, 3.3), (1, 1.2, .5), 4, .5, 13, (.78, .88, 1)); placa('techo', (1.1, 1.2, 3.4), (1.1, 1.2, 0), .8, 5, 6); camara((-2.0, -3.3, 1.40), (.75, 1.3, .60), 27, 5.0, 4)

def garaje(v=''):
    """box en fin de semana: auto propio en su lugar, paneles y portones a la calle"""
    world((.6, .68, .76), .04); caja((0, 1, -.05), (12, 12, .1), liso('piso_g', (.20, .205, .21), .16, 0, .5)); pn = liso('panel_g', (.040, .042, .046), .38, .1, .3); al = liso('tapa_a', (.30, .31, .32), .3, .9)
    [caja((x, 1, 1.6), (.08, 12, 3.2), pn) for x in (-3.4, 3.4)]; caja((0, 6.6, 1.6), (6.8, .08, 3.2), pn); caja((0, 1, 3.3), (12, 12, .06), liso('techo_g', (.02, .021, .023), .8))
    for x in (-3.35, 3.35): [caja((x, -3 + i * 1.6, 1.6), (.02, .02, 3.2), al) for i in range(7)]; caja((x * .985, 1, 2.62), (.03, 9.6, .05), luz('franja_g', (1, .96, .90), 8))
    for i in range(3): a = 1.0 + i * 2.1; caja((0, a - 1.2, 3.05), (5.2, .10, .05), luz('aro_g', (1, .98, .95), 11)); [caja((s * 2.6, a - 1.2, 2.6), (.08, .10, .9), luz('aro_g', (1, .98, .95), 11)) for s in (-1, 1)]
    auto_en((.35, .9, 0), 0, 'muletto'); G = liso('gab', (.035, .037, .04), .32, .3); [(caja((s * 2.95, 2.0 + i * .82, .5), (.65, .79, 1.0), G, bisel=.012), [caja((s * 2.615, 2.0 + i * .82, .2 + k * .18), (.016, .60, .016), al) for k in range(4)]) for i in range(5) for s in (-1, 1)]; [caja((s * 2.95, 3.64, 1.02), (.70, 4.2, .04), al, bisel=.005) for s in (-1, 1)]
    [monitor((s * 1.05 + .2, 6.45, 2.05), 1.35, t, 8 + s, 0, 0, 1.5, False) for s, t in ((-1, 'tiempos'), (1, 'telemetria'))]; [monitor((3.25, 2.4 + i * 1.1, 1.75), .85, ('telemetria', 'pista', 'tiempos')[i], 50 + i, rad(-90), 0, 1.4, False) for i in range(3)]
    f3 = lambda p: None if p['node'].startswith('wheel_RL') else np.zeros(len(p['F']), bool); w, _ = auto_en((0, 0, 0), 0, 'muletto', f3); bpy.context.view_layer.update(); b = [o.matrix_world @ Vector(c) for o in w for c in o.bound_box]; ce = sum(b, Vector()) / len(b); grupo(w, -ce); mt = liso('manta', (.03, .031, .033), .75); [(copiar(w, (-2.75, -1.6 + i * .86, .36), rad(8))) for i in range(3)]; grupo(w, (-2.0, -2.3, .36), rad(14)); grupo(nuevos(carro), (2.75, -.2, 0), rad(-84))
    placa('calle', (0, -5.2, 2.4), (0, 1, .5), 6, 2.4, 1.5, (.80, .90, 1)); placa('techo', (.35, .9, 3.0), (.35, .9, 0), .8, 5, 5); placa('contra', (.3, 6.0, 2.6), (.3, .8, .5), 4, .4, 9, (.8, .9, 1)); camara((-2.3, -4.6, 1.25), (.80, 1.0, .82), 27, 4.6, 4)

def cfd(v=''):
    """sala de calculo: pasillo de gabinetes"""
    world((.3, .5, .9), .006); caja((0, 8, -.05), (9, 26, .1), tex('large_grey', 1) if False else liso('piso_c', (.16, .165, .175), .14, 0, .6)); jn = liso('junta_c', (.03, .031, .033), .6); [caja((0, -4 + i * .6, .001), (9, .006, .003), jn) for i in range(44)]; [caja((-4 + i * .6, 8, .001), (.006, 26, .003), jn) for i in range(14)]; caja((0, 8, 3.1), (9, 26, .1), liso('techo_c', (.03, .032, .035), .8)); caja((0, 20.5, 1.5), (9, .1, 3.2), liso('fondo_c', (.03, .032, .035), .6))
    B = [nuevos(rack, 2.15, k) for k in range(5)]; R = random.Random(2)
    for s in (-1, 1):
        for i in range(30): copiar(B[R.randrange(5)], (.55 + s * 1.05, -2.2 + i * .62, 0), rad(90 * -s) if s > 0 else rad(90))
    [bpy.data.objects.remove(o) for b in B for o in b]; [caja((.55 + s * .62, 7, 2.95), (.05, 24, .02), luz('lin_c', (.80, .92, 1), 14)) for s in (-1, 1)]; [caja((.55 + s * 1.5, 7, 2.62), (.5, 24, .06), liso('bandeja', (.12, .125, .13), .5, .7)) for s in (-1, 1)]; [curva([(.55 + s * 1.5 + q * .05, -3, 2.68), (.55 + s * 1.5 + q * .06, 8, 2.70), (.55 + s * 1.5 + q * .05, 19, 2.68)], .018, liso('cable%d' % (q % 3), ((.03, .12, .30), (.30, .20, .03), (.03, .03, .035))[q % 3], .6)) for s in (-1, 1) for q in range(-3, 4)]
    placa('fondo', (.55, 19.8, 1.6), (.55, 0, 1.2), 1.2, 2.4, 9, (.55, .78, 1)); placa('techo', (.55, 4, 2.9), (.55, 4, 0), .8, 14, 1.6, (.85, .94, 1)); camara((.15, -3.6, 1.45), (.75, 6, 1.25), 28, 4.5, 2.8)

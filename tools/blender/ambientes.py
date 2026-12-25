"""Ambientes de la gestion. python ambientes.py <salida.png> <escena[:variante]> [ancho] [muestras]
   Regla de composicion: el tercio izquierdo queda calmo y oscuro para el texto; el motivo va a la derecha."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from taller import *

def nave_abajo(z=-1.7, luzf=1., auto=True, hora='dia'):
    """la nave que se ve desde la oficina: piso z, detras del vidrio (y > 0)"""
    caja((0, 14, z - .05), (44, 27, .1), epoxi()); w = liso('pared_n', (.17, .175, .18), .7); caja((0, 27, z + 4.5), (44, .2, 9), w); caja((-19, 14, z + 4.5), (.2, 27, 9), w); caja((19, 14, z + 4.5), (.2, 27, 9), w); caja((0, 14, z + 9), (44, 27, .1), liso('techo_n', (.10, .105, .11), .8))
    v = liso('viga', (.16, .17, .18), .5, .4)
    for y in range(3, 27, 5):
        for x in range(-18, 19, 3): tubo((x, y, z + 7.6), (x + 1.5, y, z + 8.6), .035, v, 8); tubo((x + 1.5, y, z + 8.6), (x + 3, y, z + 7.6), .035, v, 8)
        caja((0, y, z + 7.6), (38, .09, .09), v); caja((0, y, z + 8.6), (38, .09, .09), v)
    tubos_techo(-18, 18, 1, 26, z + 7.4, 7, 5, 9 * luzf, (1, .98, .95), .25, 2.4)
    # entrepiso vidriado del fondo y panel oscuro abajo: la luz de esas ventanas marca la hora
    vent = dict(dia=(((1, .80, .58), .9), ((1, .86, .70), .5), ((.85, .92, 1), .7)), tarde=(((1, .42, .13), .9), ((1, .50, .20), .6), ((1, .36, .10), .75)), noche=(((1, .72, .42), .5), ((1, .72, .42), .35), ((1, .66, .36), .45)))[hora]
    os_ = liso('panel_nv', (.035, .037, .040), .5); caja((0, 26.8, z + 1.5), (38, .1, 3.0), os_); caja((0, 26.2, z + 3.25), (38, 1.6, .25), os_)
    for k in range(12): x = -17 + k * 3.1; caja((x, 26.75, z + 4.7), (2.8, .05, 2.2), luz('ofi%d' % (k % 3), *vent[k % 3]) if hora != 'noche' or k in (2, 7, 8) else luz('ofi_off', (.30, .45, .9), .035)); caja((x + .6, 26.6, z + 4.0), (1.0, .1, .7), os_, bisel=.04); caja((x + 1.55, 26.55, z + 4.7), (.09, .1, 2.5), os_)
    [tubo((x, 25.45, z + 3.4), (x, 25.45, z + 4.4), .02, os_, 8) for x in np.arange(-18.5, 19, 1.5)]; tubo((-18.5, 25.45, z + 4.4), (18.5, 25.45, z + 4.4), .025, os_, 8)
    # bahias pintadas, autos y armarios
    raya = liso('raya_b', (.70, .70, .68), .5); G = liso('gab', (.035, .037, .04), .32, .3); al = liso('tapa_a', (.30, .31, .32), .3, .9)
    for k, x in enumerate((-9, -3, 3, 9)):
        for s in (-2.4, 2.4): caja((x + s, 11, z + .004), (.08, 8, .006), raya)
        for j in range(6): caja((x - 2.0 + j * .8, 16.2, z + .48), (.76, .6, .94), G, bisel=.01); caja((x - 2.0 + j * .8, 15.89, z + .80), (.6, .02, .02), al)
        caja((x, 16.2, z + .97), (4.9, .66, .035), al); monitor((x + 1.2, 16.35, z + 1.6), .9, 'telemetria', k, 0, 0, 2.2, False)
    if auto:
        a, _ = auto_en((3.1, 9.6, z), rad(-14), nor=False); copiar(a, (-6.4, 1.2, 0))
    caja((-15, 20, z + 1.5), (5, 5, 3), liso('cabina', (.55, .56, .56), .6)); caja((-12.4, 20, z + 1.6), (.05, 4, 1.8), luz('cab', (1, .95, .85), 2.2))

def oficina(v='dia'):
    L = dict(dia=(1.15, (.86, .93, 1), 70, .35), tarde=(.30, (1, .50, .22), 62, .8), noche=(.07, (.40, .55, 1), 5, 1.0))[v]
    world(L[1], .04 if v != 'noche' else .012); nave_abajo(luzf=L[0], hora=v)
    piso = tex('oak_wood_planks', 2.6, (.34, .27, .22), (.22, .5), .6); caja((0, -3.2, -.05), (9.2, 6.6, .1), piso); osc = tex('dark_wood', 2.2, (.55, .46, .40), (.28, .5), .5); gris = tex('grey_plaster_02', 3, (.36, .37, .38))
    caja((-4.55, -3.2, 1.5), (.1, 6.6, 3), osc); caja((4.55, -3.2, 1.5), (.1, 6.6, 3), gris); caja((0, -6.5, 1.5), (9.2, .1, 3), gris); caja((0, -3.2, 3.03), (9.2, 6.6, .06), liso('cielorraso', (.30, .30, .30), .9))
    for i in range(1, 9): caja((-4.49, -6.4 + i * .74, 1.5), (.02, .008, 3), liso('junta', (.004, .004, .004), .9))
    # frente vidriado hacia la nave
    n = liso('perfil', (.015, .016, .017), .35, .6); caja((0, 0, 1.5), (9.1, .012, 3), vidrio())
    for x in (-4.5, -2.7, -.9, .9, 2.7, 4.5): caja((x, 0, 1.5), (.06, .10, 3), n, bisel=.004)
    caja((0, 0, .06), (9.1, .12, .12), n); caja((0, 0, 2.96), (9.1, .12, .1), n); None
    # escritorio y puesto de trabajo a la derecha
    def esc():
        caja((0, 0, .735), (2.3, .95, .05), tex('dark_wood', 1.6, (.75, .62, .52), (.18, .4), .4, nm='nogal', coat=.3), bisel=.006); caja((-.98, 0, .355), (.05, .86, .71), n, bisel=.004); caja((.82, .0, .355), (.46, .80, .70), n, bisel=.006)
        for k in range(3): caja((.82, -.405, .15 + k * .22), (.42, .012, .20), liso('frente', (.03, .032, .034), .4), bisel=.003)
    grupo(nuevos(esc), (2.15, -2.15, 0), rad(8)); sl = nuevos(silla); grupo(sl, (2.45, -3.12, 0), rad(168))
    monitor((1.75, -1.95, 1.10), .70, 'telemetria', 3, rad(188), 0, 1.5); monitor((2.50, -1.85, 1.10), .70, 'tiempos', 2, rad(180), 0, 1.3)
    objeto('desk_lamp_arm_01', (3.05, -2.05, .76), rad(200)); objeto('binder_notebook', (1.42, -2.45, .762), rad(20)); teclado((2.18, -2.42, .76), rad(8)); auricular((1.30, -2.02, .76), .4)
    # repisa con cascos y copas sobre la madera
    X = 4.30
    for z in (1.30, 1.86): caja((X, -1.35, z), (.38, 2.3, .035), n, bisel=.003); caja((X - .10, -1.35, z - .022), (.02, 2.2, .008), luz('led_r', (1, .74, .46), 7))
    casco((X, -2.1, 1.32), rad(-75), ((.45, .02, .02), 0, 0)); casco((X, -1.3, 1.32), rad(-80), ((.70, .70, .68), 0, 0)); casco((X, -.6, 1.32), rad(-70), ((.02, .05, .16), 0, 0)); objeto('book_encyclopedia_set_01', (X, -1.0, 1.88), rad(-90)); copa((X, -2.15, 1.88), .30, 0); copa((X, -1.75, 1.88), .24, 1); copa((X, -.55, 1.88), .27, 2)
    objeto('mid_century_lounge_chair', (-2.7, -1.35, 0), rad(-150)); objeto('mid_century_lounge_chair', (-1.1, -1.05, 0), rad(160)); objeto('modern_coffee_table_01', (-1.95, -2.0, 0), rad(10), .8); objeto('potted_plant_02', (.55, -.55, 0), 0, 1.0)
    # luces: la nave manda; adentro calido y bajo
    placa('dia', (0, 7, 4.2), (0, -3, .6), 8, 1.6, 2.2 * L[2] / 30, L[1]); placa('interior', (1.9, -2.6, 2.95), (1.9, -2.6, 0), 1.7, .12, 14 * L[3], (1, .84, .66), True); placa('inte2', (-2.2, -2.6, 2.95), (-2.2, -2.6, 0), 1.7, .12, 6 * L[3], (1, .84, .66), True); placa('lampara', (3.02, -2.30, 1.22), (2.4, -2.5, .7), .10, .10, 160 * L[3], (1, .76, .48))
    camara((-1.0, -6.0, 1.55), (.55, 0, .98), 23, 4.6, 5.6)

def copa(loc, h, tipo=0, m=None):
    m = m or liso(('plata', 'oro', 'acero')[tipo % 3], ((.80, .81, .83), (.86, .60, .24), (.55, .57, .60))[tipo % 3], .16, 1.); P = [[(0, 0), (.36, 0), (.36, .05), (.20, .09), (.07, .16), (.05, .34), (.09, .40), (.30, .52), (.40, .74), (.43, 1.0), (.41, 1.0), (.36, .74), (.2, .5), (0, .46)], [(0, 0), (.32, 0), (.32, .10), (.08, .13), (.06, .5), (.36, .60), (.40, .98), (.375, .98), (.32, .64), (0, .6)], [(0, 0), (.30, 0), (.30, .08), (.12, .10), (.16, .5), (.40, 1.0), (.38, 1.0), (.12, .5), (0, .48)]][tipo % 3]
    return revol([(r * h * .72, z * h) for r, z in P], m, loc, 64)

def muro(v=''):
    """muro de boxes de noche, desde atras de los puestos"""
    cielo('qwantani_dusk_2_puresky', .30); neg = liso('chapa', (.020, .021, .023), .32, .2, .4); al = liso('alu_m', (.34, .35, .36), .34, 1.); gr = tex('concrete_wall_008', 2.5, (.55, .55, .55))
    caja((0, 0, -.05), (70, 9, .1), tex('asphalt_pit_lane', 3.2, (.50, .51, .53), (.12, .75), 1.6)); caja((0, 14, -.06), (160, 20, .1), tex('asphalt_pit_lane', 4, (.42, .43, .45), (.16, .8), 1.4, nm='pista'))
    caja((0, 2.55, .52), (70, .35, 1.04), gr); caja((0, 2.55, 1.07), (70, .42, .06), al)
    # estructura: base, mesada, pantallas, techo
    caja((.9, .55, .14), (7.0, 3.1, .28), neg, bisel=.015); caja((.9, -1.02, .10), (7.0, .02, .05), luz('zocalo', (1, .93, .84), 5)); caja((.9, 1.42, 1.18), (6.9, .62, .05), neg, bisel=.01); caja((.9, 1.70, .72), (6.9, .05, .9), neg)
    for x in (-2.55, 4.35): caja((x, .95, 1.75), (.09, 1.9, 2.95), neg, bisel=.02); caja((x, -.02, 1.75), (.03, .012, 2.9), luz('canto', (1, .95, .88), 3.0))
    caja((.9, .65, 3.22), (7.5, 2.9, .13), neg, bisel=.03); caja((.9, -.79, 3.20), (7.4, .02, .022), luz('visera', (1, .96, .9), 9)); caja((.9, .35, 3.145), (6.4, .10, .02), luz('luzpuesto', (1, .93, .82), 5))
    tp = ['telemetria', 'tiempos', 'pista', 'telemetria', 'barras', 'tiempos', 'via', 'telemetria', 'tiempos', 'pista']
    for i in range(10): monitor((-2.13 + i * .674, 1.55, 2.34), .645, tp[i], i, 0, rad(-8), 1.5, False)
    for i in range(10): monitor((-2.13 + i * .674, 1.60, 1.92 - .02), .645, tp[(i * 3 + 1) % 10], i + 20, 0, rad(-2), 1.5, False)
    for i in range(6): monitor((-1.8 + i * 1.10, 1.47, 1.46), .50, ('telemetria', 'tiempos')[i % 2], i + 40, 0, rad(-14), 1.3, False)
    S = nuevos(taburete); [copiar(S, (-1.8 + i * 1.10, .62, .28), rad((178, 190, 172, 205, 180, 160)[i])) for i in range(1, 6)]; grupo(S, (-1.8, .62, .28), rad(176))
    for i in range(6): caja((-1.8 + i * 1.10 + .30, 1.27, 1.225), (.24, .13, .045), liso('radio', (.03, .031, .033), .5), (rad(18), 0, 0), .008); [caja((-1.8 + i * 1.10 + .22 + k * .032, 1.215, 1.25), (.02, .012, .006), luz('bot%d' % (k % 3), ((1, .2, .1), (.2, 1, .4), (1, .8, .3))[k % 3], 3)) for k in range(6)]
    for i in (0, 2, 3, 5): auricular((-1.8 + i * 1.10 - .16, 1.25, 1.205), i * .7)
    # antenas y mastil
    for x in (-1.6, .2, 3.2): tubo((x, 1.4, 3.28), (x, 1.4, 4.3), .012, al); cil((x, 1.4, 4.2), .035, .32, neg)
    # la recta, el alambrado y la tribuna de enfrente
    bl = liso('blanco_p', (.72, .72, .70), .45); [caja((-40 + i * 8, 9.0, -.005), (.22, 4.6, .004), bl) for i in range(11)]; caja((0, 5.0, -.004), (160, .14, .004), bl); caja((0, 19.5, -.004), (160, .14, .004), bl); caja((0, 22, .55), (160, .3, 1.1), gr)
    for i in range(-14, 15): tubo((i * 4, 22.3, 1), (i * 4, 21.7, 4.4), .05, al, 8)
    R = random.Random(3); tr = liso('grada', (.05, .052, .056), .8)
    for k in range(9): caja((4, 26 + k * 1.3, 2.4 + k * .75), (74, 1.3, .75), tr)
    P = [liso('pub%d' % i, c, .9) for i, c in enumerate(((.16, .04, .035), (.20, .20, .19), (.04, .06, .12), (.17, .10, .04), (.03, .03, .035), (.12, .11, .10)))]
    for k in range(9):
        for i in range(150):
            if R.random() < .80: x = -32 + i * .48 + R.uniform(-.1, .1); gente((x, 25.7 + k * 1.3, 2.8 + k * .75), P[R.randrange(6)])
    caja((4, 33, 13.2), (76, 15, .35), liso('techo_t', (.10, .105, .11), .6)); [caja((-30 + i * 6, 25.6, 12.9), (3.2, .25, .16), luz('refl', (1, .97, .92), 42)) for i in range(12)]
    for i, x in enumerate((-34, -12, 10, 32)): tubo((x, 24.4, 0), (x, 24.4, 17), .16, al, 10); [caja((x + (k - 2) * .8, 24.2, 17 + j * .8), (.6, .1, .55), luz('torre', (.90, .95, 1), 70)) for k in range(5) for j in range(2)]
    placa('pista_l', (4, 16, 15), (0, 6, 0), 40, 2.5, 3.2, (.93, .96, 1)); placa('boxes', (0, -6.5, 4.6), (1, 1, 1.2), 14, .8, 2.6, (1, .90, .78)); placa('bajo', (.9, .3, 3.1), (.9, .9, 0), 6, .25, 4.2, (1, .92, .80))
    camara((-4.55, -3.95, 1.62), (-.35, 2.4, 1.78), 27, 5.6, .9)
_G = {}
def gente(loc, m):
    """espectador lejano: solo un bulto de color (se ve desenfocado)"""
    k = len(_G) and int(abs(loc[0] * 37 + loc[1] * 11)) % 4; piel = liso('piel%d' % k, ((.30, .17, .11), (.17, .09, .055), (.05, .045, .04), (.38, .24, .17))[k], .7)
    for n, d, r, e, mm in (('t' + m.name, 0, .20, (1.05, .65, 1.35), m), ('c%d' % k, .36, .105, (.9, 1., 1.2), piel)):
        q = (loc[0] + d * .1 * (k - 1.5), loc[1], loc[2] + d)
        if n not in _G: _G[n] = esf(q, r, mm, e)
        else: c = _G[n].copy(); c.location = q; bpy.context.scene.collection.objects.link(c)
def taburete():
    n = liso('plastico_neg', (.012, .012, .013), .42); a = liso('alu', (.32, .33, .34), .32, 1.); t = liso('cuero', (.022, .022, .024), .46); cil((0, 0, .015), .24, .03, a, bisel=.008); cil((0, 0, .35), .035, .66, a); curva([(.19 * math.cos(q), .19 * math.sin(q), .27) for q in [i * math.pi / 4 for i in range(8)]], .012, a, True); caja((0, 0, .72), (.45, .43, .09), t, bisel=.04); caja((0, .20, .98), (.44, .07, .40), t, (rad(-8), 0, 0), .035); caja((0, .245, 1.0), (.36, .012, .26), n, (rad(-8), 0, 0), .006)

def tunel(v=''):
    """camara de ensayo con modelo al 60 % sobre cinta"""
    world((.6, .7, .8), .02); W, H = 4.6, 3.3; pared = liso('panel_t', (.40, .42, .43), .30, .1, .3); jun = liso('junta_t', (.03, .032, .034), .6); piso = epoxi((.17, .175, .185), 'piso_t', (.10, .22))
    caja((0, 4, -.03), (W, 20, .06), piso); caja((-W / 2, 4, H / 2), (.1, 20, H), pared); caja((W / 2, 4, H / 2), (.1, 20, H), pared); caja((0, 4, H), (W, 20, .1), pared)
    for i in range(12):
        y = -5.6 + i * 1.6
        for x in (-W / 2 + .052, W / 2 - .052): caja((x, y, H / 2), (.006, .014, H), jun)
        caja((0, y, H - .052), (W, .014, .006), jun)
    for x in (-W / 2 + .053, W / 2 - .053):
        for z in (.75, 2.05): caja((x, 4, z), (.006, 20, .012), jun)
    # luminarias corridas
    for x in (-1.45, 1.45): caja((x, 4, H - .056), (.16, 19, .012), luz('tira_t', (.90, .96, 1), 10))
    # fondo: difusor que se abre y los alabes que doblan el aire en la esquina
    caja((0, 16.2, H / 2), (W + 3, .1, H + 2), liso('fondo_t', (.012, .014, .016), .7)); P = liso('alabe', (.26, .28, .29), .32, .8)
    for i in range(15): caja((-W / 2 + (i + .5) * W / 15, 14.2, H / 2), (.02, .62, H), P, rad(-42))
    for s in (-1, 1): placa('boca%d' % s, (s * 1.4, 15.6, H / 2), (0, 6, .8), 1.8, 2.8, 2.6, (.55, .75, 1))
    # cinta de acero con marco y ranuras de succion
    c = liso('cinta', (.36, .37, .38), .17, 1.); caja((0, .1, .004), (1.75, 4.7, .012), c); n = liso('marco_c', (.03, .032, .034), .4, .5)
    for x in (-.91, .91): caja((x, .1, .006), (.07, 4.9, .016), n); [caja((x, -2.2 + k * .092, .0155), (.045, .05, .003), jun) for k in range(50)]
    for y in (-2.32, 2.52): caja((0, y, .006), (1.9, .07, .016), n)
    f = lambda p: None if not p['node'].startswith(('driver', 'helmet', 'hands')) else np.zeros(len(p['F']), bool)
    auto_en((0, 0, .018), 0, 'resina', f, True, .6); bpy.data.materials['tyre_band'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.03, .03, .031, 1)
    # mastil central, brazos de rueda
    a = liso('acero_t', (.30, .31, .33), .28, 1.); caja((0, .12, 2.02), (.055, .34, 2.4), a, bisel=.025); caja((0, .12, 3.12), (.34, .9, .35), a, bisel=.05)
    for y in (-1.02, 1.02):
        for s in (-1, 1): caja((s * .86, y, .21), (.48, .05, .022), a, bisel=.008); caja((s * 1.14, y, .13), (.12, .24, .26), n, bisel=.012); caja((s * 1.14, y - .121, .19), (.05, .004, .012), luz('est', (.2, 1, .45), 8))
    # sala de control del otro lado del vidrio, con sus pantallas
    x = W / 2; caja((x - .03, 1.2, 1.62), (.05, 3.1, 1.15), n); caja((x - .056, 1.2, 1.62), (.01, 2.94, .99), liso('hueco', (.020, .017, .014), .5)); caja((x - .063, 1.2, 1.98), (.004, 2.7, .03), luz('sala_c', (1, .78, .52), 7))
    [monitor((x - .066, .15 + k * .52, 1.55), .46, ('cfd', 'telemetria', 'barras', 'telemetria', 'cfd')[k], 60 + k, rad(-90), 0, 1.1, False) for k in range(5)]
    placa('llave', (-1.6, -2.6, 3.1), (0, 0, .3), 1.2, 1.2, 4.2, (.95, .98, 1)); placa('contra', (1.3, 4.4, 2.9), (0, 0, .4), 1.6, .8, 13, (.72, .86, 1)); placa('techo', (0, .2, 3.15), (0, 0, 0), .5, 4.5, 4)
    camara((-1.72, -4.3, .98), (.42, .5, .62), 27, 3.9, 4)

def nave(v=''):
    """fabricacion en fibra: autoclaves, mesas de laminado y moldes"""
    world((.6, .66, .72), .05); caja((0, 6, -.05), (26, 30, .1), epoxi()); w = liso('pared_f', (.42, .43, .43), .6); zo = liso('zocalo_f', (.045, .048, .052), .45); caja((0, 16.88, .65), (26, .06, 1.3), zo); caja((10.38, 6, .65), (.06, 30, 1.3), zo); caja((-9.88, 6, .65), (.06, 30, 1.3), zo)
    # sala limpia vidriada al fondo, puente grua, carteles y estanterias
    caja((-5.4, 16.2, 2.0), (6.8, .02, 2.2), vidrio()); caja((-5.4, 16.6, 2.0), (6.6, .05, 2.1), luz('limpia', (.86, .94, 1), 1.5)); [caja((-8.8 + k * 1.36, 16.2, 1.6), (.07, .1, 3.2), zo) for k in range(6)]; caja((-5.4, 16.2, .5), (6.8, .08, 1.0), zo); caja((-5.4, 16.2, 3.2), (6.9, .14, .16), zo); [caja((-7.8 + k * 1.5, 16.45, 1.3), (1.1, .1, .5), liso('sil_l', (.10, .11, .12), .6), bisel=.05) for k in range(4)]
    am = liso('grua', (.62, .36, .03), .4, 0, .3); caja((0, 9.6, 5.15), (20.5, .34, .46), am, bisel=.02); caja((5.2, 9.6, 4.82), (.7, .5, .30), zo, bisel=.03); tubo((5.2, 9.6, 4.7), (5.2, 9.6, 3.75), .012, zo, 8); [caja((x, 6, 5.30), (.20, 30, .30), liso('viga_f', (.20, .21, .22), .5, .5)) for x in (-9.7, 10.2)]
    pass
    for k in range(4): caja((10.0, -1.6 + k * 1.9, 1.05), (.6, 1.8, .04), zo); caja((10.0, -1.6 + k * 1.9, 1.75), (.6, 1.8, .04), zo); caja((10.0, -1.6 + k * 1.9, .45), (.6, 1.8, .04), zo); [caja((10.0, -2.3 + k * 1.9 + j * .5, 1.22 + (j % 2) * .70), (.4, .36, .26), liso('cajon%d' % (j % 3), ((.10, .16, .24), (.26, .27, .27), (.22, .10, .04))[j % 3], .5), bisel=.02) for j in range(3)]
    caja((0, 17, 4), (26, .2, 8), w); caja((-10, 6, 4), (.2, 30, 8), w); caja((10.5, 6, 4), (.2, 30, 8), w); caja((0, 6, 7.4), (26, 30, .1), liso('techo_f', (.06, .063, .067), .8))
    tubos_techo(-9, 10, -4, 16, 5.6, 5, 5, 11, (1, .98, .95), .22, 2.4, 1.7); vg = liso('viga_f', (.20, .21, .22), .5, .5); [caja((0, y, 6.6), (26, .16, .34), vg) for y in range(-6, 17, 4)]
    for k in range(3): tubo((-9.4 + k * .5, -8, 5.9 - k * .1), (-9.4 + k * .5, 17, 5.9 - k * .1), .11, liso('cano%d' % k, ((.42, .43, .44), (.10, .20, .38), (.42, .43, .44))[k], .35, .7))
    # autoclaves: cilindro, brida con pernos, puerta abierta en una
    ac = liso('ac_pint', (.56, .57, .57), .34, .1, .4); inx = liso('inox', (.52, .53, .54), .24, 1.); osc = liso('int_ac', (.05, .05, .052), .5, .6); rj = liso('señal', (.60, .06, .03), .4)
    def autoclave(R, abierta):
        P = [(R * .90, -.02), (R * 1.0, -.02), (R * 1.13, 0), (R * 1.13, .26), (R * 1.02, .30), (R * 1.02, 5.6), (R * .8, 6.1), (0, 6.3)]; o = revol(P, ac, n=128); o.rotation_euler = (rad(-90), 0, 0); i = revol([(R * .90, -.01), (R * .90, 5.4), (0, 5.4)], osc, n=96); i.rotation_euler = (rad(-90), 0, 0)
        for k in range(28): a = 2 * math.pi * k / 28; cil((R * 1.075 * math.cos(a), -.04, R * 1.075 * math.sin(a)), .035, .09, inx, (rad(90), 0, 0), 6)
        def puerta(): d = revol([(R * 1.13, 0), (R * 1.13, .16), (R * .95, .24), (R * .6, .48), (0, .60)], ac, n=128); d.rotation_euler = (rad(90), 0, 0); r = revol([(0, .0), (R * .98, .0), (R * 1.13, 0)], inx, n=96); r.rotation_euler = (rad(90), 0, 0); [caja((0, -.56, 0), (R * 1.0, .07, .07), rj, (0, q, 0), .01) for q in (0, rad(60), rad(120))]; cil((0, -.62, 0), .16, .16, inx, (rad(90), 0, 0))
        D = nuevos(puerta)
        if abierta: grupo(D, (R * 1.13 + R * .60, -R * .98, 0), rad(62)); caja((0, 1.9, -R * .52), (R * 1.2, 3.6, .05), inx); [caja((0, .3 + k * 1.1, R * .86), (R * .8, .5, .03), luz('int_l', (1, .82, .60), 9)) for k in range(4)]; molde((0, 1.2, -R * .48), .9)
        else: grupo(D, (0, -.05, 0), 0)
        for y in (1.0, 4.4): caja((0, y, -R * 1.02), (R * 1.7, .35, R * .5), liso('cuna', (.05, .052, .055), .5), bisel=.01)
        caja((-R * 1.05, .9, .25), (.12, .5, .75), liso('tablero', (.12, .125, .13), .4), bisel=.01)
    grupo(nuevos(autoclave, 1.45, True), (3.1, 7.2, 1.85)); grupo(nuevos(autoclave, 1.05, False), (7.3, 6.6, 1.42)); caja((3.1, 5.4, .06), (1.6, 3.4, .03), inx); [caja((3.1 + s, 4.6, .012), (.10, 5.2, .02), inx) for s in (-.5, .5)]
    # mesas con moldes y preimpregnado
    def puesto(k):
        mesa(2.6, 1.15, .92, inx, vg, .04); (molde((0, 0, .94), 1.0) if k % 2 == 0 else ala_molde((0, 0, .94)))
        [cil((-1.12, -.30 + q * .26, 1.02), .075, .5, liso('rollo', (.018, .019, .020), .34, 0, .4), (0, rad(90), rad(90)) if False else (rad(90), 0, 0), 32) for q in (0,)]; caja((.95, -.32, .955), (.42, .3, .012), liso('papel_a', (.20, .34, .52), .7), .2)
    for k, (x, y, r) in enumerate(((-.9, 2.3, 4), (1.9, 2.0, -3), (-2.1, 5.9, 2), (4.9, 1.6, 0), (-3.0, 9.6, 0))): grupo(nuevos(puesto, k), (x, y, 0), rad(r))
    __import__('ambientes2').carro and grupo(nuevos(__import__('ambientes2').carro), (3.45, .75, 0), rad(25)); objeto('metal_tool_chest', (8.2, 3.6, 0), rad(-90)); objeto('korean_fire_extinguisher_01', (6.0, 5.2, 0)); objeto('worn_metal_rack', (-7.4, 11, 0), rad(90)); [caja((x, 4.0, .004), (.10, 24, .004), liso('senda', (.55, .43, .04), .5)) for x in (-4.6, -6.6)]
    placa('llave', (-3.5, -3, 5.0), (1.5, 4, .8), 5, 1.4, 4.0, (1, .97, .92)); placa('fondo', (4, 15.5, 5.2), (3, 6, 1), 8, .8, 7, (.76, .87, 1)); placa('borde', (9.4, 1, 3.6), (2, 4, 1), 1.2, 5, 4, (1, .86, .68))
    camara((-2.55, -3.6, 1.62), (1.55, 5.0, 1.38), 25, 6.0, 4.5)
def molde(loc, e=1.):
    """molde hembra de una carcasa con la pieza de fibra apoyada"""
    N, K = 36, 20; V = []; F = []
    for i in range(N + 1):
        u = i / N; s = (u - .5) * 1.5; w = .30 * (1 - .55 * u ** 1.6); h = .30 * (.25 + .75 * math.sin(math.pi * min(1, .25 + u * .7)))
        for j in range(K + 1): a = math.pi * j / K; V.append((loc[0] + s * e, loc[1] + w * math.cos(a) * e, loc[2] + (.045 + h * math.sin(a) ** .8) * e))
    for i in range(N):
        for j in range(K): q = i * (K + 1) + j; F.append((q, q + 1, q + K + 2, q + K + 1))
    m = mat('fibra_p', (.020, .021, .023), .30, 0, .7, coatr=.10); malla(V, F, m); caja((loc[0], loc[1], loc[2] + .022 * e), (1.7 * e, .86 * e, .044 * e), liso('molde', (.30, .20, .10), .42), bisel=.006)
def ala_molde(loc):
    m = mat('fibra_p', (.020, .021, .023), .30, 0, .7, coatr=.10)
    for q, (y, z, c, inc) in enumerate(((-.18, .09, .34, 6), (.10, .15, .22, 16), (.27, .22, .15, 26))): caja((loc[0], loc[1] + y, loc[2] + z), (1.75, c, .022), m, (rad(inc), 0, 0), .010)
    for s in (-1, 1): caja((loc[0] + s * .88, loc[1] + .03, loc[2] + .15), (.016, .72, .30), m, bisel=.006)
    caja((loc[0], loc[1], loc[2] + .02), (1.9, .85, .04), liso('molde2', (.05, .16, .22), .4), bisel=.006)

try: from ambientes2 import *
except ImportError: pass
ESC = {k: v for k, v in globals().items() if k in ('oficina', 'muro', 'tunel', 'nave', 'directorio', 'prensa', 'simulador', 'montaje', 'garaje', 'cfd')}
EXPO = {'prensa': -1.1, 'directorio': -.4, 'tunel': -.25, 'simulador': -.5, 'cfd': -.4, 'oficina:noche': -1.5, 'oficina:tarde': -.35}
def trabajos():
    O = ['oficina:dia', 'muro', 'tunel', 'nave', 'directorio', 'prensa', 'simulador', 'montaje', 'garaje', 'cfd', 'oficina:tarde', 'oficina:noche']
    return [('ambientes/%s.webp' % o.replace(':', '-'), 'ambientes.py', [o, '2000', '64'], 80) for o in O if o.split(':')[0] in ESC and o not in PENDIENTE]
PENDIENTE = set()
def auto_expo(sc, clave=.115):
    """pasada chica en coma flotante: devuelve la exposicion que deja la escena en la clave pedida"""
    r = sc.render; w, h, n = r.resolution_x, r.resolution_y, sc.cycles.samples; f = os.path.join(TMP, 'out', 'expo_%d.exr' % os.getpid()); os.makedirs(os.path.dirname(f), exist_ok=True)
    r.resolution_x, r.resolution_y, sc.cycles.samples = 200, 112, 24; r.image_settings.file_format = 'OPEN_EXR'; r.filepath = f; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f); a = np.array(im.pixels[:], np.float32).reshape(112, 200, -1)[..., :3]; bpy.data.images.remove(im); os.remove(f); l = np.maximum(a @ np.array([.2126, .7152, .0722], np.float32), 1e-5); m = np.exp(np.log(l).mean()); p = np.percentile(l, 90)
    r.resolution_x, r.resolution_y, sc.cycles.samples = w, h, n; r.image_settings.file_format = 'PNG'; e = float(min(np.log2(clave / m), np.log2(.85 / p))); print('EXPO media %.4f p90 %.3f -> %.2f' % (m, p, e), flush=True); return e
def render(out, esc, w=2000, spp=200):
    n, _, v = esc.partition(':'); sc = reset(HILOS); (ESC[n](v) if v else ESC[n]()); ajustes(sc, w, w * 9 // 16, spp, False, 9); c = sc.cycles; c.adaptive_threshold = .03; c.use_fast_gi = False; c.sample_clamp_indirect = 4
    e = auto_expo(sc); sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = e + EXPO.get(esc, EXPO.get(n, 0)); sc.render.filepath = out; bpy.ops.render.render(write_still=True)
if __name__ == '__main__': render(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 2000, int(sys.argv[4]) if len(sys.argv) > 4 else 200)

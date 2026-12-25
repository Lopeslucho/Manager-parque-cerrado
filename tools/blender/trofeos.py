"""Ocho trofeos propios, en webp transparente. python trofeos.py <salida.png> <nombre> [alto] [muestras]"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from taller import *; from f1scene import camera
NOM = ['constructores', 'pilotos', 'victoria', 'podio', 'pole', 'vuelta-rapida', 'f2', 'f3', 'gp-1', 'gp-2', 'gp-3']
def metal(nm, col, r, cep=False):
    m = liso('tr_' + nm, col, r, 1.); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    if cep: b.inputs['Anisotropic'].default_value = .7
    return m
def suave(P, n=14):
    """perfil redondeado: Catmull-Rom sobre los puntos (r, z); un punto repetido marca una arista"""
    Q = []
    for i in range(len(P) - 1):
        a, b = np.array(P[i], float), np.array(P[i + 1], float); p = np.array(P[i - 1], float) if i and P[i - 1] != P[i] else a; q = np.array(P[i + 2], float) if i + 2 < len(P) and P[i + 2] != P[i + 1] else b
        if P[i] == P[i + 1]: continue
        for k in range(n): t = k / n; Q.append(tuple(.5 * (2 * a + (b - p) * t + (2 * p - 5 * a + 4 * b - q) * t * t + (3 * a - p - 3 * b + q) * t ** 3)))
    return Q + [tuple(P[-1])]
def base(h, l, m, placa_m, txt):
    caja((0, 0, h / 2), (l, l, h), m, bisel=.004); caja((0, -l / 2 - .001, h * .52), (l * .70, .003, h * .42), placa_m, bisel=.0008); texto(txt, (0, -l / 2 - .0032, h * .52), h * .17, liso('grab', (.02, .018, .015), .6), prof=.0002)
def helice(R0, R1, z0, z1, vueltas, ancho, esp, m, fase=0, n=160):
    V = []; F = []
    for i in range(n + 1):
        t = i / n; a = fase + 2 * math.pi * vueltas * t; r = R0 + (R1 - R0) * t ** 1.7; w = ancho * (.35 + .65 * math.sin(math.pi * min(1, t * .9 + .1))); z = z0 + (z1 - z0) * t; c, s = math.cos(a), math.sin(a)
        for dr, dz in ((0, -w / 2), (esp, -w / 2), (esp, w / 2), (0, w / 2)): V.append(((r + dr) * c, (r + dr) * s, z + dz))
    for i in range(n):
        for j in range(4): F.append((4 * i + j, 4 * i + (j + 1) % 4, 4 * i + 4 + (j + 1) % 4, 4 * i + 4 + j))
    F += [(0, 1, 2, 3), (4 * n + 3, 4 * n + 2, 4 * n + 1, 4 * n)]; o = malla(V, F, m, 'cinta'); b = o.modifiers.new('b', 'BEVEL'); b.width = .0012; b.segments = 2; bpy.context.view_layer.objects.active = o; return o
def hacer(n):
    pl = metal('plata', (.86, .87, .88), .13); pc = metal('plata_c', (.62, .63, .65), .34, True); oro = metal('oro', (.93, .62, .22), .15); orc = metal('oro_c', (.78, .49, .17), .34, True); br = metal('bronce', (.62, .33, .16), .20); ne = metal('negro', (.035, .036, .040), .24); pi = tex('marble_01', .5, (.10, .10, .105), (.06, .16), .2, coat=.8); fi = mat('fibra_t', (.020, .021, .023), .30, 0, .8, coatr=.05); no = tex('dark_wood', .5, (.8, .6, .5), (.2, .4), .4, coat=.6)
    if n == 'constructores':
        base(.075, .20, pi, pc, 'CONSTRUCTORES'); revol(suave([(0, .075), (.075, .075), (.075, .075), (.072, .090), (.030, .105), (.022, .16), (.030, .24), (.062, .36), (.098, .50), (.112, .60), (.112, .60), (.108, .60), (.108, .60), (.093, .50), (.055, .36), (0, .27)]), pl)
        [helice(.030, .125, .13, .60, .42, .055, .0035, oro if k % 2 else pc, k * math.pi / 3) for k in range(6)]; revol([(.112, .592), (.1165, .594), (.1165, .604), (.112, .606)], oro); return .62
    if n == 'pilotos':
        base(.07, .17, no, orc, 'PILOTOS'); revol(suave([(0, .07), (.062, .07), (.062, .07), (.062, .082), (.040, .095), (.020, .12), (.016, .17), (.024, .185), (.024, .185), (.016, .20), (.020, .23), (.060, .27), (.092, .33), (.100, .40), (.094, .46), (.108, .52), (.108, .52), (.104, .52), (.104, .52), (.088, .45), (.09, .38), (.05, .28), (0, .26)]), oro)
        for z, r in ((.315, .0885), (.445, .0945)): revol([(r - .002, z - .004), (r + .0045, z - .002), (r + .0045, z + .002), (r - .002, z + .004)], pl)
        for s in (-1, 1): curva([(s * .094, 0, .47), (s * .150, 0, .485), (s * .168, 0, .42), (s * .135, 0, .345), (s * .080, 0, .305)], .0065, oro); esf((s * .150, 0, .487), .010, pl)
        revol(suave([(.106, .52), (.098, .535), (.05, .555), (.012, .565), (.010, .58), (.016, .592), (.010, .605), (0, .608)]), oro); return .61
    if n == 'victoria':
        base(.05, .15, fi, pc, 'GANADOR'); [helice(.050, .085, .055, .50, .20, .05, .004, pl if k % 3 else oro, k * 2 * math.pi / 9) for k in range(9)]; revol(suave([(0, .30), (.02, .31), (.052, .36), (.078, .43), (.092, .50), (.092, .50), (.089, .50), (.089, .50), (.072, .43), (.045, .365), (0, .325)]), oro); revol([(.0915, .492), (.096, .494), (.096, .505), (.0915, .507)], pl); return .51
    if n == 'podio':
        base(.04, .13, pi, br, 'PODIO'); revol(suave([(0, .04), (.045, .04), (.045, .04), (.040, .055), (.014, .075), (.011, .13), (.018, .17), (.055, .215), (.080, .28), (.086, .34), (.086, .34), (.083, .34), (.083, .34), (.073, .28), (.045, .215), (0, .19)]), br); revol([(.0838, .300), (.0872, .303), (.0872, .309), (.0850, .312)], pl); revol([(.0862, .334), (.0888, .337), (.0888, .342), (.0862, .345)], pl); revol([(.0128, .118), (.0165, .124), (.0128, .130)], pl); return .345
    if n == 'pole':
        # rueda en miniatura con aro violeta
        base(.045, .17, fi, pc, 'POLE'); g = liso('goma_t', (.016, .016, .017), .62); q = nuevos(lambda: (revol(suave([(.082, -.052), (.105, -.056), (.128, -.050), (.136, -.036), (.136, -.036), (.137, .036), (.137, .036), (.128, .050), (.105, .056), (.082, .052)]), g), revol([(.082, -.053), (.088, -.050), (.076, -.030), (.070, 0), (.076, .030), (.088, .050), (.082, .053)], pl), [caja((.040 * math.cos(a), .040 * math.sin(a), .030), (.080, .011, .010), pl, (0, rad(8), a), .002) for a in [k * math.pi / 5 for k in range(10)]], cil((0, 0, .034), .020, .022, oro, bisel=.003), revol([(.106, .0565), (.112, .0567), (.118, .0555)], liso('violeta', (.30, .07, .75), .4))))
        for o in q: o.matrix_world = Matrix.Translation((0, 0, .184)) @ Matrix.Rotation(rad(22), 4, 'Z') @ Matrix.Rotation(rad(90), 4, 'X') @ o.matrix_world
        caja((0, 0, .056), (.07, .07, .024), pc, rad(22), .004); return .325
    if n == 'vuelta-rapida':
        base(.045, .13, fi, pc, 'VUELTA RÁPIDA'); q = nuevos(lambda: (revol(suave([(0, -.012), (.088, -.012), (.096, -.006), (.096, .006), (.088, .012), (.084, .012), (.084, .012), (.082, .006), (.082, .006), (0, .006)]), pl), [caja((.071 * math.cos(a), .071 * math.sin(a), .0075), (.016 if k % 5 == 0 else .008, .003 if k % 5 == 0 else .0014, .003), oro if k % 5 == 0 else ne, (0, 0, a)) for k, a in enumerate([k * math.pi / 30 for k in range(60)])], caja((.022, .022, .010), (.075, .004, .003), liso('viol2', (.30, .07, .75), .3, .4), (0, 0, rad(45)), .001), cil((0, 0, .011), .008, .008, oro), cil((0, .112, 0), .011, .026, pl, (rad(90), 0, 0), bisel=.002), cil((.068, .092, 0), .007, .020, pc, (rad(90), 0, rad(-36)))))
        for o in q: o.matrix_world = Matrix.Translation((0, 0, .195)) @ Matrix.Rotation(rad(18), 4, 'Z') @ Matrix.Rotation(rad(90), 4, 'X') @ o.matrix_world
        revol(suave([(.040, .045), (.034, .055), (.012, .075), (.010, .100)]), pl); return .325
    if n == 'gp-1':
        # copa alta de boca ancha con nervios
        base(.05, .14, pi, orc, 'GRAN PREMIO'); revol(suave([(0, .05), (.050, .05), (.050, .05), (.046, .064), (.018, .085), (.013, .15), (.020, .19), (.028, .20), (.028, .20), (.020, .21), (.040, .27), (.068, .36), (.080, .45), (.092, .52), (.092, .52), (.089, .52), (.089, .52), (.074, .44), (.05, .33), (0, .26)]), pl); [curva([(.0405 * math.cos(a), .0405 * math.sin(a), .268), (.0700 * math.cos(a), .0700 * math.sin(a), .362), (.0815 * math.cos(a), .0815 * math.sin(a), .452), (.0925 * math.cos(a), .0925 * math.sin(a), .518)], .0022, oro) for a in [k * math.pi / 7 for k in range(14)]]; return .53
    if n == 'gp-2':
        # disco sobre fuste facetado
        base(.05, .15, fi, pc, 'GRAN PREMIO'); cil((0, 0, .17), .034, .24, ne, v=6, r2=.018); revol([(.030, .286), (.036, .292), (.030, .298)], oro)
        q = nuevos(lambda: (revol(suave([(0, -.010), (.105, -.012), (.118, -.004), (.118, .004), (.105, .012), (0, .010)]), pl), revol(suave([(.082, .0105), (.086, .0145), (.094, .0145), (.098, .0112)]), oro), [caja((.045 * math.cos(a), .045 * math.sin(a), .012), (.062, .010, .006), pc, (0, 0, a + .5), .002) for a in [k * math.pi / 4 for k in range(8)]], cil((0, 0, .013), .014, .010, oro, bisel=.002)))
        for o in q: o.matrix_world = Matrix.Translation((0, 0, .405)) @ Matrix.Rotation(rad(14), 4, 'Z') @ Matrix.Rotation(rad(82), 4, 'X') @ o.matrix_world
        return .525
    if n == 'gp-3':
        # tres laminas que sostienen un cuenco
        base(.05, .15, pi, pc, 'GRAN PREMIO')
        for k in range(3): a = 2 * math.pi * k / 3 + .5; curva([(.055 * math.cos(a), .055 * math.sin(a), .05), (.018 * math.cos(a + .6), .018 * math.sin(a + .6), .17), (.034 * math.cos(a + 1.3), .034 * math.sin(a + 1.3), .27), (.082 * math.cos(a + 1.8), .082 * math.sin(a + 1.8), .385)], .0085, (pl, oro, pl)[k])
        revol(suave([(0, .275), (.03, .28), (.066, .32), (.090, .385), (.097, .44), (.097, .44), (.094, .44), (.094, .44), (.085, .385), (.06, .33), (0, .292)]), orc); revol([(.0965, .433), (.101, .435), (.101, .446), (.0965, .448)], pl); return .455
    k = n == 'f2'; m = metal('azul', (.10, .22, .46), .18) if k else metal('grafito', (.20, .21, .23), .20); base(.045, .13, no if k else fi, pc, 'FÓRMULA 2' if k else 'FÓRMULA 3'); L = 3 if k else 4
    for j in range(L): a = 2 * math.pi * j / L; helice(.012, .072, .045, .33, .28, .075, .0045, pl if j % 2 == 0 else m, a)
    revol(suave([(0, .20), (.018, .205), (.046, .25), (.066, .31), (.072, .345), (.072, .345), (.069, .345), (.069, .345), (.060, .30), (.036, .245), (0, .22)]), m if k else pl); revol([(.0715, .338), (.0755, .340), (.0755, .349), (.0715, .351)], oro if k else pc); return .355
def render(out, n, h=1000, spp=220):
    sc = reset(HILOS); z = hacer(n); cielo('monochrome_studio_02', .55, 0); E = z / .45; L = lambda nm, p, sx, sy, f, c=(1, 1, 1): placa(nm, tuple(np.array(p) * E), (0, 0, z * .5), sx * E, sy * E, f, c)
    L('llave', (-.9, -.8, .7), .35, .9, 5, (1, .98, .95)); L('contra', (.9, .7, .6), .25, 1.0, 14, (.86, .93, 1)); L('contra2', (-.8, .9, .4), .2, .9, 9, (1, .90, .78)); L('techo', (0, 0, 1.3), .7, .7, 3); L('neg', (.5, -1.1, .3), .12, .9, 7)
    camera((.30 * E, -1.75 * E, z * .5 + .42 * E), (0, 0, z * .495), 122); ajustes(sc, int(h * .8), h, spp, True, 10); sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .3; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
if __name__ == '__main__': a = sys.argv; render(a[1], a[2], int(a[3]) if len(a) > 3 else 1000, int(a[4]) if len(a) > 4 else 220)

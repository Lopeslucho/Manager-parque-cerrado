# -*- coding: utf-8 -*-
import json,sys
sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/src')
from build import *
SX={'albert-park':'Melbourne','shanghai':'Shanghai','suzuka':'Suzuka','bahrain':'Sakhir','jeddah':'Jeddah','miami':'Miami','montreal':'Montreal','monaco':'Monte Carlo','barcelona':'Catalunya','red-bull-ring':'Spielberg','silverstone':'Silverstone','spa':'Spa-Francorchamps','hungaroring':'Hungaroring','zandvoort':'Zandvoort','monza':'Monza','madring':'Madring','baku':'Baku','singapore':'Singapore','cota':'Austin','mexico':'Mexico City','interlagos':'Interlagos','las-vegas':'Las Vegas','lusail':'Lusail','yas-marina':'Yas Marina Circuit','sepang':'Kuala Lumpur','imola':'Imola'}
_M={'austin':'cota','catalunya':'barcelona','hockenheimring':'hockenheim','marina-bay':'singapore','melbourne':'albert-park','mexico-city':'mexico','spa-francorchamps':'spa','spielberg':'red-bull-ring'}
ST={}
for _c,_v in json.load(open('/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/ti_circ.json')).items():
    _y=max((y for y in _v if _v[y]['sec']),key=float,default=None)
    if _y and float(_y)>=2021: ST[_M.get(_c,_c)]=(int(float(_y)),_v[_y]['sec'],None,round(_v[_y]['trap']))
_PF=json.load(open('/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/pitfin.json'))['PL']
OFF={'albert-park':0,'shanghai':190,'suzuka':300,'bahrain':246,'jeddah':250,'miami':158,'montreal':0,'monaco':0,'barcelona':126,'red-bull-ring':120,'silverstone':134,'spa':124,'hungaroring':40,'zandvoort':56,'monza':309,'madring':199,'baku':111,'singapore':137,'cota':296,'mexico':230,'interlagos':60,'las-vegas':92,'lusail':272,'yas-marina':110,'sepang':10}
SM={'albert-park':5,'shanghai':4,'suzuka':2,'miami':3,'montreal':3,'monaco':0,'barcelona':4,'red-bull-ring':4,'silverstone':4,'spa':5,'hungaroring':4,'zandvoort':2,'monza':4,'madring':2,'baku':2,'sepang':4,'singapore':5,'cota':2,'mexico':3,'interlagos':2,'las-vegas':3,'lusail':4,'yas-marina':4}
PL={k:tuple(v) for k,v in _PF.items()}
N={
'albert-park':['Modo recta: recta principal, T2-T3, T5-T6, T6-T9 (más de 1,3 km a fondo) y recta a T11. De la pole a la primera frenada hay 271 m.','Circuito pobre en recuperación: la FIA bajó el tope de recarga en clasificación a 7 MJ. La batería manda más que el neumático.','La pista está verde el viernes (evolución 4/5). Tres VSC en 2026 y tres SC en 2025: guardar una parada barata paga.'],
'shanghai':['Cuatro modos recta; la recta de atrás mide 1,2 km y termina en la frenada de T14, el lugar de pase.','Reasfaltado y liso: en 2025 limitó el graining delantero, no la degradación térmica. Una parada larga con duro fue lo normal en 2025 y 2026.','En marzo hace frío (15 °C de máxima media): cuesta calentar el eje delantero en T1-T3.'],
'suzuka':['Sólo dos modos recta: recta principal (detección antes de la chicana) y la de 130R.','Carga lateral 5/5 con el trío más duro. El undercut es fuerte por la degradación térmica y porque pasar es difícil.','El sector 2 es el 44 % de la vuelta; el sector 1 (las S) delata al auto con carga en curva media.'],
'bahrain':['No se corrió en 2026. Abrasión 5/5, la más alta del año: dos paradas casi siempre y degradación trasera.','FP1 y FP3 son de día y con 45-50 °C de pista; clasificación y carrera, de noche con 30-35 °C. Los datos de FP2 son los que sirven.','La arena baja el agarre fuera de trazada; tres zonas de pase reales (T1, T4, T11).'],
'jeddah':['No se corrió en 2026. Hubo SC en las cinco ediciones: una parada y a esperar la neutralización.','Media de más de 245 km/h entre muros: el error se paga con abandono.','T27 define la vuelta y la pelea por la detección antes de la recta principal.'],
'miami':['Tres modos recta; la recta de T16 a T17 es la más larga. De la pole a la frenada de T1 hay sólo 184 m.','Una parada: el asfalto liso y la evolución 5/5 dejan estirar el medio.','En 2026 la carrera se adelantó a las 13:00 por pronóstico de tormentas; acá queda a las 16:00, como estaba planeada.'],
'montreal':['Tres modos recta. Frenadas fuertes (Pirelli 5/5, Brembo 4/5) con poco tiempo para enfriar frenos.','Asfalto nuevo de 2024 y el agarre más bajo del año el viernes. El graining delantero manda con frío.','En 2026 se fijó en mayo, con 12-14 °C en carrera. Se programaron 70 vueltas y se corrieron 68.'],
'monaco':['Sin modo recta. Límite de boxes de 60 km/h, único del año.','El que larga adelante controla el ritmo; la parada se juega con SC o por hueco de tránsito. En 2025 hubo dos paradas obligatorias.','El tope de recarga en clasificación fue el más alto del año (9 MJ): sobra energía.'],
'barcelona':['Cuatro modos recta: T14-T1, T3-T4, T6-T7 y T9-T10. Sin chicana final desde 2023.','Estrés y lateral 5/5, abrasión 4/5: dos paradas, a veces tres. Sufre el delantero izquierdo.','Correlaciona bien con el túnel: buen lugar para llevar mejoras.'],
'red-bull-ring':['Cuatro modos recta en 10 curvas. De la pole a T1 hay 243 m.','Tope de recarga en clasificación de 6 MJ. Vuelta de 66 s: 22 autos en pista hacen que el tránsito en Q1 decida.','Largo oficial de 4.326 m desde 2025 (antes 4.318); por eso el récord de vuelta vigente es el de Piastri 2025.'],
'silverstone':['Cuatro modos recta. Brembo le pone 1/5, la exigencia de frenos más baja del año junto con Suzuka.','Lateral y estrés 5/5: riesgo de desgaste del delantero izquierdo y de pinchazo si se estira.','Boxes cortan la chicana final: la parada cuesta menos que lo que indica el tiempo de calle (29 s de calle, 19,8 s de pérdida).'],
'spa':['Cinco modos recta; detección antes de Bus Stop y activación en la línea. A la primera frenada hay 165 m.','El compromiso de carga: sectores 1 y 3 piden poca, el 2 (45 % de la vuelta) pide mucha.','El clima cambia por sector. La parada es de las más baratas (18,3 s).'],
'hungaroring':['Cuatro modos recta: principal, T1-T2, subida a T4 y T11-T12.','Lento y caluroso: refrigeración, tracción 4/5 y degradación térmica trasera. Dos paradas en 2026.','Undercut fuerte y pase difícil: la posición de clasificación pesa.'],
'zandvoort':['Dos modos recta: principal y T10-T11. Curvas peraltadas en T3 (19°) y T14 (18°).','La calle de boxes pasó a 80 km/h en 2025: la parada bajó a unos 18 s y abrió la puerta a las dos paradas.','La arena de las dunas cambia el agarre de una tanda a la otra; el viento cambia el equilibrio.'],
'monza':['Cuatro modos recta y el tope de recarga más bajo del año en clasificación (5 MJ). La gestión de batería define.','Una parada: la calle de boxes es larga (casi 24 s de pérdida). El rebufo ordena la clasificación.','Se corre con la carga aerodinámica mínima. En 2026, 33 °C de aire y 57 °C de pista.'],
'madring':['Dos modos recta. Recta más larga de 837 m y sólo 200 m de la largada a T1.','La Monumental (T12) mide unos 550 m con peralte del 24 %: carga vertical sostenida sobre el neumático derecho exterior.','Sin historial al arrancar el juego: la primera carrera tuvo un VSC, ningún SC y una sola parada. El duro fue la clave.'],
'baku':['Dos modos recta; el principal cubre más de 2 km a fondo hasta T1.','Brembo 5/5: los frenos se enfrían en la recta y llegan fríos a T1. Error típico: bloqueo y escapatoria.','Asfalto liso (abrasión 1/5): el blando sirve en carrera. Conviene estirar esperando SC.'],
'singapore':['Cinco modos recta (récord junto a Melbourne) y 24 % de la vuelta frenando (Brembo 5/5).','El tiempo de carrera supera los 95 min con calor húmedo: pesa el físico del piloto.','Desde 2025 la calle de boxes va a 80 km/h (antes 60) y la parada bajó de unos 28 a 22 s.'],
'cota':['Dos modos recta: T20-T1 y T11-T12.','Baches y mucho desnivel; T1 en subida permite tres trazadas. Límites de pista estrictos en T12 y T19.','Entre una y dos paradas: la degradación térmica del medio decide.'],
'mexico':['Tres modos recta. Aire un 25 % menos denso: mucha ala y poca carga real, velocidad final alta (355 km/h).','Refrigeración y frenos al límite: no conviene pasar muchas vueltas pegado al de adelante.','Tramo de más de 800 m hasta T1: largar segundo o tercero da rebufo. Asfalto nuevo y más liso desde 2026.'],
'interlagos':['Dos modos recta: T14-T1 y T3-T4. El sector 2 es más de la mitad de la vuelta (52 %).','Antihorario y con poco descanso: carga el cuello del lado contrario al habitual.','Reasfaltado en 2026 entre T3-T5 y T8-T9. Lluvia repentina de noviembre: SC en 6 de las últimas 8 ediciones.'],
'las-vegas':['Tres modos recta; la del Strip pasa de 1,9 km. Es la carrera con más pases medidos del calendario.','Pista de 14-18 °C: el problema es calentar el neumático, sobre todo el delantero, y evitar el graining.','Agarre 1/5 y evolución 5/5: se mejora hasta el último minuto de la clasificación.'],
'lusail':['Cuatro modos recta: T16-recta principal, T3-T4, T10-T12 y T15-T16.','Lateral y estrés 5/5: Pirelli puso un máximo de vueltas por juego en 2023 (18), 2025 (25) y 2026 (27): dos paradas obligadas.','La parada más cara del calendario (26 s). Los pianos dañan carcasas y pisos.'],
'yas-marina':['Cuatro modos recta. La temperatura de pista cae durante la carrera: el que cuida al principio cierra más fuerte.','FP1 y FP3 son de día y no representan la carrera; FP2 sí.','Entre una y dos paradas. Es difícil seguir de cerca en el sector 3 (hotel).'],
'portimao':['Rectas ciegas y curvas en bajada: cuesta encontrar referencias. Viento fuerte del Atlántico.','Asfalto muy liso en 2020-2021: calentar el neumático costaba y se iba a una parada. Vuelve en 2027.'],
'istanbul':['T8: cuatro vértices y unos 8 s de apoyo constante sobre el delantero derecho.','En 2020 el asfalto nuevo no tenía agarre; en 2021 se trató con agua a presión. Vuelve en 2027.'],
'imola':['Boxes largos: con el límite de 80 km/h la parada cuesta más de 27 s. Una parada fija.','Angosto: un solo lugar de pase claro (Tamburello). SC en 4 de 5 ediciones.'],
'paul-ricard':['La chicana parte la recta del Mistral. Modo recta probable en principal y en los dos tramos del Mistral.','Mistral fuerte y mucho calor de pista en verano: degradación delantera.'],
'hockenheim':['La Parabolika termina en la mejor frenada del circuito (horquilla, T6).','El sector del estadio pide carga y el resto, velocidad: compromiso medio.'],
'nurburgring':['A más de 600 m y con clima de montaña: frío y lluvia posibles en cualquier mes.','T1 es una horquilla cerrada con mucho ancho de entrada: choques de primera vuelta frecuentes.'],
'sepang':['Volvió en 2026 como sede suplente del GP de Baréin. Cuatro modos recta: principal, T3-T4, T8-T9 y recta de atrás a T15.','Tormentas de la tarde: la carrera de 2026 fue mojada, con dos SC y un VSC. La calle de boxes es más larga que en 2017 (27,3 s contra 23,5 s la más rápida).','La pole va del lado derecho; en 2026 la pintaron del izquierdo por error y hubo que rehacer la grilla el jueves.'],
'buenos-aires':['Datos del proyecto en obra (F1/Tilke): unos 4.870 m, 15 curvas, dos rectas de 980 m, ancho de 12 a 18 m y peralte del 5 % en T1, T2, T9 y T11.','Sin homologación ni fecha de F1. Asfalto nuevo: poco agarre y mucha evolución el primer año.'],
'kyalami':['Antihorario, a 1.530 m de altura (aire un 15 % menos denso). Mineshaft es una bajada a fondo.','La FIA aprobó en 2025 el plan para llegar a Grado 1 en tres años. Sin F1 en este trazado.'],
'estoril':['Recta principal de casi 1 km y mucha frenada a T1. Curva 13 larga: define la velocidad de recta.','Grado 2: necesitaría obra para recibir a la F1. Viento cruzado del Atlántico.'],
'mugello':['Curvas rápidas encadenadas: Arrabbiata 1 y 2 superan los 5 g. Sin frenadas fuertes salvo San Donato.','Recta de 1,1 km: las relanzadas tras SC son peligrosas (choque múltiple en 2020).'],
'magny-cours':['Asfalto muy liso: poca abrasión, degradación térmica trasera.','Pasar se podía casi sólo en Adelaide. La calle de boxes corta: en 2004 Schumacher ganó con cuatro paradas.'],
'indianapolis':['Trazado de GP 2000-2007 (4.192 m), con la curva 1 del óvalo peraltada 9,2° en sentido contrario al de la Indy 500.','Más de 20 s a fondo por vuelta: compromiso de ala muy baja contra un interior lento.'],
}
assert set(N)==set(B)
def f(x): return '–' if x is None else (f'{x:.1f}'.rstrip('0').rstrip('.')).replace('.',',')
out=['''# Circuitos y calendarios: fuentes, estimaciones y datos para el motor

Archivos: `src/core/data/json/{calendar2026,calendar2027,circuits,sessionTimes}.json`. Los genera un script; no conviene editarlos a mano.

## Fuentes
| Dato | Fuente | Estado |
|---|---|---|
| Fechas, sprints y sedes 2026 y 2027 | Calendarios FIA/F1, Wikipedia (temporadas 2026 y 2027) | verificado |
| Horarios 2026 | f1db (UTC pasado a hora local) | verificado; Baréin y Yeda usan los de 2025 |
| Horarios 2027 | FIA 9-dic-2026, vía GPblog y RacingNews365: todas las largadas y todas las sesiones de los fines de semana sprint | verificado; FP y clasificación de los fines de semana normales están estimados con el patrón 2026 |
| Largo, vueltas, distancia, récord, primer GP | Páginas de cada GP en formula1.com e infografías Pirelli 2026 | verificado para los 24 de 2026 |
| Poles 2026 | f1db v2026.23 (CC BY 4.0) | verificado contra prensa |
| Compuestos 2026 | Pirelli (anuncios e infografías) | verificado, salvo Baréin y Yeda: nunca se nominaron; van los de 2025 |
| Compuestos 2027 | sin anunciar | estimados: iguales a 2026; Portimão y Estambul, C2-C3-C4 |
| Ficha de neumáticos 1-5 | Infografías Pirelli 2026; 2025 para Shanghái, Baréin, Yeda, Zandvoort e Imola; 2024 para Montreal | verificado; el resto, estimado |
| Exigencia de frenos 1-5 | Brembo 2026 (Imola, 2025) | verificado; México, Sepang, Baréin, Yeda y circuitos extra, estimados |
| Pérdida en boxes | F1.com, Pirelli y medición propia sobre las vueltas de TracingInsights 2024-2026 (MIT/Apache) | ver tabla |
| SC y VSC | Porcentajes que publica F1.com en «Need to know» (2025-2026) más las ediciones posteriores; sin ficha, conteo propio 2019-2026 (TracingInsights) | verificado contra dirección de carrera 2025-2026 |
| Banderas rojas | Conteo propio 2019-2026 (TracingInsights) | verificado |
| Clima | Normales de estación 1991-2020 (cuadros de Wikipedia) y NASA POWER 2006-2025 (viento, humedad y lluvia donde falta estación) | calculado |

## Cómo se calculó cada campo
- **pitLossGreen**: promedio de F1.com y Pirelli (menos 0,2 s) y de la medición propia (vuelta de entrada + de salida − ritmo, menos 0,9 s: 0,2 de detención y 0,7 de goma fría). Incluye 2,3 s de detención. En Madring la medición pesa doble y en Sepang va sola: las estimaciones previas usaban datos viejos o de simulador. Es la pérdida pura de la calle: **el calentamiento del neumático va aparte**.
- **scProb, vscProb, redFlagProb**: frecuencia histórica suavizada hacia la media (0,50 / 0,42 / 0,10; en circuitos con muros, 0,68 y 0,16 para SC y roja), así ninguna queda en 0 o 1. Sin F1 desde 2019 (Buenos Aires, Kyalami, Estoril, Magny-Cours, Indianápolis) queda la media.
- **tyreWear** = 10·(abrasión + estrés). **tyreThermal** = 20·(0,45 estrés + 0,30 lateral + 0,25 tracción). **brakeWear** = 20·(0,65 Brembo + 0,35 frenada Pirelli). **gripEvolution** = 20·evolución. **downforce** = 20·carga (nivel de carga que se usa).
- **powerSens** y **overtaking**: criterio propio. overtaking parte de los pases por 100 vueltas de `strategyStats` (2019-2025) y `calib2026`.
- **refPole estimada**: última pole seca más el cambio medio de 2025 a 2026 (+2,7 %; de +1,2 % en México a +4,6 % en Melbourne). Interlagos se clasificó en mojado (87,470) y va estimada en seco.
- **climate**: doce meses por circuito. `rainProb` = probabilidad de que un día del mes tenga 1 mm o más. `airMin`/`airMax` = mínima y máxima medias. `trackMax` = asfalto a pleno sol de media tarde, calibrado con las pistas medidas en carrera en 2025-2026; **de noche la pista queda 3 a 8 °C sobre el aire**. `humidity` y `wind` (km/h, a 10 m) son medias diarias. Los valores corresponden a mitad de mes: para el 1 o el 30 conviene interpolar con el mes vecino (Suzuka a fines de marzo ronda 16-17 °C, no 14).

## Lo que pasó de verdad en 2026 (el juego usa el plan original)
- Baréin (10-12 abr) y Arabia Saudita (17-19 abr) se cancelaron en marzo por la guerra en Irán. Yeda no se recuperó. Baréin se corrió el 2-4 de octubre en Sepang, con su nombre original. Quedaron 23 carreras.
- Miami se adelantó de las 16:00 a las 13:00.
- Pirelli suma un **C6** en 2027 y el tipo `Compound` llega hasta C5.
- Baréin y Yeda 2027 están confirmadas, sujetas a la situación regional.

## Datos medidos por circuito
Sectores: mediana del 10 % de vueltas más rápidas en carrera (TracingInsights). Punta: percentil 98 en la trampa, en carrera. Línea: metros entre la largada y la meta (distancia oficial = vueltas × largo − línea). MR: zonas de modo recta FIA 2026.

| Circuito | S1/S2/S3 % | Punta km/h | Línea m | MR | Boxes F1.com | Pirelli | Medido | Usado |
|---|---|---|---|---|---|---|---|---|''']
for c in B:
    s=ST.get(c)
    if not s and c not in PL: continue
    a=PL.get(c,(None,)*3)
    out.append(f"| {c}{' ('+str(s[0])+')' if s and s[0]!=2026 else ''} | "+(' / '.join(f'{100*x:.0f}' for x in s[1]) if s else '–')+f" | {s[3] if s else '–'} | {OFF.get(c,'–')} | {SM.get(c,'–')} | {f(a[0])} | {f(a[1])} | {f(a[2])} | **{f(PIT[c])}** |")
out.append('''
## Lado de la pole
Confirmado con fuente sólo Sepang (derecha). De memoria y sin fuente que lo respalde, a confirmar antes de usarlo: Melbourne, Suzuka, Sakhir y México, izquierda; Yeda, Singapur y Austin, derecha. Para el resto no hay dato: conviene suponer la trazada (lado externo de la primera curva). Las posiciones públicas por GPS no sirven para esto: en la grilla vienen pegadas al eje de la pista.

## Notas por circuito''')
for c in B:
    out.append(f'\n**{B[c][1]}** (`{c}`)'); out+=['- '+x for x in N[c]]
out.append('''
## Nombres de curvas
Sólo figuran las que tienen nombre reconocido, con la numeración actual de F1. Sin nombres oficiales: Yeda, Miami, Bakú, Las Vegas, Lusail y Yas Marina. Kyalami sale del plan oficial de 2015, que no da número a todas: faltan las S y Leeukop. La numeración de Estoril y Magny-Cours es aproximada. Buenos Aires todavía no publicó nombres para el trazado nuevo.
''')
open('/home/user/manager-parque-cerrado/research/circuitos.md','w',encoding='utf-8').write('\n'.join(out))

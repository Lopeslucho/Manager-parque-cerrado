import re
C={9:'{margen} en la meta. En {lugar} no alcanza con una vuelta buena: {pilotoApellido} tuvo que repetirla hasta la bandera.',
14:'{margen} sobre {segundo} en la bandera. Con una diferencia así lo difícil es no distraerse, y {equipo} no se distrajo.',
30:'Pasar gente no alcanza: hay que salir de boxes con la pista libre y no devolver lo ganado. {pilotoApellido} necesitaba que saliera todo y en {lugar} salió todo.',
50:'{n} carreras es mucho tiempo para no saber si el problema era el auto o la racha. En {lugar}, {pilotoApellido} contestó la mitad de la pregunta.',
54:'Una victoria puede ser un buen día. {n} en fila, en pistas distintas, son un auto y un piloto de {equipo} que no dejan huecos.',
62:'Con la pista cambiando, cada vuelta con la goma equivocada cuesta varios segundos. El que acierta el momento del cambio gana la carrera en boxes, y {pilotoApellido} la ganó.',
66:'El muro leyó la carrera antes que los demás. {pilotoApellido} encontró en boxes lo que en la pista no aparecía, y {segundo} terminó {margen} atrás.',
81:'Un auto adelante puede ser un piloto con el día inspirado. Dos, en {lugar}, son la fábrica entera de {equipo}.',
117:'Cuando falla una sola cosa, se corrige. Irse con las manos vacías pide una reunión larga, y ésas se hacen los lunes.',
123:'Atrás, dos décimas por vuelta separan puntuar de no existir. {equipo} lleva {n} fechas del lado equivocado de esa cuenta.',
131:'{n} carreras es demasiado para la mala suerte y poco para un diagnóstico. Hay que mirar una por una dónde se escapó cada domingo.',
148:'Aire sucio y ritmos parecidos: el que alcanza al de adelante se queda sin goma para pasarlo. {pilotoApellido} sacó provecho de estar primero en la fila.',
173:'Una orden se juzga con la tabla final y no con la vuelta en que se dio. En el muro dirán que sí. Los pilotos, depende de a cuál se le pregunte.',
182:'{pilotoApellido} terminó {pos}.º en {lugar}. El plan sonaba bien en la simulación, pero en la simulación los demás se corren.',
188:'Hacer lo contrario que el resto parece un error hasta que funciona. En {lugar} valió el puesto {pos} para {pilotoApellido}.',
222:'Demasiados autos para una sola trazada. El que frena primero pierde lugares y el que frena último, a veces, el auto. Esta vez pagaron {n}.',
270:'{tiempo} en una vuelta es una cosa. Repetir ese ritmo con el tanque lleno y las gomas gastadas es otra, y eso {equipo} lo tiene que demostrar.',
277:'Entre autos separados por nada, media vuelta floja alcanza para quedarse afuera. En {lugar} le toca largar {pos}.º y con trabajo por delante.',
282:'Cuando se queda uno, se mira al piloto. Cuando se quedan los dos, se mira el auto. En {lugar} se quedaron los dos.',
292:'Una brecha así nunca tiene una sola causa: algo de confianza, algo de temperatura de goma y algo de orgullo. {pilotoApellido} tuvo de las tres; {companero}, no.',
306:'El sprint se corre con poca nafta y sin parar. {pilotoApellido} ganó esa carrera; la del domingo tiene otra longitud y pide otra paciencia.',
311:'La vuelta fue buena. Con cuánta nafta se hizo es algo que {equipo} no va a contar en {lugar} ni en ningún otro lado.',
320:'Una práctica así no se mide en la tabla de tiempos. {equipo} le pidió datos de goma y de aire en {lugar}, que no salen en la televisión.',
323:'{pilotoApellido} encabezó la tabla con {equipo}. Sin saber la nafta que llevaba, quítenle un segundo de entusiasmo.',
328:'Menos vueltas son menos datos y menos sustos descubiertos a tiempo. En los ensayos, lo que se pierde no se recupera.',
334:'Los tiempos no coinciden con lo tranquilos que están en el garaje. No es un problema del auto: es un mensaje para nosotros.',
340:'Corregidas gomas y nafta, queda un rango y no un puesto. El que diga que lo sabe con exactitud está vendiendo algo.',
343:'Sensores, velocidad constante y caras serias: medir el aire es menos vistoso que marcar un tiempo, y sirve durante más meses.',
303:None}
P={29:'Son {puntos|punto|puntos} sobre {rivalPiloto}. Una victoria vale 25: esto se puede dar vuelta en una tarde.',
33:'Si se reparten las victorias, define quien tenga un domingo malo menos. Un abandono, a esta altura, pesa más que una pole.',
49:'Del {antes}.º al {pos}.º. Un puesto así no se gana en una sola carrera, aunque la tabla se entere en una.',
55:'O empeoró, o mejoraron los demás. El puesto es el mismo, pero cada respuesta pide un trabajo distinto en la fábrica.',
122:'Cuántas desde la pole, cuántas con lluvia, cuántas de atrás. A esta altura, {pilotoApellido} puede elegir cuál contar.',
127:'Una pole se decide por centésimas, un día y a una hora. Acertar {n} veces ya no es puntería.',
151:'Eso tardó {equipo} en cambiar cuatro gomas en {lugar}. Son unas veinte personas, y para bajar de ahí ninguna tiene que apurarse: ninguna tiene que dudar.',
157:'Para un récord en carrera hacen falta goma fresca, poca nafta y nadie adelante. {pilotoApellido} juntó las tres cosas.',
247:'Con autos iguales para todos, la explicación de una victoria en {lugar} está en el volante. {escuderia} puso el resto.',
265:'Con autos iguales, un campeonato se gana sumando los días en que no se puede ganar. {escuderia} puso el auto y {pilotoApellido}, la paciencia.',
269:'Ganar una vez puede ser una buena largada. Con {n} en la {serie}, los ojeadores ya no preguntan por la largada.',
277:'Los ojeadores miran lo que no está en la tabla de la {serie}: cómo corre cuando larga atrás, qué pregunta, cuánto tarda en corregir.',
284:'En las categorías chicas, un año malo puede ser un auto malo. Algún otro equipo va a hacer esa cuenta.`),'}
T={('carrera',287):('Lo que cuestan {n|puesto|puestos} en la grilla de {lugar}','Para {pilotoApellido} son más autos adelante, más aire sucio y menos goma al final. El daño depende de cuánto se pueda pasar.')}
def cola(l):
    m=re.search(r"(`(?:, true)?\),?.*)$",l); return m[1] if m else ''
for f,d in (('carrera',C),('campeonato',P)):
    p=f'src/content/news/{f}.ts'; L=open(p).read().split('\n')
    for i,t in d.items():
        l=L[i-1]
        if t is None: continue
        t=t.replace('`),',''); a=l.split(' ~ '); assert len(a)==3 and re.match(r'^\s*(tercera|carga)$',a[0]),(f,i,l); L[i-1]=' ~ '.join([a[0],a[1],t])+cola(l)
    for (g,i),(ti,cu) in T.items():
        if g==f: l=L[i-1]; a=l.split(' ~ '); L[i-1]=' ~ '.join([a[0],ti,cu])+cola(l)
    s='\n'.join(L)
    if f=='carrera':
        for a,b in [("La prueba corta reparte puntos entre los ocho primeros.","Los ocho primeros de esa prueba suman."),("El joven piloto completó el plan previsto en {lugar}. El reglamento obliga a cada equipo a ceder prácticas del año a pilotos sin experiencia.","El piloto completó el plan previsto en {lugar}. Los equipos ceden algunas prácticas del año a quienes no son titulares.")]:
            assert a in s,a; s=s.replace(a,b)
    else:
        a="{equipo} no empeoró: mejoraron los demás"; assert a in s; s=s.replace(a,"{equipo}, un puesto menos y dos maneras de leerlo")
    open(p,'w').write(s)

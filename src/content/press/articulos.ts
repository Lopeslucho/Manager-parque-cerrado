/** Cuerpo de la nota que sale con el titular de una rueda. `abre` cuenta la escena y `sigue` la pone en contexto; se combinan libremente. */
import type { Outlet } from '../outlets';

export interface Nota { medios: Outlet[]; abre: string[]; sigue: string[] }
export const ARTICULOS: Record<'calm' | 'bold' | 'honest' | 'evasive' | 'attack', Nota> = {
  calm: { medios: ['previa', 'vespertino', 'corde'],
    abre: ['La conferencia duró poco y no hubo sobresaltos.', '{jefe} contestó sin apuro, con una carpeta que no llegó a abrir.', 'Nadie levantó la voz en la sala.', '{jefe} habló en {lugar} con el tono de quien ya tuvo esta charla varias veces.', 'Fue una respuesta corta, y después otra pregunta.'],
    sigue: ['{equipo} marcha {pos}.º en constructores con {puntos|punto|puntos}.', 'En el equipo prefieren que hable la pista, al menos esta semana.', 'La próxima cita es el {proximoGp}.', 'El resto de los jefes pasó por la misma mesa y dijo cosas parecidas.', 'Al terminar, {jefe} se quedó unos minutos hablando de otra cosa con los fotógrafos.'] },
  bold: { medios: ['horquilla', 'cordolo', 'chicana', 'row'],
    abre: ['La frase salió rápida y nadie en la sala pidió que la repitiera.', '{jefe} se tomó dos segundos y subió la apuesta.', 'Hubo risas al fondo. {jefe} no se rio.', 'Los teléfonos empezaron a vibrar antes de que terminara la respuesta.', 'Se escuchó primero en la sala de {lugar} y cinco minutos después en todos los boxes.'],
    sigue: ['El equipo está {pos}.º en el campeonato: el plazo para cumplir empieza a correr.', 'En la fábrica de {sede} ya la imprimieron en letra grande.', 'Los rivales tomaron nota, aunque ninguno quiso contestar con nombre y apellido.', 'La respuesta se va a medir en el {proximoGp}.', 'Al directorio, según cuentan cerca, le gustó más el tono que el contenido.'] },
  honest: { medios: ['vespertino', 'tercera', 'escalon', 'kurven'],
    abre: ['No es común escuchar algo así en una sala con micrófonos.', '{jefe} pudo haber salido con una frase hecha y no lo hizo.', 'Hubo un silencio corto después de la respuesta.', 'La pregunta venía con trampa y {jefe} la contestó igual.', 'Lo dijo mirando la mesa.'],
    sigue: ['El dato lo acompaña: {equipo} suma {puntos|punto|puntos} y ocupa el {pos}.º puesto.', 'Puertas adentro no a todos les cayó bien, según pudo saber este medio.', 'Un ingeniero de otro equipo lo resumió en el pasillo: «Tiene razón, pero yo no lo diría».', 'Los pilotos se enteraron por la transmisión.', 'La directiva no hizo comentarios.'] },
  evasive: { medios: ['chicana', 'previa', 'row'],
    abre: ['La pregunta quedó sin respuesta.', 'Se insistió dos veces y dos veces {jefe} cambió de tema.', '{jefe} miró a la jefa de prensa antes de contestar.', 'La respuesta tuvo menos de diez palabras.'],
    sigue: ['En {equipo} saben que el asunto va a volver, probablemente en el {proximoGp}.', 'Fuera de la sala, dos personas del equipo pidieron no ser citadas.', 'Es la clase de silencio que en el paddock se lee de varias maneras.', 'El equipo está {pos}.º y no le sobran distracciones.'] },
  attack: { medios: ['chicana', 'cordolo', 'horquilla'],
    abre: ['{jefe} llegó con ganas de decirlo.', 'La jefa de prensa cerró la carpeta apenas escuchó la primera mitad.', 'No hubo nombres, y no hicieron falta.', 'La sala tardó un segundo en entender lo que había escuchado.'],
    sigue: ['Del otro lado, por ahora, silencio.', 'Se cruzan todos los fines de semana en la misma calle de boxes, así que la respuesta no va a tardar.', 'La FIA tiene la transcripción, como de todas las conferencias.', 'En {equipo}, {pos}.º en la tabla, dicen que era algo que había que decir alguna vez.'] },
};

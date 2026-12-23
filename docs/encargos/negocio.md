# Encargo: negocio

Construís el subsistema de negocio de un simulador de mánager de F1 en /home/user/manager-parque-cerrado. Leé primero docs/REGLAS-AGENTES.md, docs/REGLAS-DEL-JUEGO.md, docs/DESIGN.md y todos los tipos de src/core/types/. Tu carpeta: src/core/mgmt/business/ . El agente `nucleo` crea primero src/core/mgmt/hooks.ts y common.ts y te avisa; en paralelo trabajan `tecnica`, `personas`, `mundo`. Implementás `BusinessApi` (types/api.ts) y los ganchos de subsistema.

Alcance, con la economía real de un equipo de F1 como referencia (buscá datos públicos con WebSearch si te sirven: cuentas de equipos, premios, tope, patrocinios):
- Caja, libro diario por categoría, presupuesto anual por áreas, pronóstico mensual, pagos con calendario real (premios en cuotas durante el año siguiente, patrocinios por trimestre, sueldos mensuales, logística por fecha con giras lejanas más caras).
- Tope de gastos 2026 con exclusiones reales (sueldos de pilotos, los tres mejor pagos, marketing, instalaciones por CapEx con su propio límite), proyección, auditoría al año siguiente, infracción procedimental/menor/mayor con acuerdos y sanciones deportivas creíbles (multa, menos ATR, quita de puntos), rumores.
- Premios por posición y bonos históricos, dilución por equipo nuevo.
- Patrocinadores (sponsors.json, ficticios): búsqueda, ofertas con objetivos, negociación por rondas, lugares en el auto, satisfacción, eventos que consumen agenda y energía de pilotos, conflictos de rubro, primas y penalidades, renovación o ruptura, efecto de resultados, afición, prensa y pilotos mediáticos.
- Dueños y directorio con personalidad por equipo (fabricante, fondo, magnate, familia, bebida energética, etc.): objetivos por temporada y a largo plazo negociables, confianza con causas legibles, pedidos incómodos (poner a cierto piloto, recortar, vender piezas), ultimátum, despido creíble, aportes extra, venta del equipo a nuevos dueños con cambio de rumbo.
- Reputación, afición, mercancía, venta de motores/cajas a clientes si corresponde, préstamos, crisis de caja (sueldos atrasados, vender instalaciones, pilotos pagos, quiebra y administración) con salida jugable.
- Contratos y ofertas laborales del jugador como jefe de equipo: sueldo, objetivos, ofertas de otros equipos según reputación, despido y vuelta desde el desempleo.
- La IA administra a los demás equipos con las mismas reglas: nadie recibe dinero de regalo; equipos en crisis de verdad.

Pruebas en tests/mgmt/business*.test.ts y reporte tools/balance/business-report.ts (10 años: caja por equipo, ingresos por fuente, gasto contra tope, quiebras, despidos). Balance: exigente pero justo; un equipo chico bien llevado crece en 3-5 años. Informe final breve con cifras y pendientes.

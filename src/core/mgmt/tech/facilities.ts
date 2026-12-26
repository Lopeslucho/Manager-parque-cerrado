/** Instalaciones: qué hace cada una, cuánto cuesta ampliarla y mantenerla, y cómo se deterioran. */
import type { TeamId } from '../../types/data';
import type { ActionResult, FacilityKey, GameState, Team } from '../../types/game';
import { addDays } from '../../util/dates';
import { clamp, round } from '../../util/math';
import { addInbox, addLedger, fail, isShutdown, ok, schedule, staffOf } from '../common';
import { biz } from './finance';
import { news } from './mails';
import { priceIndex } from './parts';

export const FACILITIES: readonly FacilityKey[] = ['windTunnel', 'cfd', 'simulator', 'factory', 'designOffice', 'pitTraining', 'academy', 'hq'];
interface FacSpec {
  /** costo de subir a nivel 6, M USD; crece con el cuadrado del nivel */ baseM: number; days: number;
  /** mantenimiento anual en nivel 5, M USD */ upkeepM: number;
  /** parte del costo que es equipamiento: amortiza dentro del tope */ equip: number;
  /** años de uso de ese equipamiento */ life: number;
  name: string; effectKeys: string[];
}
const SPEC: Record<FacilityKey, FacSpec> = {
  windTunnel: { baseM: 15, days: 330, upkeepM: 2.6, equip: 0.55, life: 25, name: 'túnel de viento', effectKeys: ['fac.windTunnel.correlation', 'fac.windTunnel.quality', 'fac.windTunnel.runs'] },
  cfd: { baseM: 4.5, days: 100, upkeepM: 1.6, equip: 0.95, life: 7, name: 'centro de cálculo', effectKeys: ['fac.cfd.speed', 'fac.cfd.estimate'] },
  simulator: { baseM: 7, days: 190, upkeepM: 1.3, equip: 0.9, life: 12, name: 'simulador', effectKeys: ['fac.simulator.setup', 'fac.simulator.validation', 'fac.simulator.drivers'] },
  factory: { baseM: 17, days: 300, upkeepM: 3.4, equip: 0.6, life: 18, name: 'fábrica', effectKeys: ['fac.factory.time', 'fac.factory.cost', 'fac.factory.capacity'] },
  designOffice: { baseM: 5, days: 140, upkeepM: 1.1, equip: 0.4, life: 8, name: 'oficina técnica', effectKeys: ['fac.designOffice.speed', 'fac.designOffice.nextCar'] },
  pitTraining: { baseM: 1.8, days: 70, upkeepM: 0.4, equip: 0.7, life: 12, name: 'centro de paradas', effectKeys: ['fac.pitTraining.speed', 'fac.pitTraining.errors'] },
  academy: { baseM: 2.6, days: 150, upkeepM: 0.9, equip: 0.2, life: 12, name: 'academia', effectKeys: ['fac.academy.growth', 'fac.academy.attraction'] },
  hq: { baseM: 11, days: 280, upkeepM: 2.2, equip: 0.05, life: 20, name: 'sede', effectKeys: ['fac.hq.staff', 'fac.hq.sponsors', 'fac.hq.capacity'] },
};
export const facilityName = (k: FacilityKey): string => SPEC[k].name;

/** Nivel efectivo: el nivel construido, castigado por mal estado y por obras en curso. */
export function facLevel(t: Team, k: FacilityKey): number {
  const f = t.facilities[k];
  if (!f) return 5;
  return Math.max(0.5, f.level * (0.7 + 0.3 * clamp(f.condition, 0, 100) / 100) - (f.upgrading ? 0.4 : 0));
}
/**
 * Efecto neto 0-1 de una instalación (0,5 = nivel medio) para el resto de los subsistemas:
 * simulator → puesta a punto y pilotos (núcleo, personas); pitTraining y academy → personas; hq → negocio.
 */
export const facilityEffect = (s: GameState, team: TeamId, k: FacilityKey): number => { const t = s.teams[team]; return t ? clamp(facLevel(t, k) / 10, 0, 1) : 0.5; };

/** Mantenimiento anual de una instalación, M USD. */
export const upkeepM = (k: FacilityKey, level: number, year = 2026): number => round(priceIndex(year) * SPEC[k].upkeepM * (0.3 + 0.7 * (level / 5) ** 1.35), 3);
/** Mantenimiento anual total del equipo. Lo cobra `business` por mes. */
export const facilityUpkeepM = (s: GameState, team: TeamId): number => { const t = s.teams[team]; return t ? round(FACILITIES.reduce((a, k) => a + upkeepM(k, t.facilities[k]?.level ?? 1, s.year), 0), 3) : 0; };
/** Parte de una obra que es equipamiento (0-1), para la amortización dentro del tope. */
export const equipmentShare = (k: FacilityKey): number => SPEC[k].equip;

export const upgradeCostM = (k: FacilityKey, to: number, year = 2026): number => round(priceIndex(year) * SPEC[k].baseM * (0.45 + 0.55 * (to / 6) ** 2.2), 2);
/**
 * Amortización anual del equipamiento instalado, M USD. Desde 2026 no hay límite aparte para inversiones: máquinas, túnel y computadoras entran al tope
 * por su desgaste contable (los edificios no). No mueve caja: reponerlas es parte del mantenimiento. Años de uso: estimación propia.
 */
export const equipmentYearM = (k: FacilityKey, level: number, year = 2026): number => { let v = 0; for (let i = 1; i <= level; i++) v += upgradeCostM(k, i, year); return round(v * SPEC[k].equip / SPEC[k].life, 3); };
export const facilityDepreciationM = (s: GameState, team: TeamId): number => { const t = s.teams[team]; return t ? round(FACILITIES.reduce((a, k) => a + equipmentYearM(k, t.facilities[k]?.level ?? 1, s.year), 0), 3) : 0; };
export const upgradeDays = (k: FacilityKey, to: number): number => Math.round(SPEC[k].days * (0.7 + 0.05 * to));

const EFFECT: Record<FacilityKey, (l: number) => string> = {
  windTunnel: l => `Riesgo de que una pieza no correlacione: ${signo(-4.5 * (l - 7))} puntos de cada cien respecto de un túnel de nivel 7. Cada corrida rinde ${pctVs(1 + 0.035 * (l - 7))}.`,
  cfd: l => `La etapa de cálculo va ${pctVs(1 + 0.05 * (l - 6))} y las estimaciones salen ${l >= 6 ? 'más' : 'menos'} ajustadas.`,
  simulator: l => `La puesta a punto arranca ${l >= 6 ? 'cerca' : 'lejos'} de lo ideal y las piezas se validan en pista ${pctVs(1 + 0.05 * (l - 6))}.`,
  factory: l => `Una pieza tarda ${pctDays(1.42 - 0.06 * l)} y podés tener ${factoryCapacity(l)} en producción sin atrasarte.`,
  designOffice: l => `Los ingenieros rinden ${pctVs(1 + 0.03 * (l - 6))} y el auto del año que viene avanza al mismo ritmo.`,
  pitTraining: l => `El plantel de boxes entrena ${l >= 6 ? 'con material de primera' : 'con lo justo'}: menos errores y paradas más parejas.`,
  academy: l => `Los juveniles crecen ${l >= 6 ? 'más rápido' : 'despacio'} y elegir tu academia les resulta ${l >= 7 ? 'tentador' : 'una opción más'}.`,
  hq: l => `Entran hasta ${engineerCapacity(l)} ingenieros. También pesa en el ánimo de la fábrica y en las visitas de patrocinadores.`,
};
const signo = (v: number): string => `${v > 0 ? '+' : ''}${v.toFixed(0)}`;
const pctVs = (m: number): string => { const p = Math.round((m - 1) * 100); return p === 0 ? 'como un equipo medio' : p > 0 ? `un ${p} % mejor que un equipo medio` : `un ${-p} % peor que un equipo medio`; };
const pctDays = (m: number): string => { const p = Math.round((m - 1) * 100); return p === 0 ? 'el plazo normal' : p > 0 ? `un ${p} % más que el plazo normal` : `un ${-p} % menos que el plazo normal`; };

/** Piezas que la fábrica puede tener en producción sin atrasarse. */
export const factoryCapacity = (level: number): number => Math.round(8 + 2.4 * level);
/** Tope físico de ingenieros según la sede. */
export const engineerCapacity = (level: number): number => Math.round(170 + 22 * level);

export function facilityInfo(s: GameState, key: FacilityKey, team: TeamId = s.playerTeam): { level: number; next?: { costM: number; days: number; inCap: boolean; capYearM: number; effectKeys: string[] }; upkeepM: number; effect: string } {
  const t = s.teams[team]!, f = t.facilities[key], to = f.level + 1;
  return {
    level: f.level, upkeepM: upkeepM(key, f.level, s.year), effect: EFFECT[key](facLevel(t, key)),
    ...(f.level < 10 && !f.upgrading ? { next: { costM: upgradeCostM(key, to, s.year), days: upgradeDays(key, to), inCap: false, capYearM: round(equipmentYearM(key, to, s.year) - equipmentYearM(key, f.level, s.year), 2), effectKeys: SPEC[key].effectKeys } } : {}),
  };
}

export function upgradeFacilityFor(s: GameState, team: TeamId, key: FacilityKey): ActionResult {
  const t = s.teams[team]!, f = t.facilities[key];
  if (!f) return fail('Esa instalación no existe.');
  if (f.upgrading) return fail(`Ya hay obra en ${art(key)}: termina el ${f.upgrading.doneOn.split('-').reverse().join('/')}.`);
  if (f.level >= 10) return fail(`${cap(art(key))} ya está en el máximo.`);
  if (biz.frozen(s, team)) return fail('El equipo está en administración: no se pueden contratar obras.');
  if (FACILITIES.filter(k => t.facilities[k].upgrading).length >= 2) return fail('Ya tenés dos obras en marcha: la fábrica no puede absorber otra.');
  const to = f.level + 1, costM = upgradeCostM(key, to, s.year);
  if (!biz.canSpend(s, team, costM, false)) return fail(`No alcanza la caja: la obra sale ${costM.toFixed(1).replace('.', ',')} M.`);
  const days = upgradeDays(key, to);
  addLedger(s, team, 'facilityBuild', -costM, { inCap: false, noteKey: 'led.facilityBuild', vars: { instalacion: key, nivel: to } });
  f.upgrading = { to, doneOn: addDays(s.date, days), costM };
  t.tech?.capex.push({ year: s.year, key, propertyM: round(costM * (1 - SPEC[key].equip), 3), equipmentM: round(costM * SPEC[key].equip, 3) });
  schedule(s, days, 'tech:facilityDone', { team, key });
  return ok();
}
const cap = (x: string): string => x[0]!.toUpperCase() + x.slice(1);
const ART: Record<FacilityKey, string> = { windTunnel: 'el túnel de viento', cfd: 'el centro de cálculo', simulator: 'el simulador', factory: 'la fábrica', designOffice: 'la oficina técnica', pitTraining: 'el centro de paradas', academy: 'la academia', hq: 'la sede' };
export const art = (k: FacilityKey): string => ART[k];

export function facilityDone(s: GameState, team: TeamId, key: FacilityKey): void {
  const t = s.teams[team], f = t?.facilities[key];
  if (!t || !f?.upgrading) return;
  f.level = f.upgrading.to; f.condition = 100; delete f.upgrading;
  news(s, 'tech.facility', { equipo: t.name, instalacion: art(key) }, [team]);
  if (t.isPlayer) addInbox(s, {
    kind: 'staff', from: staffOf(s, team, 'technicalDirector')?.name ?? 'Dirección técnica', fromRole: 'Dirección técnica',
    subject: `Obra terminada: ${art(key)}`,
    body: `${cap(art(key))} ya funciona en nivel ${f.level}. ${EFFECT[key](facLevel(t, key))}`, link: { screen: 'factory', id: key },
  });
}

/** Una vez por mes: el estado baja solo; con el mantenimiento pago se recupera, sin pagar cae más rápido. */
export function facilitiesMonth(s: GameState): void {
  if (isShutdown(s) && s.date.slice(5, 7) === '01') return;
  for (const id of s.teamOrder) {
    const t = s.teams[id]!, need = facilityUpkeepM(s, id), plan = t.finance.budgetPlan.facilities;
    // cobertura: lo presupuestado contra lo necesario; sin caja no hay mantenimiento
    const cover = t.finance.cashM < 0 ? 0.35 : plan === undefined || need <= 0 ? 1 : clamp(plan / need, 0, 1.25);
    for (const k of FACILITIES) {
      const f = t.facilities[k]; if (!f || f.upgrading) continue;
      const before = f.condition;
      f.condition = round(clamp(f.condition - 1.6 + 2.2 * cover, 5, 100), 2);
      // con el estado por el piso se pierde un nivel
      if (f.condition <= 12 && f.level > 1) {
        f.level -= 1; f.condition = 55;
        if (t.isPlayer) addInbox(s, { kind: 'staff', from: 'Operaciones', fromRole: 'Fábrica', subject: `${cap(art(k))} bajó de nivel`, body: `Tanto tiempo sin mantenimiento se paga: ${art(k)} quedó en nivel ${f.level}. Volver atrás cuesta una obra nueva.`, urgent: true, link: { screen: 'factory', id: k } });
      } else if (t.isPlayer && before >= 50 && f.condition < 50) {
        addInbox(s, { kind: 'staff', from: 'Operaciones', fromRole: 'Fábrica', subject: `${cap(art(k))} pide mantenimiento`, body: `El estado cayó por debajo de la mitad y ya rinde menos. Con el presupuesto actual de instalaciones va a seguir bajando.`, link: { screen: 'factory', id: k } });
      }
    }
  }
}

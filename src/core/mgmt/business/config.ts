/**
 * Constantes económicas. Montos en millones de USD de 2026.
 * Fuentes en docs/creditos/negocio.md. Lo marcado EST es estimación propia calibrada contra cifras públicas.
 */
import { REGS } from '../../data';
import { clamp } from '../../util/math';

type Num = number;
interface FinancialRegs {
  costCap?: { baseM?: Num; racesIncluded?: Num; perExtraRaceM?: Num; sprintsIncluded?: Num; perExtraSprintM?: Num; puIntegrationAllowanceM?: { years: number[]; totalM: number }[] };
  entryFee?: { byYear?: Record<string, { baseUsd: Num; perPointUsd: Num; championPerPointUsd: Num }> };
  antiDilution?: { feeM?: Num };
  prizes?: { poolM?: Record<string, Num>; history?: Record<string, string[]> };
  puSupply?: { maxPriceEurM?: Record<string, Num> };
}
export const FIN: FinancialRegs = (REGS.financial ?? {}) as FinancialRegs;

export const BASE_YEAR = 2026;
/** Inflación general del negocio: sueldos, servicios, indexación. */
export const INFLATION = 0.03;
export const infl = (year: number, rate = INFLATION): number => (1 + rate) ** (year - BASE_YEAR);

// ───────────── Premios ─────────────
/** Liberty Media pagó ~1.400 M a los equipos en 2025; se proyecta +6 % para lo que se cobra en 2026. */
export const PRIZE_POOL_M = FIN.prizes?.poolM?.['2026'] ?? 1480;
/**
 * El fondo creció ~7 % anual entre 2022 y 2025. Se supone que sigue a 6 % hasta 2030 (dura el Concorde vigente) y después apenas por encima de la inflación.
 * Con el tope de gastos creciendo menos que los ingresos, a los grandes les sobra y a los chicos les alcanza: es lo que pasó de verdad desde 2021.
 */
export const PRIZE_GROWTH = 0.06;
export const PRIZE_GROWTH_LATE = 0.035;
export const GROWTH_UNTIL = 2030;
/** Factor acumulado desde 2026 con dos ritmos: el de ahora y el de largo plazo. */
export const grown = (year: number, now: number, late: number): number => (1 + now) ** (Math.min(year, GROWTH_UNTIL) - BASE_YEAR) * (1 + late) ** Math.max(0, year - GROWTH_UNTIL);
/** 75 % por posición, 20 % por éxitos de los últimos diez años (3-2-1 al podio de constructores), 5 % fijo para Ferrari. */
export const PRIZE_SPLIT = { position: 0.75, heritage: 0.2, ferrari: 0.05 } as const;
/** Relación entre lo que cobra el primero y el último en la columna por posición (14 % contra 6 %). */
export const PRIZE_TOP_BOTTOM = 14 / 6;
/** Cuotas: del día 20 de marzo a diciembre. */
export const PRIZE_MONTHS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export const HERITAGE_BASE: { year: number; top3: string[] }[] = [
  { year: 2016, top3: ['mercedes', 'redbull', 'ferrari'] }, { year: 2017, top3: ['mercedes', 'ferrari', 'redbull'] },
  { year: 2018, top3: ['mercedes', 'ferrari', 'redbull'] }, { year: 2019, top3: ['mercedes', 'ferrari', 'redbull'] },
  { year: 2020, top3: ['mercedes', 'redbull', 'mclaren'] }, { year: 2021, top3: ['mercedes', 'redbull', 'ferrari'] },
  { year: 2022, top3: ['redbull', 'ferrari', 'mercedes'] }, { year: 2023, top3: ['redbull', 'mercedes', 'ferrari'] },
  { year: 2024, top3: ['mclaren', 'ferrari', 'redbull'] }, { year: 2025, top3: ['mclaren', 'mercedes', 'redbull'] },
];
/** Cuota de ingreso de una escudería nueva, repartida entre las existentes. Cadillac pagó 450 M (2025). */
export const ANTI_DILUTION_M = FIN.antiDilution?.feeM ?? 450;

// ───────────── Inscripción ─────────────
export function entryFeeM(year: number, points: number, champion: boolean): number {
  const t = FIN.entryFee?.byYear?.[String(year)], k = infl(year);
  const base = t?.baseUsd ?? 703_330 * k, pp = t?.perPointUsd ?? 7_030 * k, ch = t?.championPerPointUsd ?? 8_438 * k;
  return (base + points * (champion ? ch : pp)) / 1e6;
}

// ───────────── Tope de gastos (reglamento financiero FIA 2026, sección D, edición 05) ─────────────
export const CAP = {
  racesIncluded: FIN.costCap?.racesIncluded ?? 24, perExtraRaceM: FIN.costCap?.perExtraRaceM ?? 1.8,
  sprintsIncluded: FIN.costCap?.sprintsIncluded ?? 6, perExtraSprintM: FIN.costCap?.perExtraSprintM ?? 0.3,
  /** D6.1.1.q: gasto de integrar el motor que no cuenta en el tope; se reparte por mitades entre los dos años de cada tramo */
  puIntegration: (FIN.costCap?.puIntegrationAllowanceM ?? []) as { years: number[]; totalM: number }[],
  /** D6.1.1.n: hasta 2 M sin usar pasan al año siguiente, desde 2027 */
  carryOverM: 2,
  /** D10.3: menos de 2 % es exceso menor; 2 % o más, material */
  minorPct: 0.02,
  /** D6.1.1.o: el sobrecosto laboral del país no cuenta para el tope. Suiza paga ~30 % más: EST sobre salarios medios de la OCDE */
  wageFactor: { suiza: 1.3, switzerland: 1.3, ch: 1.3 } as Record<string, number>,
} as const;

// ───────────── Costos recurrentes (EST, sobre balances publicados en Companies House) ─────────────
/** Costo anual por ingeniero: Williams ~£85.500 de media (2023), McLaren ~£105.000 (2025). */
export const engineerCostM = (year: number, reputation: number): number => (0.105 + 0.03 * clamp(reputation / 100, 0, 1)) * infl(year);
/**
 * Personal de apoyo por ingeniero (producción, control, pista, administración), según el tamaño de fábrica, oficina y sede.
 * Ajuste sobre plantillas publicadas: McLaren 1.246, Aston Martin 996, Williams 845; Haas ronda las 400 porque terceriza.
 */
export const supportPerEngineer = (level: number): number => 0.35 + 0.27 * level;
export const SUPPORT_WAGE = 0.8;
/** Parte de cada partida que cuenta para el tope. */
export const CAP_SHARE = { support: 0.72, logistics: 0.55, facilities: 0.65 } as const;
export const LOGISTICS = { baseM: 0.42, perThousandKm: 0.055, backToBack: 0.85 } as const;
/** Margen que le queda al equipo de fábrica por cada motor vendido; el resto es costo de la división de motores. */
export const ENGINE_MARGIN = 0.25;
export const PARTS_MARGIN = 0.4;
/**
 * Costo comercial de los contratos por encima de cierto volumen. Ajustado a los balances 2025: McLaren facturó £588 M y perdió 17, Mercedes £633 M y ganó 133;
 * un equipo mediano (Williams, Alpine) gasta casi todo en el auto. EST.
 */
export const ACTIVATION = { fromM: 200, share: 0.6 } as const;
/** Impuesto a las ganancias por país de la sede. En 2024 Mercedes ganó £164 M antes y £120 M después de impuestos. */
export const TAX: Record<string, number> = { suiza: 0.18, italia: 0.28, 'estados unidos': 0.25 };
export const TAX_DEFAULT = 0.25;
/** Reserva de caja sana: parte del gasto anual. */
export const RESERVE_SHARE = 0.16;
/** Descubierto que toleran bancos y proveedores antes de cortar. */
export const OVERDRAFT_SHARE = 0.035;

// ───────────── Patrocinio ─────────────
/** 2025: 2.540 M en total, 382 contratos (~6,7 M de media). El reparto por espacios es EST. */
export type Tier = 'title' | 'major' | 'minor' | 'supplier';
export const SLOTS: { tier: Tier; share: number; name: string }[] = [
  { tier: 'title', share: 0.28, name: 'Nombre del equipo' },
  { tier: 'major', share: 0.115, name: 'Pontones' }, { tier: 'major', share: 0.105, name: 'Alerón trasero' }, { tier: 'major', share: 0.095, name: 'Cubierta de motor' }, { tier: 'major', share: 0.085, name: 'Alerón delantero' },
  { tier: 'minor', share: 0.05, name: 'Nariz' }, { tier: 'minor', share: 0.045, name: 'Halo' }, { tier: 'minor', share: 0.04, name: 'Buzos de los pilotos' },
  { tier: 'minor', share: 0.035, name: 'Cascos' }, { tier: 'minor', share: 0.035, name: 'Espejos' }, { tier: 'minor', share: 0.03, name: 'Muro y garaje' },
  { tier: 'supplier', share: 0.025, name: 'Proveedor técnico' }, { tier: 'supplier', share: 0.02, name: 'Proveedor de fábrica' }, { tier: 'supplier', share: 0.02, name: 'Proveedor de viaje' }, { tier: 'supplier', share: 0.02, name: 'Proveedor de indumentaria' },
];
export const TIER_RANK: Record<Tier, number> = { title: 3, major: 2, minor: 1, supplier: 0 };
export const EVENTS_PER_YEAR: Record<Tier, number> = { title: 10, major: 5, minor: 2, supplier: 1 };
/** Los ingresos totales de los equipos subieron 15 % en 2025 (Forbes): 5 % hasta 2030 es prudente. */
export const SPONSOR_GROWTH = 0.05;
export const SPONSOR_GROWTH_LATE = 0.03;

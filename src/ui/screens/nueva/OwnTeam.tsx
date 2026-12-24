import type { NewGameOptions } from '@core/types';
import { PUS, TEAMS } from '@core/data';
import { dinero } from '@core/util/format';
import { LIVERIES } from '@render/liveries';
import { Car3D, CarDrawing, ColorInput, Field, Flag, onColor, Segmented, Select, sfx, TextInput } from '@ui/kit';
import { CITIES } from './data';

type NT = NonNullable<NewGameOptions['newTeam']>;
export interface Own { name: string; fullName: string; code: string; base: (typeof CITIES)[number]; colors: { primary: string; secondary: string; accent: string; text: string }; livery: string; pu: string; budget: NT['budget']; specialty: NT['specialty'] }
export const START_OWN: Own = { name: '', fullName: '', code: '', base: CITIES[0]!, colors: { primary: '#0E4D92', secondary: '#F2EFE6', accent: '#F2A900', text: '#FFFFFF' }, livery: 'corte', pu: 'ferrari', budget: 'solid', specialty: 'operations' };
export const ownReady = (o: Own): string => o.name.trim().length < 2 ? 'Ponele nombre al equipo' : !/^[A-Za-z]{3}$/.test(o.code) ? 'Falta el código de tres letras' : TEAMS.some((t) => t.shortCode === o.code.toUpperCase()) ? 'Ese código ya lo usa otro equipo' : '';
const PALETTES: [string, string, string][] = [['#0E4D92', '#F2EFE6', '#F2A900'], ['#B3121D', '#111315', '#F5F3EC'], ['#F6B100', '#141618', '#E23A1E'], ['#0B6B4B', '#E9E2C8', '#C8102E'], ['#5B2A86', '#F4F1FA', '#FF7A3D'], ['#F4F2EC', '#D3262E', '#1C2B4A'], ['#17191B', '#C6A15B', '#F2EFE6'], ['#74ACDF', '#FFFFFF', '#F6B40E']];
const BUDGETS = [{ value: 'shoestring', label: 'Con lo justo' }, { value: 'solid', label: 'Sólido' }, { value: 'billionaire', label: 'Sin límite' }] as const;
const BUDGET_TEXT: Record<Own['budget'], string> = { shoestring: 'Fábrica chica y auto lento. Terminar carreras ya es un triunfo, y el directorio lo sabe.', solid: 'Una estructura seria para pelear el fondo desde el primer año.', billionaire: 'Hay plata para todo, menos para comprar tiempo. El directorio va a pedir resultados antes.' };
const SPEC = [{ value: 'aero', label: 'Aerodinámica', sub: 'mejor túnel y más carga' }, { value: 'mechanical', label: 'Mecánica', sub: 'mejor tracción y taller' }, { value: 'operations', label: 'Operaciones', sub: 'mejores paradas y fiabilidad' }, { value: 'youth', label: 'Formación', sub: 'mejor academia y simulador' }] as const;

/** Taller de identidad: lo que se elige se ve al instante en el auto. */
export function OwnTeam({ own: o, onChange }: { own: Own; onChange: (o: Own) => void }) {
  const set = (p: Partial<Own>): void => onChange({ ...o, ...p }), col = (k: 'primary' | 'secondary' | 'accent', v: string): void => set({ colors: { ...o.colors, [k]: v, ...(k === 'primary' ? { text: onColor(v) } : {}) } });
  const look = { id: 'propio', name: o.name || 'Tu equipo', shortCode: (o.code || 'TUY').toUpperCase(), colors: o.colors };
  return (
    <section className="nue-ficha nue-taller">
      <div className="nue-nombre"><h2>{o.name.trim() || 'Tu equipo'}</h2><p>El cajón doce. Entrás sin puntos, sin historia y con once equipos que preferirían que no estés.</p></div>
      <Car3D team={look} livery={o.livery} custom className="nue-auto" number={12} code={look.shortCode} orbit={[Math.PI / 2 - 0.55, 0.12, 7.4]} />
      <div className="nue-datos">
        <div className="pila" style={{ gap: 18 }}>
          <div className="nue-dos"><Field label="Nombre">{(id) => <TextInput id={id} value={o.name} maxLength={22} placeholder="Escudería Pampa" autoComplete="off" onChange={(v) => set({ name: v, ...(o.code === auto(o.name) || !o.code ? { code: auto(v) } : {}) })} />}</Field><Field label="Código">{(id) => <TextInput id={id} value={o.code} maxLength={3} placeholder="PAM" autoComplete="off" onChange={(v) => set({ code: v.replace(/[^A-Za-z]/g, '').toUpperCase() })} />}</Field></div>
          <Field label="Sede"><Select label="Sede" block value={o.base.city} options={CITIES.map((c) => ({ value: c.city, label: c.city, sub: c.country, lead: <Flag c={c.nat} w={20} /> }))} onChange={(v) => set({ base: CITIES.find((c) => c.city === v)! })} /></Field>
          <Field label="Motor"><Select label="Motor" block value={o.pu} options={PUS.map((p) => ({ value: p.id, label: p.name, sub: p.customers.length >= 3 ? 'ya abastece a cuatro equipos' : p.entryYear > 2026 ? `entra en ${p.entryYear}` : `${dinero(p.costM)} por año`, disabled: p.customers.length >= 3 || p.entryYear > 2026 }))} onChange={(v) => set({ pu: v })} /></Field>
          <Field label="Dueños" hint={BUDGET_TEXT[o.budget]}><Segmented label="Dueños" block value={o.budget} options={[...BUDGETS]} onChange={(v) => set({ budget: v })} /></Field>
          <Field label="Especialidad"><Select label="Especialidad" block value={o.specialty} options={[...SPEC]} onChange={(v) => set({ specialty: v })} /></Field>
        </div>
        <div className="pila" style={{ gap: 18 }}>
          <div><p className="campo-tit">Combinaciones</p><div className="nue-paletas">{PALETTES.map((p) => <button key={p.join()} type="button" aria-label={`Colores ${p.join(', ')}`} onClick={() => { sfx('tap'); set({ colors: { primary: p[0], secondary: p[1], accent: p[2], text: onColor(p[0]) } }); }}>{p.map((c) => <i key={c} style={{ background: c }} />)}</button>)}</div></div>
          <div className="nue-tres">{([['primary', 'Principal'], ['secondary', 'Segundo'], ['accent', 'Detalle']] as const).map(([k, t]) => <Field key={k} label={t}><ColorInput label={t} value={o.colors[k]} onChange={(v) => col(k, v)} /></Field>)}</div>
          <div><p className="campo-tit">Decoración</p><div className="nue-libreas" role="radiogroup" aria-label="Decoración">{LIVERIES.map((l) => <button key={l.id} type="button" role="radio" aria-checked={o.livery === l.id} onClick={() => { sfx('tap'); set({ livery: l.id }); }}><CarDrawing colors={o.colors} livery={l.id} /><span>{l.name}</span></button>)}</div></div>
        </div>
      </div>
    </section>
  );
}
const auto = (n: string): string => { const w = n.normalize('NFD').replace(/[^A-Za-z ]/g, '').trim().split(/\s+/), last = w.at(-1) ?? ''; return last.slice(0, 3).toUpperCase(); };

import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react';
import type { Compound, TyreSet } from '@core/types';
import { asset, loadCarIndex, loadTrack, loadTrackIndex, summaryOf, type TrackSummary } from '@app/assets';
import { contrast, ensureContrast, mix, onColor, TYRE_COLOR, type TeamColors } from './color';
import { cx, hash } from './cx';
import { tenir } from './tenido';

// ───────────── Neumático ─────────────
const GOMA: Record<TyreSet, string> = { S: 'blando', M: 'medio', H: 'duro', I: 'intermedio', W: 'de lluvia' };
export const tyreName = (k: TyreSet): string => GOMA[k];
/** Neumático visto de costado: el aro es el compuesto y el arco vacío, lo que ya se gastó. */
export function TyreBadge({ kind, wear, age, compound, size = 24, label }: { kind: TyreSet; wear?: number; age?: number; compound?: Compound; size?: number; label?: boolean }) {
  const left = 1 - Math.max(0, Math.min(1, wear ?? 0)), r = 9.2, c = 2 * Math.PI * r, col = TYRE_COLOR[kind];
  const txt = `Neumático ${GOMA[kind]}${compound ? ` ${compound}` : ''}${wear !== undefined ? `, queda ${Math.round(left * 100)} %` : ''}${age !== undefined ? `, ${age} ${age === 1 ? 'vuelta' : 'vueltas'}` : ''}`;
  return (
    <span className="goma" role="img" aria-label={txt}>
      <svg width={size} height={size} viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.5" fill="#050606" /><circle cx="12" cy="12" r={r} fill="none" stroke={col} strokeOpacity={wear === undefined ? 1 : 0.2} strokeWidth="2.6" />
        {wear !== undefined && <circle cx="12" cy="12" r={r} fill="none" stroke={col} strokeWidth="2.6" strokeDasharray={`${c * left} ${c}`} transform="rotate(-90 12 12)" />}
        <text x="12" y="15.9" textAnchor="middle" fontSize="11" fontWeight="800" fill="#f1f2ef" style={{ fontStretch: '100%' }}>{kind}</text></svg>
      {label && <span className="u-dato">{compound ?? GOMA[kind]}{age !== undefined && <small> {age} v</small>}</span>}
    </span>
  );
}

// ───────────── Marca de equipo: propia y abstracta, sin relación con los logos reales ─────────────
type Glyph = (b: string) => ReactNode;
const GLYPHS: Glyph[] = [
  (b) => <path d="M22 40 40 22v7L29 40zM33 40l7-7v7zM11 40 40 11v5L16 40z" fill={b} />,
  (b) => <path d="M40 0v40H26z" fill={b} />,
  (b) => <path d="M40 16v24H16a24 24 0 0 1 24-24Z" fill={b} />,
  (b) => <path d="M0 33h40v7H0zM24 26h16v4H24z" fill={b} />,
  (b) => <path d="M40 40H8l16-16 7 7 9-9z" fill={b} />,
  (b) => <path d="M34 0h6v40h-6zM27 0h4v40h-4z" fill={b} />,
  (b) => <path d="M20 40a20 20 0 0 1 20-20v7a13 13 0 0 0-13 13zM32 40a8 8 0 0 1 8-8v8z" fill={b} />,
  (b) => <path d="M20 20h10v10H20zM30 30h10v10H30zM30 10h10v10H30zM10 30h10v10H10z" fill={b} />,
  (b) => <path d="M0 40 40 24v16z" fill={b} />,
  (b) => <path d="M22 40 32 20l8 0v6h-4l-7 14zM10 40l5-10h6l-5 10z" fill={b} />,
  (b) => <path d="M40 0 22 40h-7L33 0zM40 18v22H30z" fill={b} />,
];
const FIXED: Record<string, number> = { mercedes: 0, ferrari: 1, mclaren: 2, haas: 3, alpine: 4, cadillac: 5, astonmartin: 6, audi: 7, redbull: 8, williams: 9, racingbulls: 10 };
export interface TeamLook { id?: string; name?: string; shortCode: string; colors: TeamColors }
export function TeamMark({ team, size = 32, className }: { team: TeamLook; size?: number; className?: string }) {
  const a = team.colors.primary, b = contrast(team.colors.secondary, a) > 1.35 ? team.colors.secondary : contrast(team.colors.accent, a) > 1.35 ? team.colors.accent : onColor(a);
  const glyph = GLYPHS[FIXED[team.id ?? ''] ?? hash(team.id ?? team.shortCode) % GLYPHS.length]!, small = size < 30, code = team.shortCode.slice(0, small ? 1 : 3).toUpperCase(), k = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={cx('equipo-marca', className)} role="img" aria-label={team.name ?? team.shortCode}>
      <clipPath id={k}><rect width="40" height="40" rx="2.5" /></clipPath>
      <g clipPath={`url(#${k})`}><rect width="40" height="40" fill={a} />{small ? <rect y="32" width="40" height="8" fill={b} /> : <>{glyph(b)}<rect width="40" height="19.5" fill={a} /></>}
        <text x={small ? 20 : 4} y={small ? 27 : 16} textAnchor={small ? 'middle' : 'start'} fontSize={small ? 28 : 14.5} fontWeight="850" fill={onColor(a)} style={{ fontStretch: small ? '108%' : '88%', letterSpacing: '-.02em' }}>{code}</text></g>
      <rect x=".5" y=".5" width="39" height="39" rx="2" fill="none" stroke="#fff" strokeOpacity=".14" />
    </svg>
  );
}

// ───────────── Casco ─────────────
const SHELL = 'M7 27C5.5 14 15 5 27 5c11 0 18.5 7 19.5 16.5l1 8.5c.6 6-2.5 10.5-9 10.5H27l-4-6H12c-3 0-4.7-3-5-7.5Z'.replace(/\.5/g, '.5');
const PATRON = ['bandas', 'alas', 'mitad', 'sol', 'rayo', 'corona', 'cuartos', 'ola'];
let cascos: Promise<Set<string>> | null = null;
const hayCascos = (): Promise<Set<string>> => (cascos ??= fetch(asset('img/cascos/index.json')).then((r) => (r.ok ? r.json() : { files: [] })).then((x: { files?: string[] }) => new Set(x.files ?? [])).catch(() => new Set<string>()));
/** Casco del piloto: render teñido con sus colores desde 32 px; más chico (o sin el render) va el dibujo. */
export function HelmetAvatar(p: { colors: [string, string, string]; size?: number; seed?: string; number?: number; className?: string }) {
  const { colors, size = 40, seed = '', className } = p, [hay, set] = useState<Set<string> | null>(null), grande = size >= 32; useEffect(() => { if (!grande) return; let on = true; void hayCascos().then((x) => on && set(x)); return () => { on = false; }; }, [grande]);
  const f = `${PATRON[hash(seed || colors.join('')) % PATRON.length]!}-34.webp`, va = grande && !!hay?.has(f) && hay.has('base-34.webp'), u = useTenido(va ? 'img/cascos/base-34.webp' : null, `img/cascos/${f}`, colors, size > 90 ? 560 : 200);
  return u ? <img className={cx('casco', className)} src={u} width={size} height={size} alt="" aria-hidden /> : <HelmetDrawing {...p} />;
}
function HelmetDrawing({ colors, size = 40, seed = '', number, className }: { colors: [string, string, string]; size?: number; seed?: string; number?: number; className?: string }) {
  const [a, b, c] = colors, v = hash(seed || colors.join('')) % 6, k = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 52 46" className={cx('casco', className)} aria-hidden>
      <clipPath id={k}><path d={SHELL} /></clipPath>
      <g clipPath={`url(#${k})`}><rect width="52" height="46" fill={a} />
        {v === 0 && <><path d="M0 12c18-8 34-6 52 2v5C32 11 18 11 0 18z" fill={b} /><path d="M0 21c14-5 24-5 30-4v3C20 19 12 21 0 25z" fill={c} /></>}
        {v === 1 && <><path d="M0 0h20L8 46H0z" fill={b} /><path d="M20 0h5L13 46H8z" fill={c} /></>}
        {v === 2 && <><path d="M0 26h52v20H0z" fill={b} /><path d="M0 23h52v3H0z" fill={c} /></>}
        {v === 3 && <><circle cx="19" cy="20" r="10" fill={b} /><circle cx="19" cy="20" r="5" fill={c} /></>}
        {v === 4 && <><path d="M4 34 26 4h9L16 36z" fill={b} /><path d="M20 36 40 4h5L26 36z" fill={c} /></>}
        {v === 5 && <><path d="M0 0h52v13H0z" fill={b} /><path d="M0 34h52v12H0z" fill={c} /></>}
        <path d="M5 40C12 34 30 37 48 33v13H5z" fill="#000" opacity=".16" /><path d="M14 9c8-5 18-5 25 0" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".35" />
      </g>
      <path d="M48 19.5H30c-3.2 0-5 2-5 5s1.8 5 5 5h18.3z" fill="#0d1114" stroke="#000" strokeOpacity=".4" /><path d="M31 21.7h15.5" stroke="#8fb4c8" strokeOpacity=".7" strokeWidth="1.6" strokeLinecap="round" />
      <path d={SHELL} fill="none" stroke="#fff" strokeOpacity=".16" />
      {number !== undefined && size >= 56 && <text x="14" y="26" textAnchor="middle" fontSize="10" fontWeight="850" fill={onColor(v === 3 ? c : a)}>{number}</text>}
    </svg>
  );
}

// ───────────── Persona del plantel: silueta con auricular, gorra o anteojos según el nombre ─────────────
export function PersonAvatar({ name, colors, size = 40, headset }: { name: string; colors?: TeamColors; size?: number; headset?: boolean }) {
  const h = hash(name), a = colors ? ensureContrast(colors.primary, '#2a2e31', 1.6) : '#565d61', skin = ['#8f979b', '#a3aaad', '#7d8589'][h % 3]!, hair = ['#3d4347', '#565d61', '#c9cdcd', '#2f3437'][(h >> 3) % 4]!, style = (h >> 6) % 5, k = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className="persona" aria-hidden>
      <clipPath id={k}><rect width="40" height="40" rx="2" /></clipPath>
      <g clipPath={`url(#${k})`}><rect width="40" height="40" fill="#2a2e31" />
        <path d="M4 42c0-9 7-13 16-13s16 4 16 13z" fill={a} /><path d="M16 29.5 20 34l4-4.5V25h-8z" fill={mix(skin, '#17191b', 0.22)} /><path d="M4 42c0-9 7-13 12-13l4 5-3 8z" fill="#000" opacity=".14" />
        {style === 1 && <path d="M10.5 27c-1.5-14 2-20 9.5-20s11 6 9.5 20l-4 2h-11z" fill={hair} />}
        <ellipse cx="20" cy="18" rx="7" ry="8.6" fill={skin} />
        {style !== 3 && <path d={style === 2 ? 'M12.5 17c-1-8 3-10.5 7.5-10.5S28.5 9 27.5 17c-1-4-3-5-7.5-5s-6.5 1-7.5 5Z' : style === 4 ? 'M12 15.5C12 8.5 15 6 20 6s8.5 2.5 8.5 8l5 1.5v1.5H12z' : 'M12.8 16c-1-7 2.5-9.8 7.2-9.800s8.2 2.8 7.2 9.8c-1.5-3-2-4.5-3.7-5-3 1-7 .5-8 .5-1.5 1-2 2-2.7 4.5Z'} fill={style === 4 ? a : hair} />}
        {(headset ?? (h >> 9) % 3 === 0) && <path d="M12.5 18a7.5 7.5 0 0 1 15 0M11.3 17h2.7v5h-2.7zM26 17h2.7v5H26zM27 22c0 3-2 4-5 4" fill="none" stroke="#0f1011" strokeWidth="1.8" strokeLinecap="round" />}
      </g>
    </svg>
  );
}

// ───────────── Circuito ─────────────
export const useTracks = (): Map<string, TrackSummary> => { const [m, set] = useState<Map<string, TrackSummary>>(() => new Map()); useEffect(() => { let on = true; void loadTrackIndex().then((x) => on && set(x)); return () => { on = false; }; }, []); return m; };
/** Trazado real. `sectors` pinta los tres sectores en grises distintos; `draw` lo dibuja al entrar. */
export function TrackOutline({ id, size = 160, stroke = 2.2, sectors, corners, draw, color, className, label }: { id: string; size?: number | string; stroke?: number; sectors?: boolean; corners?: boolean; draw?: boolean; color?: string; className?: string; label?: string }) {
  const all = useTracks(), known = all.get(id), [own, setOwn] = useState<TrackSummary | null>(null), t = known ?? (own?.id === id ? own : null);
  useEffect(() => { if (known || !all.size) return; let on = true; void loadTrack(id).then((g) => on && setOwn(summaryOf(g))).catch(() => undefined); return () => { on = false; }; }, [id, known, all.size]);
  if (!t) return <span className={cx('trazado', 'trazado-falta', className)} style={{ width: size, aspectRatio: '1' }} />;
  const [sx, sy, h] = t.start, nx = -Math.sin(h), ny = Math.cos(h);
  return (
    <svg className={cx('trazado', draw && 'trazado-dibuja', className)} width={size} height={size} viewBox="-6 -6 112 112" role={label ? 'img' : undefined} aria-hidden={label ? undefined : true} aria-label={label} style={{ '--trazo': color } as CSSProperties}>
      <path d={t.outline} className="trazado-borde" strokeWidth={stroke + 2.6} /><path d={t.outline} className="trazado-linea" strokeWidth={stroke} pathLength={1} />
      {sectors && t.sectors?.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={stroke * 0.95} className="trazado-sector" />)}
      {corners && t.cornersXY?.map(([n, x, y]) => <g key={n}><circle cx={x} cy={y} r="2.7" className="trazado-curva" /><text x={x} y={y + 1.25} textAnchor="middle" fontSize="3.5" fontWeight="700">{n}</text></g>)}
      <path d={`M${sx - nx * 4.2} ${sy - ny * 4.2}L${sx + nx * 4.2} ${sy + ny * 4.2}`} className="trazado-meta" strokeWidth={stroke * 0.9} />
    </svg>
  );
}

// ───────────── Auto ─────────────
const BODY = 'M88 219C150 190 236 172 330 160l108-15 34-3c36 4 74-2 108-14 14-24 26-40 46-49l30-2c66 10 132 40 206 66l126 28-2 22-90 22-140 22H300c-82 0-154-6-210-14Z';
/** Perfil dibujado del auto 2026, trompa a la izquierda. Se usa mientras no exista el render del equipo. */
export function CarDrawing({ colors, livery = 'flecha', helmet = '#f1f2ef', className }: { colors: TeamColors; livery?: string; helmet?: string; className?: string }) {
  const k = useId(), a = colors.primary, b = colors.secondary, c = colors.accent, dark = '#0b0c0d', carb = '#1b1e20';
  const deco: Record<string, ReactNode> = {
    flecha: <><path d="M88 219 520 172l420 34-60 40H88z" fill={b} /><path d="m300 196 560-10 80 16-640 6z" fill={c} /></>,
    franjas: <><path d="M0 176h1120v9H0zM0 192h1120v5H0z" fill={b} /><path d="M640 60h60l80 200h-60z" fill={c} /></>,
    corte: <><path d="M560 40h560v240H430z" fill={b} /><path d="M548 40h14L432 280h-14z" fill={c} /></>,
    clasica: <><path d="M0 205h1120v75H0z" fill={b} /><path d="M0 198h1120v7H0z" fill={c} /></>,
    ola: <><path d="M80 230c200-70 330-20 480-44s240-60 460 0v80H80z" fill={b} /><path d="M80 238c200-60 330-10 480-34s240-60 460 4v12c-220-54-310-14-460 8s-280-20-480 24z" fill={c} /></>,
    bloques: <><path d="M330 60h170v220H330z" fill={b} /><path d="M700 60h120v220H700z" fill={b} /><path d="M820 60h40v220h-40z" fill={c} /></>,
    lomo: <><path d="M560 60h500v112L640 108z" fill={b} /><path d="m600 104 400 66v8L600 114z" fill={c} /></>,
    filo: <><path d="M88 222 560 182l420 26-40 40H88z" fill={b} /><path d="M88 219 560 178l420 26v5L560 184 88 224z" fill={c} /></>,
  };
  const wheel = (x: number): ReactNode => <g><circle cx={x} cy="191" r="71" fill={dark} /><circle cx={x} cy="191" r="70" fill="none" stroke="#2b2f32" strokeWidth="2" /><circle cx={x} cy="191" r="54" fill="none" stroke="#ffd12e" strokeWidth="3.5" strokeDasharray="96 243" strokeDashoffset="150" /><circle cx={x} cy="191" r="45" fill="#17191b" stroke="#43494d" strokeWidth="1.5" /><circle cx={x} cy="191" r="30" fill="none" stroke="#2f3437" strokeWidth="6" /><circle cx={x} cy="191" r="7" fill={a} /></g>;
  return (
    <svg viewBox="0 0 1120 276" className={cx('auto-dibujo', className)} aria-hidden>
      <clipPath id={k}><path d={BODY} /></clipPath>
      <ellipse cx="560" cy="263" rx="530" ry="7" fill="#000" opacity=".4" />
      <path d="m1004 196 8-112h12l6 112z" fill={carb} /><path d="M640 246h330l66-58h-60L880 226 640 236z" fill={carb} />
      <path d="M210 246h760v8H210z" fill={dark} /><path d="M222 176 400 158M222 200l190 4M900 176 700 160M900 204l-190 8" stroke="#3b4145" strokeWidth="6" strokeLinecap="round" />
      <path d={BODY} fill={a} /><g clipPath={`url(#${k})`}>{deco[livery] ?? deco.flecha}<path d="M80 236c300 6 620 10 960-40v80H80z" fill="#000" opacity=".22" /><path d="M330 160l108-15 34-3c36 4 74-2 108-14 14-24 26-40 46-49l30-2c66 10 132 40 206 66l126 28" fill="none" stroke="#fff" strokeWidth="5" opacity=".28" /></g>
      <path d={BODY} fill="none" stroke="#fff" strokeWidth="2" opacity=".2" /><path d="M492 172h42l-10 44h-38c-6-12-4-30 6-44Z" fill={dark} /><path d="M534 172c120-4 220 6 330 38" fill="none" stroke="#000" strokeOpacity=".32" strokeWidth="2.5" /><path d="M604 86c10-10 22-12 34-11l4 24-30 8z" fill={dark} />
      <circle cx="536" cy="126" r="21" fill={helmet} /><path d="M514 124h24v10h-22z" fill={dark} /><path d="M446 146c10-34 44-46 92-44l74 8" fill="none" stroke="#101213" strokeWidth="10" strokeLinecap="round" /><path d="M446 146c10-34 44-46 92-44l74 8" fill="none" stroke="#565d61" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M22 210h26l78 16 4 24H26z" fill={b} /><path d="M28 250h176l22-22-120 4z" fill={carb} /><path d="M40 238h160" stroke={c} strokeWidth="4" />
      <path d="M986 74h104l-6 104h-52c-22 0-34-18-38-42z" fill={b} /><path d="M986 74h104v12H987z" fill={a} /><path d="M986 74h104l-6 104h-52c-22 0-34-18-38-42z" fill="none" stroke="#fff" strokeWidth="2" opacity=".2" /><path d="M1000 112h86" stroke={c} strokeWidth="4" />
      {wheel(222)}{wheel(902)}
    </svg>
  );
}
/** Render del auto (public/img/car) con reemplazo dibujado. `view`: tres cuartos o perfil; `studio` trae fondo oscuro. El equipo propio usa las capas y se tiñe acá. */
export function CarImage({ team, view = 'side', studio, livery, custom, className, alt }: { team: TeamLook; view?: 'side' | '34'; studio?: boolean; livery?: string; /** equipo propio: render por capas con sus colores */ custom?: boolean; className?: string; alt?: string }) {
  const [files, set] = useState<Set<string> | null>(null), [bad, setBad] = useState(false);
  useEffect(() => { let on = true; void loadCarIndex().then((x) => on && set(x)); return () => { on = false; }; }, []);
  const f = `${team.id}-${view}${studio ? '-studio' : ''}.webp`, ok = !custom && !bad && files?.has(f), k = `capa-${view}-${livery && livery !== 'real' ? livery : 'flecha'}.webp`, b = `capa-${view}-base.webp`, capas = !ok && !!files?.has(k) && files.has(b);
  const { primary, secondary, accent } = team.colors, propio = useTenido(capas ? `img/car/${b}` : null, `img/car/${k}`, [primary, secondary, accent], 1680);
  return <div className={cx('auto-img', `auto-img-${view}`, className)} role="img" aria-label={alt ?? `Auto de ${team.name ?? team.shortCode}`}>{ok ? <img src={asset(`img/car/${f}`)} alt="" decoding="async" onError={() => setBad(true)} /> : propio ? <img src={propio} alt="" /> : files && !capas && <CarDrawing colors={team.colors} livery={livery} />}</div>;
}
/** render por capas teñido con tres colores; null mientras no está */
function useTenido(base: string | null, capa: string, c: [string, string, string], ancho: number): string | null {
  const [u, set] = useState<string | null>(null), k = `${base}|${capa}|${c.join()}`;
  useEffect(() => { if (!base) { set(null); return; } let on = true; void tenir(base, capa, c, ancho).then((x) => on && set(x)).catch(() => undefined); return () => { on = false; }; }, [k, ancho]);
  return u;
}

// ───────────── Posición ─────────────
/** Puesto. Podio sin metales: el peso lo da el relleno. `mine` usa el color del equipo. */
export function PosBadge({ pos, mine, size = 'm', dnf }: { pos: number | null; mine?: boolean; size?: 's' | 'm' | 'l'; dnf?: boolean }) {
  return <span className={cx('puesto', `puesto-${size}`, mine && 'es-mio', !dnf && pos !== null && pos <= 3 && 'es-podio')}>{dnf ? 'AB' : (pos ?? '–')}</span>;
}
export function TeamDot({ colors }: { colors: TeamColors }) { return <i className="equipo-raya" style={{ background: ensureContrast(colors.primary, '#17191b', 1.8) }} aria-hidden />; }

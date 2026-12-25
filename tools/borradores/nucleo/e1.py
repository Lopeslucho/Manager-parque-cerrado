import re
P='/home/user/manager-parque-cerrado/src/core/mgmt/'
def sub(f,a,b,n=1):
    s=open(P+f).read(); assert s.count(a)>=1,(f,a[:60]); s=s.replace(a,b) if n==0 else s.replace(a,b,n); open(P+f,'w').write(s)
sub('weekend.ts',"""  const racing = new Set(s.teamOrder.flatMap(x => s.teams[x]!.cars.map(c => c.driverId))); return cand.find(x => !racing.has(x) && !s.drivers[x]!.injury && rookieEligible(s, x).ok) ?? null;
}""","""  // ni los que corren, ni los que ya eligió otro equipo esta fecha, ni los juveniles de otra academia
  const busy = new Set<unknown>([...s.teamOrder.flatMap(x => s.teams[x]!.cars.map(c => c.driverId)), ...Object.keys(s.flags).filter(k => k.startsWith('core:fp1:')).map(k => s.flags[k])]);
  return cand.find(x => { const d = s.drivers[x]; return !!d && !busy.has(x) && !d.injury && (!d.academy || d.academy === t.id || !s.teams[d.academy]) && rookieEligible(s, x).ok; }) ?? null;
}
/** Chance de que un equipo use esta fecha: ninguna en las dos primeras ni en pistas urbanas, casi todos en México y en la última (2025 y 2026, The Race y RacingNews365). */
const rookieRound = (s: GameState, r: RoundState): boolean => !r.sprint && !CIRCUIT_BY_ID[r.circuit]?.street && s.season.rounds.indexOf(r) > 1;
const rookieChance = (s: GameState, r: RoundState): number => (!rookieRound(s, r) ? 0 : r.circuit === 'mexico' || r === s.season.rounds[s.season.rounds.length - 1] ? 85 : 24);""")
sub('weekend.ts',"""  for (const t of allTeams(s)) for (const c of [0, 1] as const) {
    const p = rookiePending(s, t.id, c); if (!p || (r.sprint && left > p + 1)) continue; const human = t.isPlayer && !s.manager.unemployed; if (human && left > tot) continue;
    // la IA las reparte y no las deja para el final
    const want = left <= p + 1 || human || hashSeed(s.seed, s.year, t.id, c, r.round) % 100 < 14 + (s.season.current / s.season.rounds.length) * 16, d = want ? rookieFor(s, t) : null;
    if (d && ![0, 1].some(o => s.flags[`core:fp1:${t.id}:${o}`] !== undefined)) flag(s, `core:fp1:${t.id}:${c}`, d);
  }""","""  const ahead = s.season.rounds.filter(x => x.status !== 'done' && x.status !== 'cancelled'), good = ahead.filter(x => rookieRound(s, x)).length, odds = rookieChance(s, r);
  for (const t of allTeams(s)) {
    if ([0, 1].some(o => s.flags[`core:fp1:${t.id}:${o}`] !== undefined)) continue; const p = [rookiePending(s, t.id, 0), rookiePending(s, t.id, 1)] as const, owed = p[0] + p[1]; if (!owed) continue;
    // la IA las reparte en pistas permanentes sin sprint y no se queda corta; al jugador se le elige sólo cuando ya no hay margen
    const want = t.isPlayer && !s.manager.unemployed ? left <= owed : odds ? good <= owed || (hashSeed(s.seed, s.year, t.id, r.round) >>> 0) % 100 < odds : ahead.length <= owed || good === 0;
    const d = want ? rookieFor(s, t) : null; if (d) flag(s, `core:fp1:${t.id}:${p[0] >= p[1] ? 0 : 1}`, d);
  }""")
sub('weekend.ts',"""flag(s, rookieKey(t.id, k), numFlag(s, rookieKey(t.id, k)) + 1); unflag(s, `core:fp1:${t.id}:${k}`); }""","""flag(s, rookieKey(t.id, k), numFlag(s, rookieKey(t.id, k)) + 1); unflag(s, `core:fp1:${t.id}:${k}`); }
    else { const d = s.drivers[t.cars[k].driverId ?? '']; if (d && d.career.starts <= 2) flag(s, rookieKey(t.id, k), numFlag(s, rookieKey(t.id, k)) + 1); } // un titular novato cumple con la regla""")
# politica
s=open(P+'world/politics.ts').read()
s=s.replace("p.title.toLowerCase()","lower(p.title)").replace("p.title.charAt(0).toLowerCase() + p.title.slice(1)","lower(p.title)")
s=s.replace("const OPEN_DAYS = 24, MAIL_DAYS = 4;","const OPEN_DAYS = 24, MAIL_DAYS = 4;\n/** Título en medio de una frase: baja sólo la primera letra («US$ 10 M» queda igual). */\nconst lower = (x: string): string => (/^[A-ZÁÉÍÓÚÑ]{2}/.test(x) ? x : x.charAt(0).toLowerCase() + x.slice(1));")
s=s.replace("expires: p.votesOn, defaultChoice: 'abstain',","expires: addDays(p.votesOn, -1), defaultChoice: 'abstain',")
s=s.replace("""function resolveVote(s: GameState, p: RuleProposal): void {
""","""function resolveVote(s: GameState, p: RuleProposal): void {
  // la carta que nadie contestó queda como abstención: si siguiera abierta, trabaría el calendario
  for (const m of s.inbox) if (!m.chosen && m.choices?.some(c => c.action?.startsWith(`w:vote:${p.id}:`))) { m.chosen = p.playerVote ?? m.defaultChoice ?? 'abstain'; m.read = true; m.vars = { ...(m.vars ?? {}), _auto: 1 }; }
""")
open(P+'world/politics.ts','w').write(s)

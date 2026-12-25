P='/home/user/manager-parque-cerrado/src/core/mgmt/'
def sub(f,a,b):
    s=open(P+f).read(); assert s.count(a)>=1,(f,a[:60]); open(P+f,'w').write(s.replace(a,b))
sub('world/agenda.ts',"y te ${free === 1 ? 'queda uno' : `quedan ${free}`}.`","y ${free > 1 ? `te quedan ${free}` : free ? 'te queda uno' : 'no te queda ninguno'}.`")
sub('whatif.ts',"  return { ...cfg, laps: DRILL_LAPS,","  // los dos primeros, en seco: hay que aprender el muro antes que la lluvia\n  const circuit = n < 2 ? { ...cfg.circuit, climate: cfg.circuit.climate.map(m => ({ ...m, rainProb: 0 })) } : cfg.circuit;\n  return { ...cfg, circuit, laps: DRILL_LAPS,")

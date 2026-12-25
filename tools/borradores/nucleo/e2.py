P='/home/user/manager-parque-cerrado/src/core/mgmt/'
def sub(f,a,b):
    s=open(P+f).read(); assert s.count(a)>=1,(f,a[:60]); open(P+f,'w').write(s.replace(a,b))
sub('weekend.ts',"(!d.academy || d.academy === t.id || !s.teams[d.academy]) &&","(!d.academy || d.academy === t.id || !s.teams[d.academy]) && (!d.contract || d.contract.team === t.id || !s.teams[d.contract.team]) &&")
sub('world/agenda.ts',"pocas ranuras por semana","pocos huecos por semana")
sub('world/agenda.ts',"Dos ranuras de reuniones y aviones.","Dos huecos de reuniones y aviones.")
sub('world/agenda.ts',"perdés una ranura y","perdés un hueco y")
sub('world/agenda.ts',"y abre ranuras","y abre huecos")
sub('world/agenda.ts',"tenés una ranura menos, porque te la saqué yo","tenés un hueco menos, porque te lo saqué yo")
sub('world/agenda.ts',"`Necesita ${d.cost} ranuras y te quedan ${free}.`","`Necesita ${d.cost} ${d.cost === 1 ? 'hueco' : 'huecos'} y te ${free === 1 ? 'queda uno' : `quedan ${free}`}.`")
sub('world/agenda.ts',"Te quedan ${freeSlots(s)} ranuras esta semana","Te quedan ${freeSlots(s)} huecos esta semana")
sub('world/hooks.ts',"n === 1 ? 'una ranura' : `${n} ranuras`","n === 1 ? 'un hueco' : `${n} huecos`")
sub('world/manager.ts',"Tenés una ranura más","Tenés un hueco más")
sub('world/voices.ts',"Te consume una ranura.","Te consume un hueco de agenda.")
# simulacro
sub('whatif.ts',"""    const on: TyreSetState = { id: 'EN1', kind, compound: cfg.compounds[kind === 'H' ? 0 : 1], ageLaps: age, wear, used: true }; e.tyreSets.push(on); e.startSet = on.id;
""","""    const on: TyreSetState = { id: 'EN1', kind, compound: cfg.compounds[kind === 'H' ? 0 : 1], ageLaps: age, wear, used: true }; e.tyreSets.push(on); e.startSet = on.id;
    // tus autos van hasta el final salvo que decidas otra cosa: sin plan, el motor arma uno de carrera entera y para en la primera vuelta
    if (e.isPlayer) e.plan = { id: 'simulacro', label: 'Hasta el final', stints: [{ set: on.id, kind, endLap: full, pace: 3 }] };
""")

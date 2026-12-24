import { CIRCUITS, CALENDAR } from '/home/user/manager-parque-cerrado/src/core/data';
const c = CIRCUITS.find((x: any) => x.id === 'bahrain') ?? CIRCUITS[0]; console.log(JSON.stringify(c).slice(0, 2600));
console.log(JSON.stringify((CALENDAR as any)?.[0] ?? (CALENDAR as any)).slice(0, 900));

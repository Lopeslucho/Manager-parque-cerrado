import '/home/user/manager-parque-cerrado/src/core/mgmt/subsystems';
import { game } from '/home/user/manager-parque-cerrado/tests/mgmt/world-fixture';
const s = game(3,'ferrari'); for (const t of s.teamOrder) console.log(t, s.teams[t]!.reserve, s.teams[t]!.academy.join(','));

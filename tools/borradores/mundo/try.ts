import { game, play, testContent, answerAll } from '/home/user/manager-parque-cerrado/tests/mgmt/world-fixture';
testContent(); const t0=Date.now(); const s=game(); console.log('newgame',Date.now()-t0,s.date,s.voices.length,s.inbox.length);
try{ play(s,330,x=>answerAll(x)); }catch(e){console.log(s.date,(e as Error).stack?.slice(0,900));}
console.log(Date.now()-t0,s.date,s.year,'inbox',s.inbox.length,'news',s.news.length,'stories',s.storylines.length,'mom',s.moments.length,'ach',s.achievements.map(a=>a.id).join(','));
console.log(s.politics.proposals.map(p=>[p.key,p.status,p.votesOn].join(' ')).join('\n'));
console.log(s.inbox.slice(0,40).map(m=>m.date+' '+m.from+' | '+m.subject+(m.choices?' ['+m.chosen+']':'')).join('\n'));

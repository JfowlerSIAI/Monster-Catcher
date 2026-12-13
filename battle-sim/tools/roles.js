const ctx = require('/mnt/project-files/monster-catcher/battle-sim/tools/ctx.js')();
console.log(ctx.run(`(() => {
 SIM_ITEMS=false; const L=50, out=[];
 const finals = DATA.species.filter(s=>!DATA.species.some(t=>t.evolvesFrom===s.id) && !(s.evolution));
 const sp = DATA.species.filter(s=>!s.evolve);
 const fin = sp.length? sp : DATA.species;
 const role = s => { const b=s.base, r=[];
   if (b.atk>=75 && b.spe>=70 && b.atk>=b.spa) r.push('PS'); if (b.spa>=75 && b.spe>=65 && b.spa>b.atk) r.push('SS');
   if (b.def>=85) r.push('PW'); if (b.spd>=80 && b.spa<100) r.push('SW'); return r; };
 const mk = id => { const s=randomSpec(L,true,id); return s; };
 const R = fin.map(s=>({s, r:role(s)})).filter(x=>x.r.length);
 for (const a of R) for (const d of R) { if (a.s.id===d.s.id) continue;
   for (const [ar,dr,cat] of [['PS','PW','physical'],['SS','SW','special']]) if (a.r.includes(ar)&&d.r.includes(dr)) {
     const A=makeMon(mk(a.s.id)), D=makeMon(mk(d.s.id)); 
     B={st:{me:{},foe:{}},field:{},sides:{me:{},foe:{}}}; for (const k of ['atk','def','spa','spd','spe','acc','eva']) { B.st.me[k]=0; B.st.foe[k]=0; }
     let best=null; for (const id of legalMoves(a.s.id,L)) { const mv=MOVES[id]; if (mv.category!==cat) continue; const dc=calcDamage(A,D,'me',id); if(!dc||dc.eff>1) continue; if(!best||dc.max>best.max) best={id,...dc}; }
     const hp=maxHp(D); const pct = best? Math.round(best.min/hp*100)+'-'+Math.round(best.max/hp*100):'none';
     let w=0; const N=300; for(let i=0;i<N;i++){ const st={me:[makeMon(mk(d.s.id))],foe:[makeMon(mk(a.s.id))],foeAI:'smart'}; const r=ODDS.sandbox(()=>ODDS.rollout(st,150,null,{log(){}})); w+=r.win; }
     out.push([a.s.name,ar,d.s.name,dr,best&&best.id,pct, best&&best.min>=hp?'OHKO':'', 'wall '+Math.round(w/N*100)+'%']);
   }}
 return JSON.stringify({roles:R.map(x=>[x.s.name,x.r.join('/'),Object.values(x.s.base).join(',')]),out});
})()`));

// Role-matrix balance pass (dev only). node matrix.js [N]
const ctx = require('/mnt/project-files/monster-catcher/battle-sim/tools/ctx.js')();
const N = +process.argv[2] || 200;
console.log(ctx.run(`(() => { SIM_ITEMS=false; const L=50, N=${N}, out={};
 const fin = DATA.species.filter(s=>!s.evolve);
 const freshB = () => { B={st:{me:{},foe:{}},field:{},sides:{me:{},foe:{}}}; for (const s of ['me','foe']) for (const k of ['atk','def','spa','spd','spe','acc','eva','crit']) B.st[s][k]=0; };
 const ef = id => MOVES[id].effect || {};
 const role = s => { const b=s.base, lm=legalMoves(s.id,L), r=[];
   const has = f => lm.some(id=>f(MOVES[id], ef(id)));
   if (b.atk>=75 && b.spe>=70 && b.atk>=b.spa) r.push('PS'); if (b.spa>=75 && b.spe>=65 && b.spa>b.atk) r.push('SS');
   if (b.def>=85) r.push('PW'); if (b.spd>=80 && b.spa<100) r.push('SW');
   if (Math.max(b.atk,b.spa)>=90 && b.spe<70) r.push('WB');
   if (has((M,e)=>e.kind==='raise_self' && ['atk','spa','spe'].includes(e.stat) && M.category==='status')) r.push('SETUP');
   if (has((M,e)=>e.kind==='heal') || abilsOf({id:s.id}).some(a=>ABIL[a].hook==='regen')) r.push('HEAL');
   if (has((M,e)=>e.kind==='priority')) r.push('PRIO');
   if (has((M,e)=>e.kind==='poison' && M.category==='status') || has((M,e)=>e.kind==='frostbite')) r.push('STATUS');
   if (has((M,e)=>e.kind==='pivot')) r.push('PIVOT');
   if (has((M,e)=>e.kind==='baton')) r.push('BATON');
   return r; };
 const R = fin.map(s=>({s, r:role(s)}));
 out.roles = R.map(x=>x.s.name+' '+x.r.join('/'));
 const spec = id => randomSpec(L,true,id);
 const duel = (a,b,ma,mb) => { let w=0; for (let i=0;i<N;i++){ const A=spec(a), Bs=spec(b); if(ma) A.moves=ma; if(mb) Bs.moves=mb; const st={me:[makeMon(A)],foe:[makeMon(Bs)],foeAI:'smart'}; w+=ODDS.sandbox(()=>ODDS.rollout(st,150,null,{log(){}})).win; } return Math.round(w/N*100); };
 const bestHit = (a,d,cat,nonSE) => { freshB(); const A=makeMon(spec(a.id)), D=makeMon(spec(d.id)); let best=null;
   for (const id of legalMoves(a.id,L)) { const M=MOVES[id]; if (M.category==='status' || (cat && M.category!==cat)) continue; const dc=calcDamage(A,D,'me',id); if(!dc||(nonSE&&dc.eff>1)) continue; if(!best||dc.max>best.max) best={id,min:dc.min,max:dc.max,eff:dc.eff}; }
   return best ? {id:best.id, lo:Math.round(best.min/maxHp(D)*100), hi:Math.round(best.max/maxHp(D)*100), ohko: best.min>=maxHp(D)} : null; };
 const has = (x,t) => x.r.includes(t);
 // 1. weakness scan with abilities (combos that erase counters)
 out.weak = R.map(({s}) => { const m={id:s.id,lv:L}; const ws=[], imm=[];
   for (const t of Object.keys(TYPECOL)) { let e=effMult(t,m); const ra=abHook(m,'resist_type',q=>q.types.includes(t)); if(ra) e*=ra.mult; if(e>1){ const se=abHook(m,'se_reduce'); if(se) e*=se.mult; }
     if (e>1.01) ws.push(t+(e>=3.9?'x4':'')); if (e===0) imm.push(t); }
   return s.name+' ['+monTypes(m).join('/')+'] weak:'+ws.join(',')+' imm:'+imm.join(','); });
 // 2. sweepers vs matching walls: OHKO non-SE = bad; wall should win duel
 out.sweepWall=[]; for (const a of R) for (const d of R) if (a!==d) for (const [ar,dr,cat] of [['PS','PW','physical'],['SS','SW','special']]) if (has(a,ar)&&has(d,dr)) { const h=bestHit(a.s,d.s,cat,true); out.sweepWall.push([a.s.name,d.s.name,h&&h.id,h?h.lo+'-'+h.hi:'-',h&&h.ohko?'OHKO':'', 'wallWin '+duel(d.s.id,a.s.id)]); }
 // 3. breakers vs walls: breaker should usually win
 out.breakWall=[]; for (const a of R) if (has(a,'WB')) for (const d of R) if (a!==d && (has(d,'PW')||has(d,'SW')||has(d,'HEAL'))) { const h=bestHit(a.s,d.s,null,true); out.breakWall.push([a.s.name,d.s.name,h&&h.id,h?h.lo+'-'+h.hi:'-','breakerWin '+duel(a.s.id,d.s.id)]); }
 // 4. priority users vs frail fast sweepers: priority move dmg
 out.prio=[]; for (const a of R) if (has(a,'PRIO')) for (const d of R) if (a!==d && (has(d,'PS')||has(d,'SS')) && d.s.base.spe>=80) { freshB(); const A=makeMon(spec(a.s.id)), D=makeMon(spec(d.s.id));
   for (const id of legalMoves(a.s.id,L)) if (ef(id).kind==='priority') { const dc=calcDamage(A,D,'me',id); out.prio.push([a.s.name,d.s.name,id,dc?Math.round(dc.min/maxHp(D)*100)+'-'+Math.round(dc.max/maxHp(D)*100)+' x'+dc.eff:'-']); } }
 // 5. setup sweepers: win rate vs every wall of their category (no haze/phaze exists yet)
 out.setup=[]; for (const a of R) if (has(a,'SETUP') && (has(a,'PS')||has(a,'SS'))) { const ws=R.filter(d=>d!==a && (has(d,'PW')||has(d,'SW'))); out.setup.push([a.s.name, ws.map(d=>d.s.name+' '+duel(a.s.id,d.s.id)).join(', ')]); }
 // 6. status spreaders vs poison-immune
 out.status = R.filter(x=>has(x,'STATUS')).map(x=>x.s.name);
 out.psnImmune = R.filter(({s})=>statusImmune({id:s.id,lv:L},'psn')).map(x=>x.s.name);
 out.frbImmune = R.filter(({s})=>statusImmune({id:s.id,lv:L},'frb')).map(x=>x.s.name);
 return JSON.stringify(out,null,0); })()`));

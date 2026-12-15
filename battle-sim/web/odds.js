'use strict';
// ===== Win odds: Monte Carlo rollouts of the main game's own battle code (useMove, endOfTurn,
// calcDamage, crits, accuracy/evasion, abilities, poison) from a battle state, plus a quick estimate.
// You are played by the Smart AI; the foe by the Smart AI or random moves (Random AI rule). Runs in the browser, the APK and Node (tools/odds.js).
const ODDS = (() => {
  const fresh = () => freshStages();
  const clone = o => JSON.parse(JSON.stringify(o));
  const alive = l => l.filter(m => m.hp > 0);
  const sideOf = s => s === 'me' ? 'foe' : 'me';

  // Smart move choice for either side (B must be set; B.st holds both sides' stages).
  function aiPick(att, def, aSide, noise = 12) {
    const lk = typeof lockedMove === 'function' && lockedMove(att, aSide); if (lk) return att.moves.find(m => m.id === lk);
    const dSide = sideOf(aSide), ms = att.moves.some(m => m.pp > 0) ? att.moves.filter(m => m.pp > 0) : att.moves;
    const fast = effSpe(att, aSide) >= effSpe(def, dSide);
    let best = ms[0], bs = -1e9;
    for (const mv of ms) {
      const M = MOVES[mv.id], ef = M.effect; let s;
      if (M.category === 'status') {
        if (ef.kind === 'heal') s = att.hp < maxHp(att) * .45 ? 70 : att.hp < maxHp(att) * .7 ? 20 : -50;
        else if (ef.kind === 'raise_self') s = B.st[aSide][ef.stat] < 2 && att.hp > maxHp(att) * .6 ? 28 - B.st[aSide][ef.stat] * 10 : -20;
        else if (ef.kind === 'lower_foe') s = B.st[dSide][ef.stat] > -2 ? 16 + B.st[dSide][ef.stat] * 4 : -20;
        else s = typeof utilScore === 'function' ? utilScore(att, def, aSide, mv.id) : 5; // v0.43 weather, hazards, screens, status moves...
      } else {
        const dc = calcDamage(att, def, aSide, mv.id), avg = dc ? (dc.min + dc.max) / 2 * (typeof avgHits === 'function' ? avgHits(ef) : 1) : 0, acc = M.accuracy / 100 * (ef && ef.kind === 'recharge' ? .6 : ef && ef.kind === 'charge' ? .5 : 1);
        s = Math.min(100, avg / Math.max(1, def.hp) * 100) * acc;
        if (dc && dc.min >= def.hp) s += 60 * acc + (prioOf(mv.id) && !fast ? 40 : 0);
        else if (dc && dc.max >= def.hp) s += 30 * acc;
      }
      s += Math.random() * noise;
      if (s > bs) { bs = s; best = mv; }
    }
    return best;
  }
  // expected damage per turn as a fraction of the target's current HP (fresh stages)
  function hitFrac(a, d, aSide) {
    let best = 0;
    for (const mv of a.moves) { const dc = calcDamage(a, d, aSide, mv.id); if (dc) best = Math.max(best, (dc.min + dc.max) / 2 * MOVES[mv.id].accuracy / 100 / Math.max(1, d.hp)); }
    return best;
  }
  // best replacement from `list` against the opposing active monster
  function bestSwitch(list, opp, side) {
    const left = alive(list); if (left.length < 2) return left[0] || null;
    const keep = B.st; B.st = { me: fresh(), foe: fresh() };
    const r = left.map(m => [m, hitFrac(m, opp, side) - hitFrac(opp, m, sideOf(side)) * .8]).sort((a, b) => b[1] - a[1])[0][0];
    B.st = keep; return r;
  }

  // ---- engine sandbox: swap the live globals out, run synchronously, put them back ----
  function sandbox(fn) {
    const keep = { team, B, say, soundOn, wb: typeof waitBars === 'function' ? waitBars : null, ps: typeof pickSwitch === 'function' ? pickSwitch : null, dm: typeof discoverMove === 'function' ? discoverMove : null, fx: typeof playFx === 'function' ? playFx : null };
    say = (m, done) => { if (done) done(); }; soundOn = false;
    if (keep.wb) waitBars = next => next(); // v0.9+: HP-bar animation waits are skipped headless
    if (keep.ps) pickSwitch = (title, onPick) => { const n = bestSwitch(team.slice(1), B.foe, 'me'); onPick(team.indexOf(n)); }; // v0.13 pivots: Smart pick
    if (keep.dm) discoverMove = () => { };
    if (keep.fx) playFx = (p, next) => next(); // v0.39 move FX skipped headless
    try { return fn(); } finally { team = keep.team; B = keep.B; say = keep.say; soundOn = keep.soundOn; if (keep.wb) waitBars = keep.wb; if (keep.ps) pickSwitch = keep.ps; if (keep.dm) discoverMove = keep.dm; if (keep.fx) playFx = keep.fx; }
  }
  // state: {me:[mons], foe:[mons], meLead, foeLead, st:{me,foe}} — monsters are engine instances
  // One battle from st0. first = {side, type:'move'|'switch', i} forces that side's turn-1 action
  // (move slot of its active monster, or index of the monster to switch in, in st0's list).
  // decide = {me?, foe?}: optional deciders (state => option) used every turn instead of the Smart AI.
  function rollout(st0, maxTurns = 150, first = null, decide = null) {
    const me = clone(st0.me), foe = clone(st0.foe), v13 = typeof switchFoe === 'function';
    team = me.slice(); const l = team.splice(st0.meLead || 0, 1)[0]; team.unshift(l);
    B = { foe: foe[st0.foeLead || 0], st: clone(st0.st || { me: fresh(), foe: fresh() }), wx: st0.wx ? clone(st0.wx) : null, sc: clone(st0.sc || { me: {}, foe: {} }), field: [], sides: { me: [], foe: [] }, part: new Set([team[0]]), evo: [], over: false, t: 0, turn: 0,
      bar: { me: {}, foe: {} }, gone: { me: false, foe: false }, practice: true, trainer: { id: null, def: { class: '', name: 'FOE' }, team: foe, i: st0.foeLead || 0 } };
    const noop = () => { }, log = decide && decide.log;
    const inMe = m => { const i = team.indexOf(m); if (v13) switchMe(i, noop); else { team.splice(i, 1); team.unshift(m); B.st.me = fresh(); } };
    const inFoe = m => { const i = foe.indexOf(m); if (v13) switchFoe(i, noop); else { B.foe = m; B.trainer.i = i; B.st.foe = fresh(); } };
    const snap = () => ({ me, foe, meLead: me.indexOf(team[0]), foeLead: foe.indexOf(B.foe), st: B.st, wx: B.wx, sc: B.sc, foeAI: st0.foeAI });
    for (let t = 1; t <= maxTurns; t++) {
      B.turn = t;
      let oa = t === 1 && first && first.side === 'me' ? first : null, of = t === 1 && first && first.side === 'foe' ? first : null;
      if (!oa && decide && decide.me) oa = decide.me(snap());
      if (!of && decide && decide.foe) of = decide.foe(snap());
      // switches go first (v0.13 order); the other side's attack hits whoever is in
      if (oa && oa.type === 'switch') inMe(me[oa.i]);
      if (of && of.type === 'switch') inFoe(foe[of.i]);
      const a = team[0], f = B.foe;
      const ma = oa ? (oa.type === 'move' ? a.moves[oa.i] : null) : aiPick(a, f, 'me');
      const mf = of ? (of.type === 'move' ? f.moves[of.i] : null) : st0.foeAI === 'random' ? (lk => lk ? f.moves.find(m => m.id === lk) : f.moves[Math.floor(Math.random() * f.moves.length)])(typeof lockedMove === 'function' && lockedMove(f, 'foe')) : aiPick(f, a, 'foe');
      if (log) { if (ma) log(a, ma.id, 'me'); if (mf) log(f, mf.id, 'foe'); }
      const A = ma && useMove(a, f, 'me', ma.id), F = mf && useMove(f, a, 'foe', mf.id);
      if (ma) ma.pp--; if (mf) mf.pp--;
      if (A && F) {
        const ps = prioOf(ma.id, a, 'me') - prioOf(mf.id, f, 'foe'), sa = effSpe(a, 'me'), sb = effSpe(f, 'foe');
        const meFirst = ps ? ps > 0 : sa !== sb ? sa > sb : Math.random() < .5;
        if (meFirst) { A(noop); F(noop); } else { F(noop); A(noop); }
      } else if (A) A(noop); else if (F) F(noop);
      endOfTurn(noop);
      if (B.foe.hp <= 0) { const n = bestSwitch(foe, team[0], 'foe'); if (!n) return { win: 1, turns: t, left: alive(me).length, me, foe }; inFoe(n); }
      if (team[0].hp <= 0) { const n = bestSwitch(team, B.foe, 'me'); if (!n) return { win: 0, turns: t, left: -alive(foe).length, me, foe }; inMe(n); }
    }
    return { win: .5, turns: maxTurns, draw: true, left: 0, me, foe };
  }

  // ---- option search: every legal action for `side`, rollouts for each, keep the best ----
  function options(st0, side) {
    const list = side === 'me' ? st0.me : st0.foe, ai = side === 'me' ? (st0.meLead || 0) : (st0.foeLead || 0), act = list[ai], out = [];
    const lk = typeof lockedMove === 'function' && st0.st ? (() => { const keep = B; B = { st: st0.st }; try { return lockedMove(act, side); } finally { B = keep; } })() : null;
    act.moves.forEach((mv, i) => { if (mv.pp > 0 && (!lk || mv.id === lk)) out.push({ side, type: 'move', i, label: MOVES[mv.id].name }); });
    if (!out.length) act.moves.forEach((mv, i) => out.push({ side, type: 'move', i, label: MOVES[mv.id].name }));
    const tr = st0.st && st0.st[side] && (st0.st[side].trapped || st0.st[side].bind) && !monTypes(act).includes('Ghost');
    if (act.hp > 0 && !tr) list.forEach((m, i) => { if (i !== ai && m.hp > 0) out.push({ side, type: 'switch', i, label: 'SWITCH ' + nameOf(m) }); });
    return out;
  }
  // Successive elimination: sample every option round-robin, drop options whose upper 95% bound
  // falls below the leader's lower bound, stop at the time budget / rollout cap / one survivor.
  function think(st0, side, { budgetMs = 1000, maxRuns = 4000, minEach = 16, chunk = 4, slice = 25, sync = false, onUpdate } = {}) {
    const opts = options(st0, side).map(o => Object.assign(o, { w: 0, n: 0, on: true }));
    const job = { side, opts, runs: 0, done: false, cancelled: false, best: opts[0] || null, ms: 0 };
    const t0 = Date.now(), now = () => Date.now();
    const stat = o => { const p = o.n ? o.w / o.n : 0, ci = o.n ? 1.96 * Math.sqrt(Math.max(p * (1 - p), .01) / o.n) : 1; o.p = p; o.ci = ci; return o; };
    const finish = () => { opts.forEach(stat); const pool = opts.filter(o => o.on && o.n); job.best = (pool.length ? pool : opts).slice().sort((a, b) => b.p - a.p)[0] || null; job.ms = now() - t0; };
    if (opts.length <= 1) { job.done = true; finish(); onUpdate && onUpdate(job); return job; }
    const step = () => {
      if (job.cancelled) return;
      const s0 = now();
      sandbox(() => {
        while (now() - s0 < slice && !job.done) {
          for (const o of opts) if (o.on) for (let k = 0; k < chunk; k++) { const r = rollout(st0, 150, o); o.w += side === 'me' ? r.win : 1 - r.win; o.n++; job.runs++; }
          const live = opts.filter(o => o.on).map(stat);
          if (live.every(o => o.n >= minEach)) { const lead = live.reduce((a, b) => b.p - b.ci > a.p - a.ci ? b : a); for (const o of live) if (o !== lead && o.p + o.ci < lead.p - lead.ci) o.on = false; }
          const decided = live.every(o => o.n >= minEach * 2) && (live.every(o => o.p === 1) || live.every(o => o.p === 0)); // nothing to choose between
          if (decided || opts.filter(o => o.on).length <= 1 || job.runs >= maxRuns || now() - t0 >= budgetMs) job.done = true;
        }
      });
      finish(); onUpdate && onUpdate(job);
      if (!job.done && !sync) setTimeout(step, 0);
    };
    if (sync) { while (!job.done) step(); } else setTimeout(step, 0);
    return job;
  }

  // ---- breakdown + quick estimate (no randomness) ----
  function breakdown(st0) {
    return sandbox(() => {
      const me = st0.me, foe = st0.foe, am = alive(me), af = alive(foe);
      B = { foe: foe[st0.foeLead || 0], st: clone(st0.st || { me: fresh(), foe: fresh() }), field: [], sides: { me: [], foe: [] } };
      team = [me[st0.meLead || 0]];
      const hpPct = l => { const mx = l.reduce((s, m) => s + maxHp(m), 0); return mx ? l.reduce((s, m) => s + Math.max(0, m.hp), 0) / mx : 0; };
      const sMe = Math.floor(effSpe(team[0], 'me')), sFoe = Math.floor(effSpe(B.foe, 'foe'));
      // matchup: every live pairing, who KOs first (turns to KO, speed breaks ties)
      B.st = { me: fresh(), foe: fresh() };
      let won = 0, n = 0;
      for (const m of am) for (const f of af) {
        const tm = 1 / Math.max(1e-3, hitFrac(m, f, 'me')), tf = 1 / Math.max(1e-3, hitFrac(f, m, 'foe'));
        const cm = Math.ceil(tm), cf = Math.ceil(tf);
        won += cm < cf ? 1 : cm > cf ? 0 : statOf(m, 'spe') > statOf(f, 'spe') ? 1 : statOf(m, 'spe') < statOf(f, 'spe') ? 0 : .5; n++;
      }
      const outspeed = am.filter(m => statOf(m, 'spe') > statOf(B.foe, 'spe')).length;
      const r = { mons: [am.length, af.length], size: [me.length, foe.length], hp: [hpPct(me), hpPct(foe)], speed: [sMe, sFoe], outspeed, matchup: n ? won / n : .5 };
      // quick estimate (no dice): time for each side to grind down the other's remaining HP
      // with average damage, T = sum over targets of HP / mean best hit; p = logistic(3.2 ln(Tfoe/Tme)) + speed nudge
      if (!am.length || !af.length) r.quick = am.length ? 1 : 0;
      else {
        const abs = (a, d, side) => hitFrac(a, d, side) * Math.max(1, d.hp);
        const T = (atk, def, side) => def.reduce((s, d) => s + d.hp / Math.max(.5, atk.reduce((x, a) => x + abs(a, d, side), 0) / atk.length + (d.status === 'psn' ? maxHp(d) / 8 : 0)), 0);
        const tMe = T(am, af, 'me'), tFoe = T(af, am, 'foe');
        const z = 3.2 * Math.log(tFoe / tMe) + .25 * Math.sign(sMe - sFoe);
        r.quick = 1 / (1 + Math.exp(-z)); r.race = [tMe, tFoe];
      }
      return r;
    });
  }

  // ---- runner: chunks so the page stays responsive; onUpdate(result) after each chunk ----
  function run(st0, { runs = 1000, chunk = 40, onUpdate, sync = false } = {}) {
    const res = { runs: 0, wins: 0, draws: 0, turns: 0, left: 0, done: false, cancelled: false, ms: 0, breakdown: breakdown(st0) };
    const t0 = Date.now();
    const finish = () => { res.p = res.runs ? res.wins / res.runs : res.breakdown.quick; res.ci = res.runs ? 1.96 * Math.sqrt(Math.max(res.p * (1 - res.p), .0025) / res.runs) : 1; res.avgTurns = res.runs ? res.turns / res.runs : 0; res.ms = Date.now() - t0; };
    const step = () => {
      if (res.cancelled) return;
      sandbox(() => { for (let i = 0; i < chunk && res.runs < runs; i++) { const o = rollout(st0); res.runs++; res.wins += o.win; res.turns += o.turns; res.left += o.left; if (o.draw) res.draws++; } });
      finish();
      // stop early once the 95% interval is within ±1.5%
      if (res.runs >= runs || (res.runs >= 300 && res.ci < .015)) res.done = true;
      onUpdate && onUpdate(res);
      if (!res.done && !sync) setTimeout(step, 0);
    };
    if (sync) { while (!res.done) step(); } else setTimeout(step, 0);
    return res;
  }
  // state from the live battle (sim.js globals: team, B, SIM_FOES)
  function liveState(foeAI) { return { me: team, foe: SIM_FOES, meLead: 0, foeLead: SIM_FOES.indexOf(B.foe), st: B.st, wx: B.wx, sc: B.sc, foeAI }; }
  return { aiPick, rollout, breakdown, run, liveState, sandbox, options, think };
})();
if (typeof module !== 'undefined') module.exports = ODDS;

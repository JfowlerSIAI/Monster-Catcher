#!/usr/bin/env node
// v0.43 battle-mechanics QA. Loads the real game headless and plays scripted battles through the real engine
// (useMove, battleTurn, endOfTurn, switching) to check every new mechanic: burn, paralysis, sleep, confusion,
// multi-hit, protect, screens, mist, hazards, hazard removal, stat reset, forced switch, trapping, binding,
// two-turn, recharge, weather. Then runs sim-style rollouts (odds.js if present) with the new moves for crashes/stalls.
// Usage: node tools/mechtest.js [webDir] [oddsJs]   -> exit 1 on any failure.
'use strict';
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }
const webDir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'web'));
const oddsJs = process.argv[3] ? path.resolve(process.argv[3]) : null;
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('file://' + path.join(webDir, 'index.html'));
  await page.waitForFunction(() => typeof startBattle === 'function' && typeof DATA !== 'undefined', null, { timeout: 15000 });
  if (oddsJs) await page.addScriptTag({ path: oddsJs });
  const out = await page.evaluate(() => {
    const res = [], log = [];
    const ok = (name, cond, info) => res.push({ name, pass: !!cond, info: cond ? '' : String(info || '') + ' | log: ' + log.slice(-8).join(' / ') });
    say = (m, d) => { log.push(...m); if (d) d(); }; waitBars = n => n(); playFx = (p, n) => n(); soundOn = false;
    const sp = (pred) => DATA.species.find(pred).id;
    const NORMAL = sp(s => s.types.length === 1 && s.types[0] === 'Normal' && !s.evolve) || sp(s => s.types.includes('Normal'));
    const WATER = sp(s => s.types.length === 1 && s.types[0] === 'Water'), ROCK = sp(s => s.types.includes('Rock') && !s.types.includes('Flying'));
    const mk = (id, lv, moves) => { const m = newMon(id, lv); m.moves = moves.map(x => ({ id: x, pp: MOVES[x].pp })); m.item = null; m.abils = [NOAB]; m.hp = maxHp(m); m.status = null; return m; };
    const DUMMY = 'harden', NOAB = Object.keys(ABIL).find(k => ABIL[k].hook === 'escape');
    function fight(meMoves, foeMoves, opt = {}) {
      log.length = 0; B = null;
      team = [mk(opt.meId || NORMAL, opt.meLv || 60, meMoves)].concat((opt.meBench || []).map(x => mk(NORMAL, 60, [DUMMY])));
      const foes = [mk(opt.foeId || NORMAL, opt.foeLv || 60, foeMoves)].concat((opt.foeBench || []).map(id => mk(id, 60, [DUMMY])));
      if (opt.wild) startBattle(foes[0]); else startBattle(foes[0], null, { def: { class: 'TEST', name: 'BOT' }, foes, saved: team.slice() });
      B.st.me.acc = 6; B.st.foe.spe = -6; // sure hits, no speed-evasion: the mechanics are what's under test
      return { me: team[0], foe: B.foe, foes };
    }
    const turn = i => battleTurn({ move: i + 1 });
    const has = s => log.some(l => l.includes(s));
    const T = (name, fn) => { try { fn(); } catch (e) { ok(name, false, 'threw ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
    T('burn', () => { const { foe } = fight(['sear_mark'], [DUMMY]); turn(0); ok('burn applied', foe.status === 'brn', foe.status); ok('burn chip', foe.hp < maxHp(foe) && has('hurt by its burn'), foe.hp);
      ok('burn halves physical', powerMods(foe, team[0], 'bump').list.includes('BURN')); });
    T('fire immune burn', () => { const F = DATA.species.find(s => s.types.includes('Fire')); if (!F) return; const { foe } = fight(['sear_mark'], [DUMMY], { foeId: F.id }); turn(0); ok('fire immune to burn', foe.status !== 'brn', foe.status); });
    T('paralysis', () => { const { foe } = fight(['jolt_wave'], [DUMMY]); const s0 = effSpe(foe, 'foe'); turn(0); ok('para applied', foe.status === 'par', foe.status); ok('para halves speed', Math.abs(effSpe(foe, 'foe') - s0 / 2) < 1e-6, [s0, effSpe(foe, 'foe')]); });
    T('sleep', () => { const { foe } = fight(['spore_drift', 'bump'], [DUMMY]); turn(0); ok('sleep applied', foe.status === 'slp' && foe.slp >= 0 && foe.slp <= 2, [foe.status, foe.slp]);
      let k = 0; while (foe.status === 'slp' && k < 6) { turn(1); k++; } ok('sleep wears off in 1-3 turns + wake', foe.status === null && k >= 1 && k <= 4 && has('fast asleep') && has('woke up'), k); });
    T('confusion', () => { const { foe } = fight(['muddle_eye'], [DUMMY]); turn(0); ok('confused', B.st.foe.conf >= 1, B.st.foe.conf); let k = 0; while (B.st.foe.conf && k < 8) { turn(0); k++; } ok('confusion ends', !B.st.foe.conf && has('snapped out'), k); });
    T('multi-hit', () => { fight(['pelt_barrage'], [DUMMY]); const ns = []; for (let i = 0; i < 12; i++) { turn(0); const l = log.filter(x => /^Hit \d times?!$/.test(x)).pop(); ns.push(l && +l.match(/\d/)[0]); team[0].moves[0].pp = 20; B.foe.hp = maxHp(B.foe); }
      ok('multi-hit 2-5', ns.every(n => n >= 2 && n <= 5), ns.join(',')); });
    T('double hit fixed', () => { fight(['double_step'], [DUMMY]); turn(0); ok('double step = 2', has('Hit 2 times!')); });
    T('protect', () => { const { foe } = fight(['bump'], ['ward_off']); const h = foe.hp; turn(0); ok('protect blocks', foe.hp === h && has('protected itself'), foe.hp); ok('protect prio 4', prioOf('ward_off') === 4); });
    T('screens', () => { const { me, foe } = fight(['guard_wall', 'mirror_wall'], ['bump']); const d0 = calcDamage(foe, me, 'foe', 'bump').max; foe.moves = [{ id: DUMMY, pp: 30 }]; turn(0); const d1 = calcDamage(foe, me, 'foe', 'bump').max;
      ok('guard wall halves physical', d1 <= Math.ceil(d0 / 2) + 1 && d1 < d0, [d0, d1]); for (let i = 0; i < 5; i++) turn(1); ok('walls expire', !scOf('me').phys && has('GUARD WALL wore off'), JSON.stringify(scOf('me'))); });
    T('mist', () => { fight(['mist_veil'], ['stare_down']); turn(0); turn(0); ok('mist blocks drops', B.st.me.def === 0 && has('protected by the MIST'), B.st.me.def); });
    T('hazards + phaze', () => { const { foes } = fight(['shard_field', 'tack_strip', 'bellow'], [DUMMY], { foeBench: [ROCK] }); turn(0); turn(1); ok('hazards set', scOf('foe').rocks === 1 && scOf('foe').spikes === 1, JSON.stringify(scOf('foe')));
      const f0 = B.foe; turn(2); ok('phaze swaps foe', B.foe !== f0 && has('was blown away'), log.slice(-3)); ok('hazards hit on entry', B.foe.hp < maxHp(B.foe) && has('Sharp rocks dug into'), B.foe.hp); });
    T('toxic barbs + web', () => { const { foes } = fight(['toxic_barbs', 'snare_web', 'bellow'], [DUMMY], { foeBench: [NORMAL] }); turn(0); turn(1); turn(2); ok('toxic barbs poison on entry', B.foe.status === 'psn', B.foe.status); ok('web lowers speed', B.st.foe.spe === -1, B.st.foe.spe); });
    T('defog + spin', () => { fight(['shard_field', 'clear_wind'], ['tack_strip']); turn(0); B.foe.moves = [{ id: DUMMY, pp: 30 }]; turn(1); ok('defog clears both sides', !scOf('foe').rocks && !scOf('me').spikes, JSON.stringify(B.sc));
      fight(['spin_out'], ['tack_strip']); turn(0); B.foe.moves = [{ id: DUMMY, pp: 30 }]; turn(0); ok('spin clears own side', !scOf('me').spikes, JSON.stringify(B.sc)); });
    T('haze', () => { fight(['war_cry', 'clear_slate'], ['harden']); turn(0); turn(0); ok('stages up', B.st.me.atk === 2 && B.st.foe.def >= 2); turn(1); ok('haze resets', B.st.me.atk === 0 && B.st.foe.def <= 1, [B.st.me.atk, B.st.foe.def]); });
    T('trap', () => { fight(['pin_down'], [DUMMY], { foeBench: [NORMAL] }); turn(0); ok('foe trapped', isTrapped('foe')); ok('trapped foe will not switch', [...Array(30)].every(() => foeSwitchChoice() < 0)); });
    T('bind', () => { const { foe } = fight(['wrap_up'], [DUMMY]); turn(0); ok('bound', !!B.st.foe.bind && isTrapped('foe') && has('caught in a bind'), JSON.stringify(B.st.foe)); const h = foe.hp; turn(0); ok('bind chip', foe.hp < h && has('hurt by the bind')); });
    T('player trapped cannot run (wild)', () => { fight(['bump'], ['pin_down'], { wild: true }); team[0].abils = [Object.keys(ABIL).find(k => ABIL[k].hook === 'no_stat_drop')]; B.st.foe.acc = 6; B.st.me.spe = -6; /* v0.43: NOAB is the escape ability; the foe's trap move could be dodged */ turn(0); ok('player trapped', isTrapped('me')); const n = log.length; battleRun(); ok('run blocked', has("can't escape"), log.slice(n)); });
    T('charge', () => { const { foe } = fight(['deep_dig'], [DUMMY]); const h = foe.hp; turn(0); ok('charging turn', B.st.me.charge === 'deep_dig' && foe.hp === h && has('gathering power'), B.st.me.charge); B.mode = 'menu'; updateBattle(0.016); ok('auto second turn hits', foe.hp < h && !B.st.me.charge, foe.hp); });
    T('sun lance skips charge in sun', () => { const { foe } = fight(['call_sun', 'sun_lance'], [DUMMY]); turn(0); const h = foe.hp; turn(1); ok('no charge in sun', foe.hp < h && !B.st.me.charge, B.st.me.charge); });
    T('recharge', () => { const { foe } = fight(['overdrive'], [DUMMY], { foeLv: 100 }); turn(0); ok('recharge flag', B.st.me.recharge === true); B.mode = 'menu'; updateBattle(0.016); ok('recharge turn', has('must recharge') && !B.st.me.recharge); });
    T('weather', () => { const { me, foe } = fight(['call_rain', 'call_sand'], [DUMMY], { meId: WATER }); turn(0); ok('rain up', B.wx && B.wx.kind === 'rain' && B.wx.turns === 4, JSON.stringify(B.wx));
      const wmv = Object.keys(MOVES).find(k => MOVES[k].type === 'Water' && MOVES[k].power > 0); ok('rain boosts water', powerMods(me, foe, wmv).list.includes('RAIN'));
      for (let i = 0; i < 5; i++) { me.moves[0].pp = 5; turn(0); } turn(1); const h = foe.hp; turn(1); ok('sand chips non-rock', B.wx.kind === 'sand' && foe.hp < h, [B.wx && B.wx.kind, h, foe.hp]);
      for (let i = 0; i < 6; i++) { me.moves[0].pp = 5; foe.hp = maxHp(foe); team[0].hp = maxHp(team[0]); turn(0); B.wx = B.wx && B.wx.kind === 'rain' ? B.wx : B.wx; } ok('weather expires', has('The rain stopped.') || has('The sandstorm subsided.')); });
    T('outdoor weather carries into battle', () => { window.MC_WEATHER = 'rain'; setArea('trail'); const foe = mk(NORMAL, 10, [DUMMY]); team = [mk(NORMAL, 60, ['bump'])]; B = null; log.length = 0; startBattle(foe);
      ok('battle starts in rain', B.wx && B.wx.kind === 'rain' && B.wx.area); battleTurn({ move: 1 }); ok('outdoor rain never runs out', B.wx && B.wx.kind === 'rain'); window.MC_WEATHER = undefined;
      setArea('center'); ok('no weather indoors', areaWeather('center') === null); });
    T('weather rolls look sane', () => { const c = {}; for (let d = 0; d < 365; d++) for (const hr of [8, 15, 22]) { const w = areaWeather('trail', new Date(2026, 0, 1 + d, hr)) || 'clear'; c[w] = (c[w] || 0) + 1; } ok('mostly clear, some rain/sun ' + JSON.stringify(c), c.clear > 600 && c.rain > 60 && c.sun > 20, JSON.stringify(c)); });
    T('wild phaze ends battle', () => { fight(['bellow'], [DUMMY], { wild: true }); turn(0); ok('wild fled', B && B.over && has('fled in fear'), log.slice(-3)); });
    T('foe AI uses utility moves', () => { fight([DUMMY], ['bump', 'call_rain', 'shard_field'], { foeBench: [NORMAL] }); B.trainer.def = { class: 'T', name: 'X' }; const picks = {}; for (let i = 0; i < 200; i++) { const id = foeMove(); picks[id] = (picks[id] || 0) + 1; } ok('AI picks setup moves sometimes', (picks.call_rain || 0) + (picks.shard_field || 0) > 0, JSON.stringify(picks)); });
    // rollouts through the sim's sandbox, every new mechanic in play
    if (typeof ODDS !== 'undefined') T('odds rollouts', () => {
      const ids = Object.keys(MOVES).filter(k => ['burn','paralyze','sleep','confuse','multi','protect','screen','mist','haze','hazard','defog','spin','phaze','trap','bind','charge','recharge','weather'].includes((MOVES[k].effect || {}).kind));
      let n = 0, bad = 0; const t0 = Date.now();
      for (let r = 0; r < 60; r++) {
        const pick = () => [0, 1, 2, 3, 4, 5].map(() => ids[Math.floor(Math.random() * ids.length)]).concat(['bump']);
        const me = [0, 1, 2].map(() => mk(NORMAL, 50, pick().slice(0, 6))), foe = [0, 1, 2].map(() => mk(ROCK, 50, pick().slice(0, 6)));
        try { ODDS.sandbox(() => { const x = ODDS.rollout({ me, foe, meLead: 0, foeLead: 0 }, 150); n++; if (x.draw) bad++; }); } catch (e) { ok('rollout threw', false, e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); return; }
      }
      ok('rollouts finish (' + n + ' runs, ' + bad + ' draws, ' + (Date.now() - t0) + 'ms)', n === 60 && bad < 30, bad);
    });
    return res;
  });
  let fail = 0; for (const r of out) { if (!r.pass) fail++; console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.pass ? '' : '  ' + r.info)); }
  for (const e of errs) { fail++; console.log('PAGE ERROR ' + e); }
  console.log(fail ? `MECHTEST: ${fail} failed` : `MECHTEST OK (${out.length} checks)`);
  await browser.close(); process.exit(fail ? 1 : 0);
})();

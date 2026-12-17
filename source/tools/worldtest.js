#!/usr/bin/env node
// Overworld regression test. Loads the real game in headless Chromium and replays player-reachable overworld situations
// that once froze the game, asserting that every step really happened:
//  1. a TRAILSCOPE patch shaking on a route, then TITLE -> START: the new game must not inherit the patch, and stepping
//     onto its tile must work (it threw: no target registered)
//  2. the TRAILSCOPE list on its last row as the clock crosses into the hour where that route's table is shorter, then A
//     (the cursor pointed past the end and threw). The route is picked from the data at run time; no shrinking table fails.
//  3. every door that opens by the clock, at an hour it closes, with the hour turning at each point of an A press or a
//     step up into it (the door was looked at twice and the second, closed answer threw)
//  4. what a frame costs: a room's windows ask the clock once, and no person is drawn far off the screen
// The game loop runs on a test-driven clock (requestAnimationFrame stepped by the test, as in savetest.js) and seeded
// random rolls, so every key press lands on a known frame and nothing waits on wall time.
// Usage: node tools/worldtest.js [webDir]   -> exit 1 on any failure.
'use strict';
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }
const WEB = path.resolve(process.argv[2] || path.join(__dirname, '..', 'web'));

// runs in the page before the game: test-driven frames, seeded rolls, key presses, a name for the screen with the input
function harness() {
  localStorage.removeItem('mc_save');
  let q = [], now = 0, seed = 20261216; window.requestAnimationFrame = f => q.push(f); performance.now = () => now;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  window.__errs = [];
  window.__frames = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; const c = q; q = []; for (const f of c) try { f(now); } catch (e) { __errs.push(e.message); q.push(loop); } } };
  window.__press = (k, n = 1) => { for (let i = 0; i < n; i++) { keys[k] = 1; __frames(1); keys[k] = 0; __frames(1); for (let j = 0; j < 60 && fadeTo; j++) __frames(1); } }; // down one frame, up one frame, let any fade finish
  window.__where = () => fadeTo ? 'fading' : scene === 'title' ? (menu ? 'title' : 'title (no menu)') : dialog ? 'dialog' : card ? 'summary'
    : indexView ? 'index' : scopeView ? (scopeView.setup ? 'scope setup' : 'scope') : tcView ? 'trainer card' : menu ? (menu.clock ? 'pause menu' : 'menu:' + menu.items[0].label.trim().split(' ')[0])
    : pcView ? 'pc' : teamView ? 'team' : scene === 'battle' || encFlash ? 'battle' : 'field';
}

// shared in-page helpers: assertions and pause-menu navigation
function helpers() {
  window.__T = () => { const bad = [], P = __press, W = __where;
    const is = (want, what) => { const w = W(); if (w !== want) bad.push(`${what}: expected '${want}', got '${w}'`); return w === want; };
    const ok = (cond, what) => { if (!cond) bad.push(what); return !!cond; };
    const field = what => { for (let i = 0; i < 30 && W() === 'dialog'; i++) P('b'); return is('field', what); };
    // move the cursor to an entry by its label (exact; prefix only for labels whose text changes, e.g. SOUND:ON), with
    // real presses, at most once round the menu, so a new menu entry moves nothing
    const pick = (label, what, prefix = false) => { const hit = () => prefix ? menu.items[menu.i].label.startsWith(label) : menu.items[menu.i].label === label;
      for (let i = 0; i < menu.items.length && !hit(); i++) P('down'); return ok(hit(), `${what} has no ${label}`); };
    const pause = (label, what) => { P('start'); if (!is('pause menu', `${what}: START opens the pause menu`) || !pick(label, `${what}: pause menu`)) return false; P('a'); return true; };
    const spot = pred => { for (let y = MH - 1; y >= 0; y--) for (let x = 0; x < MW; x++) if (pred(x, y)) return [x, y]; return null; };
    const put = (x, y, d) => { player = ent(x, y, SPR.player, d); buddy = ent(x, y, buddyArt(), d); };
    return { bad, P, W, is, ok, field, pick, pause, spot, put }; };
}

(async () => {
  const b = await chromium.launch(), fails = [];
  const p = await b.newPage({ viewport: { width: 480, height: 432 } }), perr = []; p.on('pageerror', e => perr.push(e.message));
  await p.addInitScript(harness); await p.addInitScript(`(${helpers})()`);
  await p.goto('file://' + path.join(WEB, 'index.html'));
  await p.waitForFunction(() => typeof __frames === 'function' && typeof SPR !== 'undefined' && SPR.player && (__frames(2), scene === 'title' && !!menu), null, { timeout: 15000, polling: 20 });
  const run = async (tag, f) => { const r = await p.evaluate(f); for (const m of r.bad) fails.push(`${tag}: ${m}`); for (const e of [...new Set(r.errs.concat(perr.splice(0)))]) fails.push(`${tag}: page error: ${e}`); };

  // 1. old TRAILSCOPE patch after TITLE -> START
  await run('scope patch, then TITLE -> START', () => {
    const { bad, P, W, is, ok, field, pick, pause, spot, put } = __T(); const e0 = __errs.length, done = () => ({ bad, errs: __errs.slice(e0) });
    window.tryEncounter = () => false; // no random grass battles (the patch check runs before this roll)
    if (!pick('START', 'title screen')) return done(); P('a'); if (!field('START a new game')) return done();
    setArea('trail'); const id = routeTable()[0][0]; seen.push(id); // on Thornwild Trail, having met its first species
    const grass = (x, y) => tileAt(x, y) === ',', near = (x, y) => { let n = 0; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) if (Math.max(Math.abs(i), Math.abs(j)) >= 2 && grass(x + i, y + j)) n++; return n; };
    const at = spot((x, y) => !grass(x, y) && !blocked(x, y, player) && tileAt(x, y + 1) !== 'L' && near(x, y) >= 10); // off the grass, so nothing walks into us
    if (!ok(at, 'no tile next to tall grass on the trail')) return done(); put(at[0], at[1], 'down');
    if (!pause('SCOPE', 'register') || !is('scope', 'SCOPE opens the TRAILSCOPE list')) return done();
    for (let i = 0; i < 8 && routeTable()[scopeView.sel][0] !== id; i++) P('down');
    P('a'); if (!is('scope setup', 'A on the species opens its wish list')) return done();
    P('up'); ok(scopeView.setup.row === 9, `UP from the top should reach REGISTER (row 9), got row ${scopeView.setup.row}`); P('a');
    if (!ok(scope && scope.f.id === id, 'REGISTER did not register the species') || !field('after REGISTER')) return done();
    for (let i = 0; i < 12 && !scopePatch; i++) { __frames(190); P('r'); field('after a scan'); } // R, then the 3 s cooldown
    if (!ok(scopePatch && scopePatch.area === 'trail', 'twelve scans and no patch shaking')) return done();
    const pt = { x: scopePatch.x, y: scopePatch.y };
    if (!pause('TITLE', 'quit to title') || !ok(scene === 'title' && W() === 'title', `TITLE: scene '${scene}', screen '${W()}'`)) return done();
    if (!pick('START', 'title screen')) return done();
    P('a'); ok(scene === 'world' && areaName === 'town', `START: scene '${scene}', area '${areaName}'`); if (!field('START a new game from the title')) return done();
    ok(scope === null, 'new game still has a TRAILSCOPE target');
    ok(scopePatch === null, `new game still has the old session's patch (${scopePatch && scopePatch.area} ${scopePatch && scopePatch.x},${scopePatch && scopePatch.y})`);
    beaten = Object.keys(DATA.trainers); beatenAt = Object.fromEntries(beaten.map(k => [k, Date.now()])); // no trainer walks up first
    setArea('trail'); // walked back to the trail; now next to where the grass was shaking
    const d = Object.keys(DIRS).find(d => { const [dx, dy] = DIRS[d], x = pt.x - dx, y = pt.y - dy; return !blocked(x, y, player) && tileAt(x, y) !== 'L'; });
    if (!ok(d, `no free tile next to the patch at ${pt.x},${pt.y}`)) return done();
    put(pt.x - DIRS[d][0], pt.y - DIRS[d][1], d); __frames(2);
    P(d); __frames(20);
    ok(!player.moving && player.x === pt.x && player.y === pt.y, `step into the grass at ${pt.x},${pt.y} did not complete (player at ${player.x},${player.y}${player.moving ? ', moving' : ''})`);
    is('field', 'after stepping into the grass'); return done();
  });

  // 2. TRAILSCOPE list on the last row as the hour changes and the table shrinks
  await run('scope list as the table shrinks', () => {
    const { bad, P, is, ok, field, pause } = __T(); const e0 = __errs.length, done = () => { delete window.MC_HOUR; return { bad, errs: __errs.slice(e0) }; };
    let pick = null; // [area, hour before, hour after, rows before, rows after]: the biggest shrink at dusk (7 PM) or dawn (6 AM)
    for (const a of Object.keys(AREAS).filter(a => AREAS[a].route)) for (const [h0, h1] of [[18, 19], [5, 6]]) {
      const R = DATA.routes[AREAS[a].route]; window.MC_HOUR = h0; const t0 = routeTbl(R); window.MC_HOUR = h1; const t1 = routeTbl(R);
      if (t1.length < t0.length && (!pick || t0.length - t1.length > pick[3].length - pick[4].length)) pick = [a, h0, h1, t0, t1]; }
    if (!ok(pick, 'no route has a shorter table at 7 PM or 6 AM, so this check guards nothing: pick other hours or a route')) return done();
    const [a, h0, h1, t0, t1] = pick;
    if (!field('field before the check')) return done();
    window.MC_HOUR = h0; setArea(a); const [x, y] = AREA.start; player = ent(x, y, SPR.player, 'down'); buddy = ent(x, y, buddyArt(), 'down');
    for (const [id] of t0.concat(t1)) if (!seen.includes(id)) seen.push(id); // has met everything here
    if (!pause('SCOPE', a) || !is('scope', `${a}: SCOPE opens the TRAILSCOPE list`)) return done();
    P('down', t0.length - 1);
    if (!ok(scopeView.sel === t0.length - 1 && routeTable().length === t0.length, `${a} at ${h0}:00: cursor on row ${scopeView.sel + 1} of ${routeTable().length}, expected the last of ${t0.length}`)) return done();
    window.MC_HOUR = h1; // the clock passes the hour while the list is open
    ok(routeTable().length === t1.length && t1.length < t0.length, `${a} at ${h1}:00: table has ${routeTable().length} rows, expected ${t1.length} (< ${t0.length})`);
    P('a');
    if (!is('scope setup', `${a}: A on the list after ${h1}:00`)) return done();
    ok(scopeView.setup.f.id === t1[t1.length - 1][0], `${a}: A opened ${SPECIES[scopeView.setup.f.id].name}, expected the last row now, ${SPECIES[t1[t1.length - 1][0]].name}`);
    P('b'); is('scope', 'B from the wish list'); P('b'); is('pause menu', 'B from the list'); P('b'); is('field', 'B from the pause menu');
    return done();
  });

  // 3. a door that opens by the clock, closing between two looks at it: A in front of it, and walking up into it, as the
  //    hour turns at any point of the press. It must either warp or show its note (it read the door twice and threw).
  await run('timed door as the hour turns', () => {
    const { bad, ok } = __T(); const e0 = __errs.length, done = () => { delete window.MC_DATE; return { bad, errs: __errs.slice(e0) }; };
    const at = (d, h, m) => `${d}T${String(h).padStart(2, '0')}:${m}`, days = ['2026-01-14', '2026-01-17', '2026-07-15', '2026-07-18']; // weekday and weekend, winter and summer
    const doors = []; // [area, building, last open instant, first closed instant]: every door with a clock in it, at an hour it closes
    for (const a of Object.keys(AREAS)) for (const bd of AREAS[a].buildings || []) { const g = Object.getOwnPropertyDescriptor(bd, 'enter'); if (!g || !g.get) continue;
      resetWorld(null); setArea(a); let hit = null;
      for (const d of days) for (let h = 0; h < 23 && !hit; h++) { window.MC_DATE = at(d, h, '59:59'); const o = bd.enter; window.MC_DATE = at(d, h + 1, '00:00'); if (o && !bd.enter) hit = [a, bd, at(d, h, '59:59'), at(d, h + 1, '00:00')]; }
      if (hit) doors.push(hit); }
    if (!ok(doors.length, 'no door closes at an hour boundary, so this check guards nothing')) return done();
    for (const [a, bd, t0, t1] of doors) for (let k = 1; k <= 8; k++) for (const how of ['A', 'walk up']) {
      window.MC_DATE = t0; resetWorld(null); scene = 'world'; dialog = menu = fadeTo = trainerEv = null; encFlash = 0; setArea(a);
      const [x, y] = [bd.door[0], bd.door[1] + 1]; npcs = npcs.filter(m => m.x !== x || m.y !== y); player = ent(x, y, SPR.player, 'up'); buddy = ent(x, y, buddyArt(), 'up');
      let n = 0; Object.defineProperty(window, 'MC_DATE', { configurable: true, get: () => n++ < k ? t0 : t1 }); // the hour turns after k looks at the clock
      let e = null; try { if (how === 'A') interact(); else { keys.up = 1; chain = true; turnT = 0; updateWorld(1 / 60); } } catch (x) { e = x.message; } keys.up = 0;
      ok(!e, `${a} door ${bd.door} (${how}, hour turns after ${k} clock reads): threw ${e}`);
      ok(e || fadeTo || (how === 'A' ? dialog : !player.moving), `${a} door ${bd.door} (${how}, after ${k} reads): neither warped nor ${how === 'A' ? 'showed its note' : 'stopped at the door'}`);
      delete window.MC_DATE; fadeTo = dialog = null; }
    return done();
  });

  // 4. a frame does no work for what it does not show: a room's windows ask the clock once, and no person is drawn far off
  //    the screen (both used to grow with the number of windows and people in the area)
  await run('frame cost', () => {
    const { bad, ok } = __T(); const e0 = __errs.length, done = () => { delete window.MC_DATE; window.MC_ALLNPCS = false; return { bad, errs: __errs.slice(e0) }; };
    window.MC_DATE = '2026-07-15T15:00:00'; window.MC_ALLNPCS = true; resetWorld(null); scene = 'world'; dialog = menu = fadeTo = null;
    const most = (f, keep) => Object.keys(AREAS).filter(keep).map(a => [a, f(a)]).sort((x, y) => y[1] - x[1])[0] || [null, 0];
    const [room, wins] = most(a => AREAS[a].map.flat().filter(c => c === 'w').length, a => AREAS[a].indoor);
    if (ok(wins >= 2, 'no room has two windows, so the clock part guards nothing')) {
      setArea(room); const [x, y] = AREA.start; player = ent(x, y, SPR.player, 'down'); buddy = ent(x, y, buddyArt(), 'down');
      let n = 0; const N0 = isNight; isNight = (...a) => { n++; return N0(...a); }; drawWorld(); isNight = N0;
      ok(n <= 1, `${room}: one frame asked the clock ${n} times for its ${wins} windows`); }
    const [town, folk] = most(a => { setArea(a); return npcs.length; }, a => !AREAS[a].indoor);
    if (ok(folk >= 10, 'no area has ten people, so the drawing part guards nothing')) {
      setArea(town); const [x, y] = AREA.start; player = ent(x, y, SPR.player, 'down'); buddy = ent(x, y, buddyArt(), 'down');
      const frames = new Set(); for (const e of [player, buddy, ...npcs]) if (e.spr) for (const d of Object.keys(DIRS)) for (const f of e.spr[d] || []) frames.add(f);
      const far = [], D0 = g.drawImage; g.drawImage = function (img, dx, dy) { if (frames.has(img) && arguments.length === 3 && (dx < -2 * TS || dx > VW + TS || dy < -3 * TS || dy > VH + 2 * TS)) far.push(`${dx},${dy}`); return D0.apply(this, arguments); };
      try { drawWorld(); } finally { g.drawImage = D0; }
      ok(!far.length, `${town}: ${far.length} of ${folk} people drawn far off the screen (at ${far.slice(0, 3).join(' ')}...)`); }
    return done();
  });

  await b.close();
  console.log(fails.length ? `WORLDTEST FAILED (${fails.length})\n` + fails.join('\n') : 'WORLDTEST PASSED (4 checks)');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error('WORLDTEST ERROR:', e); process.exit(2); });

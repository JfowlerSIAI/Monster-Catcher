#!/usr/bin/env node
// Map entry/exit QA test. Loads the real game (web/index.html) in headless Chromium and checks every map:
//  (a) finds every edge connection (probes AREA.exit on all border tiles), door, spawn point
//  (b) source + arrival tiles walkable (not solid / building / NPC / trainer), connections round-trip
//  (c) BFS (with one-way ledge hops) from every entry to every exit; flags unreachable exits + soft-locks
//  (d) items (sacks + hidden), signs, doors, NPCs, trainers reachable
//  (e) real-engine walk: spawns the player, presses the d-pad, crosses every connection both ways,
//      and steps off every spawn point.
// Usage: node tools/maptest.js [webDir]   -> exit 1 on any ERROR. Report also written to build/maptest-report.txt
'use strict';
const path = require('path'), fs = require('fs');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  try { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); } catch (e2) {
    console.error('MAPTEST ERROR: playwright not found (npm i playwright, or set NODE_PATH).'); process.exit(2);
  }
}
const webDir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'web'));
const outDir = path.resolve(__dirname, '..', 'build');

// ---------- static analysis (runs inside the page, against the live AREAS/SOLID/DATA) ----------
function staticCheck() {
  const out = { errors: [], warns: [], info: [], conns: [], spawns: [] };
  const E = m => out.errors.push(m), W = m => out.warns.push(m), I = m => out.info.push(m);
  const D4 = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, OPPD = { up: 'down', down: 'up', left: 'right', right: 'left' };
  picked = []; beaten = []; beatenAt = {}; badges = Object.keys(BADGES); // v0.31: badge-gated exits are intentional; test the fully opened world
  const names = Object.keys(AREAS), M = {};
  const key = (x, y) => x + ',' + y;
  for (const a of names) {
    setArea(a);
    const pass = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && !SOLID[map[y][x]] && !inBuilding(x, y) && !npcAt(x, y);
    const W0 = MW, H0 = MH, m0 = map, bl0 = buildings.slice(), np0 = npcs.slice();
    const why = (x, y) => { const n = np0.find(n => n.x === x && n.y === y);
      return (x < 0 || y < 0 || x >= W0 || y >= H0) ? 'off-map' : SOLID[m0[y][x]] ? `solid tile '${m0[y][x]}'` : bl0.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) ? 'inside a building' : n ? (n.trainer ? `trainer ${n.trainer}` : 'an NPC') : 'ok'; };
    // (a) exits: probe every border tile in every outward direction
    const exits = [], closed = [];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) for (const d in D4) {
      const nx = x + D4[d][0], ny = y + D4[d][1];
      if (nx >= 0 && ny >= 0 && nx < MW && ny < MH) continue;
      let r; try { r = AREA.exit(nx, ny); } catch (e) { E(`${a}: exit(${nx},${ny}) threw ${e.message}`); continue; }
      if (typeof r === 'string') closed.push({ x, y, d, msg: r });
      else if (r) exits.push({ x, y, d, to: r[0], tx: r[1], ty: r[2] });
    }
    const npcList = npcs.map(n => ({ x: n.x, y: n.y, trainer: n.trainer || null }));
    // tiles a trainer watches (same rule as trainerSees), for the no-bypass check
    const sight = [];
    for (const n of npcs) if (n.trainer) { const [dx, dy] = D4[n.dir]; for (let k = 1; k <= DATA.trainers[n.trainer].sight; k++) { const x = n.x + dx * k, y = n.y + dy * k; if (SOLID[tileAt(x, y)] || npcAt(x, y) || inBuilding(x, y)) break; sight.push(key(x, y)); } }
    M[a] = { a, noBypass: AREA.noBypass, sight, MW, MH, map: map.map(r => r.slice()), pass, why, exits, closed, npcList, signs: signs.map(s => ({ x: s.x, y: s.y })),
      doors: buildings.filter(b => b.door).map(b => ({ x: b.door[0], y: b.door[1], art: b.art })),
      grid: [] };
    const g = M[a].grid; for (let y = 0; y < MH; y++) { g.push([]); for (let x = 0; x < MW; x++) g[y].push(pass(x, y)); }
  }
  const P = (a, x, y) => { const m = M[a]; return x >= 0 && y >= 0 && x < m.MW && y < m.MH && m.grid[y][x]; };
  const T = (a, x, y) => { const m = M[a]; return (x < 0 || y < 0 || x >= m.MW || y >= m.MH) ? 'T' : m.map[y][x]; };
  // movement graph, mirrors updateWorld(): exits take priority, then ledge hop (down only), then plain step
  const nbrs = (a, x, y) => {
    const r = [], m = M[a];
    for (const d in D4) {
      const nx = x + D4[d][0], ny = y + D4[d][1];
      if (nx < 0 || ny < 0 || nx >= m.MW || ny >= m.MH) continue;
      if (T(a, nx, ny) === 'L') { if (d === 'down' && P(a, nx, ny + 1)) r.push([nx, ny + 1]); }
      else if ('<>'.includes(T(a, nx, ny))) { if (d === (T(a, nx, ny) === '<' ? 'left' : 'right') && P(a, nx + D4[d][0], ny)) r.push([nx + D4[d][0], ny]); }
      else if (P(a, nx, ny)) r.push([nx, ny]);
    }
    return r;
  };
  const bfs = (a, starts) => { const seen = new Set(), q = []; for (const [x, y] of starts) if (P(a, x, y)) { seen.add(key(x, y)); q.push([x, y]); }
    while (q.length) { const [x, y] = q.shift(); for (const [nx, ny] of nbrs(a, x, y)) { const k = key(nx, ny); if (!seen.has(k)) { seen.add(k); q.push([nx, ny]); } } } return seen; };
  // reverse BFS: tiles that can reach any of `targets`
  const rbfs = (a, targets) => { const m = M[a], rev = {};
    for (let y = 0; y < m.MH; y++) for (let x = 0; x < m.MW; x++) if (P(a, x, y)) for (const [nx, ny] of nbrs(a, x, y)) (rev[key(nx, ny)] = rev[key(nx, ny)] || []).push([x, y]);
    const seen = new Set(), q = []; for (const [x, y] of targets) if (P(a, x, y)) { seen.add(key(x, y)); q.push([x, y]); }
    while (q.length) { const [x, y] = q.shift(); for (const [px, py] of rev[key(x, y)] || []) { const k = key(px, py); if (!seen.has(k)) { seen.add(k); q.push([px, py]); } } } return seen; };

  // entries per area
  const entries = {}; for (const a of names) entries[a] = [];
  entries.town && entries.town.push({ x: 7, y: 22, label: 'new-game spawn' });
  for (const a of names) if (AREAS[a].start) entries[a].push({ x: AREAS[a].start[0], y: AREAS[a].start[1], label: 'save-recovery start' });
  // building doors that warp inside (b.enter) and warp tiles (AREA.warps, e.g. stairs): their arrival tiles are entries
  for (const a of names) {
    for (const b of AREAS[a].buildings || []) if (b.enter) { const [to, tx, ty] = b.enter;
      if (!M[to]) E(`[b] ${a}: door (${b.door}) enters missing area '${to}'`);
      else { entries[to].push({ x: tx, y: ty, label: `door from ${a}(${b.door})` }); if (!P(to, tx, ty)) E(`[b] ${a}: door (${b.door}) -> ${to}(${tx},${ty}) ARRIVAL not walkable (${M[to].why(tx, ty)})`); } }
    for (const w of AREAS[a].warps || []) {
      if (!M[w.to]) { E(`[b] ${a}: warp (${w.x},${w.y}) to missing area '${w.to}'`); continue; }
      entries[w.to].push({ x: w.tx, y: w.ty, label: `warp from ${a}(${w.x},${w.y})` });
      if (!P(a, w.x, w.y)) E(`[b] ${a}: warp tile (${w.x},${w.y}) not walkable (${M[a].why(w.x, w.y)})`);
      if (!P(w.to, w.tx, w.ty)) E(`[b] ${a}: warp (${w.x},${w.y}) -> ${w.to}(${w.tx},${w.ty}) ARRIVAL not walkable (${M[w.to].why(w.tx, w.ty)})`);
      else if (AREAS[w.to].warps && AREAS[w.to].warps.some(v => v.x === w.tx && v.y === w.ty)) E(`[b] ${a}: warp arrival ${w.to}(${w.tx},${w.ty}) is itself a warp tile (loop)`);
    }
  }
  for (const a of names) for (const e of M[a].exits) {
    const tag = `${a}(${e.x},${e.y}) ${e.d} -> ${e.to}(${e.tx},${e.ty})`;
    out.conns.push({ from: a, x: e.x, y: e.y, d: e.d, to: e.to, tx: e.tx, ty: e.ty, tag });
    if (!M[e.to]) { E(`[b] ${tag}: target area '${e.to}' does not exist`); continue; }
    entries[e.to].push({ x: e.tx, y: e.ty, label: `arrival from ${a}(${e.x},${e.y})`, d: e.d });
    // (b) source tile
    if (!P(a, e.x, e.y)) E(`[b] ${tag}: exit tile ${a}(${e.x},${e.y}) not walkable (${M[a].why(e.x, e.y)})`);
    // (b) arrival tile
    if (!P(e.to, e.tx, e.ty)) { E(`[b] ${tag}: ARRIVAL tile not walkable (${M[e.to].why(e.tx, e.ty)}) -> player spawns inside a collision`); continue; }
    if (T(e.to, e.tx, e.ty) === 'L') E(`[b] ${tag}: arrival on a ledge`);
    // round trip: stepping back from the arrival tile must lead home
    const back = OPPD[e.d], bx = e.tx + D4[back][0], by = e.ty + D4[back][1], tm = M[e.to];
    if (bx >= 0 && by >= 0 && bx < tm.MW && by < tm.MH) W(`[b] ${tag}: arrival tile is not on the ${back} edge; walking ${back} won't return`);
    else { const r = tm.exits.find(x => x.x === e.tx && x.y === e.ty && x.d === back);
      if (!r) E(`[b] ${tag}: no exit back from arrival tile (one-way connection)`);
      else if (r.to !== a || r.tx !== e.x || r.ty !== e.y) E(`[b] ${tag}: return trip lands at ${r.to}(${r.tx},${r.ty}), not the tile you left`); }
    // forward step from arrival (first step into the map)
    const fx = e.tx + D4[e.d][0], fy = e.ty + D4[e.d][1];
    if (!nbrs(e.to, e.tx, e.ty).length) E(`[b] ${tag}: arrival tile is boxed in (no walkable neighbour)`);
    else if (!P(e.to, fx, fy) && T(e.to, fx, fy) !== 'L') W(`[b] ${tag}: can't keep walking ${e.d} after arriving (${M[e.to].why(fx, fy)})`);
  }
  for (const a of names) for (const s of entries[a]) if (!s.d && !P(a, s.x, s.y)) E(`[b] ${a}: ${s.label} (${s.x},${s.y}) not walkable (${M[a].why(s.x, s.y)})`);
  // (e) routes marked noBypass: both ways through must cross tall grass and a trainer's line of sight
  for (const a of names) { const m = M[a]; if (!m.noBypass) continue;
    const avoid = (from, to, cut) => { const seen = new Set([key(...from)]), q = [from];
      while (q.length) { const [x, y] = q.shift(); for (const [nx, ny] of nbrs(a, x, y)) { const k = key(nx, ny); if (!seen.has(k) && !cut(nx, ny)) { seen.add(k); q.push([nx, ny]); } } } return seen.has(key(...to)); };
    const [p, q] = m.noBypass, S = new Set(m.sight);
    for (const [from, to] of [[p, q], [q, p]]) {
      if (avoid(from, to, (x, y) => m.map[y][x] === ',')) E(`[e] ${a}: (${from}) -> (${to}) can be walked without touching tall grass`);
      if (avoid(from, to, (x, y) => S.has(key(x, y)))) E(`[e] ${a}: (${from}) -> (${to}) can be walked without passing a trainer`);
    }
  }
  out.spawns = names.flatMap(a => entries[a].filter(s => !s.d).map(s => ({ area: a, x: s.x, y: s.y, label: s.label })));

  for (const a of names) {
    const m = M[a], ent = entries[a].filter(s => P(a, s.x, s.y));
    const exitTiles = m.exits.filter(e => P(a, e.x, e.y));
    I(`${a}: ${m.MW}x${m.MH}, ${m.exits.length} exit tiles, ${m.closed.length} closed-exit tiles, ${entries[a].length} entries, ${m.doors.length} doors, ${m.npcList.filter(n => n.trainer).length} trainers`);
    if (!entries[a].length && a !== 'town') W(`[c] ${a}: no way into this map`);
    // (c) every entry reaches every exit
    for (const s of ent) {
      const R = bfs(a, [[s.x, s.y]]);
      const groups = {};
      for (const e of m.exits) { const g = `${e.d}->${e.to}`; (groups[g] = groups[g] || []).push(e); }
      for (const [g, es] of Object.entries(groups)) if (!es.some(e => R.has(key(e.x, e.y))))
        E(`[c] ${a}: exit ${g} [${es.map(e => `(${e.x},${e.y})`).join(' ')}] unreachable from ${s.label} (${s.x},${s.y})`);
      for (const c of m.closed) if (!R.has(key(c.x, c.y)) && P(a, c.x, c.y)) W(`[c] ${a}: closed exit (${c.x},${c.y}) ${c.d} not reachable from ${s.label}`);
    }
    // (c) soft-locks: tiles reachable from an entry that can no longer reach any exit
    const R = bfs(a, ent.map(s => [s.x, s.y]));
    const canLeave = rbfs(a, exitTiles.map(e => [e.x, e.y]));
    const stuck = [...R].filter(k => !canLeave.has(k));
    if (exitTiles.length && stuck.length) E(`[c] ${a}: SOFT-LOCK: ${stuck.length} reachable tiles can't get back to any exit, e.g. (${stuck.slice(0, 6).join(') (')})`);
    // unreachable walkable pockets (only informational unless something is in them)
    const adjR = (x, y) => Object.values(D4).some(([dx, dy]) => R.has(key(x + dx, y + dy)));
    // (d) items / objects / people
    for (const k in DATA.pickups) { const [pa, xy] = k.split(':'); if (pa !== a) continue; const [x, y] = xy.split(',').map(Number);
      if (x < 0 || y < 0 || x >= m.MW || y >= m.MH) E(`[d] ${a}: item ${DATA.pickups[k]} at (${x},${y}) off-map`);
      else if (!adjR(x, y)) E(`[d] ${a}: item sack ${DATA.pickups[k]} at (${x},${y}) unreachable (no reachable tile next to it)`); }
    for (const k in DATA.hiddenPickups) { const [pa, xy] = k.split(':'); if (pa !== a) continue; const [x, y] = xy.split(',').map(Number);
      if (x < 0 || y < 0 || x >= m.MW || y >= m.MH) E(`[d] ${a}: hidden item ${DATA.hiddenPickups[k]} at (${x},${y}) off-map`);
      else if (!adjR(x, y)) E(`[d] ${a}: hidden item ${DATA.hiddenPickups[k]} at (${x},${y}) unreachable`);
      else if (!P(a, x, y)) W(`[d] ${a}: hidden item ${DATA.hiddenPickups[k]} at (${x},${y}) is on ${m.why(x, y)}`); }
    for (const n of m.npcList) {
      const who = n.trainer ? `trainer ${n.trainer}` : `NPC at (${n.x},${n.y})`;
      if (n.x < 0 || n.y < 0 || n.x >= m.MW || n.y >= m.MH) { E(`[d] ${a}: ${who} off-map`); continue; }
      if (SOLID[m.map[n.y][n.x]]) W(`[d] ${a}: ${who} stands on solid tile '${m.map[n.y][n.x]}'`);
      if (!adjR(n.x, n.y)) E(`[d] ${a}: ${who} at (${n.x},${n.y}) unreachable`);
    }
    for (const s of m.signs) if (!adjR(s.x, s.y)) W(`[d] ${a}: sign at (${s.x},${s.y}) unreachable`);
    for (const d of m.doors) if (!R.has(key(d.x, d.y + 1))) E(`[d] ${a}: door of ${d.art} at (${d.x},${d.y}) - tile below it (${d.x},${d.y + 1}) unreachable (${m.why(d.x, d.y + 1)})`);
  }
  for (const k in DATA.trainers) { const t = DATA.trainers[k]; if (!t.beat && !AREAS[t.area]) E(`[d] trainer ${k}: unknown area '${t.area}'`); }
  for (const [k, s] of Object.entries(DATA.story)) if (!AREAS[s.area]) E(`[d] beat ${k}: unknown area '${s.area}'`);
  return out;
}

// ---------- engine walk (real updateWorld/warp, driven through the d-pad key state) ----------
async function engineSetup(page) {
  await page.evaluate(() => {
    window.tryEncounter = () => false; window.scopeStep = () => false; // no wild battles mid-test
    resetWorld(null); badges = Object.keys(BADGES); beaten = Object.keys(DATA.trainers); beatenAt = Object.fromEntries(beaten.map(k => [k, Date.now()])); // no trainer interruptions
    scene = 'world'; dialog = null; menu = null; fadeTo = null; fade = 0;
  });
}
async function place(page, a, x, y, dir) {
  await page.evaluate(([a, x, y, dir]) => {
    for (const k in keys) keys[k] = 0;
    setArea(a); player = ent(x, y, SPR.player, dir); buddy = ent(x, y, buddyArt(), dir);
    scene = 'world'; dialog = null; menu = null; fadeTo = null; fade = 0; chain = true; turnT = 0; trainerEv = null;
  }, [a, x, y, dir]);
}
const state = page => page.evaluate(() => ({ a: areaName, x: player.x, y: player.y, moving: player.moving, fading: !!fadeTo, scene }));
async function press(page, dir, ms) {
  await page.evaluate(d => { for (const k in keys) keys[k] = 0; keys[d] = 1; chain = true; turnT = 0; }, dir);
  const t0 = Date.now(); let s;
  while (Date.now() - t0 < ms) { await page.waitForTimeout(40); s = await state(page); if (s.fading) break; }
  await page.evaluate(() => { for (const k in keys) keys[k] = 0; });
  // let a move or fade finish, then clear the area-name dialog
  const t1 = Date.now();
  while (Date.now() - t1 < 1500) { s = await state(page); if (!s.fading && !s.moving) break; await page.waitForTimeout(40); }
  await page.evaluate(() => { dialog = null; });
  return state(page);
}
async function engineCheck(page, st) {
  const errs = [], ok = [], D4 = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, OPPD = { up: 'down', down: 'up', left: 'right', right: 'left' };
  await engineSetup(page);
  const stepOff = async (a, x, y, pref, label) => {
    for (const d of [pref, ...Object.keys(D4).filter(k => k !== pref)].filter(Boolean)) {
      await place(page, a, x, y, d);
      const s = await press(page, d, 220);
      if (s.a !== a || s.x !== x || s.y !== y) return d;
    }
    errs.push(`[e] ${label}: player can't take a single step from ${a}(${x},${y}) in the engine (stuck)`); return null;
  };
  for (const c of st.conns) {
    await place(page, c.from, c.x, c.y, c.d);
    const s = await press(page, c.d, 400);
    if (s.a !== c.to || s.x !== c.tx || s.y !== c.ty) { errs.push(`[e] ${c.tag}: engine landed at ${s.a}(${s.x},${s.y})`); continue; }
    const blk = await page.evaluate(() => blocked(player.x, player.y, player));
    if (blk) errs.push(`[e] ${c.tag}: engine reports arrival tile blocked (collision)`);
    const d = await stepOff(c.to, c.tx, c.ty, c.d, c.tag);
    if (d) ok.push(`${c.tag}: crossed, stepped ${d}`);
  }
  for (const s of st.spawns) { const d = await stepOff(s.area, s.x, s.y, null, `${s.area} ${s.label}`); if (d) ok.push(`${s.area} ${s.label} (${s.x},${s.y}): stepped ${d}`); }
  return { errs, ok };
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const jsErr = []; page.on('pageerror', e => jsErr.push(e.message));
  await page.goto('file://' + path.join(webDir, 'index.html'));
  await page.waitForFunction(() => typeof AREAS !== 'undefined' && typeof SPR !== 'undefined' && SPR.player, null, { timeout: 15000 });
  const st = await page.evaluate(staticCheck);
  const en = await engineCheck(page, st);
  await browser.close();
  const errors = [...st.errors, ...en.errs, ...jsErr.map(e => `[js] page error: ${e}`)];
  const L = [];
  L.push('=== MAP ENTRY/EXIT TEST ===', ...st.info.map(s => '  ' + s), '', `Connections (${st.conns.length}):`, ...st.conns.map(c => '  ' + c.tag),
    '', `Engine walk OK (${en.ok.length}):`, ...en.ok.map(s => '  ok  ' + s));
  if (st.warns.length) L.push('', `WARNINGS (${st.warns.length}):`, ...st.warns.map(s => '  WARN  ' + s));
  L.push('', errors.length ? `ERRORS (${errors.length}):` : 'ERRORS: none', ...errors.map(s => '  FAIL  ' + s),
    '', errors.length ? `MAPTEST FAILED: ${errors.length} error(s)` : 'MAPTEST PASSED');
  const rep = L.join('\n');
  console.log(rep);
  try { fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(path.join(outDir, 'maptest-report.txt'), rep + '\n'); } catch (e) { }
  process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error('MAPTEST ERROR:', e); process.exit(2); });

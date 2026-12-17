#!/usr/bin/env node
// smoke test: the fast guard for parallel content work. A bad sprite or art key, a bare-string line or an empty page
// freezes the real game (loop() has no try/catch) and nothing else in the gate notices. Loads the real game headless and, at noon
// (new game, clear) and at 23:00 (all badges, trainers beaten, rain), draws every area and presses A facing every NPC (`when`-gated
// ones forced present), sign, readable object, notice board and text door, and checks every closed-road message. Every trainer and
// quest line and alt in DATA is checked directly, whatever its conditions, and so is every altLines() call the presses reach.
// Every notice an Inn board can post, every option of a daily pick (dayPick) and every line set taken in turn (cityTurn) are checked
// too, and people without a quest or a battle are spoken to twice so second-talk lines are read.
// Fails on: page errors, dialog text that is not an array of non-empty strings, a word wider than the dialog box, non-ASCII text,
// a string that wraps to more than two rows (one dialog page holds two; widths use Courier New's metrics, as texttest does),
// unknown sprite/art keys, unknown `when` keys, an A press that opens nothing.
// Strings that already ran past two rows before this check are listed in tools/longlines.json and allowed; nothing else is.
// Usage: node tools/smoketest.js [webDir] [--list-long]   (--list-long prints every string over two rows, as shown, and exits 0)
'use strict';
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }
const fs = require('fs');
const ARGS = process.argv.slice(2), LIST_LONG = ARGS.includes('--list-long'), WEB = path.resolve(ARGS.find(a => !a.startsWith('--')) || path.join(__dirname, '..', 'web'));
const LONG = JSON.parse(fs.readFileSync(path.join(__dirname, 'longlines.json'), 'utf8')).lines; // strings over two rows that predate the check
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 480, height: 800 } });
  const errs = []; let cur = 'loading'; p.on('pageerror', e => errs.push(`${cur}: ${e.message}`));
  await p.goto('file://' + path.join(WEB, 'index.html'));
  await p.waitForFunction(() => typeof AREAS !== 'undefined' && typeof SPR !== 'undefined' && SPR.player, null, { timeout: 15000 });
  await p.evaluate(([long, listing]) => {
    const K = window.SMOKE = { fails: [], presses: 0, alts: 0, rec: null, long: new Set(), allowed: new Set(long) }, F = m => K.fails.push(m);
    K.rows = s => { // the game's wrap(s, 144) with Courier New's advance (1229/2048 em at size 8), whatever fonts this machine has
      let n = 0, cur = ''; for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (t.length * 8 * 1229 / 2048 > 144 && cur) { n++; cur = w; } else cur = t; }
      return n + (cur ? 1 : 0); };
    K.check = (where, m) => { // what say() is about to show
      if (!Array.isArray(m) || !m.length) return F(`${where}: dialog text is ${typeof m === 'string' ? 'a bare string, not an array' : Array.isArray(m) ? 'an empty array' : String(m)}`);
      for (const s of m) {
        if (typeof s !== 'string' || !s.trim()) { F(`${where}: page ${JSON.stringify(s)} is not a non-empty string`); continue; }
        if (/[^\x20-\x7e]/.test(s)) F(`${where}: non-ASCII character in "${s}"`);
        for (const w of s.split(' ')) if (measure(w) > 144) F(`${where}: word "${w}" is wider than the dialog box`);
        const r = K.rows(s); if (r > 2) { K.long.add(s); if (!K.allowed.has(s) && !listing) F(`${where}: "${s}" wraps to ${r} rows (a dialog page holds two)`); }
      }
    };
    K.alt = (where, alts, fmt) => (alts || []).forEach((a, i) => { K.check(`${where} alt ${i}`, a && Array.isArray(a.lines) ? a.lines.map(fmt) : a && a.lines);
      for (const k in (a && a.when) || {}) if (!COND[k]) F(`${where} alt ${i}: unknown when key '${k}'`); });
    const _say = say; say = (m, d, c) => { if (K.rec) K.rec.push(m); return _say(m, d, c); };
    const _alt = altLines; altLines = (base, alts, tag, ctx) => { K.check(`altLines(${tag}) base`, base); K.alt(`altLines(${tag})`, alts, l => l); return _alt(base, alts, tag, ctx); };
    const _pick = dayPick; dayPick = (tag, arr, d) => { // every option of a text pick, not only today's (lists of keys or numbers are skipped)
      if (K.rec && Array.isArray(arr)) arr.forEach((o, i) => { if (Array.isArray(o) && o.length && o.every(x => typeof x === 'string')) K.check(`dayPick(${tag}) option ${i}`, o);
        else if (typeof o === 'string' && o.includes(' ')) K.check(`dayPick(${tag}) option ${i}`, [o]); });
      return _pick(tag, arr, d); };
    const _turn = cityTurn; cityTurn = (tag, sets) => { sets.forEach((o, i) => K.check(`cityTurn(${tag}) set ${i}`, o)); return _turn(tag, sets); };
    window.tryEncounter = () => false; window.scopeStep = () => false;
    K.data = () => { // every trainer and quest line, alts included, as displayed (name prefixes count toward the width)
      for (const [id, t] of Object.entries(DATA.trainers)) for (const k of ['before', 'lose', 'after']) {
        const fmt = k === 'before' ? l => `"${l}"` : l => `${t.name}: "${l}"`; K.check(`trainer ${id} ${k}`, Array.isArray(t[k]) ? t[k].map(fmt) : t[k]); K.alts += (t[k + 'Alt'] || []).length; K.alt(`trainer ${id} ${k}Alt`, t[k + 'Alt'], fmt); }
      for (const [id, q] of Object.entries(DATA.quests)) for (const k of ['ask', 'remind', 'thanks', 'after', 'deliverLines']) {
        if (k === 'deliverLines' && !q.to) continue; const who = k === 'deliverLines' ? q.to : q.npc, fmt = l => `${who.name}: "${l}"`;
        K.check(`quest ${id} ${k}`, Array.isArray(q[k]) ? q[k].map(fmt) : q[k]); K.alts += (q[k + 'Alt'] || []).length; K.alt(`quest ${id} ${k}Alt`, q[k + 'Alt'], fmt); }
      for (const [id, q] of Object.entries(DATA.quests)) if (q.to && q.toAfterAlt) { K.alts += q.toAfterAlt.length; K.alt(`quest ${id} toAfterAlt`, q.toAfterAlt, l => `${q.to.name}: "${l}"`); } // recipient, after delivery
    };
    K.boards = tag => { // every notice each Inn board can post today or any day, and the forecast and night list for every route
      const txt = n => typeof n.x === 'function' ? n.x() : n.x;
      for (const [k, I] of Object.entries(INNS)) {
        for (const n of [I.pin, ...I.board, ...I.news, ...INN_NEWS]) if (n) try { K.check(`${k} board ${tag}: ${n.t}`, txt(n)); } catch (e) { F(`${k} board ${tag}: ${n.t} threw ${e.message}`); }
        try { for (const n of innNotices(k)) K.check(`${k} board ${tag} today: ${n.t}`, n.x); } catch (e) { F(`${k} board ${tag}: today's notices threw ${e.message}`); }
      }
      for (const a of Object.keys(AREAS)) if (AREAS[a].route && !AREAS[a].indoor) try { K.check(`${a} forecast ${tag}`, innForecast(a)); K.check(`${a} out tonight ${tag}`, innTonight(a)); } catch (e) { F(`${a} forecast/tonight ${tag} threw ${e.message}`); }
    };
    K.state = night => { window.MC_HOUR = night ? 23 : 12; window.MC_WEATHER = night ? 'rain' : null; scene = 'world';
      if (!night) { try { window.MC_ALLNPCS = false; resetWorld(null); } catch (e) { F(`new game: entering PALM HAVEN threw ${e.message}`); window.MC_ALLNPCS = true; resetWorld(null); } } else { badges = Object.keys(BADGES); beaten = Object.keys(DATA.trainers); beatenAt = Object.fromEntries(beaten.map(k => [k, Date.now()])); } };
    K.area = (a, tag) => {
      const A = AREAS[a], F2 = m => F(`${a} ${tag}: ${m}`), D = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }; // stand at target + D[dir], facing dir
      for (const t of A.npcs || []) { if (!SPR[t[0]]) F2(`NPC at (${t[1]},${t[2]}) has unknown sprite '${t[0]}'`);
        if (t[5] && t[5].when) try { t[5].when(); } catch (e) { F2(`NPC at (${t[1]},${t[2]}): when() threw ${e.message}`); } }
      for (const bd of A.buildings || []) if (!IMG[bd.art]) F2(`building at (${bd.x},${bd.y}) has unknown art '${bd.art}'`);
      try { window.MC_ALLNPCS = false; setArea(a); } catch (e) { F2(`entering threw ${e.message}`); }
      try { window.MC_ALLNPCS = true; setArea(a); } catch (e) { return F2(`entering with every NPC present threw ${e.message}`); }
      for (const n of npcs) if (!n.spr) F2(`NPC at (${n.x},${n.y}) has an unknown sprite key`);
      const home = () => { const s = A.start || [7, 22]; player = ent(s[0], s[1], SPR.player, 'down'); buddy = ent(-9, -9, buddyArt(), 'down');
        dialog = null; menu = null; fadeTo = null; fade = 0; trainerEv = null; tcView = null; encFlash = 0; encFoe = null; areaBanner = null; };
      home();
      try { for (let f = 0; f < 3; f++) { time += .37; drawWorld(); if (!AREA.indoor) { drawTint(); drawWeather(curWeather()); } if (AREA.glow && isNight()) drawLagoonGlow(...lastCam); flushLayer(); } }
      catch (e) { F2(`drawing threw ${e.message}`); }
      const pass = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && !SOLID[map[y][x]] && !inBuilding(x, y) && !npcAt(x, y);
      const press = (label, tx, ty, dirs = ['up', 'left', 'right', 'down']) => {
        const at = d => [tx + D[d][0], ty + D[d][1]], d = dirs.find(d => pass(...at(d))) || dirs.find(d => { const [x, y] = at(d); return x >= 0 && y >= 0 && x < MW && y < MH && !npcAt(x, y); });
        if (!d) return F2(`${label}: nowhere to stand facing it`);
        player = ent(...at(d), SPR.player, d); dialog = null; menu = null; trainerEv = null; K.rec = []; K.presses++;
        try { interact(); } catch (e) { F2(`${label}: A press threw ${e.message}`); }
        for (const m of K.rec) K.check(`${a} ${tag}: ${label}`, m);
        if (!K.rec.length && !menu) F2(`${label}: A opened nothing`);
        if (dialog) try { drawDialog(); flushLayer(); } catch (e) { F2(`${label}: drawing its dialog threw ${e.message}`); }
        K.rec = null; dialog = null; menu = null; trainerEv = null; tcView = null;
      };
      for (const n of npcs.slice()) { press(n.trainer ? `trainer ${n.trainer}` : `NPC${n.act ? ' ' + n.act : ''} at (${n.x},${n.y})`, n.x, n.y);
        if (!n.trainer && !n.act) press(`NPC at (${n.x},${n.y}), second talk`, n.x, n.y); } // lines taken in turn give a second thought
      for (const s of signs) press(`sign at (${s.x},${s.y})`, s.x, s.y);
      for (const r of A.reads || []) press(`readable object at (${r.x},${r.y})`, r.x, r.y);
      for (const bd of buildings) if (!bd.enter && !bd.home && !bd.healer && !bd.shop) press(`door of ${bd.art} at (${bd.door})`, bd.door[0], bd.door[1], ['up']);
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
        if (map[y][x] === 'N') press(`notice board at (${x},${y})`, x, y);
        for (const [dx, dy] of Object.values(DIRS)) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < MW && ny < MH) continue;
          let r; try { r = A.exit(nx, ny); } catch (e) { F2(`exit(${nx},${ny}) threw ${e.message}`); continue; } if (typeof r === 'string') K.check(`${a} ${tag}: closed road at (${nx},${ny})`, [r]); }
      }
      home(); say(['SMOKE TEST']); // live frames: the real loop draws the area with a dialog up (so nothing walks or battles)
    };
  }, [LONG, LIST_LONG]);
  await p.evaluate(() => SMOKE.data());
  const areas = await p.evaluate(() => Object.keys(AREAS)); let dead = false;
  for (const night of [false, true]) {
    await p.evaluate(n => { SMOKE.state(n); SMOKE.boards(n ? 'night' : 'day'); }, night);
    for (const a of areas) {
      cur = `${a} ${night ? 'night' : 'day'}`; await p.evaluate(([a, tag, dead]) => { SMOKE.area(a, tag); if (dead) requestAnimationFrame(loop); }, [a, night ? 'night' : 'day', dead]);
      await p.waitForTimeout(50); const t1 = await p.evaluate(() => time); await p.waitForTimeout(25);
      if ((dead = await p.evaluate(t1 => time === t1, t1))) errs.push(`${cur}: the game loop stopped (restarted for the next area)`);
    }
  }
  const K = await p.evaluate(() => ({ fails: SMOKE.fails, presses: SMOKE.presses, alts: SMOKE.alts, long: [...SMOKE.long] }));
  await b.close();
  if (LIST_LONG) { console.log(JSON.stringify(K.long.sort(), null, 1)); process.exit(0); }
  const all = [...new Set(K.fails)].concat(errs.map(e => 'page error: ' + e));
  for (const f of all.slice(0, 80)) console.log('FAIL ' + f);
  if (all.length > 80) console.log(`... and ${all.length - 80} more`);
  console.log(all.length ? `SMOKETEST FAILED: ${all.length} problem(s)` : `SMOKETEST PASSED (${areas.length} areas x 2 states, ${K.presses} A presses, ${K.alts} data alts)`);
  process.exit(all.length ? 1 : 0);
})().catch(e => { console.error('SMOKETEST ERROR:', e); process.exit(2); });

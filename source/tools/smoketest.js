#!/usr/bin/env node
// smoke test: the fast guard for parallel content work. A bad sprite or art key, a bare-string line or an empty page
// freezes the real game (loop() has no try/catch) and nothing else in the gate notices. Loads the real game headless and, at a
// winter noon (new game, clear) and a summer 23:00 (all badges, trainers beaten, rain), draws every area and presses A facing every
// NPC (`when`-gated ones forced present), sign, readable object, notice board and text door, and checks every closed-road message.
// Readable objects are read from a tile the player can reach and must show their own text. Every door that opens by the clock or by
// progress is also tried with nobody forced present, at every hour of the first week of each month (every weekday in every month) and
// around each of those days' launches, in a new game and with every badge, then with every quest waiting on its person, until it has been
// seen both ways: closed, it must show its own note; open, it must warp to a free tile. Every trainer and quest line and alt in DATA is checked directly, whatever its
// conditions (the raw line set first, then as displayed with its speaker), and so is every altLines() call the presses reach.
// Every notice an Inn board can post, every option of a daily pick (dayPick) and every line set taken in turn (cityTurn) are checked
// too, and people without a quest or a battle are spoken to twice so second-talk lines are read.
// Fails on: page errors, dialog text that is not an array of non-empty strings, a word wider than the dialog box, non-ASCII text,
// a string that wraps to more than two rows (one dialog page holds two), unknown sprite/art keys, unknown `when` keys, an A press
// that opens nothing or the wrong text. Widths use Courier New's metrics (as texttest does), whatever fonts this machine has.
// Strings that already ran past two rows before this check are listed in tools/longlines.json and allowed; nothing else is.
// Also fails on a condition that waits for more badges than BADGES holds, whether in a `when` (data or altLines) or written in
// the code of game.js / monsters.js (comments and text are skipped) as badges.length >= N (or n >= N just after
// n = badges.length). "Holds every badge" is written against BADGES.
// The game loop runs on a test-driven clock (requestAnimationFrame stepped by the test, the date fixed, seeded random rolls), so
// nothing waits on wall time or depends on the day it runs.
// Usage: node tools/smoketest.js [webDir] [--list-long]   (--list-long prints every string over two rows, as shown, and exits 0)
'use strict';
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }
const fs = require('fs');
const ARGS = process.argv.slice(2), LIST_LONG = ARGS.includes('--list-long'), WEB = path.resolve(ARGS.find(a => !a.startsWith('--')) || path.join(__dirname, '..', 'web'));
const LONG = JSON.parse(fs.readFileSync(path.join(__dirname, 'longlines.json'), 'utf8')).lines; // strings over two rows that predate the check
const BADGE_ALLOW = ['(Revised.)']; // allowed until the PAD B board's late page is counted against BADGES
const codeOnly = src => { // the source with comments and string literals blanked (line breaks kept), so only conditions the game runs are read (not those inside a template's ${})
  let out = '', q = null; // q: the comment or quote that is open
  for (let i = 0; i < src.length; i++) { const c = src[i], d = src[i + 1], keep = c === '\n' ? c : ' ';
    if (q === '//') { if (c === '\n') q = null; out += keep; }
    else if (q === '/*') { if (c === '*' && d === '/') { q = null; out += ' '; i++; } out += keep; }
    else if (q) { if (c === '\\') { out += ' '; i++; out += src[i] === '\n' ? '\n' : ' '; continue; } if (c === q || c === '\n' && q !== '`') q = null; out += keep; }
    else if (c === '/' && (d === '/' || d === '*')) { q = c + d; out += '  '; i++; }
    else if (c === "'" || c === '"' || c === '`') { q = c; out += ' '; }
    else out += c; }
  return out; };
const badgeCounts = () => { // every badge count written into the code: [file:line, count, source line]
  const out = [];
  for (const f of ['game.js', 'monsters.js']) { const src = fs.readFileSync(path.join(WEB, f), 'utf8'), shown = src.split('\n'), lines = codeOnly(src).split('\n');
    lines.forEach((ln, i) => { if (BADGE_ALLOW.some(a => shown[i].includes(a))) return;
      const near = ln + ' ' + (lines[i + 1] || ''), counted = /\b(\w+) = badges\.length/.exec(ln);
      for (const m of ln.matchAll(/badges\.length\s*(>=|>|===|==)\s*(\d+)/g)) out.push([`${f}:${i + 1}`, +m[2] + (m[1] === '>' ? 1 : 0), shown[i].trim()]);
      for (const m of ln.matchAll(/\bbadges:\s*(\d+)/g)) out.push([`${f}:${i + 1}`, +m[1], shown[i].trim()]);
      if (counted) for (const m of near.matchAll(new RegExp(`\\b${counted[1]}\\s*(>=|>|===|==)\\s*(\\d+)`, 'g'))) out.push([`${f}:${i + 1}`, +m[2] + (m[1] === '>' ? 1 : 0), shown[i].trim()]); }); }
  return out; };

// runs in the page before the game: test-driven frames, a fixed date, seeded rolls
function harness() {
  let q = [], now = 0; window.requestAnimationFrame = f => q.push(f); performance.now = () => now;
  window.__seed = 7; Math.random = () => (__seed = __seed * 16807 % 2147483647) / 2147483647;
  window.MC_DATE = '2026-01-14T12:00:00'; window.__errs = [];
  window.__frames = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; const c = q; q = []; for (const f of c) try { f(now); } catch (e) { __errs.push(e.message); q.push(loop); } } };
}

(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 480, height: 800 } });
  const errs = []; let cur = 'loading'; p.on('pageerror', e => errs.push(`${cur}: ${e.message}`));
  await p.addInitScript(harness);
  await p.goto('file://' + path.join(WEB, 'index.html'));
  await p.waitForFunction(() => typeof __frames === 'function' && typeof AREAS !== 'undefined' && typeof SPR !== 'undefined' && SPR.player && (__frames(2), scene === 'title'), null, { timeout: 15000, polling: 20 });
  await p.evaluate(([long, listing]) => {
    const K = window.SMOKE = { picks: [], fails: [], presses: 0, alts: 0, doors: 0, rec: null, long: new Set(), allowed: new Set(long), timed: {} }, F = m => K.fails.push(m);
    const em = 8 * 1229 / 2048; // Courier New's advance at the dialog's size 8, in game pixels
    K.rows = s => { // the game's wrap(s, 144) with that advance
      let n = 0, cur = ''; for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (t.length * em > 144 && cur) { n++; cur = w; } else cur = t; }
      return n + (cur ? 1 : 0); };
    K.raw = (where, m) => { // a line set as written: an array of non-empty strings
      if (!Array.isArray(m) || !m.length) { F(`${where}: dialog text is ${typeof m === 'string' ? 'a bare string, not an array' : Array.isArray(m) ? 'an empty array' : String(m)}`); return false; }
      const bad = m.find(s => typeof s !== 'string' || !s.trim()); if (bad !== undefined) { F(`${where}: page ${JSON.stringify(bad)} is not a non-empty string`); return false; }
      return true; };
    K.check = (where, m) => { // what say() is about to show
      if (!K.raw(where, m)) return;
      for (const s of m) {
        if (/[^\x20-\x7e]/.test(s)) F(`${where}: non-ASCII character in "${s}"`);
        for (const w of s.split(' ')) if (w.length * em > 144) F(`${where}: word "${w}" is wider than the dialog box`);
        const r = K.rows(s); if (r > 2) { K.long.add(s); if (!K.allowed.has(s) && !listing) F(`${where}: "${s}" wraps to ${r} rows (a dialog page holds two)`); }
      }
    };
    K.shown = (where, m, fmt) => { if (K.raw(where, m)) K.check(where, m.map(fmt)); }; // the lines as written first, then with their speaker
    K.alt = (where, alts, fmt) => (alts || []).forEach((a, i) => { K.shown(`${where} alt ${i}`, a && a.lines, fmt);
      for (const k in (a && a.when) || {}) if (!COND[k]) F(`${where} alt ${i}: unknown when key '${k}'`);
      const nb = a && a.when && a.when.badges, most = Object.keys(BADGES).length; // 99 and up: a helper's way of switching an alternate off
      if (nb > most && nb < 99) F(`${where} alt ${i}: waits for ${nb} badges, but the game has ${most}`); });
    const _say = say; say = (m, d, c) => { if (K.rec) K.rec.push(m); return _say(m, d, c); };
    const _alt = altLines; altLines = (base, alts, tag, ctx) => { K.check(`altLines(${tag}) base`, base); K.alt(`altLines(${tag})`, alts, l => l); return _alt(base, alts, tag, ctx); };
    const _pick = dayPick; dayPick = (tag, arr, d) => { const v = _pick(tag, arr, d); if (K.rec && Array.isArray(arr)) K.picks.push([tag, arr, v]); return v; };
    K.pickCheck = () => { // every option of a daily pick that ends up on screen, not only today's: each must be a line or a line set (a null, a number or an
      // empty line would be shown on its day). A pick is on screen when it holds a line or line set, or today's choice is shown; picks of keys or alts are left alone
      const shown = v => typeof v === 'string' && v.trim() ? K.rec.some(m => Array.isArray(m) && m.some(s => typeof s === 'string' && s.includes(v))) : Array.isArray(v) && K.rec.includes(v);
      for (const [tag, arr, v] of K.picks) if (arr.some(o => Array.isArray(o) || typeof o === 'string' && o.includes(' ')) || shown(v)) arr.forEach((o, i) => K.check(`dayPick(${tag}) option ${i}`, Array.isArray(o) ? o : [o]));
      K.picks = []; };
    const _turn = cityTurn; cityTurn = (tag, sets) => { sets.forEach((o, i) => K.check(`cityTurn(${tag}) set ${i}`, o)); return _turn(tag, sets); };
    window.tryEncounter = () => false; window.scopeStep = () => false;
    K.data = () => { // every trainer and quest line, alts included
      for (const [id, t] of Object.entries(DATA.trainers)) for (const k of ['before', 'lose', 'after']) {
        const fmt = k === 'before' ? l => `"${l}"` : l => `${t.name}: "${l}"`; K.shown(`trainer ${id} ${k}`, t[k], fmt); K.alts += (t[k + 'Alt'] || []).length; K.alt(`trainer ${id} ${k}Alt`, t[k + 'Alt'], fmt); }
      for (const [id, q] of Object.entries(DATA.quests)) for (const k of ['ask', 'remind', 'thanks', 'after', 'deliverLines']) {
        if (k === 'deliverLines' && !q.to) continue; const who = k === 'deliverLines' ? q.to : q.npc, fmt = l => `${who.name}: "${l}"`;
        K.shown(`quest ${id} ${k}`, q[k], fmt); K.alts += (q[k + 'Alt'] || []).length; K.alt(`quest ${id} ${k}Alt`, q[k + 'Alt'], fmt); }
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
    K.state = night => { K.date = night ? '2026-07-18T23:00:00' : '2026-01-14T12:00:00'; window.MC_DATE = K.date; window.MC_WEATHER = night ? 'rain' : null; scene = 'world'; menu = null;
      if (!night) { try { window.MC_ALLNPCS = false; resetWorld(null); } catch (e) { F(`new game: entering PALM HAVEN threw ${e.message}`); window.MC_ALLNPCS = true; resetWorld(null); } } else { badges = Object.keys(BADGES); beaten = Object.keys(DATA.trainers); beatenAt = Object.fromEntries(beaten.map(k => [k, Date.now()])); }
      window.MC_ALLNPCS = true; K.entries = {}; for (const a in AREAS) K.entries[a] = AREAS[a].start ? [AREAS[a].start] : []; // where the player can arrive in each area
      for (const a in AREAS) { const A = AREAS[a]; for (const bd of A.buildings || []) { const to = bd.enter; if (to && K.entries[to[0]]) K.entries[to[0]].push([to[1], to[2]]); }
        for (const w of A.warps || []) if (K.entries[w.to]) K.entries[w.to].push([w.tx, w.ty]);
        for (let y = 0; y < A.MH; y++) for (let x = 0; x < A.MW; x++) for (const [dx, dy] of Object.values(DIRS)) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < A.MW && ny < A.MH) continue;
          let r; try { r = A.exit(nx, ny); } catch (e) { continue; } if (Array.isArray(r) && K.entries[r[0]]) K.entries[r[0]].push([r[1], r[2]]); } }
      K.hours = []; const days = []; for (let m = 1; m <= 12; m++) for (let d = 1; d <= 7; d++) days.push(`2026-${String(m).padStart(2, '0')}-0${d}`); // every weekday in every month
      const z = n => String(n).padStart(2, '0'), iso = t => `${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}T${z(t.getHours())}:${z(t.getMinutes())}:00`;
      for (const d of days) { for (let h = 0; h < 24; h++) K.hours.push(`${d}T${z(h)}:30:00`); // every hour of each, and around the day's launch (the game's own schedule)
        const n = new Date(`${d}T00:10:00`), x = launchNext(n, n.getTime()); if (x && x.toDateString() === n.toDateString()) for (const m of [-30, 0, 30]) K.hours.push(iso(new Date(x.getTime() + m * 6e4))); } };
    K.area = (a, tag) => {
      const A = AREAS[a], F2 = m => F(`${a} ${tag}: ${m}`), D = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }; // stand at target + D[dir], facing dir
      for (const t of A.npcs || []) { if (!SPR[t[0]]) F2(`NPC at (${t[1]},${t[2]}) has unknown sprite '${t[0]}'`);
        if (t[5] && t[5].when) try { t[5].when(); } catch (e) { F2(`NPC at (${t[1]},${t[2]}): when() threw ${e.message}`); } }
      for (const bd of A.buildings || []) if (!IMG[bd.art]) F2(`building at (${bd.x},${bd.y}) has unknown art '${bd.art}'`);
      const enter = all => { window.MC_ALLNPCS = all; setArea(a); };
      try { enter(false); } catch (e) { F2(`entering threw ${e.message}`); }
      try { enter(true); } catch (e) { return F2(`entering with every NPC present threw ${e.message}`); }
      for (const n of npcs) if (!n.spr) F2(`NPC at (${n.x},${n.y}) has an unknown sprite key`);
      const home = () => { const s = A.start || [7, 22]; player = ent(s[0], s[1], SPR.player, 'down'); buddy = ent(-9, -9, buddyArt(), 'down');
        dialog = null; menu = null; fadeTo = null; fade = 0; trainerEv = null; tcView = null; encFlash = 0; encFoe = null; areaBanner = null; };
      home();
      try { for (let f = 0; f < 3; f++) { time += .37; drawWorld(); if (!AREA.indoor) { drawTint(); drawWeather(curWeather()); } if (AREA.glow && isNight()) drawLagoonGlow(...lastCam); flushLayer(); } }
      catch (e) { F2(`drawing threw ${e.message}`); }
      const inside = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH, pass = (x, y) => inside(x, y) && !SOLID[map[y][x]] && !inBuilding(x, y) && !npcAt(x, y);
      const reach = new Set(), q = K.entries[a].filter(([x, y]) => pass(x, y)); for (const [x, y] of q) reach.add(x + ',' + y); // tiles the player can walk to (ledges one way, as in maptest)
      while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of Object.values(DIRS)) { let nx = x + dx, ny = y + dy;
        if (tileAt(nx, ny) === 'L') { if (dy !== 1) continue; ny++; } if (!pass(nx, ny) || reach.has(nx + ',' + ny)) continue; reach.add(nx + ',' + ny); q.push([nx, ny]); } }
      const snap = () => { const s = { seed: __seed, flags: JSON.stringify(flags), turns: JSON.stringify(cityTalks) }; return () => { __seed = s.seed; flags = JSON.parse(s.flags); for (const k in cityTalks) delete cityTalks[k]; Object.assign(cityTalks, JSON.parse(s.turns)); }; };
      const press = (label, tx, ty, dirs = ['up', 'left', 'right', 'down'], o = {}) => { // o.reach: stand only on a reachable tile; o.want: the text it must show
        const at = d => [tx + D[d][0], ty + D[d][1]], d = o.reach ? dirs.find(d => reach.has(at(d).join(','))) : dirs.find(d => pass(...at(d))) || dirs.find(d => { const [x, y] = at(d); return inside(x, y) && !npcAt(x, y); });
        if (!d) return F2(`${label}: ${o.reach ? 'no reachable tile to read it from' : 'nowhere to stand facing it'}`);
        const back = o.want && snap(), want = o.want && o.want(); if (back) back(); // what it should say, worked out with the same rolls
        player = ent(...at(d), SPR.player, d); dialog = null; menu = null; trainerEv = null; K.rec = []; K.picks = []; K.presses++;
        try { interact(); } catch (e) { F2(`${label}: A press threw ${e.message}`); }
        for (const m of K.rec) K.check(`${a} ${tag}: ${label}`, m); K.pickCheck();
        if (!K.rec.length && !menu && !fadeTo) F2(`${label}: A opened nothing`);
        else if (want && JSON.stringify(K.rec[0]) !== JSON.stringify(want)) F2(`${label}: A showed ${JSON.stringify(K.rec[0])}, not its own text ${JSON.stringify(want)}`);
        if (dialog) try { drawDialog(); flushLayer(); } catch (e) { F2(`${label}: drawing its dialog threw ${e.message}`); }
        K.rec = null; dialog = null; menu = null; trainerEv = null; tcView = null;
      };
      for (const n of npcs.slice()) { press(n.trainer ? `trainer ${n.trainer}` : `NPC${n.act ? ' ' + n.act : ''} at (${n.x},${n.y})`, n.x, n.y);
        if (!n.trainer && !n.act) press(`NPC at (${n.x},${n.y}), second talk`, n.x, n.y); } // lines taken in turn give a second thought
      for (const s of signs) press(`sign at (${s.x},${s.y})`, s.x, s.y);
      for (const r of A.reads || []) press(`readable object at (${r.x},${r.y})`, r.x, r.y, undefined, { reach: true, want: () => typeof r.text === 'function' ? r.text() : r.text });
      for (const bd of buildings) if (!bd.enter && !bd.home && !bd.healer && !bd.shop) press(`door of ${bd.art} at (${bd.door})`, bd.door[0], bd.door[1], ['up']);
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
        if (map[y][x] === 'N') press(`notice board at (${x},${y})`, x, y);
        for (const [dx, dy] of Object.values(DIRS)) { const nx = x + dx, ny = y + dy; if (inside(nx, ny)) continue;
          let r; try { r = A.exit(nx, ny); } catch (e) { F2(`exit(${nx},${ny}) threw ${e.message}`); continue; } if (typeof r === 'string') K.check(`${a} ${tag}: closed road at (${nx},${ny})`, [r]); }
      }
      // doors that open by the clock or by progress, nobody forced present (forcing everyone opens some): closed shows the note, open warps
      const timed = buildings.filter(bd => { const g = Object.getOwnPropertyDescriptor(bd, 'enter'); return g && g.get; });
      const both = () => timed.every(bd => { const s = K.timed[`${a} door ${bd.door}`]; return s && s.open && s.closed; }), q0 = quests;
      for (const busy of timed.length ? [false, true] : []) { if (busy) quests = Object.fromEntries(Object.keys(DATA.quests).map(k => [k, 'active'])); // then with every quest waiting on its person
      for (const t of K.hours) { if (both()) break; // each door seen both ways
        window.MC_DATE = t; enter(false);
        for (const bd of timed) { const k = `${a} door ${bd.door}`, seen = K.timed[k] = K.timed[k] || {}, [x, y] = [bd.door[0], bd.door[1] + 1], to = bd.enter;
          if (!pass(x, y) || seen[to ? 'open' : 'closed']) continue; seen[to ? 'open' : 'closed'] = t; K.doors++;
          if (!to) { press(`${k}, closed at ${t}`, bd.door[0], bd.door[1], ['up'], { want: () => bd.text }); continue; }
          if (!AREAS[to[0]] || !AREAS[to[0]].map[to[2]] || SOLID[AREAS[to[0]].map[to[2]][to[1]]]) { F2(`${k}, open at ${t}: leads to ${to}, not a free tile`); continue; }
          home(); player = ent(x, y, SPR.player, 'up'); press(`${k}, open at ${t}`, bd.door[0], bd.door[1], ['up']); __frames(40);
          if (areaName !== to[0] || player.x !== to[1] || player.y !== to[2]) F2(`${k}, open at ${t}: A led to ${areaName} (${player.x},${player.y}), not ${to}`);
          window.MC_DATE = t; enter(false); } } }
      quests = q0; window.MC_DATE = K.date; enter(true); home(); say(['SMOKE TEST']); // live frames next: the real loop draws the area with a dialog up (so nothing walks or battles)
    };
    K.end = () => { for (const [k, s] of Object.entries(K.timed)) for (const w of ['closed', 'open']) if (!s[w]) F(`${k}: never ${w} at any hour of the first week of each month (every weekday in every month) or launch, in a new game, with every badge or with every quest under way, so it was not tried ${w}`); };
  }, [LONG, LIST_LONG]);
  await p.evaluate(() => SMOKE.data());
  const most = await p.evaluate(() => Object.keys(BADGES).length);
  const badgeFails = badgeCounts().filter(([, n]) => n > most && n < 99).map(([at, n, ln]) => `${at}: waits for ${n} badges, but the game has ${most}: ${ln.slice(0, 120)}`);
  const areas = await p.evaluate(() => Object.keys(AREAS));
  for (const night of [false, true]) {
    await p.evaluate(n => { SMOKE.state(n); SMOKE.boards(n ? 'night' : 'day'); }, night);
    for (const a of areas) {
      cur = `${a} ${night ? 'night' : 'day'}`;
      const e = await p.evaluate(([a, tag]) => { const e0 = __errs.length; SMOKE.area(a, tag); __frames(3); return __errs.slice(e0); }, [a, night ? 'night' : 'day']);
      for (const m of e) errs.push(`${cur}: ${m}`);
    }
  }
  await p.evaluate(() => SMOKE.end());
  const K = await p.evaluate(() => ({ fails: SMOKE.fails, presses: SMOKE.presses, alts: SMOKE.alts, doors: SMOKE.doors, long: [...SMOKE.long] }));
  await b.close();
  if (LIST_LONG) { console.log(JSON.stringify(K.long.sort(), null, 1)); process.exit(0); }
  const all = [...new Set(K.fails)].concat(badgeFails, [...new Set(errs)].map(e => 'page error: ' + e));
  for (const f of all.slice(0, 80)) console.log('FAIL ' + f);
  if (all.length > 80) console.log(`... and ${all.length - 80} more`);
  const n = `${areas.length} areas x 2 states, ${K.presses} A presses, ${K.doors} timed-door states, ${K.alts} data alts`;
  console.log(all.length ? `SMOKETEST FAILED: ${all.length} problem(s) (${n})` : `SMOKETEST PASSED (${n})`);
  process.exit(all.length ? 1 : 0);
})().catch(e => { console.error('SMOKETEST ERROR:', e); process.exit(2); });

#!/usr/bin/env node
// Overworld talk test: the field version of shoptest. Loads the real game in headless Chromium and, in every area,
// faces every NPC (trainers beaten), sign, building door, item sack, hidden item, PC, region map, sim terminal and notice board and
// presses A (across the counter for Inn staff). Each must answer (text, menu, screen or warp) with no page error,
// and the player must get control back: once reading the text with A and backing out of menus with B, once with B
// only (UI rule: B always backs out). It also checks that what answers is the thing on that tile: signs, locked
// buildings, NPCs and beaten trainers must show their own first line (worked out inside the same press, so a line picked by
// chance is compared with the same pick), pickups must add their item, the PC, wall map and terminal must open their
// screens, and a notice board must list that place's own notices (or show its own posted text), show a notice's text on A
// and go back with B, then out. Then every quest in quests.json is played through by talking: start it, check it pays
// nothing early, meet its goal (show / give / deliver / witness), finish it, and check the reward arrives exactly once and the
// quest log shows it done. (Quest state across save + reload is covered by savetest.js.)
// The game loop runs on a test-driven clock (requestAnimationFrame stepped by the test), so every key press lands on a
// known frame and nothing waits on wall time. Usage: node tools/talktest.js [webDir]   -> exit 1 on any failure.
'use strict';
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }
const WEB = path.resolve(process.argv[2] || path.join(__dirname, '..', 'web'));

// runs in the page before the game: test-driven frames, key presses, and a name for whatever screen has the input
function harness() {
  let q = [], now = 0; window.requestAnimationFrame = f => q.push(f); performance.now = () => now;
  window.__errs = [];
  window.__frames = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; const c = q; q = []; for (const f of c) try { f(now); } catch (e) { __errs.push(e.message); q.push(loop); } } };
  window.__press = (k, n = 1) => { for (let i = 0; i < n; i++) { keys[k] = 1; __frames(1); keys[k] = 0; __frames(1); for (let j = 0; j < 60 && (fadeTo || encFlash); j++) __frames(1); } };
  window.__where = () => fadeTo ? 'fading' : scene === 'title' ? 'title' : dialog ? 'dialog' : card ? 'summary'
    : indexView ? 'index' : scopeView ? 'scope' : tcView ? (tcView.map ? 'region map' : tcView.quests ? 'quests' : 'trainer card')
    : menu ? 'menu:' + menu.items[0].label.trim().split(' ')[0] : pcView ? 'pc' : teamView ? 'team' : scene === 'battle' || encFlash ? 'battle' : 'field';
}

// in the page: a fresh world (all badges, every trainer beaten, no wild monsters), and a way to stand next to a tile
function world() {
  window.spawnWanderer = () => { }; window.tryEncounter = () => false; window.scopeStep = () => false; // nothing interrupts
  window.__fresh = () => { if (!window.__spy) { const S1 = simStep1; simStep1 = function () { const r = S1.apply(this, arguments); window.__sim = !!menu; return r; }; window.__spy = 1; } // the terminal's practice menu opened
    resetWorld(null); scene = 'world'; dialog = menu = fadeTo = card = indexView = scopeView = pcView = teamView = tcView = null; fade = 0;
    badges = Object.keys(BADGES); beaten = Object.keys(DATA.trainers); beatenAt = Object.fromEntries(beaten.map(k => [k, Date.now()])); };
  window.__enter = a => { picked = []; setArea(a); wanderers = []; for (const n of npcs) n.wait = 1e9; }; // NPCs stay home
  const D4 = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const open = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && !SOLID[map[y][x]] && !inBuilding(x, y) && !npcAt(x, y);
  // where to stand to face (x, y): across a counter first for counter staff (how the Inn is used), else any free side
  window.__standFor = (x, y, side) => { const n = npcAt(x, y);
    if (n && n.act) for (const [d, [dx, dy]] of Object.entries(D4)) if (tileAt(x - dx, y - dy) === 'C' && open(x - 2 * dx, y - 2 * dy)) return [x - 2 * dx, y - 2 * dy, d];
    for (const [d, [dx, dy]] of Object.entries(D4)) if ((!side || d === side) && open(x - dx, y - dy)) return [x - dx, y - dy, d];
    return null;
  };
  // a wanderer standing on an item walks off it: try the tiles it can really reach (the game's rules: within its range of
  // home, no tall grass, nothing in the way), nearest first, until the player has somewhere to stand and face the item
  // (another wanderer in the way may take one legal step first)
  const wanders = n => n && n.r && !n.act && !n.trainer, legal = (n, a, b) => open(a, b) && tileAt(a, b) !== ',' && Math.abs(a - n.home[0]) + Math.abs(b - n.home[1]) <= n.r;
  const walkOff = (n, x, y) => { const seen = new Set([x + ',' + y]), q = [[x, y]];
    while (q.length) { const [cx, cy] = q.shift();
      for (const [dx, dy] of Object.values(D4)) { const a = cx + dx, b = cy + dy;
        if (seen.has(a + ',' + b) || !legal(n, a, b)) continue;
        seen.add(a + ',' + b); q.push([a, b]); [n.x, n.y] = [a, b]; if (__standFor(x, y)) return true; } }
    [n.x, n.y] = [x, y]; return false; };
  window.__stepAside = (x, y) => { const n = npcAt(x, y); if (!wanders(n) || walkOff(n, x, y)) return;
    for (const o of npcs) if (o !== n && wanders(o)) { const at = [o.x, o.y];
      for (const [dx, dy] of Object.values(D4)) { const a = at[0] + dx, b = at[1] + dy; if (!legal(o, a, b)) continue;
        [o.x, o.y] = [a, b]; if (walkOff(n, x, y)) return; [o.x, o.y] = at; } } };
  window.__place = (x, y, d) => { for (const k in keys) keys[k] = 0; player = ent(x, y, SPR.player, d); buddy = ent(x, y, buddyArt(), d); chain = false; turnT = 0; };
  // what interact() would answer for the tile in front of (x, y, d): mirrors its order
  window.__answerer = (x, y, d) => { const [dx, dy] = D4[d], fx = x + dx, fy = y + dy, n = npcAt(fx, fy);
    if (n) return n; const s = signs.find(s => s.x === fx && s.y === fy); if (s) return s; const b = buildings.find(b => b.door[0] === fx && b.door[1] === fy); if (b) return b;
    const m = tileAt(fx, fy) === 'C' && npcAt(fx + dx, fy + dy); return m && m.act ? m : 'tile'; }; // only counter staff talk across
  // every interactable in the current area: [kind, label, x, y, object or null, pickup key / tile, item]
  window.__targets = () => {
    const out = [], name = n => n.trainer ? `trainer ${n.trainer}` : n.act ? `NPC (${n.act})` : `NPC "${String(n.text[0] && n.text[0][0]).slice(0, 30)}"`;
    for (const n of npcs) out.push(['npc', name(n), n.x, n.y, n]);
    for (const s of signs) out.push(['sign', `sign "${String(s.text && s.text[0]).slice(0, 30)}"`, s.x, s.y, s]);
    for (const b of buildings) if (b.door) out.push(['door', `door of ${b.art}`, b.door[0], b.door[1], b]);
    for (const [k, id] of Object.entries(DATA.pickups)) { const [a, xy] = k.split(':'); if (a === areaName) { const [x, y] = xy.split(',').map(Number); out.push(['item', `item sack (${id})`, x, y, null, k, id]); } }
    for (const [k, id] of Object.entries(DATA.hiddenPickups)) { const [a, xy] = k.split(':'); if (a === areaName) { const [x, y] = xy.split(',').map(Number); out.push(['hidden', `hidden item (${id})`, x, y, null, k, id]); } }
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = map[y][x]; if (t === 'Q' || t === 'G' || t === 'V' || t === 'N') out.push(['tile', { Q: 'PC', G: 'region map', V: 'sim terminal', N: 'notice board' }[t], x, y, null, t]); }
    return out;
  };
  // what a thing should say is worked out inside the A press itself, just before it answers, with the rolls the answer then
  // uses (and its flags and turn counters put back), so a line picked by chance is compared with the same pick
  window.__expect = null;
  const hook = () => { if (window.__hooked) return; window.__hooked = 1; const I0 = interact; // the game is loaded by the first press
  interact = function () { const e = __expect; if (!e) return I0.apply(this, arguments); __expect = null;
    const R0 = Math.random, seed = 1 + Math.floor(R0() * 2147483645), f0 = JSON.stringify(flags), c0 = JSON.stringify(cityTalks); let s = seed;
    Math.random = () => (s = s * 16807 % 2147483647) / 2147483647;
    try { try { e.lines = e.f(); } catch (x) { e.lines = null; } s = seed; flags = JSON.parse(f0); for (const k in cityTalks) delete cityTalks[k]; Object.assign(cityTalks, JSON.parse(c0));
      return I0.apply(this, arguments); } finally { Math.random = R0; } }; };
  // a notice board: A must list this place's own notices (an Inn's stack, a route post's forecast and night list), A on one
  // must show its text, B must go back to the list and B again to the field. Returns what went wrong, or null
  window.__board = (x, y, d) => {
    hook(); __place(x, y, d); const bx = x + DIRS[d][0], by = y + DIRS[d][1], k = INN_OF[areaName], A = AREA, e0 = __errs.length;
    const rd = A.reads && A.reads.find(r => r.x === bx && r.y === by); // a board with its own posted text answers with that
    if (rd) { const e = { f: () => typeof rd.text === 'function' ? rd.text() : rd.text }; window.__expect = e; __press('a'); window.__expect = null;
      const line = dialog && dialog.pages[0][0], first = e.lines && wrap(e.lines[0], 144)[0];
      for (let i = 0; i < 20 && __where() === 'dialog'; i++) __press('b');
      return line !== first ? `A shows ${JSON.stringify(line)}, not its posted text ${JSON.stringify(first)}` : __where() !== 'field' ? `B leaves '${__where()}', not the field` : null; }
    const e = { f: () => k ? innNotices(k) : A.route && !A.indoor ? [{ t: 'FORECAST', x: innForecast(areaName) }, { t: 'OUT TONIGHT', x: innTonight(areaName) }] : [] };
    window.__expect = e; __press('a'); window.__expect = null; const W = __where(), list = e.lines || []; // the expected notices, picked inside the press with its rolls
    if (!list.length) return W === 'dialog' ? null : `A with nothing posted shows '${W}', not a dialog`;
    if (W === 'field') return 'A does nothing';
    const got = menu ? menu.items.slice(1).map(i => i.label) : [], want = list.map(n => n.t);
    if (JSON.stringify(got) !== JSON.stringify(want)) return `A lists ${JSON.stringify(got)}, not this place's notices ${JSON.stringify(want)}`;
    __press('a'); const line = dialog && dialog.pages[0][0], first = wrap(list[0].x[0], 144)[0];
    if (line !== first) return `A on "${want[0]}" shows ${JSON.stringify(line)}, not its text ${JSON.stringify(first)}`;
    __press('b'); if (!menu || dialog || menu.items[menu.i].label !== want[0]) return `B in a notice leaves '${__where()}', not the list on "${want[0]}"`;
    __press('b'); if (__where() !== 'field') return `B in the list leaves '${__where()}', not the field`;
    return __errs.length > e0 ? `page error: ${__errs[e0]}` : null;
  };
  // A, then get back to the field: mode 'read' = A through text and B out of menus, 'b' = B only
  window.__talk = (x, y, d, mode) => {
    hook(); __place(x, y, d); const a0 = areaName, e0 = __errs.length; __press('a');
    const line = dialog ? dialog.pages[0][0] : null, first = __where(), moved = areaName !== a0 || player.x !== x || player.y !== y, seen = [first];
    let k = 0; for (; k < 80 && __where() !== 'field'; k++) { __press(mode === 'read' && __where() === 'dialog' ? 'a' : 'b'); seen.push(__where()); }
    return { line, first, moved, stuck: __where() !== 'field', at: __where(), errs: __errs.slice(e0), trail: [...new Set(seen)].join(' > ') };
  };
}

(async () => {
  const b = await chromium.launch(), fails = [], t0 = Date.now();
  const p = await b.newPage({ viewport: { width: 480, height: 432 } }), perr = []; p.on('pageerror', e => perr.push(e.message));
  await p.addInitScript(harness); await p.addInitScript(world);
  await p.addInitScript(() => { window.MC_DATE = '2026-01-09T12:00:00'; }); // the test's clock: Friday 9 January 2026, noon, a day with no launch
  await p.goto('file://' + path.join(WEB, 'index.html'));
  await p.waitForFunction(() => typeof __frames === 'function' && typeof SPR !== 'undefined' && SPR.player && (__frames(2), scene === 'title' && !!menu), null, { timeout: 15000, polling: 20 });

  // 1. every interactable answers A and gives control back
  const areas = await p.evaluate(() => Object.keys(AREAS)); let n = 0;
  for (const a of areas) {
    const r = await p.evaluate(a => {
      __fresh(); __enter(a); const bad = [], T = __targets();
      T.forEach(([kind, label, x, y], i) => {
        for (const mode of ['read', 'b']) {
          __fresh(); __enter(a); const t = __targets()[i], at = `${a}: ${label} at (${x},${y})`;
          if (kind === 'item' || kind === 'hidden') __stepAside(x, y); // someone who wanders may be standing on it: they walk off, as they do in play
          const st = kind === 'door' ? __standFor(x, y, 'up') : __standFor(x, y);
          if (!st) { if (mode === 'read') bad.push(`${at}: no free tile to stand on and face it`); return; }
          const who = __answerer(...st);
          if (t[4] && who !== t[4]) { if (mode === 'read') bad.push(`${at}: A here is answered by ${who.trainer ? 'trainer ' + who.trainer : npcs.includes(who) ? 'an NPC on the same tile' : signs.includes(who) ? 'a sign on the same tile' : 'something else'}`); return; }
          const [, , , , obj, key, id] = t, had = bag[id] || 0; window.__sim = false;
          const tr = obj && obj.trainer && DATA.trainers[obj.trainer]; // a beaten trainer opens with the after line or one of its alternates
          const e = { f: () => obj && (tr ? [tr.after].concat((tr.afterAlt || []).map(v => v.lines)).map(L => `${tr.name}: "${L[0]}"`) // what it should say first
            : kind === 'npc' ? !obj.act && obj.text[0] : kind === 'sign' || !(obj.enter || obj.home || obj.healer || obj.shop) ? obj.text : null) };
          window.__expect = e; const r = __talk(...st, mode), how = mode === 'read' ? 'reading with A' : 'B only', lines = e.lines; window.__expect = null;
          const says = Array.isArray(lines) && typeof lines[0] === 'string' ? (tr ? lines : lines.slice(0, 1)).map(l => wrap(l, 144)[0]) : null;
          if (r.errs.length) bad.push(`${at}: page error (${how}): ${r.errs[0]}`);
          else if (r.first === 'field' && !r.moved) bad.push(`${at}: A does nothing`);
          else if (r.stuck) bad.push(`${at}: stuck on '${r.at}' (${how}): ${r.trail}`);
          else if (says && !says.includes(r.line)) bad.push(`${at}: A shows ${JSON.stringify(r.line)}, not its own line ${JSON.stringify(says[0])}`);
          // pickups and terminals: the right thing answered
          else if ((kind === 'item' || kind === 'hidden') && !(picked.includes(key) && bag[id] === had + 1)) bad.push(`${at}: A did not pick it up (${how}): ${r.trail}`);
          else if (key === 'Q' && !/\bpc\b/.test(r.trail) || key === 'G' && !r.trail.includes('region map') || key === 'V' && mode === 'read' && !window.__sim) bad.push(`${at}: A did not open it (${how}): ${r.trail}`);
          else if (key === 'N' && mode === 'read') { __fresh(); __enter(a); const m = __board(...st); if (m) bad.push(`${at}: ${m}`); }
        }
      });
      return { bad, n: T.length };
    }, a);
    fails.push(...r.bad); n += r.n;
  }

  // 2. every quest, played by talking: start, nothing early, goal, finish, paid exactly once, log says done
  const quests = await p.evaluate(() => { const S0 = say; window.__said = []; say = function (m) { __said.push(m); return S0.apply(this, arguments); }; return Object.keys(DATA.quests); }); // __said: what each talk says
  for (const id of quests) {
    const bad = await p.evaluate(id => {
      const q = DATA.quests[id], bad = [], F = m => bad.push(`quest ${id}: ${m}`);
      __fresh(); money = 0; bag = {}; quests = {}; window.MC_ALLNPCS = true; // people with hours (residents) are in, whatever the clock says
      if (q.needs) { quests = { [q.needs]: 'active' }; __enter(q.npc.area); if (npcs.some(n => n.act === 'quest:' + id)) F(`${q.npc.name} offers it before '${q.needs}' is done`);
        quests = { [q.needs]: DATA.quests[q.needs].type === 'deliver' ? 'delivered' : 'done' }; __enter(q.npc.area); if (!npcs.some(n => n.act === 'quest:' + id)) F(`${q.npc.name} does not offer it once '${q.needs}' is ${quests[q.needs]}`);
        quests = { [q.needs]: 'done' }; } // a chain: opens once the earlier quest's goal is met (a delivery: delivered); played with it finished
      // a resident quest person is whoever lives on that tile, and is away whenever they are
      for (const [who, act] of [[q.npc, 'quest:'], [q.to, 'qto:']]) if (who && who.resident) { const t = AREAS[who.area].npcs.find(n => n[1] === who.x && n[2] === who.y && !n[4]);
        if (!t || t[0] !== who.sprite) { F(`${who.name} is marked resident, but no ${who.sprite} lives at ${who.area} (${who.x},${who.y})`); continue; }
        const L0 = t.length, o0 = t[5]; t[5] = Object.assign({}, o0, { when: () => false }); window.MC_ALLNPCS = false; __enter(who.area);
        if (npcs.some(n => n.act === act + id)) F(`${who.name} is in ${who.area} while the resident who plays them is away`);
        t[5] = o0; t.length = L0; window.MC_ALLNPCS = true; }
      if (q.type === 'witness') { if (q.when.flag) delete flags[q.when.flag]; if (q.when.seen) seen = DATA.species.map(s => s.id).slice(0, q.when.seen - 1); // one short of what it waits on
        if (cond(q.when)) F('its goal is met before it happens'); }
      if (q.type === 'show') { team = team.filter(m => m.id !== q.species); if (!team.length) team.push(newMon(q.species === 1 ? 3 : 1, 5)); } // not the one it asks to see
      const purse = () => JSON.stringify([money, bag]), p0 = purse();
      const said = __said, talk = (who, act, stay) => { if (!stay) __enter(who.area); const n = npcs.find(n => n.act === act); said.length = 0;
        if (!n) { F(`nobody in ${who.area} plays '${act}'`); return false; }
        const st = __standFor(n.x, n.y); if (!st) { F(`no free tile next to ${who.name} (${n.x},${n.y})`); return false; }
        if (__answerer(...st) !== n) { F(`${who.name} at (${n.x},${n.y}) shares a tile; A gets someone else`); return false; }
        const r = __talk(...st, 'read'); if (r.errs.length) F(`page error talking to ${who.name}: ${r.errs[0]}`); else if (r.stuck) F(`stuck on '${r.at}' after talking to ${who.name}`);
        return !r.errs.length && !r.stuck; };
      if (q.needs && DATA.quests[q.needs].type === 'deliver' && DATA.quests[q.needs].to.area === q.npc.area) { // the earlier parcel goes to someone beside them:
        quests = { [q.needs]: 'active' }; talk(DATA.quests[q.needs].to, 'qto:' + q.needs); // hand it over, and without leaving the area
        if (!npcs.some(n => n.act === 'quest:' + id)) F(`${q.npc.name} does not offer it straight after '${q.needs}' is delivered beside them`);
        const P = DATA.quests[q.needs]; if (q.to && q.to.name === P.npc.name) { // both under way, as a player goes: take this one, deliver it, then report the earlier one to the same person
          talk(q.npc, 'quest:' + id, true); talk(q.to, 'qto:' + id); talk(q.to, 'qto:' + id, true);
          if (quests[id] !== 'delivered' || quests[q.needs] !== 'done') F(`${P.npc.name} cannot take the news on '${q.needs}' just after '${id}' is handed to them (${quests[q.needs]}, ${quests[id]})`); }
        money = 0; bag = {}; quests = { [q.needs]: 'done' }; }
      if (q.to) { const ok = talk(q.to, 'qto:' + id); if (purse() !== p0 || quests[id]) return F(`${q.to.name} changed something before the quest started`), bad;
        if (q.to.resident && ok && (!said[0] || said[0][0].startsWith(`${q.to.name}: "`))) F(`${q.to.name} did not say their own lines before there was anything for them`); }
      if (!talk(q.npc, 'quest:' + id)) return bad;
      if (quests[id] !== 'active') return F(`talking to ${q.npc.name} did not start it (state ${quests[id]})`), bad;
      const own = m => m && m[0] && !m[0].startsWith(`${q.npc.name}: "`); // a resident's own lines carry no name
      if (q.npc.resident && !(own(said[0]) && said[0].includes(`New quest: ${q.title}!`))) F(`${q.npc.name} did not say their own lines before offering it`);
      if (purse() !== p0) return F(`starting it paid ${purse()} up front`), bad;
      talk(q.npc, 'quest:' + id);
      if (quests[id] !== 'active' || purse() !== p0) return F('talking again before the goal changed something'), bad;
      const r = q.reward, want = (m0, b0) => { const b = Object.assign({}, b0); if (r.item) b[r.item] = (b[r.item] || 0) + (r.n || 1); return JSON.stringify([m0 + (r.money || 0), b]); };
      let expect;
      if (q.type === 'deliver') {
        talk(q.to, 'qto:' + id);
        if (quests[id] !== 'delivered') return F(`handing the parcel to ${q.to.name} did not count (state ${quests[id]})`), bad;
        if (purse() !== want(0, {})) F(`delivery paid ${purse()} instead of the reward`);
        expect = purse(); talk(q.to, 'qto:' + id); if (purse() !== expect) F(`${q.to.name} paid again`);
      } else {
        if (q.type === 'show') team.push(newMon(q.species, 30)); else if (q.type === 'give') giveItem(q.item, 1); // the given item is handed over again
        else { if (q.when.flag) flags[q.when.flag] = 1; if (q.when.seen) seen = DATA.species.map(s => s.id).slice(0, q.when.seen); } // witness: it happens
        expect = want(0, {});
      }
      talk(q.npc, 'quest:' + id);
      if (quests[id] !== 'done') return F(`finishing with ${q.npc.name} did not complete it (state ${quests[id]})`), bad;
      if (purse() !== expect) F(`reward wrong: have ${purse()}, expected ${expect}`);
      talk(q.npc, 'quest:' + id); const a1 = said[0]; talk(q.npc, 'quest:' + id, true); const a2 = said[0]; if (q.to) talk(q.to, 'qto:' + id);
      if (purse() !== expect || quests[id] !== 'done') F(`talking to ${q.npc.name}${q.to ? ' or ' + q.to.name : ''} after it was done paid again or changed it`);
      if (q.npc.resident && !(!own(a1) && own(a2))) F(`once it was done, ${q.npc.name} did not take turns between the quest's lines and their own`);
      const row = questRows().find(x => x.title === q.title); if (!row || !row.done) F('quest log does not show it as done');
      const e0 = __errs.length; tcView = { quests: true }; __frames(2); tcView = null; if (__errs.length > e0) F(`quest log threw: ${__errs[e0]}`);
      return bad;
    }, id);
    fails.push(...bad);
  }

  // 2b. sharing a name does not make two quest people one person (only the data's `person` does): one who is finished with
  // their quest never takes up a quest waiting on the other, whatever that quest needs being in hand
  fails.push(...await p.evaluate(() => { const bad = [], roles = Object.entries(DATA.quests).flatMap(([id, q]) => [[id, q.npc, 'quest:'], ...(q.to ? [[id, q.to, 'qto:']] : [])]);
    for (const [a, r1, act] of roles) for (const [b, r2] of roles) { if (a === b || r1.name !== r2.name || (r1.person && r1.person === r2.person)) continue;
      const A = DATA.quests[a], B = DATA.quests[b]; __fresh(); window.MC_ALLNPCS = true; money = 0; bag = {};
      quests = { [a]: r1 === A.to ? 'delivered' : 'done', [b]: r2 === B.npc && B.type === 'deliver' ? 'delivered' : 'active' }; // a finished with r1; b waiting on r2
      if (r2 === B.npc) { if (B.type === 'show') team.push(newMon(B.species, 30)); else if (B.type === 'give') giveItem(B.item, 1);
        else if (B.type === 'witness') { if (B.when.flag) flags[B.when.flag] = 1; if (B.when.seen) seen = DATA.species.map(s => s.id).slice(0, B.when.seen); } }
      const was = JSON.stringify([money, bag, quests]); __enter(r1.area); const n = npcs.find(n => n.act === act + a), st = n && __standFor(n.x, n.y);
      if (!st) { bad.push(`quest ${a}: no ${r1.name} to talk to in ${r1.area}`); continue; }
      __talk(...st, 'read'); if (JSON.stringify([money, bag, quests]) !== was) bad.push(`${r1.name} in ${r1.area} (done with '${a}') took up '${b}', which waits on the ${r2.name} in ${r2.area}`); }
    window.MC_ALLNPCS = false; return bad; }));

  // 3. no quest can be stranded: whenever a quest under way waits on a resident (the recipient while a parcel is carried,
  // otherwise the giver), they are at its spot at every hour of every weekday and month, at 0-8 badges, and at none of
  // their other spots (their other quest spots and QUEST_ALSO); a door into their room is open then too (at every badge count
  // the quest could have been started with: a giver behind a badge-locked door means that badge is held). And with no quest
  // waiting on them (none started, or all done), a quest person is at no more than one of their spots, and not behind a shut door.
  fails.push(...await p.evaluate(() => {
    const bad = [], seenK = new Set(), F = (k, m) => seenK.has(k) || (seenK.add(k), bad.push(m)), B = Object.keys(BADGES).concat(['b5', 'b6', 'b7', 'b8']), D0 = window.MC_DATE;
    const tuple = k => { const [a, xy] = k.split(':'), [x, y] = xy.split(',').map(Number); return AREAS[a] && AREAS[a].npcs.find(n => n[1] === x && n[2] === y && !n[4]); };
    const spots = r => [...new Set(Object.values(DATA.quests).flatMap(q => [q.npc, q.to]).filter(w => w && w.resident && questSame(w, r)).map(w => `${w.area}:${w.x},${w.y}`).concat(QUEST_ALSO[r.person] || []))]; // one person's spots
    const when = dt => `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()]} ${dt.getMonth() + 1}/${dt.getDate()} ${dt.getHours()}:30`;
    const doorTo = (a, nb = 8) => { badges = B.slice(0, nb); for (let h = 0; h < 24; h++) { window.MC_DATE = new Date(2026, 0, 5, h, 30).getTime(); for (const A of Object.values(AREAS)) for (const b of A.buildings || []) { const e = b.enter; if (e && e[0] === a) return b; } } return null; };
    for (const pid of Object.keys(QUEST_ALSO)) { for (const k of QUEST_ALSO[pid]) if (!tuple(k)) F(k, `QUEST_ALSO: nobody for ${pid} lives at ${k}`);
      if (!Object.values(DATA.quests).some(q => [q.npc, q.to].some(w => w && w.person === pid))) F(pid, `QUEST_ALSO: no quest role is the person '${pid}'`); }
    for (const [id, q] of Object.entries(DATA.quests)) for (const st of q.type === 'deliver' ? ['active', 'delivered'] : ['active']) {
      const who = st === 'active' && q.type === 'deliver' ? q.to : q.npc; if (!who.resident) continue; // the others are placed from the data, always
      const here = `${who.area}:${who.x},${who.y}`, t = tuple(here), other = spots(who).filter(k => k !== here).map(k => [k, k.split(':')[0], tuple(k)]), door = AREAS[who.area].indoor ? doorTo(who.area) : null;
      if (!t) { F(here, `quest ${id}: nobody lives at ${here}`); continue; }
      const pre = q.needs ? { [q.needs]: DATA.quests[q.needs].type === 'deliver' ? 'delivered' : 'done' } : {}, tag = `quest ${id} (${st}, waiting on ${who.name})`;
      let nb0 = 0; if (AREAS[q.npc.area].indoor) while (nb0 < 8 && !doorTo(q.npc.area, nb0)) nb0++; // badges needed to have met the giver
      for (let m = 0; m < 12; m++) for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) {
        const dt = new Date(2026, m, 1 + d, h, 30); window.MC_DATE = dt.getTime(); quests = Object.assign({}, pre, { [id]: st });
        for (let nb = 0; nb <= 8; nb++) { badges = B.slice(0, nb);
          if (!npcHere(who.area, t)) F(tag + 'out', `${tag}: not at ${here} on ${when(dt)} with ${nb} badges`);
          for (const [k, a, u] of other) if (u && npcHere(a, u)) F(tag + k, `${tag}: also at ${k} on ${when(dt)} with ${nb} badges`); }
        if (door) for (let nb = nb0; nb <= 8; nb++) { badges = B.slice(0, nb); if (!door.enter) F(tag + 'door', `${tag}: the door into ${who.area} is shut on ${when(dt)} with ${nb} badges`); }
      }
      window.MC_DATE = new Date(2026, 6, 15, 3, 30).getTime(); badges = []; window.MC_ALLNPCS = false; setArea(who.area); // the game places them the same way
      if (!npcs.some(n => n.act === (who === q.to ? 'qto:' : 'quest:') + id)) F(tag + 'set', `${tag}: entering ${who.area} at 3:30 AM does not put them there`);
    }
    const people = [...new Map(Object.values(DATA.quests).flatMap(q => [q.npc, q.to]).filter(w => w && w.resident).map(w => [w.person || w, w])).values()] // one entry per person
      .map(r => [r.name, spots(r).map(k => [k, k.split(':')[0], tuple(k)]).filter(x => x[2]).map(([k, a, t]) => [k, a, t, AREAS[a].indoor ? doorTo(a) : null])]);
    for (const done of [false, true]) for (let m = 0; m < 12; m++) for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) {
      const dt = new Date(2026, m, 1 + d, h, 30); window.MC_DATE = dt.getTime(); quests = done ? Object.fromEntries(Object.keys(DATA.quests).map(k => [k, 'done'])) : {};
      for (let nb = 0; nb <= 8; nb++) { badges = B.slice(0, nb);
        for (const [name, list] of people) { const on = list.filter(([, a, t]) => npcHere(a, t));
          if (on.length > 1) F('two:' + name, `${name}, with no quest waiting on them: at ${on.map(x => x[0]).join(' and ')} at once on ${when(dt)} with ${nb} badges`);
          if (nb === 8) for (const [k, a, , door] of on) if (door && !door.enter) F('shut:' + k, `${name}, with no quest waiting on them: in ${k} behind a shut door on ${when(dt)}`); } }
    }
    window.MC_DATE = D0; quests = {}; return bad;
  }));
  await b.close();
  const u = [...new Set(fails.concat(perr.map(e => 'page error: ' + e)))];
  console.log(u.length ? `TALKTEST FAILED (${u.length})\n` + u.slice(0, 60).join('\n') + (u.length > 60 ? `\n... and ${u.length - 60} more` : '')
    : `TALKTEST PASSED (${n} things to talk to in ${areas.length} areas, ${quests.length} quests, ${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  process.exit(u.length ? 1 : 0);
})().catch(e => { console.error('TALKTEST ERROR:', e); process.exit(2); });

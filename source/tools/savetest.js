#!/usr/bin/env node
// Save compatibility test (CONTRIBUTING rule 4: keep saves compatible). Loads the real game in headless Chromium; for
// every save below it goes through the title screen (CONTINUE), tours every pause-menu screen (INDEX + entries + move
// log, TEAM + every summary page, ITEM/GIVE, BAG, CARD, QUESTS, SCOPE), the PC (every box, a stored monster's summary)
// and SAVE, then CONTINUEs from what it saved and saves again. B must back out one level at a time and never trap you.
//  (a) current format: load -> save keeps every field (team, boxes, bag, money, badges, quests, Index, moves seen,
//      trainers, scope, follower, position); a second load changes nothing; the SOUND setting survives a restart
//  (b) older saves: the current save with each field the loader defaults deleted (one at a time), plus two legacy
//      shapes rebuilt from the migrations in loadMonsters (pods, retired items and pickup spots, no IVs, frz, a single
//      ability, 4 moves). They must load, keep the team / money / bag / Index, and come out in the current format
//  (c) edge states: empty bag, one monster, all fainted, full PC (8 x 30), everything maxed
//  (d) moved maps: a save on a wandering NPC's home tile, on a tile that is now blocked, in an area that no longer
//      exists, or off the map lands the player on a walkable tile
//  (e) unreadable and broken saves: CONTINUE is greyed out, or a load that fails lands back on the title with it greyed
//      out; the title never freezes, the save text is untouched, and START, SAVE, TITLE bring CONTINUE back
//  (f) odd saves the loader recovers (no follower position, a pre-v4 trail save, no dir, IVs without EVs, no box list,
//      unusable HP or healing values, one missing stat, an empty party with boxed monsters): must load and play,
//      including the first passive-healing tick; and flags that are not a plain object (a number, a list, null, text),
//      which must load, take an A press and a step, and re-save as a plain object
//  (g) the field journal: with the clock set back and forth between visits, each date and each launch counts once;
//  (h) a journal whose lists have the wrong shape is mended as the save loads, and a step and an A press do not throw
//  (i) the world is built from the save: CONTINUE in an area whose people depend on badges and quests under way must
//      place the people the save's progress places, and the journal notes the area (it used the session left behind)
//  (j) saves made in every room the owner's v0.47.1 build lacks: the old position fields name an area it has and a free
//      tile outside the room's door, `room` holds the real place; this build loads them back into the room, and dropping
//      `room` (as an earlier build does when it saves) wakes the player outside the door. One goes through the title.
//  (k) flags the game counts with (the ranch hand's line counter, launches seen) holding a value it never writes: they
//      must load, answer or count, and re-save as whole numbers
// The game loop runs on a test-driven clock (requestAnimationFrame stepped by the test), so every key press lands on a
// known frame and nothing waits on wall time. Usage: node tools/savetest.js [webDir]   -> exit 1 on any failure.
'use strict';
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }
const WEB = path.resolve(process.argv[2] || path.join(__dirname, '..', 'web'));

// runs in the page before the game: test-driven frames, key presses, and a name for whatever screen has the input
function harness([save, sound, t0]) {
  if (save != null) localStorage.setItem('mc_save', save); else localStorage.removeItem('mc_save');
  if (sound != null) localStorage.setItem('mc_sound', sound); else localStorage.removeItem('mc_sound');
  let q = [], now = 0; window.requestAnimationFrame = f => q.push(f); performance.now = () => now;
  let later = 0; Date.now = () => t0 + later; window.__later = ms => { later += ms; }; // passive healing runs on Date.now: the test's clock, never the host's
  window.__errs = [];
  window.__frames = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; const c = q; q = []; for (const f of c) try { f(now); } catch (e) { __errs.push(e.message); q.push(loop); } } };
  window.__pick = label => { const hit = () => !!menu && (typeof label === 'string' ? menu.items[menu.i].label === label : label.test(menu.items[menu.i].label));
    for (let k = 0, n = menu ? menu.items.length : 0; k < n && !hit(); k++) __press('down'); return hit(); }; // by label (exact, or a pattern), real presses
  window.__press = (k, n = 1) => { for (let i = 0; i < n; i++) { keys[k] = 1; __frames(1); keys[k] = 0; __frames(1); for (let j = 0; j < 60 && fadeTo; j++) __frames(1); } }; // down one frame, up one frame, let any fade finish
  window.__where = () => fadeTo ? 'fading' : scene === 'title' ? (menu ? 'title' : 'title (no menu)') : dialog ? 'dialog' : card ? 'summary'
    : indexView ? (indexView.detail ? 'index entry' : indexView.tab ? 'move log' : 'index') : scopeView ? (scopeView.setup ? 'scope setup' : 'scope')
    : tcView ? (tcView.map ? 'region map' : tcView.quests ? 'quests' : tcView.journal ? 'journal' : 'trainer card') : menu ? (menu.clock ? 'pause menu' : 'menu:' + menu.items[0].label.trim().split(' ')[0])
    : pcView ? 'pc' : teamView ? 'team' : scene === 'battle' || encFlash ? 'battle' : 'field';
}

// the v0.47.1 save format, field by field. Kept literal on purpose: a field added later is missing here, like in a real
// old save. Values (abilities, max HP, PP) come from today's data.
function fixture() {
  const mon = (id, lv, x = {}) => {
    const mv = learnset(id, lv), m = Object.assign({ id, lv, xp: lv ** 3 + 11, moves: mv.map(k => ({ id: k, pp: MOVES[k].pp })), status: null, hp: 0,
      iv: { hp: 31, atk: 7, def: 19, spa: 0, spd: 25, spe: 12 }, ev: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 }, nature: NATURE_IDS[(id * 7 + lv) % 25],
      gender: SPECIES[id].female == null ? null : lv % 2 ? 'M' : 'F', abils: rollAbils(id, SPECIES[id].abilities.slice(0, abilN(id))), known: mv.slice() }, x);
    if (!('hp' in x)) m.hp = maxHp(m); return m;
  };
  const hold = Object.keys(ITEMS).find(k => ITEMS[k].effect.kind === 'hold'), seed = Object.keys(ITEMS).find(k => ITEMS[k].effect.kind === 'teach');
  const team = [mon(1, 18), mon(9, 24, { comp: true, item: hold }), mon(11, 30, { hp: 0 }), mon(3, 9, { status: 'brn' }), mon(10, 14)];
  const storage = [mon(5, 6, { box: 0 }), mon(7, 12, { box: 0 }), mon(20, 21, { box: 3 }), mon(29, 33, { box: 7 })];
  const all = team.concat(storage), pk = Object.keys(DATA.pickups), hp = Object.keys(DATA.hiddenPickups);
  // the field journal's record, part filled; 'atlantis' and the person at 99,99 are no longer in the game
  const journal = { places: ['town', 'center', 'trail', 'town_green', 'atlantis'], met: { town: [AREAS.town.npcs[0][1] * 100 + AREAS.town.npcs[0][2], 9999], atlantis: [505] },
    read: { town: [AREAS.town.signs[0].x * 100 + AREAS.town.signs[0].y] }, wx: ['clear', 'rain'], glow: [], hours: 4095, seasons: 1, days: 3, day: '2026-1-1',
    boards: 2, boardDay: '2026-1-1', steps: 1234, chats: 5, rainChat: 1, dayList: [20454], boardList: [20454], launchList: [], launches: 0 }; // 20454: the day number of 2026-1-1
  setArea('trail'); const [x, y] = AREA.start, [bx, by] = [[x, y + 1], [x, y - 1], [x - 1, y], [x + 1, y]].find(([a, b]) => !SOLID[map[b][a]] && !inBuilding(a, b) && !npcAt(a, b));
  return { v: 5, area: 'trail', x, y, dir: 'left', bx, by, // on a route, so SCOPE opens its species list
    team, storage, seen: [1, 3, 5, 7, 9, 10, 11, 20, 29, 2], caught: [1, 3, 5, 7, 9, 10, 11, 20, 29], bag: { seed_pod: 12, herb_salve: 3, [hold]: 1, [seed]: 2 },
    money: 4321, picked: [pk[0], pk[1], hp[0]], scope: { f: { nature: 'brave', gd: 'M', id: 3, iv: { hp: ['>=', 20], atk: ['>=', 0], def: ['=', 31], spa: ['>=', 0], spd: ['>=', 0], spe: ['>=', 0] } } },
    scopeChain: { id: 3, n: 4 }, beaten: ['wren'], beatenAt: { wren: Date.now() - 60000 }, quests: { show_glimmoth: 'done', parcel_beacon: 'delivered', seed_frost: 'active' },
    movesSeen: [...new Set(all.flatMap(m => m.known))], badges: ['coquina', 'blossom'], flags: { board_day: '2026-1-1', met: 1, journal }, ts: Date.now() };
}

// tour of every save-dependent screen from the field; returns what went wrong
function tour() {
  const bad = [], P = __press, W = __where;
  const is = (want, what) => { const w = W(), ok = typeof want === 'function' ? want(w) : w === want; if (!ok) bad.push(`${what}: expected ${want.label || want}, got ${w}`); return ok; };
  const menuWith = label => Object.assign(() => !!menu && !menu.clock && !dialog && menu.items.some(i => i.label === label), { label: `a menu with ${label}` });
  const until = (want, k, n) => { for (let i = 0; i < n && W() !== want; i++) P(k); };
  const field = what => { until('field', 'b', 40); return is('field', `${what}: B back to the field`); };
  const pick = (label, where) => __pick(label) || (bad.push(`${where} has no ${label}`), false); // by label, so a new menu entry moves nothing
  const pause = label => { P('start'); if (!is('pause menu', 'START opens the pause menu') || !pick(label, 'pause menu')) return false; P('a'); return true; };
  if (pause('INDEX') && is('index', 'INDEX')) {
    P('down', 2); P('a'); if (is('index entry', 'INDEX: A on an entry')) { P('down', 45); P('right'); P('up', 3); P('b'); is('index', 'INDEX entry: B'); }
    P('right'); if (is('move log', 'INDEX: > to the move log')) { P('down', 8); P('b'); is('pause menu', 'move log: B'); }
  }
  field('INDEX');
  if (pause('TEAM') && is('team', 'TEAM')) {
    for (let i = 0; i < team.length; i++) {
      P('a'); if (!is(menuWith('SUMMARY'), `TEAM: A on #${i + 1}`)) break;
      pick('SUMMARY', 'TEAM options'); P('a'); if (is('summary', `TEAM #${i + 1}: SUMMARY`)) { for (let p = 0; p < 4; p++) { P('down', 2); P('right'); } P('b'); is('team', `summary of #${i + 1}: B`); }
      P('down');
    }
    P('a'); if (pick('ITEM', 'TEAM options')) P('a'); if (is(menuWith('GIVE'), 'TEAM: ITEM') && pick('GIVE', 'item menu')) { // the item list (or "no items"), then back one level at a time
      P('a'); P('down', 3); P('b'); for (let k = 0; k < 3 && dialog; k++) P('b'); if (is(menuWith('GIVE'), 'GIVE: B back to the item menu')) { P('b'); is('team', 'item menu: B back to TEAM'); } }
    P('b'); is('pause menu', 'TEAM: B');
  }
  field('TEAM');
  if (pause('BAG')) {
    if (Object.keys(bag).some(k => bag[k] > 0)) { if (is(Object.assign(() => !!menu && menu.bag && !dialog, { label: 'the bag' }), 'BAG')) { P('down', menu.items.length + 1); P('b'); is('pause menu', 'BAG: B'); } }
    else { is('dialog', 'BAG (empty)'); until('pause menu', 'b', 3); is('pause menu', 'empty BAG: B'); }
  }
  field('BAG');
  if (pause('CARD') && is('trainer card', 'CARD')) { P('a'); if (is('journal', 'CARD: A (field journal)')) { // < > turns the page, UP / DOWN move the places list and scroll the milestones
    const at = () => ({ page: tcView.page || 0, sel: tcView.sel || 0, top: tcView.top || 0 }), want = (ok, what) => { if (!ok(at())) bad.push(`journal: ${what} (page ${at().page}, row ${at().sel}, scrolled ${at().top})`); };
    want(v => v.page === 0, 'A on the card does not open the first page'); P('right'); want(v => v.page === 1, '> does not turn to the places page');
    P('down', 8); want(v => v.sel === 8 && v.top > 0, 'DOWN x8 does not move the places selection and scroll the list'); P('up', 2); want(v => v.sel === 6, 'UP x2 does not move the selection back');
    P('right'); want(v => v.page === 2 && v.top === 0, '> does not turn to the milestones'); P('down', 3); want(v => v.top === 3, 'DOWN x3 does not scroll the milestones');
    P('right'); want(v => v.page === 0, '> on the last page does not come round to the first'); P('left'); want(v => v.page === 2, '< does not turn back');
    P('b'); is('trainer card', 'journal: B'); } P('b'); is('pause menu', 'CARD: B'); }
  field('CARD');
  if (pause('QUESTS') && is('quests', 'QUESTS')) { P('down', 20); P('up', 2); P('b'); is('pause menu', 'QUESTS: B'); }
  field('QUESTS');
  if (pause('SCOPE')) {
    if (routeTable()) { if (is('scope', 'SCOPE')) { P('a'); P('down', 12); until('pause menu', 'b', 3); is('pause menu', 'SCOPE: B'); } }
    else { is('dialog', 'SCOPE (no wild monsters here)'); until('pause menu', 'b', 3); is('pause menu', 'SCOPE dialog: B'); }
  }
  field('SCOPE');
  pcOpen(); until('pc', 'b', 10);
  if (is('pc', 'PC')) {
    P('down', 7); P('right'); P('r', 8); // team column, then every box
    const m = storage[0];
    if (m) { // a stored monster: WITHDRAW / MOVE / SUMMARY -> summary pages -> back to the PC
      for (let k = 0; k < 8 && pcView.box !== m.box; k++) P('r');
      const i = boxMons(m.box).indexOf(m); P('left', pcView.sel % 6); P('up', Math.floor(pcView.sel / 6)); P('right', i % 6); P('down', Math.floor(i / 6));
      P('a'); if (is(menuWith('WITHDRAW'), 'PC: A on a stored monster')) { if (pick('SUMMARY', 'PC options')) P('a'); if (is('summary', 'PC: SUMMARY')) { P('right', 3); P('b'); is('pc', 'PC summary: B'); } }
    }
    P('b'); is('field', 'PC: B');
  }
  field('PC');
  if (pause('SAVE')) { is('dialog', 'SAVE'); }
  field('SAVE');
  return bad;
}

// canonical JSON: key order never matters
const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x);
const strip = s => { const o = JSON.parse(JSON.stringify(s)); delete o.ts; for (const m of (o.team || []).concat(o.storage || [])) delete m.hpAcc; return o; }; // ts / regen accumulator always move
const same = (a, b) => canon(strip(a)) === canon(strip(b));

(async () => {
  const b = await chromium.launch(), fails = [], t0 = Date.now();
  const F = (tag, m) => fails.push(`${tag}: ${m}`);
  let clock = Date.UTC(2026, 0, 1); // Date.now() in every page: a fixed origin, carried from page to page, moved only by __later
  const shut = async p => { clock = await p.evaluate(() => Date.now()); await p.close(); };
  const open = async (save, sound) => {
    const p = await b.newPage({ viewport: { width: 480, height: 432 } }), perr = []; p.on('pageerror', e => perr.push(e.message));
    await p.addInitScript(harness, [save, sound, clock]); await p.addInitScript(`window.__tour = ${tour}`);
    await p.goto('file://' + path.join(WEB, 'index.html'));
    await p.waitForFunction(() => typeof __frames === 'function' && typeof SPR !== 'undefined' && SPR.player && (__frames(2), scene === 'title' && !!menu), null, { timeout: 15000, polling: 20 });
    return { p, perr };
  };
  // CONTINUE (or START when CONTINUE is greyed out); returns the state the game ends up in
  const boot = async (tag, save, sound, doTour, over, poke) => { // over: HP above today's max is expected (an old save); poke: A and a step straight after loading
    const { p, perr } = await open(save, sound);
    const r = await p.evaluate(([doTour, over, poke]) => {
      const c = menu.items.find(i => i.label === 'CONTINUE'), out = { cont: !!c && !c.disabled, errs: __errs.slice() };
      if (!out.cont) return Object.assign(out, { where: 'title, with CONTINUE greyed out' }); __pick('CONTINUE');
      __press('a'); __frames(30);
      out.where = __where(); out.errs = __errs.slice();
      if (out.where !== 'field' || out.errs.length) return out;
      out.walkable = !blocked(player.x, player.y, player) && player.x >= 0 && player.y >= 0 && player.x < MW && player.y < MH;
      out.pos = [areaName, player.x, player.y];
      __later(5000); __frames(3); if (__errs.length) { out.errs = __errs.slice(); return out; } // first passive-healing ticks
      try { out.hp = team.filter(m => typeof m.hp !== 'number' || !(m.hp >= 0 && (over || m.hp <= maxHp(m))) || 'hpAcc' in m && !Number.isFinite(m.hpAcc)).map(m => `${nameOf(m)} ${JSON.stringify(m.hp)}/${maxHp(m)}`); // HP a number in range
        out.full = team.map(m => m.hp >= maxHp(m));
        out.box = storage.filter(m => m.hp !== maxHp(m) || m.status || m.moves.some(x => x.pp !== MOVES[x.id].pp)).map(nameOf); } // boxes are fully healed
      catch (e) { out.errs = __errs.concat(`working out stats threw: ${e.message}`); return out; }
      if (poke) { // A at whatever is in front, then one step onto open ground: the first things a player does after loading
        __press('a'); for (let k = 0; k < 10 && __where() === 'dialog'; k++) __press('b');
        const free = d => { const x = player.x + DIRS[d][0], y = player.y + DIRS[d][1]; return !blocked(x, y, player) && ![',', 'L'].includes(tileAt(x, y)) && !(AREA.warps || []).some(w => w.x === x && w.y === y); };
        const d = Object.keys(DIRS).find(free), x0 = player.x, y0 = player.y; if (d) { __press(d); __press(d); __frames(20); }
        out.stepped = !!d && (player.x !== x0 || player.y !== y0); out.errs = __errs.slice(); if (out.errs.length) return out; }
      localStorage.removeItem('mc_save'); // from here on, mc_save is only what the game itself saves
      if (doTour) out.tour = __tour();
      else { __press('start'); __pick('SAVE'); __press('a'); __press('b', 2); }
      out.errs = __errs.slice(); out.saved = localStorage.getItem('mc_save');
      return out;
    }, [doTour, !!over, !!poke]);
    r.errs = [...new Set(r.errs.concat(perr))];
    await shut(p);
    if (r.errs.length) F(tag, `page error: ${r.errs.slice(0, 3).join(' | ')}`);
    else if (r.where !== 'field') F(tag, `after the title screen the game is on '${r.where}', not the field`);
    else if (!r.walkable) F(tag, `player loaded onto a blocked tile ${r.pos.join(',')}`);
    if ((r.hp || []).length) F(tag, `HP out of range after loading: ${r.hp.join(', ')}`);
    if ((r.box || []).length) F(tag, `stored monsters not fully healed on load: ${[...new Set(r.box)].join(', ')}`);
    for (const m of r.tour || []) F(tag, m);
    return r;
  };
  const { p: p0 } = await open(null);
  const FIX = await p0.evaluate(`(${fixture})()`); const D = await p0.evaluate(() => ({ ids: Object.keys(ITEMS), species: DATA.species.map(s => s.id), quests: Object.keys(DATA.quests), trainers: Object.keys(DATA.trainers), badges: Object.keys(BADGES), legacyItems: DATA.legacyItems, legacyPickups: DATA.legacyPickups, abil: Object.fromEntries(DATA.species.map(s => [s.id, s.abilities])), female: Object.fromEntries(DATA.species.map(s => [s.id, s.female])), moves: Object.fromEntries(Object.entries(DATA.moves).map(([k, v]) => [k, v.pp])), natures: Object.keys(DATA.natures), learn: Object.fromEntries(DATA.species.map(s => [s.id, s.moves])), baseHp: Object.fromEntries(DATA.species.map(s => [s.id, s.base.hp])), npcHome: AREAS.town.npcs.find(n => !n[4]).slice(1, 3) }));
  await shut(p0);
  const clone = o => JSON.parse(JSON.stringify(o)), mons = s => s.team.concat(s.storage);
  const noIVs = m => { m.hp = m.hp > 0 ? Math.floor(D.baseHp[m.id] * 2 * m.lv / 100) + m.lv + 10 : 0; delete m.iv; delete m.ev; }; // full HP as it was before IVs (the loader's pre-v0.4 formula)
  // a loaded save must come out in today's format
  const complete = (tag, s) => {
    for (const k of ['v', 'area', 'x', 'y', 'dir', 'bx', 'by', 'team', 'storage', 'seen', 'caught', 'bag', 'money', 'picked', 'scopeChain', 'beaten', 'beatenAt', 'quests', 'movesSeen', 'badges', 'flags', 'ts']) if (!(k in s)) F(tag, `re-saved game has no '${k}'`);
    for (const m of mons(s)) {
      const who = `${tag}: monster #${m.id} Lv${m.lv}`;
      if (!m.moves.length || m.moves.length > 6 || m.moves.some(x => !(x.id in D.moves) || !(x.pp >= 0 && x.pp <= D.moves[x.id]))) fails.push(`${who}: bad moves ${JSON.stringify(m.moves)}`);
      for (const k of ['iv', 'ev']) if (!m[k] || ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].some(x => typeof m[k][x] !== 'number')) fails.push(`${who}: bad ${k}`);
      if (!D.natures.includes(m.nature)) fails.push(`${who}: bad nature ${m.nature}`);
      if (!Array.isArray(m.abils) || !m.abils.length || m.abils.some(a => !D.abil[m.id].includes(a))) fails.push(`${who}: bad abilities ${JSON.stringify(m.abils)}`);
      if (D.female[m.id] == null ? m.gender !== null : !['M', 'F'].includes(m.gender)) fails.push(`${who}: bad gender ${m.gender}`);
      if (!Array.isArray(m.known) || m.moves.some(x => !m.known.includes(x.id))) fails.push(`${who}: known moves missing`);
      if ('ability' in m) fails.push(`${who}: still has the retired 'ability' field`);
      if (![null, 'psn', 'brn', 'par', 'slp', 'frb'].includes(m.status)) fails.push(`${who}: status ${m.status}`);
    }
    for (const m of s.storage) if (!(m.box >= 0 && m.box < 8)) F(tag, `stored #${m.id} has box ${m.box}`);
  };
  // what the player had must still be there
  const kept = (tag, before, after, skip = []) => {
    const has = k => k in before && !skip.includes(k);
    const sig = l => (l || []).map(m => `${m.id}/${m.lv}/${m.xp}`);
    if (skip.includes('team')) return; // the party was rebuilt (checked by the caller)
    if (canon(sig(before.team)) !== canon(sig(after.team))) F(tag, `team changed: ${sig(before.team)} -> ${sig(after.team)}`);
    if (canon(sig(before.storage).sort()) !== canon(sig(after.storage).sort())) F(tag, `PC boxes changed (${(before.storage || []).length} -> ${after.storage.length} monsters)`);
    const alive = h => h !== null && typeof h === 'object' || +h > 0; // an unusable HP comes back full
    before.team.forEach((m, i) => { const a = after.team[i]; if (a && alive(m.hp) !== (a.hp > 0)) F(tag, `team #${i + 1} ${m.hp > 0 ? 'fainted' : 'came back'} on load`);
      const st = m.status === 'frz' ? 'frb' : m.status || null; if (a && a.status !== st) F(tag, `team #${i + 1} status ${m.status} came back as ${a.status}`); }); // v0.12: frz -> frb
    for (const k of ['seen', 'caught', 'badges', 'quests', 'beaten', 'money', 'scopeChain', 'flags']) if (has(k) && canon(before[k]) !== canon(after[k])) F(tag, `'${k}' changed: ${canon(before[k])} -> ${canon(after[k])}`);
    if (has('bag')) { const want = {}; for (const [k, n] of Object.entries(before.bag)) { const id = D.legacyItems[k] || k; want[id] = (want[id] || 0) + n; }
      if (canon(want) !== canon(after.bag)) F(tag, `bag changed: ${canon(want)} -> ${canon(after.bag)}`); }
    if (has('picked')) { const want = before.picked.map(k => D.legacyPickups[k] || k); if (canon(want) !== canon(after.picked)) F(tag, `picked-up items changed`); }
    if (has('pods') && after.bag.seed_pod !== before.pods) F(tag, `${before.pods} pods became ${after.bag.seed_pod} SEED PODS`);
    for (const k of ['area', 'x', 'y', 'dir']) if (has(k) && before[k] !== after[k]) F(tag, `position '${k}' changed: ${before[k]} -> ${after[k]}`);
    // moves: a v5 save keeps them as they were; an older one keeps its own moves first, then gets its most recent level-up
    // moves up to 6 (v0.17 note: "Old saves: monsters refilled with their most recent level-up moves up to 6")
    [[before.team, after.team], [before.storage || [], after.storage]].forEach(([B4, AF]) => B4.forEach((m, i) => { const a = AF[i]; if (!a || !m.moves) return;
      const want = m.moves.map(x => x.id); if ((before.v || 0) < 5) for (const mv of D.learn[m.id].filter(([l]) => l <= m.lv).map(x => x[1]).reverse()) if (want.length < 6 && !want.includes(mv)) want.push(mv);
      if (canon(a.moves.map(x => x.id)) !== canon(want)) F(tag, `#${m.id} moves came back as ${a.moves.map(x => x.id)}, expected ${want}`); }));
    before.team.concat(before.storage || []).forEach(m => { for (const k of ['item', 'comp', 'nature', 'gender']) if (k in m && !skip.includes(k)) {
      const a = after.team.concat(after.storage).find(x => x.id === m.id && x.lv === m.lv); if (a && a[k] !== m[k]) F(tag, `#${m.id} '${k}' changed: ${m[k]} -> ${a[k]}`); } });
  };
  // load, tour, save; load that, save again: the second load must change nothing
  const cycle = async (tag, save, opt = {}) => {
    const r1 = await boot(tag, typeof save === 'string' ? save : JSON.stringify(save), null, true, opt.over, opt.poke);
    if (opt.poke && !r1.errs.length && r1.where === 'field' && !r1.stepped) F(tag, 'the first step after loading did not happen');
    if (r1.errs.length || r1.where !== 'field') return null;
    if (!r1.saved) { if (!(r1.tour || []).length) F(tag, 'SAVE wrote nothing'); return null; }
    const s1 = JSON.parse(r1.saved); complete(tag, s1); if (typeof save !== 'string') kept(tag, save, s1, opt.skip);
    // every team monster in these fixtures is at full HP or fainted, so a living one must come back full, whatever migrated
    if (typeof save !== 'string') save.team.forEach((m, i) => { if (m && (typeof m.hp === 'object' || +m.hp > 0) && !(opt.injured && i === 0) && r1.full && !r1.full[i]) F(tag, `team #${i + 1} came back below full HP`); });
    const r2 = await boot(tag + ' (reloaded)', r1.saved, null, false, opt.over);
    if (!r2.errs.length && r2.where === 'field') { if (!r2.saved) F(tag, 'saving the reloaded game wrote nothing');
      else if (!same(s1, JSON.parse(r2.saved))) F(tag, 'loading the re-saved game changed it again (save is not stable)'); }
    return s1;
  };

  // (a) current format: load -> save is exact; SOUND survives a restart
  const s = await cycle('current save', FIX);
  if (s && !same(FIX, s)) { const d = Object.keys(FIX).filter(k => canon(strip(FIX)[k]) !== canon(strip(s)[k])); F('current save', `load -> save changed: ${d.join(', ')}`); }
  { const { p } = await open(JSON.stringify(FIX), null);
    const snd = await p.evaluate(() => { __press('a'); __frames(30); __press('start'); __pick(/^SOUND:(ON|OFF)$/); __press('a'); return localStorage.getItem('mc_sound'); }); await shut(p);
    const { p: p2 } = await open(JSON.stringify(FIX), snd);
    const lab = await p2.evaluate(() => { __press('a'); __frames(30); __press('start'); return [soundOn, menu && (menu.items.find(i => /^SOUND:(ON|OFF)$/.test(i.label)) || {}).label]; }); await shut(p2);
    if (snd !== '0' || lab[0] !== false || lab[1] !== 'SOUND:OFF') F('settings', `SOUND:OFF did not survive a restart (stored ${snd}, came back ${lab})`); }

  // (b) older saves: every field the loader defaults, deleted one at a time
  const TOP = ['v', 'bag', 'money', 'picked', 'scope', 'scopeChain', 'beaten', 'beatenAt', 'quests', 'movesSeen', 'badges', 'flags', 'ts'];
  const MON = { iv: ['iv', 'ev'], nature: ['nature'], abils: ['abils'], gender: ['gender'], known: ['known'], box: ['box'], item: ['item'], comp: ['comp'] };
  for (const k of TOP) { const sv = clone(FIX); delete sv[k]; await cycle(`save without '${k}'`, sv, { skip: [k] }); }
  for (const [name, ks] of Object.entries(MON)) { const sv = clone(FIX); for (const m of mons(sv)) if (name === 'iv') noIVs(m); else for (const k of ks) delete m[k]; await cycle(`save without monster '${name}'`, sv, { skip: ks }); }
  // legacy shapes, rebuilt from the loader's migrations: pre-v0.5 (pods, no money/IVs/natures, frz, 4 moves, old pickup
  // spots) and v0.7-v0.25 (retired items, one rolled 'ability', no boxes / known moves / quests / badges, old scope)
  { const sv = clone(FIX), old = Object.keys(D.legacyPickups);
    for (const k of TOP) delete sv[k]; sv.pods = 7; sv.picked = old.slice(0, 2);
    for (const m of mons(sv)) { noIVs(m); for (const k of ['nature', 'abils', 'gender', 'known', 'box', 'item', 'comp']) delete m[k]; m.moves = m.moves.slice(0, 4); }
    sv.team[0].status = 'frz'; Object.assign(sv.storage[0], { hp: 1, status: 'psn' }); sv.storage[1].moves.forEach(x => { x.pp = 0; });
    await cycle('legacy save (pre-v0.5)', sv, { skip: ['nature', 'gender', 'item', 'comp'] }); }
  { const sv = clone(FIX), [old, nu] = Object.entries(D.legacyItems)[0];
    for (const k of ['quests', 'badges', 'beatenAt', 'movesSeen', 'scopeChain']) delete sv[k];
    sv.scope = { f: { id: 3, ab: 'nope', iv: FIX.scope.f.iv }, steps: 40 }; sv.bag[old] = 2; sv.v = 4; // v0.23: a step search keeps its wishes (f) as the registered target
    for (const m of mons(sv)) { m.ability = m.abils[0]; for (const k of ['abils', 'gender', 'known', 'box', 'comp']) delete m[k]; }
    const s = await cycle('legacy save (v0.7-v0.25)', sv, { skip: ['gender', 'comp'] }), f = s && s.scope && s.scope.f;
    if (s && !(f && f.id === 3 && f.ab === null && f.nature === null && f.gd === null && !('steps' in s.scope))) F('legacy save (v0.7-v0.25)', `old step search did not become the registered target: ${JSON.stringify(s.scope)}`); }

  // (c) edge states
  const edge = { 'empty bag': sv => { sv.bag = {}; for (const m of sv.team) delete m.item; },
    'one monster': sv => { sv.team = sv.team.slice(0, 1); sv.storage = []; },
    'all fainted': sv => { for (const m of sv.team) { m.hp = 0; m.status = null; } },
    'hurt monsters in the PC': sv => { sv.storage.forEach((m, i) => { m.hp = i; m.status = i % 2 ? 'slp' : null; m.moves.forEach(x => { x.pp = 0; }); }); },
    'full PC': sv => { const m = sv.storage[0]; sv.storage = Array.from({ length: 240 }, (_, i) => Object.assign(clone(m), { box: Math.floor(i / 30) })); },
    'everything maxed': sv => { sv.money = 9999999; sv.seen = D.species.slice(); sv.caught = D.species.slice(); sv.movesSeen = Object.keys(D.moves);
      sv.bag = Object.fromEntries(D.ids.map(k => [k, 99])); sv.badges = D.badges.slice(); sv.beaten = D.trainers.slice(); sv.beatenAt = Object.fromEntries(D.trainers.map(k => [k, Date.now()]));
      sv.quests = Object.fromEntries(D.quests.map((k, i) => [k, ['active', 'delivered', 'done'][i % 3]])); sv.team = sv.team.concat(sv.team.slice(0, 1).map(clone)).slice(0, 6); } };
  for (const [k, f] of Object.entries(edge)) { const sv = clone(FIX); f(sv); await cycle(`edge: ${k}`, sv); }

  // (d) moved maps: the loader must put the player somewhere walkable
  // (a town NPC walks off its home tile; save there and on load the NPC is back on it)
  for (const [k, pos] of Object.entries({ "wandering NPC's home tile": ['town', ...D.npcHome], 'blocked tile in town': ['town', 0, 0], 'area that no longer exists': ['atlantis', 5, 5], 'off the map': ['beacon', 999, 999] })) {
    const sv = clone(FIX); [sv.area, sv.x, sv.y] = pos; sv.bx = pos[1]; sv.by = pos[2] + 1; const s = await cycle(`moved map: ${k}`, sv, { skip: ['area', 'x', 'y', 'flags'] });
    if (s) { const want = clone(sv.flags); if (!want.journal.places.includes(s.area)) want.journal.places.push(s.area); // the journal notes where the player wakes up, nothing else changes
      if (canon(want) !== canon(s.flags)) F(`moved map: ${k}`, `'flags' changed beyond noting ${s.area} in the journal: ${canon(s.flags)}`); } }

  // (e) unreadable and broken saves: CONTINUE greyed out, or (if offered) a failed load lands back on the title with it
  //     greyed out. START must reach a playable field with the save text untouched, and SAVE, TITLE must offer CONTINUE
  //     again and load the new game.
  const raw = JSON.stringify(FIX), m0 = FIX.team[0], at = { x: FIX.x, y: FIX.y, bx: FIX.bx, by: FIX.by }, part = o => JSON.stringify(Object.assign({}, at, { storage: [], seen: [1], caught: [1] }, o));
  const BAD = { 'not JSON': '{', 'empty object': '{}', 'array': '[]', 'null': 'null', 'string': '"save"', 'number': '42', 'cut in half': raw.slice(0, raw.length >> 1),
    'empty team': '{"team":[]}', 'empty team, every other field': part({ team: [] }), 'unknown species': part({ team: [Object.assign({}, m0, { id: 99999 })] }),
    'a null monster': part({ team: [null] }), 'a bare monster': part({ team: [{ id: 1 }] }), 'monster with no level': part({ team: [Object.assign({}, m0, { lv: 'x' })] }) }; // stats can't be worked out: the probe refuses it
  for (const [k, txt] of Object.entries(BAD)) {
    const { p, perr } = await open(txt, null), tag = `broken save (${k})`;
    const r = await p.evaluate(() => { __frames(10); const r = { e0: __errs.length, offered: __pick('CONTINUE') };
      if (r.offered) { __press('a'); __frames(30); r.back = __where(); r.again = __pick('CONTINUE'); }
      const read = () => { for (let k = 0; k < 20 && __where() === 'dialog'; k++) __press('b'); };
      __pick('START'); __press('a'); __frames(30); read(); Object.assign(r, { where: __where(), left: localStorage.getItem('mc_save') });
      __press('start'); __pick('SAVE'); __press('a'); read(); __press('start'); __pick('TITLE'); __press('a'); __frames(30); // a fresh game, saved
      r.cont = __pick('CONTINUE'); if (r.cont) { __press('a'); __frames(30); r.loaded = __where() === 'field' && areaName === 'town' && team.length === 1 && team[0].id === 1; }
      return Object.assign(r, { errs: __errs.slice() }); });
    await shut(p); const errs = [...new Set(r.errs.concat(perr))];
    if (r.e0) F(tag, `title screen threw: ${errs[0]}`);
    else if (errs.length) F(tag, `the game froze: ${errs[0]}`);
    else if (r.offered && (r.back !== 'title' || r.again)) F(tag, `CONTINUE was offered and then left the game on '${r.back}'${r.again ? ' with CONTINUE still offered' : ''}`);
    else if (r.where !== 'field') F(tag, `START after the title left the game on '${r.where}'`);
    else if (!r.cont || !r.loaded) F(tag, `after START, SAVE, TITLE: ${r.cont ? 'CONTINUE did not load the new game' : 'CONTINUE is still greyed out'}`);
    if (r.left !== txt) F(tag, 'the save text was changed before the player saved');
  }
  // (f) odd saves the loader recovers: they must load, play (tour, healing tick) and re-save like any other
  const odd = (f, skip, want) => { const sv = clone(FIX); f(sv); return [sv, skip, want]; }; // want: what team #1's HP must come back as
  const ODD = { 'no follower position': odd(sv => { delete sv.bx; }, []), 'pre-v4 trail save, no follower position': odd(sv => { Object.assign(sv, { v: 3, area: 'trail', x: 19, y: 56 }); delete sv.bx; delete sv.by; }, ['area', 'x', 'y']),
    'dir null': odd(sv => { sv.dir = null; }, ['dir']), 'team with IVs but no EVs, no ts': odd(sv => { delete sv.ts; for (const m of sv.team) delete m.ev; }, []), // max HP drops without EVs: HP must follow
    // finding: values the first healing tick reads (an injured monster, no ts, so passive healing runs in play)
    'injured, healing accumulator unusable': odd(sv => { delete sv.ts; Object.assign(sv.team[0], { hp: 5, hpAcc: { toString: null } }); }, [], 5),
    'injured, healing accumulator as text': odd(sv => { delete sv.ts; Object.assign(sv.team[0], { hp: 5, hpAcc: '0.25' }); }, [], 5),
    'HP as text': odd(sv => { delete sv.ts; sv.team[0].hp = '5'; }, [], 5), 'HP unusable': odd(sv => { delete sv.ts; sv.team[0].hp = { toString: null }; }, [], 'full'),
    // one incomplete record must not cost the whole party
    'boxed monster missing one EV': odd(sv => { delete sv.storage[0].ev.spe; }, []), 'boxed monster missing one IV': odd(sv => { delete sv.storage[0].iv.spe; }, []),
    'team monster missing one IV': odd(sv => { delete sv.team[1].iv.atk; }, []), 'boxed monster with an unknown nature': odd(sv => { sv.storage[1].nature = 'grumpy_old'; }, ['nature']),
    'empty party, monsters in the PC': odd(sv => { sv.team = []; }, ['team']),
    // an intact old monster can be above today's max HP (its species' base HP was lowered later): it keeps its HP
    'intact monster above today\'s max HP': odd(sv => { sv.team[0].hp += 9; }, [], 'kept'),
    'stat records as arrays': odd(sv => { Object.assign(sv.team[1], { iv: [], ev: [] }); }, []), // unusable: rebuilt once, not rolled again each load
    'unusable IVs beside intact EVs': odd(sv => { sv.storage[0].iv = []; }, [], 'evs'), // the IVs are refilled; the EVs stay
    'numeric text in IV and EV': odd(sv => { sv.team[0].iv.hp = String(sv.team[0].iv.hp); sv.team[0].ev.spe = String(sv.team[0].ev.spe); }, [], 'numbers'),
    'injured, negative healing accumulator': odd(sv => { delete sv.ts; Object.assign(sv.team[0], { hp: 5, hpAcc: -7 }); }, [], 5), // base would take 7 HP
    'injured, healing accumulator above 1': odd(sv => { delete sv.ts; Object.assign(sv.team[0], { hp: 5, hpAcc: 1.25 }); }, [], 6), // base heals 1 HP: so do we
    'injured, ts not a number': odd(sv => { sv.ts = 'bad'; sv.team[0].hp = 5; }, [], 5), 'stat records unusable': odd(sv => { Object.assign(sv.team[1], { iv: 5, ev: 5 }); }, []), // rebuilt like pre-IV saves
    'no box list': odd(sv => { delete sv.storage; }, []), 'no seen / caught': odd(sv => { delete sv.seen; delete sv.caught; }, ['seen', 'caught']),
    'a team and nothing else': odd(sv => { for (const k of Object.keys(sv)) if (k !== 'team') delete sv[k]; }, ['area', 'x', 'y', 'dir']), 'coordinates as text': odd(sv => { sv.x = String(sv.x); }, ['x']) };
  // flags that are not a plain object: they loaded, then the first A press or step threw (the journal writes into flags)
  for (const [k, v] of Object.entries({ 'a number': 1, 'a list': [], 'a list of values': [1, 2], 'null': null, 'text': 'x', 'true': true })) { const sv = clone(FIX); sv.flags = v;
    const s = await cycle(`odd save (flags ${k})`, sv, { skip: ['flags', 'x', 'y', 'dir'], poke: true });
    if (s && !(s.flags && typeof s.flags === 'object' && !Array.isArray(s.flags))) F(`odd save (flags ${k})`, `re-saved flags is ${JSON.stringify(s.flags)}, not a plain object`); }
  for (const [k, [sv, skip, want]] of Object.entries(ODD)) { const s = await cycle(`odd save (${k})`, sv, { skip, injured: want === 5 || want === 6, over: want === 'kept' });
    if (s && want === 'evs' && canon(s.storage.find(m => m.id === sv.storage[0].id && m.lv === sv.storage[0].lv).ev) !== canon(sv.storage[0].ev)) F(`odd save (${k})`, 'the intact EVs were lost when the unusable IVs were rebuilt');
    if (s && want === 'numbers' && !(s.team[0].iv.hp === +sv.team[0].iv.hp && s.team[0].ev.spe === +sv.team[0].ev.spe)) F(`odd save (${k})`, `numeric text was not read as numbers: iv.hp ${JSON.stringify(s.team[0].iv.hp)}, ev.spe ${JSON.stringify(s.team[0].ev.spe)}`);
    if (s && want === 'kept' && s.team[0].hp !== sv.team[0].hp) F(`odd save (${k})`, `team #1 came back with HP ${s.team[0].hp}, saved with ${sv.team[0].hp}`);
    if (s && want === 6 && s.team[0].hp !== 6) F(`odd save (${k})`, `injured team #1 came back with HP ${JSON.stringify(s.team[0].hp)}, not 6 (5 + the 1 HP the accumulator holds)`);
    if (s && want === 5 && !(s.team[0].hp === 5 || s.team[0].hp === 6)) F(`odd save (${k})`, `injured team #1 came back with HP ${JSON.stringify(s.team[0].hp)}, not 5 (plus a few seconds of healing)`);
    if (s && !sv.team.length && !(s.team.length === 1 && s.team[0].id === sv.storage[0].id && s.storage.length === sv.storage.length - 1)) F(`odd save (${k})`, `the first boxed monster did not join the empty party (${s.team.length} in party, ${s.storage.length} boxed)`); }
  // (g) the field journal with the clock set back and forth, with SAVE and CONTINUE after each visit: a late-year launch day,
  //     then back to the day both pads fly (PAD B, then PAD A), then the first day again. Two dates, two board dates, three launches.
  { const { p, perr } = await open(null, null), tag = 'journal, clock set back';
    const r = await p.evaluate(() => {
      window.tryEncounter = () => false; window.MC_WEATHER = null; __pick('START'); __press('a'); __frames(30); while (dialog) __press('a');
      const slot = d => { const m = launchSlot(d); return m >= 0 && !launchScrub(d) ? m : -1; }, z = n => String(n).padStart(2, '0');
      const iso = ms => { const t = new Date(ms + 5000); return `${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}T${z(t.getHours())}:${z(t.getMinutes())}:${z(t.getSeconds())}`; }; // liftoff + 5 s
      const padB = d => { for (let h = 0; h < 24; h++) { const e = launchFind(new Date(d.getTime() + h * 36e5)); if (e && e.pad === 'B') return e.at; } return null; }; // from the launch schedule
      let y = 2026, both = null; for (; y < 2060 && !both; y++) for (let i = 0; i < 366 && !both; i++) { const d = new Date(y, 0, 1 + i); if (d.getFullYear() === y && slot(d) >= 0 && padB(d) != null) both = d; }
      const late = [...Array(366).keys()].map(i => new Date(both.getFullYear(), 0, 1 + i)).filter(d => d.getFullYear() === both.getFullYear() && d > both && slot(d) >= 0).pop();
      const visits = [iso(late.getTime() + slot(late) * 6e4), iso(padB(both)), iso(both.getTime() + slot(both) * 6e4), iso(late.getTime() + slot(late) * 6e4)];
      for (const at of visits) { window.MC_DATE = at;
        setArea('town'); player = ent(7, 22, SPR.player, 'up'); buddy = ent(7, 23, buddyArt(), 'up'); keys.up = 1; __frames(30); keys.up = 0; __frames(5); // a step
        setArea('center'); player = ent(8, 1, SPR.player, 'up'); buddy = ent(8, 2, buddyArt(), 'up'); __press('a'); for (let k = 0; k < 20 && __where() !== 'field'; k++) __press('b'); // the notice board
        setArea('launch'); player = ent(...AREA.start, SPR.player, 'up'); buddy = ent(...AREA.start, buddyArt(), 'up'); __frames(90); // liftoff, seen from the range
        __press('start'); __pick('SAVE'); __press('a'); __press('b', 2); goScene('title', titleMenu); __frames(30); __pick('CONTINUE'); __press('a'); __frames(30); }
      const s = journalStats(); return { days: s.days, boards: s.boards, launches: s.launches, errs: __errs.slice(0, 3), visits };
    });
    await p.close(); const errs = [...new Set(r.errs.concat(perr))];
    if (errs.length) F(tag, `page error: ${errs[0]}`);
    else if (r.days !== 2 || r.boards !== 2 || r.launches !== 3) F(tag, `2 dates, 2 notice-board dates and 3 launches (${r.visits.join(', ')}) counted as ${r.days} days, ${r.boards} board days, ${r.launches} launches`); }
  // (h) a damaged field journal (a list of the wrong shape, a list holding something other than whole numbers, an area
  //     name the catalogue does not own): mended as the save loads, so after CONTINUE every list is a list and every date
  //     list at most 16 whole numbers, and a real step, A facing a resident and a sign, and the CARD and journal do not throw
  const JBAD = { 'a person list that is an object': j => { j.met.trail = { 1: 2 }; }, 'a person list that is a number': j => { j.met.trail = 7; }, 'a reading list that is text': j => { j.read.trail = 'abc'; },
    'a date list holding an object, no last date': j => { j.dayList = [{ toString: null }]; delete j.day; }, 'people under an inherited name': j => { j.met = { constructor: [1] }; },
    'a very long date list': j => { j.dayList = new Array(300000).fill(1); } };
  for (const [k, f] of Object.entries(JBAD)) { const sv = clone(FIX), tag = `damaged journal (${k})`; f(sv.flags.journal);
    const { p, perr } = await open(JSON.stringify(sv), null);
    const r = await p.evaluate(() => { window.MC_DATE = '2026-02-05T12:00:00'; __pick('CONTINUE'); __press('a'); for (const n of npcs) n.wait = 1e9; __frames(30); window.tryEncounter = () => false;
      const J = flags.journal || {}, e0 = __errs.length, lists = [J.met || {}, J.read || {}].every(o => Object.values(o).every(Array.isArray))
        && ['dayList', 'boardList', 'launchList'].every(k => !(k in J) || (J[k].length <= 16 && J[k].every(Number.isInteger)));
      const d = Object.keys(DIRS).find(k => player.x + DIRS[k][0] === buddy.x && player.y + DIRS[k][1] === buddy.y); if (d) { keys[d] = 1; __frames(30); keys[d] = 0; __frames(5); } // a real step
      for (const o of [npcs.find(n => !n.trainer && !n.act), signs[0]]) if (o) { const at = Object.entries(DIRS).find(([, [dx, dy]]) => !blocked(o.x - dx, o.y - dy, player)); if (!at) continue;
        player = ent(o.x - at[1][0], o.y - at[1][1], SPR.player, at[0]); __press('a'); for (let i = 0; i < 20 && __where() !== 'field'; i++) __press('b'); } // A facing a resident, then a sign
      __press('start'); __pick('CARD'); __press('a'); __press('a'); __press('right'); __press('right'); for (let i = 0; i < 6 && __where() !== 'field'; i++) __press('b'); // CARD, the journal's pages
      return { lists, errs: __errs.slice(e0) }; });
    await p.close(); const errs = [...new Set(r.errs.concat(perr))];
    if (!r.lists) F(tag, 'after CONTINUE the journal still holds a list of the wrong shape');
    if (errs.length) F(tag, `a step, an A press or the journal threw: ${errs[0]}`); }
  // (h2) a new game: the journal opened straight after START, before the first step, already has PALM HAVEN noted
  { const { p, perr } = await open(null, null), tag = 'new game, journal';
    const r = await p.evaluate(() => { __pick('START'); __press('a'); __frames(30); for (let k = 0, n = dialog ? 2 * dialog.pages.length + 2 : 0; k < n && __where() === 'dialog'; k++) __press('a'); // through the intro (two presses a page)
      for (let k = 0; k < 3 && __where() !== 'pause menu'; k++) __press('start'); const card = __pick('CARD'); __press('a'); __press('a');
      const s = __where() === 'journal' && journalStats(); return { card, where: __where(), places: s && s.places, town: s && s.visited.has('town'), errs: __errs.slice(0, 2) }; });
    await p.close(); const errs = [...new Set(r.errs.concat(perr))];
    if (errs.length) F(tag, `page error: ${errs[0]}`); else if (!r.card || r.where !== 'journal') F(tag, `CARD then A after START reached '${r.where}', not the journal`);
    else if (!r.town) F(tag, `opened straight after START, the journal shows ${r.places} places: PALM HAVEN is not noted until the first step`); }
  // (i) the world comes from the save, not from the session left behind: in an area whose people depend on progress
  //     (badges, quests under way), CONTINUE must place the people the save's progress places, as walking back in would,
  //     and the journal must note the area (people and the note were worked out before the save's progress was loaded)
  { const T = '2026-07-15T13:30:00', { p } = await open(null);
    const pick = await p.evaluate(([fix, T]) => { window.MC_DATE = T; scene = 'world';
      const sig = () => npcs.map(n => `${n.home}:${n.act || n.trainer || ''}`).sort().join(' ');
      const prog = { badges: Object.keys(BADGES).slice(0, 4), quests: Object.fromEntries(Object.entries(DATA.quests).map(([id, q]) => [id, q.needs ? 'active' : 'done'])) };
      for (const a of Object.keys(AREAS)) { resetWorld(null); setArea(a); const s0 = sig(), st = AREA.start; badges = prog.badges; quests = prog.quests; setArea(a);
        if (s0 !== sig() && st && !SOLID[map[st[1]][st[0]]] && !inBuilding(...st) && !npcAt(...st)) { const sv = Object.assign(JSON.parse(JSON.stringify(fix)), prog, { area: a, x: st[0], y: st[1], bx: st[0], by: st[1] });
          sv.flags.journal.places = sv.flags.journal.places.filter(x => x !== a); return { a, want: sig(), save: sv }; } }
      return null; }, [FIX, T]);
    await p.close(); const tag = 'loaded world';
    if (!pick) F(tag, 'no area has people that depend on progress at the test time, so this check guards nothing');
    else { const { p: p2, perr } = await open(JSON.stringify(pick.save), null);
      const r = await p2.evaluate(T => { window.MC_DATE = T; __pick('CONTINUE'); __press('a'); __frames(30); const sig = () => npcs.map(n => `${n.home}:${n.act || n.trainer || ''}`).sort().join(' ');
        const out = { where: __where(), area: areaName, got: sig(), noted: !!(flags.journal && flags.journal.places.includes(areaName)) }; setArea(areaName); out.again = sig(); out.errs = __errs.slice(); return out; }, T);
      await p2.close(); const errs = [...new Set(r.errs.concat(perr))];
      if (errs.length || r.where !== 'field' || r.area !== pick.a) F(tag, `CONTINUE in ${pick.a}: ${errs[0] || `on '${r.where}' in ${r.area}`}`);
      else { const miss = (x, y) => x.split(' ').filter(t => !y.split(' ').includes(t)).join(' ');
        if (r.got !== r.again || r.got !== pick.want) F(tag, `${pick.a}: CONTINUE placed people from the session left behind (missing: ${miss(pick.want, r.got) || '-'}; extra: ${miss(r.got, pick.want) || '-'})`);
        if (!r.noted) F(tag, `${pick.a}: the journal did not note the area the save woke up in`); } } }

  // (j) saves made in rooms the owner's build lacks: the old position fields must name an area it has, on a free tile
  //     (where the room's door lets out), `room` the real place; this build loads it back into the room, and with `room`
  //     dropped (an earlier build re-saving it) the save wakes outside the door
  { const OWNER = ['town', 'trail', 'gate', 'center', 'center2', 'beacon', 'center_b', 'center2_b', 'gym1', 'beach', 'grove', 'lagoon', 'gym2', 'center_g', 'center2_g', 'ridge', 'cape',
      'gym3', 'beachline', 'launch', 'river', 'river_n', 'reef', 'bone', 'spirit', 'fort', 'center_c', 'center2_c', 'center_s', 'center2_s', 'starlight', 'gym4', 'center_sc', 'center2_sc']; // v0.47.1's areas, literal on purpose
    const { p } = await open(null);
    const r = await p.evaluate(([fix, OWNER]) => { window.MC_DATE = '2026-07-15T13:30:00'; scene = 'world'; const bad = [], rooms = []; let one = null;
      const free = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < MW && y < MH && !SOLID[map[y][x]] && !inBuilding(x, y) && !npcAt(x, y);
      for (const a of Object.keys(AREAS).filter(a => !OWNER.includes(a))) { resetWorld(null); setArea(a); rooms.push(a);
        let [x, y] = AREA.start; if (!free(x, y)) { bad.push(`${a}: start ${x},${y} is not free`); continue; }
        player = ent(x, y, SPR.player, 'left'); buddy = ent(x, y, buddyArt(), 'left'); saveGame(); const sv = JSON.parse(localStorage.getItem('mc_save')), R = sv.room;
        if (!OWNER.includes(sv.area)) { bad.push(`${a}: the save names '${sv.area}', which the owner's build does not have`); continue; }
        if (!R || R.area !== a || R.x !== x || R.y !== y || R.dir !== 'left') { bad.push(`${a}: room field ${JSON.stringify(R)} is not the real place`); continue; }
        setArea(sv.area); if (!free(sv.x, sv.y)) bad.push(`${a}: the old fields put the player on a blocked tile ${sv.area} ${sv.x},${sv.y}`);
        resetWorld(sv); if (areaName !== a || player.x !== x || player.y !== y || player.dir !== 'left') bad.push(`${a}: loaded back at ${areaName} ${player.x},${player.y} facing ${player.dir}, not in the room`);
        const old = JSON.parse(JSON.stringify(sv)); delete old.room; resetWorld(old);
        if (areaName !== sv.area || player.x !== sv.x || player.y !== sv.y) bad.push(`${a}: without the room field it woke at ${areaName} ${player.x},${player.y}, not outside the door (${sv.area} ${sv.x},${sv.y})`);
        if (!one) { one = Object.assign(JSON.parse(JSON.stringify(fix)), { area: sv.area, x: sv.x, y: sv.y, dir: sv.dir, bx: sv.bx, by: sv.by, room: R });
          if (!one.flags.journal.places.includes(a)) one.flags.journal.places.push(a); } } // the journal notes the room on CONTINUE: expected, whichever room comes first
      return { bad, rooms, one }; }, [FIX, OWNER]);
    await p.close();
    if (!r.rooms.length) F('room saves', 'no area beyond the owner\'s, so this check guards nothing');
    for (const m of r.bad) F('room saves', m);
    if (r.one) { const s = await cycle(`room save (${r.one.room.area})`, r.one); // through the title, the tour and SAVE, twice
      if (s && canon(s.room) !== canon(r.one.room)) F(`room save (${r.one.room.area})`, `re-saved room field ${canon(s.room)}, expected ${canon(r.one.room)}`); } }

  // (k) flags the game counts with, holding a value it never writes (a damaged save): the ranch hand's line counter set to
  //     true with his three discovery flags (his next line came from past the end of his list and say() threw), and the
  //     launches seen as text or a fraction (a launch made longer text of them). Each must load, answer or count, and re-save
  //     as a whole number.
  { const { p } = await open(null);
    const spot = await p.evaluate(() => { const free = (x, y) => !SOLID[map[y][x]] && !inBuilding(x, y) && !npcAt(x, y), D = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] };
      const t = AREAS.beachline.npcs.find(t => t[3] === beachDrover); setArea('beachline'); const d = Object.keys(D).find(d => free(t[1] + D[d][0], t[2] + D[d][1]));
      const sky = Object.keys(launchView).find(a => !AREAS[a].indoor && AREAS[a].start); setArea(sky);
      return { talk: d && ['beachline', t[1] + D[d][0], t[2] + D[d][1], d], launch: [sky, ...AREAS[sky].start, 'up'] }; });
    await p.close();
    const CASES = [['the ranch hand\'s counter set to true', { roy_c: 1, roy_m: 1, roy_i: 1, beachline_roy: true }, 'beachline_roy', 'talk'],
      ['launches seen as text', { launch_seen: '3' }, 'launch_seen', 'launch'], ['launches seen as a fraction', { launch_seen: 1.5 }, 'launch_seen', 'launch']];
    for (const [k, fl, key, act] of CASES) { const tag = `counted flag (${k})`;
      if (!spot[act]) { F(tag, `nowhere to stand for the ${act}`); continue; }
      const sv = clone(FIX); Object.assign(sv.flags, fl); [sv.area, sv.x, sv.y, sv.dir] = spot[act]; sv.bx = sv.x; sv.by = sv.y;
      const { p: q, perr } = await open(JSON.stringify(sv), null);
      const r = await q.evaluate(([act, key]) => { window.MC_DATE = '2026-12-16T12:00:00'; __pick('CONTINUE'); __press('a'); __frames(30);
        const out = { where: __where(), errs: __errs.slice() }; if (out.where !== 'field' || out.errs.length) return out;
        if (act === 'talk') { __press('a'); out.said = dialog ? dialog.pages[0].join(' ') : null; for (let i = 0; i < 20 && dialog; i++) __press('b'); }
        else { const n0 = flags[key]; window.MC_LAUNCH = 3; __frames(2); launchEv.forced = time - 10; __frames(3); launchEv.forced = time - 9000; __frames(2); out.counted = flags[key] !== n0; }
        __press('start'); __pick('SAVE'); __press('a'); for (let i = 0; i < 5 && dialog; i++) __press('b');
        out.saved = (JSON.parse(localStorage.getItem('mc_save')).flags || {})[key]; out.errs = __errs.slice(); return out; }, [act, key]);
      await q.close(); const errs = [...new Set(r.errs.concat(perr))];
      if (errs.length) F(tag, `page error: ${errs[0]}`);
      else if (r.where !== 'field') F(tag, `after CONTINUE the game is on '${r.where}'`);
      else { if (act === 'talk' && !r.said) F(tag, 'A on the ranch hand showed nothing'); if (act === 'launch' && !r.counted) F(tag, 'the launch was not counted');
        if (!(Number.isInteger(r.saved) && r.saved > 0)) F(tag, `re-saved ${key} is ${JSON.stringify(r.saved)}, not a whole number`); } } }

  await b.close();
  const n = 5 + TOP.length + Object.keys(MON).length + Object.keys(edge).length + 4 + Object.keys(BAD).length + Object.keys(ODD).length + 6 + 2 + Object.keys(JBAD).length + 3;
  const u = [...new Set(fails)];
  console.log(u.length ? `SAVETEST FAILED (${u.length})\n` + u.slice(0, 40).join('\n') + (u.length > 40 ? `\n... and ${u.length - 40} more` : '') : `SAVETEST PASSED (${n} saves, ${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error('SAVETEST ERROR:', e); process.exit(2); });

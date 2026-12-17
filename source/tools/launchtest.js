#!/usr/bin/env node
// launch test: PAD A's launches are scenery driven by the clock. Loads the real game headless and checks that the day's schedule
// is the same for a date whatever the hour and after a reload; that a forced launch (window.MC_LAUNCH) plays its whole sequence
// in every outdoor area that can see it (countdown, ignition, climb, smoke, the first stage's double boom, the hours after) with no
// page error, no dialog or menu, the player left where they stood and the game loop running; that flags.launch_seen goes up once
// per launch seen; and that nothing happens indoors or in battle. Usage: node tools/launchtest.js [webDir]
'use strict';
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }
const WEB = path.resolve(process.argv[2] || path.join(__dirname, '..', 'web'));
const SEE = ['launch', 'cape', 'lagoon', 'beachline', 'beach']; // the outdoor areas that see a launch
const STEPS = [-3600, -600, -61, -10, -2.5, -1, .5, 2, 5, 9, 14, 25, 45, 90, 200, 430, 452, 456, 470, 900, 4000]; // seconds from liftoff
(async () => {
  const b = await chromium.launch(), fails = [], F = m => fails.push(m);
  const p = await b.newPage({ viewport: { width: 480, height: 800 } }), errs = []; let cur = 'loading'; p.on('pageerror', e => errs.push(`${cur}: ${e.message}`));
  const load = async () => { await p.goto('file://' + path.join(WEB, 'index.html')); await p.waitForFunction(() => typeof AREAS !== 'undefined' && typeof SPR !== 'undefined' && SPR.player, null, { timeout: 15000 }); };
  const ev = (f, a) => p.evaluate(f, a);
  const alive = async () => { const t0 = await ev(() => time); await p.waitForTimeout(60); return (await ev(() => time)) > t0; };
  await load();

  // 1. the schedule: one answer per date, whatever the hour, and the same after a reload; most days a launch, mostly early evening
  const days = []; for (let i = 0; i < 366; i++) { const d = new Date(2026, 0, 1 + i); days.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); }
  const year = async () => ev(days => days.map(d => [0, 7, 13, 23].map(h => { window.MC_DATE = `${d}T${String(h).padStart(2, '0')}:15:00`; const n = clockNow(); return `${launchSlot(n)}:${launchScrub(n) ? 1 : 0}`; })), days);
  const a1 = await year();
  for (let i = 0; i < a1.length; i++) if (new Set(a1[i]).size !== 1) F(`schedule: ${days[i]} gives different launches at different hours (${a1[i].join(', ')})`);
  await load(); const a2 = await year();
  for (let i = 0; i < a1.length; i++) if (a1[i][0] !== a2[i][0]) F(`schedule: ${days[i]} changed after a reload (${a1[i][0]} then ${a2[i][0]})`);
  const mins = a1.map(r => +r[0].split(':')[0]), none = mins.filter(m => m < 0).length, am = mins.filter(m => m >= 0 && m < 720).length, pm = mins.filter(m => m >= 1020 && m < 1230).length;
  if (none < 20 || none > 110) F(`schedule: ${none} of 366 days have no launch (expected some, not most)`);
  if (am < 15 || am > 90) F(`schedule: ${am} morning launches in a year (expected an occasional one)`);
  if (pm < 200) F(`schedule: only ${pm} early-evening launches in a year (expected most days)`);
  if (mins.some(m => m >= 0 && !(m >= 400 && m < 620) && !(m >= 1040 && m < 1230))) F('schedule: a launch outside the morning and early-evening windows');
  const nearDays = await ev(() => { window.MC_DATE = '2026-12-16T12:00:00'; const n = clockNow(), x = launchNext(n, n.getTime()); delete window.MC_DATE; return x && (x - n) / 864e5; });
  if (!(nearDays >= 0 && nearDays < 7)) F(`schedule: launchNext found nothing within a week (${nearDays})`);
  console.log(`schedule: ${366 - none} launch days in 2026 (${am} mornings, ${pm} early evenings), stable across hours and a reload`);

  // 2. a forced launch in every area that sees it, stepped through its whole sequence on the real loop
  await ev(() => { delete window.MC_DATE; delete window.MC_HOUR; window.MC_WEATHER = null; window.tryEncounter = () => false; window.scopeStep = () => false;
    resetWorld(null); scene = 'world'; dialog = null; menu = null; fadeTo = null; fade = 0; flags = {};
    window.__tones = 0; const _t = tone; tone = (...a) => { window.__tones++; return _t(...a); }; });
  for (const a of SEE) {
    cur = a;
    const r0 = await ev(a => { setArea(a); const s = AREAS[a].start; player = ent(s[0], s[1], SPR.player, 'up'); buddy = ent(s[0], s[1], buddyArt(), 'up');
      dialog = null; menu = null; fadeTo = null; fade = 0; areaBanner = null; window.__tones = 0; window.MC_LAUNCH = 3; return { seen: flags.launch_seen || 0 }; }, a);
    await p.waitForTimeout(80);
    if (!(await ev(() => launchEv && launchEv.forced != null && window.MC_LAUNCH == null))) F(`${a}: MC_LAUNCH did not start a forced launch`);
    let shook = 0, turned = 0;
    for (const t of STEPS) {
      await ev(t => { launchEv.forced = time - t; }, t); await p.waitForTimeout(45);
      const st = await ev(() => ({ scene, area: areaName, x: player.x, y: player.y, dialog: !!dialog, menu: !!menu, shake: launchShake, up: npcs.some(n => n.lookDir) }));
      if (st.scene !== 'world' || st.area !== a || st.dialog || st.menu) F(`${a} T${t >= 0 ? '+' : ''}${t}: the launch changed the game state (${JSON.stringify(st)})`);
      if (st.x !== (await ev(a => AREAS[a].start[0], a)) || st.y !== (await ev(a => AREAS[a].start[1], a))) F(`${a} T${t}: the player moved`);
      if (!(await alive())) F(`${a} T${t}: the game loop stopped`);
      shook = Math.max(shook, st.shake); turned += st.up ? 1 : 0;
    }
    const r1 = await ev(() => ({ seen: flags.launch_seen || 0, tones: window.__tones }));
    if (r1.seen !== r0.seen + 1) F(`${a}: launches seen went from ${r0.seen} to ${r1.seen} (expected one more)`);
    if (!r1.tones) F(`${a}: no sound was played for the launch`);
    if (a === 'launch' && !(shook > 0)) F('launch: the screen never shook');
    if (await ev(() => npcs.some(n => !n.trainer && !n.act)) && !turned) F(`${a}: nobody turned to look`);
    // the same launch, seen again after walking out and back in, is not counted twice
    await ev(t => { launchEv.forced = time - t; setArea(areaName); }, 3); await p.waitForTimeout(60);
    if ((await ev(() => flags.launch_seen)) !== r1.seen) F(`${a}: the same launch was counted twice`);
    await ev(() => { launchEv.forced = time - 9000; }); await p.waitForTimeout(40); // let it finish
  }
  console.log(`forced launches: ${SEE.length} areas x ${STEPS.length} moments, launches seen ${await ev(() => flags.launch_seen)}`);

  // 3. indoors and in battle: nothing at all (no count, no sound, no shake), and the loop keeps running
  for (const where of ['indoors', 'battle']) {
    cur = where;
    await ev(w => { if (w === 'indoors') { setArea('center_c'); player = ent(5, 6, SPR.player, 'up'); buddy = ent(5, 6, buddyArt(), 'up'); }
      else { setArea('launch'); player = ent(1, 12, SPR.player, 'up'); buddy = ent(1, 12, buddyArt(), 'up'); team = [newMon(1, 30)]; startBattle(newMon(150, 10)); dialog = null; B.mode = 'menu'; }
      window.__tones = 0; window.__seen = flags.launch_seen || 0; window.MC_LAUNCH = 1; }, where);
    for (const t of STEPS) { await ev(t => { if (launchEv && launchEv.forced != null) launchEv.forced = time - t; }, t); await p.waitForTimeout(30); }
    const r = await ev(() => ({ seen: (flags.launch_seen || 0) - window.__seen, tones: window.__tones, shake: launchShake, scene }));
    if (r.seen) F(`${where}: a launch was counted`); if (r.tones) F(`${where}: a launch made ${r.tones} sounds`); if (r.shake) F(`${where}: the screen shook`);
    if (where === 'battle' && r.scene !== 'battle') F(`battle: the launch ended the battle (scene ${r.scene})`);
    if (!(await alive())) F(`${where}: the game loop stopped`);
    await ev(() => { if (scene === 'battle') { B = null; scene = 'world'; } if (launchEv) launchEv.forced = time - 9000; });
  }
  // 4. the lines that follow the launch, on the boards and from people, in every phase, are dialog-safe
  const bad = await ev(() => { const out = [], ok = m => Array.isArray(m) && m.length && m.every(s => typeof s === 'string' && s.trim() && wrap(s, 144).length <= 2);
    for (const t of [-20000, -4000, -1000, -700, -30, 5, 300, 450, 2000]) for (const scrub of [false, true]) { launchEv = { pad: 'A', forced: time - t, key: 't' + t, scrub, dusk: false };
      for (const [k, m] of [['notice', launchNotice()], ['PAD A sign', launchBoardA()], ['count', launchTalk('count')], ['eager', launchTalk('eager')], ['crew', launchTalk('crew')]]) if (m !== null && !ok(m)) out.push(`${k} at T${t}${scrub ? ' (scrub)' : ''}: ${JSON.stringify(m)}`); }
    launchEv = null; return out; });
  for (const m of bad) F(`text: ${m}`);

  // 5. after dark (21:30) the lights are drawn by launchGlow after the night tint, so in every area that sees a launch the flame, the
  // climbing light or the landing burn is brighter than anything under the tint can be (it keeps red below 111 and green below 126).
  // By day the glow pass draws nothing at all; indoors and in battle it never runs.
  await ev(() => { const o = launchGlow; window.__glowWas = o; window.__glow = { calls: 0, max: 0, changed: 0, read: 0 };
    launchGlow = function () { const G = window.__glow, a = G.read ? g.getImageData(0, 0, VW, VH).data : null; o(); G.calls++; if (!a) return;
      const d = g.getImageData(0, 0, VW, VH).data; for (let i = 0; i < d.length; i += 4) { G.max = Math.max(G.max, Math.min(d[i], d[i + 1])); if (d[i] !== a[i] || d[i + 1] !== a[i + 1] || d[i + 2] !== a[i + 2]) G.changed++; } }; });
  const glowRun = async (a, hm, moments) => {
    cur = `${a} at ${hm}`;
    await ev(([a, hm]) => { window.MC_DATE = `2026-12-16T${hm}:00`; setArea(a); const s = a === 'launch' ? [12, 5] : AREAS[a].start; player = ent(s[0], s[1], SPR.player, 'up'); buddy = ent(s[0], s[1], buddyArt(), 'up');
      dialog = null; menu = null; fadeTo = null; fade = 0; areaBanner = null; window.MC_LAUNCH = 3; }, [a, hm]);
    await p.waitForTimeout(60);
    await ev(() => { window.__glow = { calls: 0, max: 0, changed: 0, read: 1 }; });
    for (const t of moments) { await ev(t => { launchEv.forced = time - t; }, t); await p.waitForTimeout(45); }
    const G = await ev(() => { const G = window.__glow; G.read = 0; launchEv.forced = time - 9000; return G; }); await p.waitForTimeout(40);
    return G;
  };
  for (const a of SEE) {
    const G = await glowRun(a, '21:30', [.5, 2, 4, 14, 452]);
    if (!G.calls) F(`${a} at night: launchGlow never ran`);
    else if (G.max < 200) F(`${a} at night: nothing bright after the tint (brightest ${G.max}); the lights are being dimmed`);
  }
  for (const a of ['launch', 'cape']) { const G = await glowRun(a, '10:00', [-600, .5, 2, 14, 452]); if (G.changed) F(`${a} by day: the glow pass changed ${G.changed} pixels (it should draw nothing)`); }
  for (const where of ['indoors', 'battle']) {
    cur = `${where} at night`;
    await ev(w => { window.MC_DATE = '2026-12-16T21:30:00'; window.__glow = { calls: 0, max: 0, changed: 0, read: 0 };
      if (w === 'indoors') { setArea('center_c'); player = ent(5, 6, SPR.player, 'up'); buddy = ent(5, 6, buddyArt(), 'up'); }
      else { setArea('launch'); player = ent(12, 5, SPR.player, 'up'); buddy = ent(12, 5, buddyArt(), 'up'); team = [newMon(1, 30)]; startBattle(newMon(150, 10)); dialog = null; B.mode = 'menu'; }
      window.MC_LAUNCH = 1; }, where);
    for (const t of [.5, 2, 14, 452]) { await ev(t => { if (launchEv && launchEv.forced != null) launchEv.forced = time - t; }, t); await p.waitForTimeout(30); }
    const n = await ev(() => window.__glow.calls); if (n) F(`${where} at night: launchGlow ran ${n} times`);
    await ev(() => { if (scene === 'battle') { B = null; scene = 'world'; } if (launchEv) launchEv.forced = time - 9000; });
  }
  await ev(() => { launchGlow = window.__glowWas; delete window.MC_DATE; });
  console.log(`after dark: checked the lights in ${SEE.length} areas at 21:30, and the glow pass by day, indoors and in battle`);
  await b.close();
  const all = fails.concat(errs.map(e => 'page error: ' + e));
  for (const f of all.slice(0, 60)) console.log('FAIL ' + f);
  console.log(all.length ? `LAUNCHTEST FAILED: ${all.length} problem(s)` : 'LAUNCHTEST PASSED');
  process.exit(all.length ? 1 : 0);
})().catch(e => { console.error('LAUNCHTEST ERROR:', e); process.exit(2); });

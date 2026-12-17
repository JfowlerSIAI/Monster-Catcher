#!/usr/bin/env node
// launch test: PAD A's launches are scenery driven by the clock. Loads the real game headless and checks that the day's schedule
// is the same for a date whatever the hour and after a reload; that a forced launch (window.MC_LAUNCH) plays its whole sequence
// in every outdoor area that can see it (countdown, ignition, climb, smoke, the rumble, the first stage's double boom at that
// area's own delay, the hours after) with no page error, no dialog or menu, the player left where they stood and the game loop
// running; that flags.launch_seen goes up once per launch seen; and that nothing happens indoors or in battle.
// The test drives every frame itself (no waiting on the host's frames), sets the page's time zone, freezes the date with MC_DATE,
// and measures text with Courier New's advance (1229/2048 em, as texttest.js does), so no result depends on the machine.
// Usage: node tools/launchtest.js [webDir]
'use strict';
const path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }
const WEB = path.resolve(process.argv[2] || path.join(__dirname, '..', 'web'));
const STEPS = [-3600, -600, -61, -10, -2.5, -1, .5, 2, 5, 9, 14, 25, 45, 90, 200, 430]; // seconds from liftoff; the boom and after are run frame by frame
// runs in the page before the game: frames come only when the test asks for them, at a fixed step, on a clock the test owns
function harness() {
  let q = [], now = 0; window.requestAnimationFrame = f => q.push(f); performance.now = () => now; window.__errs = [];
  window.__frames = (n, ms = 1000 / 60) => { for (let i = 0; i < n; i++) { now += ms; const c = q; q = []; for (const f of c) try { f(now); } catch (e) { __errs.push(e.message); q.push(loop); } } };
  window.__alive = () => { const t0 = time; __frames(3); return time > t0; };
  window.__textOk = m => { const M = measure; measure = (s, size = 8) => String(s).length * size * 1229 / 2048; // Courier New's advance, whatever fonts this machine has
    try { return Array.isArray(m) && m.length > 0 && m.every(s => typeof s === 'string' && s.trim() && /^[\x20-\x7e]*$/.test(s) && wrap(s, 144).length <= 2); } finally { measure = M; } };
}
(async () => {
  const b = await chromium.launch(), fails = [], F = m => fails.push(m), errs = []; let cur = 'loading';
  const open = async (tz = 'America/New_York') => { const c = await b.newContext({ timezoneId: tz, viewport: { width: 480, height: 800 } }), p = await c.newPage();
    p.on('pageerror', e => errs.push(`${cur}: ${e.message}`)); await p.addInitScript(harness); await p.goto('file://' + path.join(WEB, 'index.html'));
    await p.waitForFunction(() => typeof __frames === 'function' && typeof AREAS !== 'undefined' && typeof SPR !== 'undefined' && SPR.player && (__frames(1), true), null, { timeout: 15000, polling: 20 });
    return p; };
  let p = await open(); const ev = (f, a) => p.evaluate(f, a);

  // 1. the schedule: one answer per date, whatever the hour, and the same after a reload; most days a launch, mostly early evening
  const days = []; for (let i = 0; i < 366; i++) { const d = new Date(Date.UTC(2026, 0, 1 + i)); days.push(d.toISOString().slice(0, 10)); }
  const year = q => q.evaluate(days => days.map(d => [0, 7, 13, 23].map(h => { window.MC_DATE = `${d}T${String(h).padStart(2, '0')}:15:00`; const n = clockNow(); return `${launchSlot(n)}:${launchScrub(n) ? 1 : 0}`; })), days);
  const a1 = await year(p);
  for (let i = 0; i < a1.length; i++) if (new Set(a1[i]).size !== 1) F(`schedule: ${days[i]} gives different launches at different hours (${a1[i].join(', ')})`);
  const p2 = await open(); const a2 = await year(p2); await p2.context().close();
  for (let i = 0; i < a1.length; i++) if (a1[i][0] !== a2[i][0]) F(`schedule: ${days[i]} changed after a reload (${a1[i][0]} then ${a2[i][0]})`);
  const mins = a1.map(r => +r[0].split(':')[0]), none = mins.filter(m => m < 0).length, am = mins.filter(m => m >= 0 && m < 720).length, pm = mins.filter(m => m >= 1020 && m < 1230).length;
  if (none < 20 || none > 110) F(`schedule: ${none} of 366 days have no launch (expected some, not most)`);
  if (am < 15 || am > 90) F(`schedule: ${am} morning launches in a year (expected an occasional one)`);
  if (pm < 200) F(`schedule: only ${pm} early-evening launches in a year (expected most days)`);
  if (mins.some(m => m >= 0 && !(m >= 400 && m < 620) && !(m >= 1040 && m < 1230))) F('schedule: a launch outside the morning and early-evening windows');
  const nearDays = await ev(() => { window.MC_DATE = '2026-12-16T12:00:00'; const n = clockNow(), x = launchNext(n, n.getTime()); return x instanceof Date ? (x - n) / 864e5 : null; });
  if (!(Number.isFinite(nearDays) && nearDays > 0 && nearDays < 7)) F(`schedule: launchNext found no launch in the coming week (${nearDays})`);
  console.log(`schedule: ${366 - none} launch days in 2026 (${am} mornings, ${pm} early evenings), stable across hours and a reload`);

  // 1b. clock changes: the slot is local minutes after midnight, so on the days the clocks change the launch is still at that local
  // time and inside its window, and the tide board at Beacon Inlet keeps one day's tides all day (here and in a zone without them)
  for (const tz of ['America/New_York', 'Asia/Kolkata']) {
    const q = tz === 'America/New_York' ? p : await open(tz);
    const r = await q.evaluate(days => { const out = [], hm = d => d.getHours() * 60 + d.getMinutes();
      for (const day of days) { window.MC_DATE = `${day}T12:00:00`; const m = launchSlot(clockNow()), tide = beaconTides().join(' ');
        for (const h of ['00:45', '01:05', '03:30', '23:30']) { window.MC_DATE = `${day}T${h}:00`; if (beaconTides().join(' ') !== tide) { out.push(`${day} ${h}: the tide board changed during the day`); break; } }
        if (m < 0 || day.endsWith('-07-16')) continue;
        window.MC_DATE = `${day}T${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:20`; const e = launchFind(clockNow());
        if (!e || hm(new Date(e.at)) !== m) out.push(`${day}: the launch set for ${m / 60 | 0}:${String(m % 60).padStart(2, '0')} happens at ${e ? new Date(e.at).toTimeString().slice(0, 5) : 'no time'}`);
        window.MC_DATE = `${day}T00:10:00`; const n = clockNow(), x = launchNext(n, n.getTime()); if (!launchScrub(n) && (!x || x.getDate() !== n.getDate() || hm(x) !== m)) out.push(`${day}: the next launch reads ${x && x.toString().slice(0, 21)}, not today at the set time`); }
      return out; }, days);
    for (const m of r.slice(0, 8)) F(`clock change (${tz}): ${m}`);
    if (q !== p) await q.context().close();
  }

  // 2. a forced launch in every area that sees it (launchView), stepped through its whole sequence on the game's own loop
  const SEE = await ev(() => Object.keys(launchView));
  await ev(() => { window.MC_DATE = '2026-12-16T12:00:00'; delete window.MC_HOUR; window.MC_WEATHER = null; window.tryEncounter = () => false; window.scopeStep = () => false;
    resetWorld(null); scene = 'world'; dialog = null; menu = null; fadeTo = null; fade = 0; flags = {};
    window.__tl = []; const _t = tone; tone = (f, d, type, v, when, f2) => { window.__tl.push([f, type, when || 0, launchT, f2]); return _t(f, d, type, v, when, f2); }; });
  for (const a of SEE) {
    cur = a;
    const r0 = await ev(a => { setArea(a); const s = AREAS[a].start; player = ent(s[0], s[1], SPR.player, 'up'); buddy = ent(s[0], s[1], buddyArt(), 'up');
      dialog = null; menu = null; fadeTo = null; fade = 0; areaBanner = null; window.__tl = []; window.MC_LAUNCH = 3; __frames(2);
      return { seen: flags.launch_seen || 0, forced: !!(launchEv && launchEv.forced != null && window.MC_LAUNCH == null), start: s }; }, a);
    if (!r0.forced) F(`${a}: MC_LAUNCH did not start a forced launch`);
    let shook = 0, turned = 0;
    for (const t of STEPS) {
      const st = await ev(t => { launchEv.forced = time - t; __frames(3); return { scene, area: areaName, x: player.x, y: player.y, dialog: !!dialog, menu: !!menu, shake: launchShake, up: npcs.some(n => n.lookDir), alive: __alive() }; }, t);
      if (st.scene !== 'world' || st.area !== a || st.dialog || st.menu) F(`${a} T${t >= 0 ? '+' : ''}${t}: the launch changed the game state (${JSON.stringify(st)})`);
      if (st.x !== r0.start[0] || st.y !== r0.start[1]) F(`${a} T${t}: the player moved`);
      if (!st.alive) F(`${a} T${t}: the game loop stopped`);
      shook = Math.max(shook, st.shake); turned += st.up ? 1 : 0;
    }
    // the first stage's double boom: run frame by frame through the window, at this area's own delay (distance on the range)
    const bm = await ev(a => { const far = launchFar[a], pad = launchPad[launchEv.pad], d = far ? far[3] : Math.hypot(player.x * TS + 8 - pad[0], player.y * TS + 8 - pad[1]) / TS / 40;
      window.__tl = []; launchEv.forced = time - (446 + d); for (let k = 0; k < 600 && launchT < 464 + d; k++) __frames(1, 50);
      return { d, booms: __tl.filter(x => x[0] === 52 && x[1] === 'square').map(x => [x[2], x[3]]) }; }, a);
    const at = bm.booms.map(x => x[1]);
    if (bm.booms.length !== 2 || bm.booms[0][0] !== 0 || Math.abs(bm.booms[1][0] - .3) > 1e-9) F(`${a}: expected the two booms of the double boom, heard ${JSON.stringify(bm.booms)}`);
    else if (at.some(t => t < 452 + bm.d - 1e-6 || t > 452 + bm.d + .11)) F(`${a}: the double boom came at T+${at[0].toFixed(2)} s, not at T+${(452 + bm.d).toFixed(2)} s (this area's delay ${bm.d.toFixed(2)} s)`);
    const r1 = await ev(() => { for (const t of [900, 4000]) { launchEv.forced = time - t; __frames(3); } return { seen: flags.launch_seen || 0 }; });
    if (r1.seen !== r0.seen + 1) F(`${a}: launches seen went from ${r0.seen} to ${r1.seen} (expected one more)`);
    if (a === 'launch' && !(shook > 0)) F('launch: the screen never shook');
    if (await ev(() => npcs.some(n => !n.trainer && !n.act)) && !turned) F(`${a}: nobody turned to look`);
    // the rumble: the drone under the crackle, all through the climb (a whole run again, counted from ignition)
    const rum = await ev(() => { window.MC_LAUNCH = 1; __frames(1); window.__tl = []; launchEv.forced = time + 3; for (let k = 0; k < 900 && launchT < 40; k++) __frames(1, 50);
      return __tl.filter(x => x[1] === 'sawtooth' && x[0] < 50 && x[4] === 27).length; });
    if (rum < 20) F(`${a}: only ${rum} rumble notes through the climb`);
    // the same launch, seen again after walking out and back in, is not counted twice
    const again = await ev(() => { const n = flags.launch_seen; launchEv.forced = time - 3; setArea(areaName); __frames(3); const m = flags.launch_seen; launchEv.forced = time - 9000; __frames(2); return [n, m]; });
    if (again[1] !== again[0]) F(`${a}: the same launch was counted twice`);
  }
  console.log(`forced launches: ${SEE.join(', ')} x ${STEPS.length} moments plus the boom and the rumble frame by frame; launches seen ${await ev(() => flags.launch_seen)}`);

  // 2b. the real clock: a launch watched at liftoff counts; one the clock has jumped past does not (a long pause, or the clock set
  // forward, while the count was cached a moment short of liftoff); and townsfolk who turned to watch get their walk back
  const rc = await ev(() => { const out = {}, put = d => { window.MC_DATE = d; }, home = () => { setArea('cape'); const s = AREAS.cape.start; player = ent(s[0], s[1], SPR.player, 'up'); buddy = ent(s[0], s[1], buddyArt(), 'up'); dialog = menu = null; launchSync = 0; }; // read the clock on the next frame
    window.MC_LAUNCH = null; launchEv = null; flags = {};
    put('2026-12-16T20:10:05'); home(); __frames(3); out.watched = flags.launch_seen || 0; out.turned = npcs.filter(n => n.lookDir).length;
    put('2026-12-17T12:00:00'); __frames(90); out.stillTurned = npcs.filter(n => n.lookDir).length; out.frozen = npcs.filter(n => !n.trainer && !n.act && !n.still && n.wait >= 1e8).length;
    flags = {}; put('2026-12-16T20:09:59.970'); home(); __frames(1); out.primed = launchT; put('2026-12-17T20:00:00'); __frames(3, 50); out.jumped = flags.launch_seen || 0;
    flags = {}; put('2026-12-16T20:09:59.970'); home(); __frames(1); put('2026-12-17T12:00:00'); __frames(1, 3600e3); out.paused = flags.launch_seen || 0; out.afterPause = launchEv && launchEv.key;
    delete window.MC_DATE; return out; });
  if (rc.watched !== 1) F(`real clock: watching at T+5 s counted ${rc.watched} launches (expected 1)`);
  if (!rc.turned) F('real clock: nobody at the Cape turned to watch at T+5 s');
  if (rc.stillTurned || rc.frozen) F(`real clock: after the clock moved past the launch, ${rc.stillTurned} townsfolk still face it and ${rc.frozen} cannot walk`);
  if (!(rc.primed < 0 && rc.primed > -1)) F(`real clock: could not prime the count a moment before liftoff (T${rc.primed})`);
  if (rc.jumped) F('real clock: a launch the clock jumped past was counted as seen');
  if (rc.paused || rc.afterPause != null) F(`real clock: after an hour's pause, a launch was counted (${rc.paused}) or the old count kept (${rc.afterPause})`);

  // 2b1. the clock set back: a launch already counted is not counted again, so the saved count of launches seen stays with the
  // journal's (two launches on two dates, the first seen again after the clock goes back)
  const back = await ev(() => { const rows = [], home = () => { setArea('cape'); const s = AREAS.cape.start; player = ent(s[0], s[1], SPR.player, 'up'); buddy = ent(s[0], s[1], buddyArt(), 'up'); dialog = menu = tcView = null; launchSync = 0; };
    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${d.toTimeString().slice(0, 8)}`, after = (day, pad) => {
      window.MC_DATE = `${day}T12:00:00`; let e = null; if (pad === 'B') for (let m = 0; m < 1440 && !(e && e.pad === 'B'); m += 10) e = launchFind(launchAt(clockNow(), m)); const at = e ? e.at : launchAt(clockNow(), launchSlot(clockNow())).getTime(); return iso(new Date(at + 5000)); };
    flags = {}; for (const [day, pad] of [['2026-12-16', 'A'], ['2026-07-16', 'B'], ['2026-12-16', 'A']]) { window.MC_DATE = after(day, pad); home(); __frames(3); rows.push([flags.launch_seen || 0, journalLog().launches]); }
    delete window.MC_DATE; flags = {}; return rows; });
  if (back.some(([seen, j]) => seen !== j) || back[2][0] !== 2) F(`clock set back: launches seen and the journal's launches go ${back.map(r => r.join('/')).join(', ')} (expected 1/1, 2/2, 2/2)`);

  // 2b2. a launch counts as seen only if the sky could be seen: not with the page hidden, nor under the journal or the pause menu; the countdown runs on underneath, so closing them while the light still climbs gives the credit (a dialog box is fine)
  const cover = await ev(() => { const out = [], put = t => { window.MC_DATE = `2026-12-16T${new Date(lt.getTime() + t * 1000).toTimeString().slice(0, 8)}`; };
    const home = () => { setArea('cape'); const s = AREAS.cape.start; player = ent(s[0], s[1], SPR.player, 'up'); buddy = ent(s[0], s[1], buddyArt(), 'up'); dialog = menu = tcView = null; launchSync = 0; };
    window.MC_DATE = '2026-12-16T12:00:00'; const lt = launchAt(clockNow(), launchSlot(clockNow())); team = [newMon(1, 20)];
    const ways = { journal: [() => { tcView = { journal: true, page: 0 }; }, () => { tcView = null; }], 'pause menu': [() => pauseMenu(), () => { menu = null; }],
      'hidden page': [() => Object.defineProperty(document, 'hidden', { value: true, configurable: true }), () => { delete document.hidden; }],
      dialog: [() => say(['A long chat.', 'And more of it.', 'And more.']), () => { dialog = null; }] };
    for (const [k, [on, off]] of Object.entries(ways)) {
      flags = {}; put(-2); home(); __frames(2); on(); for (const t of [1, 30, 60]) { put(t); __frames(70); } const under = flags.launch_seen || 0; off(); put(70); __frames(70); const after = flags.launch_seen || 0;
      if (k === 'dialog' ? under !== 1 : under) out.push(`${k}: the launch counted ${under} while ${k === 'dialog' ? 'a dialog box was up (it should count)' : 'the sky was covered'}`);
      if (after !== 1) out.push(`${k}: closed while the light still climbs, the launch counted ${after}`);
      flags = {}; put(-2); home(); __frames(2); on(); for (const t of [1, 40, 79]) { put(t); __frames(70); } off(); put(90); __frames(70);
      if (k !== 'dialog' && flags.launch_seen) out.push(`${k}: covered for the whole climb, the launch still counted`);
    }
    delete window.MC_DATE; flags = {}; return out; });
  for (const m of cover) F(`seen only in sight: ${m}`);
  // and not under a wild encounter's flash: it covers the sky until the battle starts; the count runs on through it
  const flash = await ev(() => { const out = {}; window.MC_DATE = '2026-12-16T12:00:00'; flags = {}; team = [newMon(1, 20)];
    setArea('beachline'); const s = AREAS.beachline.start; player = ent(s[0], s[1], SPR.player, 'up'); buddy = ent(s[0], s[1], buddyArt(), 'up'); dialog = menu = tcView = null; fade = 0;
    window.MC_LAUNCH = .3; __frames(2); const t0 = launchT; encFoe = newMon(DATA.species[2].id, 5); encFlash = .9;
    for (let k = 0; k < 120 && scene !== 'battle'; k++) __frames(1); out.battle = scene === 'battle'; out.seen = flags.launch_seen || 0; out.ran = launchT - t0;
    B = null; scene = 'world'; encFlash = 0; encFoe = null; __frames(3); out.after = flags.launch_seen || 0; launchEv.forced = time - 9000; __frames(2); delete window.MC_DATE; flags = {}; return out; });
  if (!flash.battle) F('seen only in sight: the encounter flash did not lead into a battle');
  if (flash.seen) F(`seen only in sight: the launch counted ${flash.seen} under the encounter flash`);
  if (flash.ran < .5) F(`seen only in sight: the count stopped during the encounter flash (ran ${flash.ran.toFixed(2)} s)`);
  if (flash.after !== 1) F(`seen only in sight: back from the battle with the light still climbing, the launch counted ${flash.after}`);

  // 2c. what the town says agrees with what flies, checked by the event, its time and which lines are chosen (not by their wording or
  // where anyone stands): someone who comes at the advertised minute gets credit (the light still climbs at T+80 s); PAD B's one morning
  // is told by the signs and the Inn notice exactly while its rocket is out; the Annex note gives today's window, or its old note on a
  // day with none; a scrub names the day of the next try; the family home after a scrub does not say it went; the special mornings
  // and nights choose their own lines
  const said = await ev(() => { const out = [], put = d => { window.MC_DATE = d; }, txt = x => (typeof x === 'function' ? x() : x).join(' / ');
    const texts = a => AREAS[a].signs.map(s => txt(s.text)).concat((AREAS[a].reads || []).map(r => txt(r.text))), says = (a, w) => texts(a).some(t => t.includes(w));
    const speaks = (a, lines) => AREAS[a].npcs.some(n => typeof n[3] === 'function' && n[3]() === lines);
    const at = a => { setArea(a); const s = AREAS[a].start; player = ent(s[0], s[1], SPR.player, 'up'); buddy = ent(s[0], s[1], buddyArt(), 'up'); dialog = menu = null; launchSync = 0; };
    const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, iso = d => `${ymd(d)}T${d.toTimeString().slice(0, 8)}`;
    put('2026-12-16T12:00:00'); const lt = launchAt(clockNow(), launchSlot(clockNow()));
    for (const [sec, want] of [[60, 1], [85, 0]]) { flags = {}; put(iso(new Date(lt.getTime() + sec * 1000))); at('cape'); __frames(3);
      if ((flags.launch_seen || 0) !== want) out.push(`arriving at T+${sec} s counted ${flags.launch_seen || 0} launches (expected ${want})`); }
    put('2026-07-16T09:31:00'); const e1 = launchFind(clockNow()), tm = e1 && launchWhen(new Date(e1.at), clockNow()).split(', ')[1];
    if (!e1 || e1.pad !== 'B' || clockNow().getTime() - e1.at >= 0) out.push(`July 16 before liftoff: PAD B's rocket is not counting down (${JSON.stringify(e1)})`);
    else {
      for (const [a, w] of [['cape', 'a sign in town'], ['launch', 'a sign on the range']]) if (!says(a, tm)) out.push(`July 16 before liftoff: no ${w} gives PAD B's liftoff time ${tm}`);
      if (!launchNotice().some(l => l.includes(tm))) out.push(`July 16 before liftoff: the Inn notice does not give ${tm}: ${launchNotice().join(' / ')}`);
      const first = new Date(e1.at - 1920e3 - 6e4); put(iso(first)); const e0 = launchFind(clockNow());
      if (e0 && e0.pad === 'B') out.push(`July 16 before the boards announce it: PAD B's rocket is already out`);
      if (says('cape', tm) || says('launch', tm) || launchNotice().some(l => l.includes(tm))) out.push(`July 16 before its rocket is out: a notice already gives ${tm}`);
      put(iso(new Date(e1.at - 1920e3 + 6e4))); const e2 = launchFind(clockNow()); // just after its rocket is out, every notice already tells it
      if (!e2 || e2.pad !== 'B') out.push('July 16: PAD B\'s rocket is not out half an hour before liftoff');
      else if (!says('cape', tm) || !says('launch', tm) || !launchNotice().some(l => l.includes(tm))) out.push(`July 16, with PAD B's rocket out: not every notice gives ${tm}`);
      put(iso(new Date(e1.at + 28 * 6e4))); const net = launchDay(clockNow(), 14), nd = `${launchMon[net.getMonth()]} ${net.getDate()}`;
      if (!launchNotice().some(l => l.includes(tm) && l.includes(nd))) out.push(`July 16 after liftoff: the Inn notice does not give the liftoff and the next date (${nd}): ${launchNotice().join(' / ')}`);
      if (!says('cape', nd)) out.push(`July 16 after liftoff: no sign in town gives the next date ${nd}`);
      if (!speaks('cape', capeRegularCheer)) out.push('July 16 after liftoff: nobody at the Cape has their line for that morning');
      put(iso(new Date(e1.at - 6e4))); if (speaks('cape', capeRegularCheer)) out.push('July 16 before liftoff: the line for after it already comes up');
    }
    put('2026-12-24T12:00:00'); const dl = launchSlot(clockNow()); put(iso(dl >= 0 ? new Date(launchAt(clockNow(), dl).getTime() + 5000) : clockNow())); // the 24th's own line, even while that evening's launch climbs
    if (!speaks('cape', capeOldNight)) out.push('December 24: nobody at the Cape has their line for that night');
    put('2026-12-23T12:00:00'); if (speaks('cape', capeOldNight)) out.push('December 23: the line for the 24th already comes up');
    put('2026-12-16T12:00:00'); const w = launchWhen(lt, clockNow()).split(', ')[1], note = capeNoteLines();
    if (note === capeNoteOld || !note.some(l => l.includes(w))) out.push(`the Annex note on a launch day does not give today's window ${w}: ${note.join(' / ')}`);
    if (!texts('cape').includes(note.join(' / '))) out.push('the Annex note is not posted anywhere in town');
    for (let i = 0; i < 40; i++) { const d = new Date(2026, 0, 1 + i); if (launchSlot(d) >= 0) continue; put(`${ymd(d)}T12:00:00`); if (capeNoteLines() !== capeNoteOld) out.push(`the Annex note on a day with no launch is not the old note`); break; }
    const wd = d => d.toLocaleDateString('en-US', { weekday: 'long' }), again = { 1: new Set(), 2: new Set() }; let far = 0, near = 0;
    for (let i = 0; i < 366 && (!far || !near); i++) { const d = new Date(2026, 0, 1 + i), m = launchSlot(d); if (m < 0 || !launchScrub(d)) continue;
      put(iso(launchAt(d, m + 20))); const c = clockNow(), x = launchNext(c, c.getTime() + 36e5), k = launchSerial(x) - launchSerial(c), day = launchAgain();
      if (k > 1 && !day.includes(wd(x))) out.push(`scrub on ${c.toDateString()}: the next try is ${x.toDateString()}, but it is told as "${day}"`);
      again[k > 1 ? 2 : 1].add(k > 1 ? day.replace(wd(x), '') : day);
      for (const l of [launchTalk('count'), launchTalk(capeLocal), launchTalk(capeBench)]) if (!l || !l.some(s => s.includes(day))) out.push(`scrub on ${c.toDateString()}: a scrub line does not say when they try again (${l && l.join(' ')})`);
      if (k === 1) near++; else far++;
      put(iso(launchAt(d, m + 60))); if (capeHomeTalk() === capeHomeFlown) out.push(`at home after the scrub on ${c.toDateString()}: told as a launch that went`); }
    if (!far || !near) out.push(`no scrub found with the next try ${far ? 'the next day' : 'days away'}`);
    else if (again[1].size !== 1 || [...again[1]][0] === [...again[2]][0]) out.push(`a next try the next day and one days away are told alike (${[...again[1]]} / ${[...again[2]]})`);
    for (let i = 0; i < 366; i++) { const d = new Date(2026, 0, 1 + i), m = launchSlot(d); if (m < 0 || m >= 720 || launchScrub(d)) continue; put(iso(launchAt(d, m + 60)));
      if (capeHomeTalk() !== capeHomeFlown) out.push(`at home an hour after the launch on ${d.toDateString()}: not told as a launch that went`); break; }
    delete window.MC_DATE; flags = {}; return out; });
  for (const m of said) F(`launch news: ${m}`);

  // 2c2. a scrub day: until the count stops, every live notice gives the attempt that is scheduled; once it scrubs, they give the scrub
  // and the next attempt, and the Annex note shows that it is out of date
  const scrubDay = await ev(() => { const out = [], iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${d.toTimeString().slice(0, 8)}`;
    const texts = a => AREAS[a].signs.map(s => (typeof s.text === 'function' ? s.text() : s.text).join(' ')), hm = d => launchWhen(d, d).split(', ')[1];
    const padA = () => { const b = launchBoardA().join(' '); return texts('launch').filter(x => x.includes(b)).join(' ') || '(no sign shows the PAD A board)'; }; // the range sign that carries the PAD A board, wherever it stands
    let n = 0;
    for (let i = 0; i < 366 && n < 3; i++) { const d = new Date(2026, 0, 1 + i), m = launchSlot(d); if (m < 0 || !launchScrub(d)) continue; n++;
      const at = launchAt(d, m), want = hm(at);
      for (const [lab, t] of [['that morning', -8 * 3600], ['a minute before liftoff', -60]]) { window.MC_DATE = iso(new Date(at.getTime() + t * 1000));
        const inn = launchNotice()[0], gate = capeGate().join(' '), pad = padA(), note = capeNoteLines().join(' '), count = launchHMS(launchClock(t)); // in the count, the sign shows how long is left
        for (const [k, x] of [['the Inn notice', inn], ['the range gate', gate], ['the PAD A sign', pad], ['the Annex note', note]]) if (!x.includes(k === 'the PAD A sign' && t > -18000 ? count : want))
          out.push(`${d.toDateString()} ${lab}: ${k} does not give the attempt at ${want}: ${x}`); }
      const before = capeNoteLines().join(' '); window.MC_DATE = iso(new Date(at.getTime() + 60e3)); const c = clockNow(), nx = launchNext(c, c.getTime()), next = hm(nx);
      if (launchState().phase !== 'scrub') out.push(`${d.toDateString()}: the count did not scrub`);
      for (const [k, x] of [['the Inn notice', launchNotice()[0]], ['the PAD A sign', padA()]]) if (!x.includes(next)) out.push(`${d.toDateString()} after the scrub: ${k} does not give the next attempt at ${next}: ${x}`);
      const after = capeNoteLines().join(' '); if (after === before || !after.includes(want)) out.push(`${d.toDateString()} after the scrub: the Annex note still reads as current: ${after}`);
      for (const [ms, gone] of [[-31001, false], [-31000, true]]) { // the moment the count stops is the same for every notice
        window.MC_DATE = `${iso(new Date(at.getTime() + ms))}.${String((at.getTime() + ms) % 1000 + 1000).slice(1)}`; const c2 = clockNow(), st = launchState(), nn = launchNext(c2, c2.getTime());
        const sameDay = nn && launchSerial(nn) === launchSerial(c2), later = hm(launchNext(c2, at.getTime() + 1)), signNext = later !== want && padA().includes(later); // the sign gives the next attempt once it has scrubbed
        if ((st.phase === 'scrub') !== gone || sameDay === gone || signNext !== gone) out.push(`${d.toDateString()} at T${ms / 1000} s: ${gone ? 'not every notice has scrubbed' : 'a notice has scrubbed early'} (phase ${st.phase}, next attempt today ${sameDay}, PAD A sign gives the next attempt ${signNext})`); }
    }
    if (n < 3) out.push(`only ${n} scrub days found`);
    delete window.MC_DATE; return out; });
  for (const m of scrubDay) F(`scrub day: ${m}`);

  // 2c3. finding the launch: while PAD A's rocket waits on the pad, the range tells you where to stand to see it (the climb is above
  // the screen from the sign and the road); in the viewing park a notice beside PAD B's board gives PAD A's next launch; and PAD B's
  // board takes its revision page when the player holds every badge the game has (BADGES), not before
  const find = await ev(() => { const out = [], txt = x => typeof x === 'function' ? x() : x, iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${d.toTimeString().slice(0, 8)}`;
    const best = typeof launchBestView === 'string' ? launchBestView : null, told = () => !!best && (AREAS.launch.signs.some(s => txt(s.text).includes(best)) || AREAS.launch.npcs.some(n => typeof n[3] === 'function' && n[3]().includes(best)));
    window.MC_DATE = '2026-12-16T12:00:00'; const lt = launchAt(clockNow(), launchSlot(clockNow()));
    for (const t of [-7200, -600, -30]) { window.MC_DATE = iso(new Date(lt.getTime() + t * 1000)); if (!told()) out.push(`at T${t} s with the rocket on the pad, nobody on the range says where to stand to see it`); }
    for (const t of [120, 4 * 3600]) { window.MC_DATE = iso(new Date(lt.getTime() + t * 1000)); if (told()) out.push(`at T+${t} s, with the pad empty, the range still says where to stand`); }
    window.MC_DATE = '2026-12-16T12:00:00'; const c = clockNow(), nx = launchWhen(launchNext(c, c.getTime()), c).split(', ')[1];
    const bd = AREAS.cape.signs.find(s => JSON.stringify(txt(s.text)) === JSON.stringify(capeBoard()));
    if (!bd) out.push('no PAD B board in town'); else if (!AREAS.cape.signs.some(s => s !== bd && Math.abs(s.x - bd.x) + Math.abs(s.y - bd.y) <= 3 && txt(s.text).join(' ').includes(nx))) out.push(`nothing beside PAD B's board gives PAD A's next launch (${nx})`);
    const all = Object.keys(BADGES); badges = all.slice(0, -1); const n0 = capeBoard().length; badges = all.slice(); const n1 = capeBoard().length; badges = [];
    if (n1 !== n0 + 1) out.push(`PAD B's board with every badge has ${n1} pages, with all but one ${n0} (expected one more page)`);
    delete window.MC_DATE; return out; });
  for (const m of find) F(`finding the launch: ${m}`);

  // 2d. the cost of drawing a launch, counted in one frame: the smoke's particles carry their own fixed numbers (no trigonometry per
  // particle per frame), and what is off screen is not worked out
  const cost = await ev(() => { const S = Math.sin, dI = g.drawImage, fR = g.fillRect, D0 = launchDraw, G0 = launchGlow, n = { sin: 0, draw: 0 }; let on = false;
    Math.sin = x => { if (on) n.sin++; return S(x); }; g.drawImage = function () { if (on) n.draw++; return dI.apply(this, arguments); }; g.fillRect = function () { if (on) n.draw++; return fR.apply(this, arguments); };
    launchDraw = () => { on = true; D0(); on = false; }; launchGlow = () => { on = true; G0(); on = false; };
    const run = (hm, x, y, t) => { window.MC_DATE = `2026-12-16T${hm}:00`; setArea('launch'); player = ent(x, y, SPR.player, 'up'); buddy = ent(x, y, buddyArt(), 'up'); dialog = menu = null;
      window.MC_LAUNCH = 1; __frames(2); launchEv.forced = time - t; __frames(2); n.sin = 0; n.draw = 0; __frames(1); const r = { sin: n.sin, draw: n.draw }; launchEv.forced = time - 9000; __frames(2); return r; };
    const out = { day: run('12:00', 12, 5, 10), night: run('20:20', 28, 8, 5), far: run('12:00', 30, 24, 10) };
    Math.sin = S; g.drawImage = dI; g.fillRect = fR; launchDraw = D0; launchGlow = G0; delete window.MC_DATE; return out; });
  if (cost.day.sin > 60) F(`drawing cost: ${cost.day.sin} sine calls in one frame at T+10 s by the pad (budget 60)`);
  if (cost.night.sin > 150) F(`drawing cost: ${cost.night.sin} sine calls in one frame at T+5 s at night by the lagoon (budget 150)`);
  if (cost.far.sin > 60 || cost.far.draw > 40) F(`drawing cost: with the pad far off screen, ${cost.far.sin} sine calls and ${cost.far.draw} draws in one frame`);
  console.log(`drawing cost in one frame: by the pad at T+10 s ${cost.day.sin} sines, ${cost.day.draw} draws; at night by the lagoon ${cost.night.sin} sines; far from the pad ${cost.far.sin} sines, ${cost.far.draw} draws`);

  // 3. indoors and in battle: nothing at all (no count, no sound, no shake), and the loop keeps running
  for (const where of ['indoors', 'battle']) {
    cur = where;
    const r = await ev(([w, steps]) => { if (w === 'indoors') { setArea('center_c'); player = ent(5, 6, SPR.player, 'up'); buddy = ent(5, 6, buddyArt(), 'up'); }
      else { setArea('launch'); player = ent(1, 12, SPR.player, 'up'); buddy = ent(1, 12, buddyArt(), 'up'); team = [newMon(1, 30)]; startBattle(newMon(150, 10)); dialog = null; B.mode = 'menu'; }
      window.__tl = []; const seen = flags.launch_seen || 0; window.MC_LAUNCH = 1; __frames(2);
      for (const t of steps.concat([452, 456, 470])) { if (launchEv && launchEv.forced != null) launchEv.forced = time - t; __frames(3); }
      const out = { seen: (flags.launch_seen || 0) - seen, tones: __tl.length, shake: launchShake, scene, alive: __alive() };
      if (scene === 'battle') { B = null; scene = 'world'; } if (launchEv) launchEv.forced = time - 9000; window.MC_LAUNCH = null; return out; }, [where, STEPS]);
    if (r.seen) F(`${where}: a launch was counted`); if (r.tones) F(`${where}: a launch made ${r.tones} sounds`); if (r.shake) F(`${where}: the screen shook`);
    if (where === 'battle' && r.scene !== 'battle') F(`battle: the launch ended the battle (scene ${r.scene})`);
    if (!r.alive) F(`${where}: the game loop stopped`);
  }
  // 4. the lines that follow the launch, on the boards and from people, in every phase, are dialog-safe
  const bad = await ev(() => { const out = [];
    for (const t of [-20000, -4000, -1000, -700, -30, 5, 300, 450, 2000]) for (const scrub of [false, true]) { launchEv = { pad: 'A', forced: time - t, key: 't' + t, scrub, dusk: false };
      for (const [k, m] of [['notice', launchNotice()], ['PAD A sign', launchBoardA()], ['count', launchTalk('count')], ['eager', launchTalk('eager')], ['crew', launchTalk('crew')]]) if (m !== null && !__textOk(m)) out.push(`${k} at T${t}${scrub ? ' (scrub)' : ''}: ${JSON.stringify(m)}`); }
    launchEv = null; return out; });
  for (const m of bad) F(`text: ${m}`);
  const spans = await ev(() => [[59, '59 seconds'], [61, '2 minutes'], [3599, '1 hour'], [3660, '1 hour, 1 minute'], [5400, '1 hour, 30 minutes'], [7199, '2 hours'], [7260, '2 hours, 1 minute']].filter(([s, w]) => launchSpan(s) !== w).map(([s, w]) => `${s} s reads "${launchSpan(s)}", not "${w}"`));
  for (const m of spans) F(`time left: ${m}`);

  // 5. after dark (21:30) the lights are drawn by launchGlow after the night tint, so in every area that sees a launch the flame, the
  // climbing light or the landing burn is brighter than anything under the tint can be (it keeps red below 111 and green below 126).
  // By day the glow pass draws nothing at all; indoors and in battle it never runs.
  await ev(() => { const o = launchGlow; window.__glowWas = o; window.__glow = { calls: 0, max: 0, changed: 0, read: 0 };
    launchGlow = function () { const G = window.__glow, a = G.read ? g.getImageData(0, 0, VW, VH).data : null; o(); G.calls++; if (!a) return;
      const d = g.getImageData(0, 0, VW, VH).data; for (let i = 0; i < d.length; i += 4) { G.max = Math.max(G.max, Math.min(d[i], d[i + 1])); if (d[i] !== a[i] || d[i + 1] !== a[i + 1] || d[i + 2] !== a[i + 2]) G.changed++; } }; });
  const glowRun = (a, hm, moments) => { cur = `${a} at ${hm}`; return ev(([a, hm, moments]) => {
    window.MC_DATE = `2026-12-16T${hm}:00`; setArea(a); const s = a === 'launch' ? [12, 5] : AREAS[a].start; player = ent(s[0], s[1], SPR.player, 'up'); buddy = ent(s[0], s[1], buddyArt(), 'up');
    dialog = null; menu = null; fadeTo = null; fade = 0; areaBanner = null; window.MC_LAUNCH = 3; __frames(3);
    window.__glow = { calls: 0, max: 0, changed: 0, read: 1 };
    for (const t of moments) { launchEv.forced = time - t; __frames(2); }
    const G = window.__glow; G.read = 0; launchEv.forced = time - 9000; __frames(2); return G; }, [a, hm, moments]); };
  for (const a of SEE) {
    const G = await glowRun(a, '21:30', [.5, 2, 4, 14, 452]);
    if (!G.calls) F(`${a} at night: launchGlow never ran`);
    else if (G.max < 200) F(`${a} at night: nothing bright after the tint (brightest ${G.max}); the lights are being dimmed`);
  }
  for (const a of ['launch', 'cape']) { const G = await glowRun(a, '10:00', [-600, .5, 2, 14, 452]); if (G.changed) F(`${a} by day: the glow pass changed ${G.changed} pixels (it should draw nothing)`); }
  for (const where of ['indoors', 'battle']) {
    cur = `${where} at night`;
    const n = await ev(w => { window.MC_DATE = '2026-12-16T21:30:00'; window.__glow = { calls: 0, max: 0, changed: 0, read: 0 };
      if (w === 'indoors') { setArea('center_c'); player = ent(5, 6, SPR.player, 'up'); buddy = ent(5, 6, buddyArt(), 'up'); }
      else { setArea('launch'); player = ent(12, 5, SPR.player, 'up'); buddy = ent(12, 5, buddyArt(), 'up'); team = [newMon(1, 30)]; startBattle(newMon(150, 10)); dialog = null; B.mode = 'menu'; }
      window.MC_LAUNCH = 1; __frames(2);
      for (const t of [.5, 2, 14, 452]) { if (launchEv && launchEv.forced != null) launchEv.forced = time - t; __frames(2); }
      const n = window.__glow.calls; if (scene === 'battle') { B = null; scene = 'world'; } if (launchEv) launchEv.forced = time - 9000; window.MC_LAUNCH = null; return n; }, where);
    if (n) F(`${where} at night: launchGlow ran ${n} times`);
  }
  await ev(() => { launchGlow = window.__glowWas; });
  console.log(`after dark: checked the lights in ${SEE.length} areas at 21:30, and the glow pass by day, indoors and in battle`);
  const pe = await ev(() => __errs.slice()); for (const e of pe) errs.push(`in a frame: ${e}`);
  await b.close();
  const all = fails.concat(errs.map(e => 'page error: ' + e));
  for (const f of all.slice(0, 60)) console.log('FAIL ' + f);
  console.log(all.length ? `LAUNCHTEST FAILED: ${all.length} problem(s)` : 'LAUNCHTEST PASSED');
  process.exit(all.length ? 1 : 0);
})().catch(e => { console.error('LAUNCHTEST ERROR:', e); process.exit(2); });

#!/usr/bin/env node
// Music test (the background-music sequencer in game.js, beside musicTick). Checks, without sound hardware:
//  - every track in MUSIC_TRACKS is well formed (notes, chords, bar lines, voice lengths, intro loop point), malformed
//    scores (zero or negative tempo or lengths, loop points outside the track) are refused without hanging, and every
//    area (day and night), scene and battle kind maps to a track that exists; rooms and routes not in the table fall back
//  - the battle-sim app, assembled as its build script does, plays no music and keeps its sound effects
//  - with no AudioContext (before the first input, in a browser without Web Audio, and in a Node sandbox like the
//    battle sim's tools) music does nothing and the game runs
//  - with a fake AudioContext whose clock the test drives: notes are scheduled a short way ahead and never in the past,
//    none when MUSIC or SOUND is off (pause menu entries), a long pause resumes without a burst, scene fades and
//    track changes (scenes, areas, day/night, battles, victory, the encounter flash) switch cleanly, the Inn heal and a
//    new badge play their jingles and the interrupted track comes back (the heal jingle answers the heal itself, not
//    the words on screen: it plays with a wide font and reworded text, and not for other dialogs), and few oscillators
//    sound at once
//  - MUSIC:OFF survives a restart and leaves SOUND alone; the MUSIC entry fits the pause menu when scrolled to
//  - the game loop keeps running throughout and the sequencer never records a fault
// Usage: node tools/musictest.js [webDir]   -> exit 1 on any failure.
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), os = require('os');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }
const WEB = path.resolve(process.argv[2] || path.join(__dirname, '..', 'web'));

// runs in the page before the game: test-driven frames, and (unless told otherwise) a fake AudioContext whose clock
// moves 1/60 s per frame and which records every oscillator the game makes
function harness([music, noAudio, refuse, em]) {
  if (em) CanvasRenderingContext2D.prototype.measureText = function (t) { const m = /(\d+(?:\.\d+)?)px/.exec(this.font); return { width: String(t).length * (m ? +m[1] : 10) * em }; }; // a host font with this advance
  if (music != null) localStorage.setItem('mc_music', music); else localStorage.removeItem('mc_music');
  localStorage.removeItem('mc_sound'); localStorage.removeItem('mc_save');
  if (refuse) { const get = Storage.prototype.getItem; // storage that is full or unavailable: every write throws, and so does reading the MUSIC setting
    Storage.prototype.getItem = function (k) { if (k === 'mc_music') throw new DOMException('refused', 'SecurityError'); return get.call(this, k); };
    Storage.prototype.setItem = function () { throw new DOMException('refused', 'QuotaExceededError'); }; }
  let q = [], now = 0; window.requestAnimationFrame = f => q.push(f); performance.now = () => now;
  window.__errs = []; window.MC_HOUR = 12; window.MC_WEATHER = null;
  window.__frames = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; if (window.__ac) __ac.currentTime += 1 / 60; const c = q; q = []; for (const f of c) try { f(now); } catch (e) { __errs.push(e.message); q.push(loop); } } };
  window.__press = (k, n = 1) => { for (let i = 0; i < n; i++) { keys[k] = 1; __frames(1); keys[k] = 0; __frames(1); for (let j = 0; j < 60 && fadeTo; j++) __frames(1); } };
  window.__pick = label => { for (let i = 0, n = menu ? menu.items.length : 0; i < n && menu.items[menu.i].label !== label; i++) __press('down'); }; // a menu row by its label, with real presses
  if (noAudio) { delete window.AudioContext; delete window.webkitAudioContext; window.AudioContext = undefined; window.webkitAudioContext = undefined; return; }
  const param = v => ({ value: v, events: 0, setValueAtTime(x) { this.value = x; this.events++; }, linearRampToValueAtTime(x) { this.value = x; this.events++; },
    exponentialRampToValueAtTime(x) { if (!(x > 0)) throw new RangeError('exponential ramp to ' + x); this.value = x; this.events++; },
    setTargetAtTime(x, t, c) { if (!(c >= 0) || !(t >= 0)) throw new RangeError('bad setTargetAtTime'); this.value = x; this.events++; }, cancelScheduledValues() { },
    setValueCurveAtTime(c, t, d) { if (!(c && c.length > 1) || !(t >= 0) || !(d > 0)) throw new RangeError('bad setValueCurveAtTime'); if (this.curveEnd > t) throw new Error('overlapping value curves'); this.curveEnd = t + d; this.events++; } });
  const node = (ac, kind) => { const n = { kind, context: ac, out: null, connect(d) { n.out = d; return d; }, disconnect() { n.out = null; } }; return n; };
  class FakeAC {
    constructor() { this.currentTime = 0; this.sampleRate = 44100; this.state = 'running'; this.destination = node(this, 'dest'); this.oscs = []; window.__ac = this; }
    resume() { this.state = 'running'; }
    createGain() { const g = node(this, 'gain'); g.gain = param(1); return g; }
    createOscillator() { const o = node(this, 'osc'), ac = this; o.frequency = param(440); o.detune = param(0); o.type = 'sine';
      o.setPeriodicWave = w => { if (!w || w.ac !== ac) throw new Error('periodic wave from another context'); };
      o.start = t => { if (!(t >= 0)) throw new RangeError('start ' + t); o.t0 = t; o.at = ac.currentTime; let h = 0, n = o; while (n && n !== ac.destination && h < 9) { n = n.out; h++; } o.hops = n === ac.destination ? h : -1; o.lane = o.out && o.out.out; }; o.stop = t => { o.t1 = t; }; this.oscs.push(o); return o; }
    createPeriodicWave(re, im) { return { ac: this, n: im.length }; }
    createBiquadFilter() { const f = node(this, 'filter'); f.type = 'lowpass'; f.frequency = param(350); f.Q = param(1); return f; }
  }
  window.AudioContext = window.webkitAudioContext = FakeAC;
}

// in the page: every check that needs the running game; returns a list of failures and some numbers for the report
function checks() {
  const bad = [], info = {}, F = m => bad.push(m), FR = __frames;
  const isMusic = o => o.hops === 5; // at its start: note -> note gain -> lane -> music bus -> filter -> output (a sound effect is two hops)
  const music = () => __ac.oscs.filter(isMusic);
  beaten = Object.keys(DATA.trainers); checkTrainers = () => false; tryEncounter = () => false; touchWanderer = () => { }; // no battles starting by themselves
  const clear = () => { dialog = menu = card = indexView = scopeView = pcView = teamView = tcView = fadeTo = null; fade = 0; encFlash = 0; trainerEv = null; };
  const world = (a, x, y) => { clear(); scene = 'world'; B = null; setArea(a); const s = AREA.start || [7, 22]; player = ent(x != null ? x : s[0], y != null ? y : s[1], SPR.player); buddy = ent(player.x, player.y, buddyArt()); };
  const want = () => MUS.bg.key;
  const alive = () => { const t = time; FR(3); return time > t; };

  // before the first input there is no AudioContext: nothing happens
  FR(60); if (typeof __ac !== 'undefined' || AC) F('an AudioContext exists before any input'); if (MUS.n) F(`${MUS.n} notes scheduled before any input`);
  // the first key press unlocks audio; the title plays
  dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyX' }));
  if (!AC || AC !== window.__ac) { F('a key press did not create the AudioContext'); return { bad, info }; }
  FR(120);
  if (want() !== 'title') F(`title screen plays '${want()}', not 'title'`);
  if (!music().length) F('no music notes scheduled on the title screen');
  // scheduling window: never in the past, never more than MUS_AHEAD (+ one step and swing) ahead
  { const late = music().filter(o => o.t0 < o.at - 1e-6), far = music().filter(o => o.t0 - o.at > MUS_AHEAD + .5);
    if (late.length) F(`${late.length} notes scheduled in the past`); if (far.length) F(`${far.length} notes scheduled more than ${MUS_AHEAD + .5}s ahead`); }

  // every area, by day and by night; a new room and a new route fall back
  resetWorld(null); const map = {};
  for (const a of Object.keys(AREAS)) {
    world(a); MC_HOUR = 12; MUS.nt = 0; FR(4); const day = want(); MC_HOUR = 23; MUS.nt = 0; FR(4); const night = want(); MC_HOUR = 12;
    map[a] = day === night ? day : `${day}/${night}`;
    for (const [k, when] of [[day, 'day'], [night, 'night']]) if (!k || !MUSIC_TRACKS[k]) F(`area ${a} (${when}) plays '${k}', which is not a track`);
    if (!alive()) F(`game loop stopped in ${a}`);
  }
  info.areas = map;
  if (map.lagoon !== 'coast/glow' || map.trail !== 'route/night' || map.town !== 'home' || map.starlight !== 'city' || map.beacon === map.starlight) F(`unexpected area choices: ${JSON.stringify(map)}`);
  AREAS.__room = buildRoom({ name: 'TEST ROOM', out: ['town', 7, 8], rows: ['WWWWW', 'W...W', 'W...W', 'WWmWW'] });
  AREAS.__route = Object.assign({}, AREAS.trail, { name: 'TEST ROUTE' }); AREAS.__town = Object.assign({}, AREAS.grove, { name: 'TEST TOWN', route: null });
  for (const [a, w] of [['__room', 'house'], ['__route', 'route'], ['__town', 'orchard']]) { world(a); FR(4); if (want() !== w) F(`an unlisted ${a.slice(2)} plays '${want()}', not '${w}'`); }
  delete AREAS.__room; delete AREAS.__route; delete AREAS.__town;

  // day turns to night while standing on a route: the track changes within a second, no errors
  world('trail'); MC_HOUR = 18; FR(70); const d0 = want(); MC_HOUR = 19; FR(70); if (d0 !== 'route' || want() !== 'night') F(`route at 18:00 -> 19:00 played ${d0} -> ${want()}`); MC_HOUR = 12; FR(70);

  // a scene fade dips the track and the next area's track starts when the fade ends; same-track areas carry on
  world('trail'); FR(30); const lane0 = MUS.bg.lane; warp('gate', 16, 38, 'up'); FR(2);
  if (!MUS.bg.dip) F('the track did not dip during a scene fade'); FR(30);
  if (want() !== 'route' || MUS.bg.lane !== lane0) F('walking from one route to the next restarted the route music');
  warp('beacon', 10, 24, 'up'); FR(30); if (want() !== 'harbor') F(`arriving in Beacon Inlet plays '${want()}'`);

  // battles: wild, trainer, leader, victory, a loss; the encounter flash is quiet so its jingle is heard
  world('trail'); FR(10); encFlash = .5; FR(2); if (want() !== null) F(`the encounter flash plays '${want()}'`); encFlash = 0;
  world('trail'); FR(10); trainerEv = { n: npcs[0] || player, phase: 'walk', t: 0 }; FR(3); if (want() !== 'spotted') F(`a trainer walking over plays '${want()}', not 'spotted'`); trainerEv = null; FR(3); if (want() !== 'route') F('the route music did not come back after a trainer'); 
  const foe = () => newMon(DATA.species[2].id, 5), tid = Object.keys(DATA.trainers).find(k => !DATA.trainers[k].leader && !DATA.trainers[k].gym), lid = Object.keys(DATA.trainers).find(k => DATA.trainers[k].leader);
  for (const [kind, start] of [['wild', () => startBattle(foe())], ['trainer', () => startBattle(trainerMon(tid, trainerTeam(tid)[0], 0, 1), tid)], ['leader', () => startBattle(trainerMon(lid, trainerTeam(lid)[0], 0, 1), lid)]]) {
    world('trail'); start(); dialog = null; FR(10); if (want() !== kind) F(`a ${kind} battle plays '${want()}'`);
    B.foe.hp = 0; B.gone.foe = true; if (B.trainer) for (const m of B.trainer.team) m.hp = 0; FR(5); if (want() !== 'victory') F(`winning a ${kind} battle plays '${want()}', not 'victory'`);
    if (!alive()) F(`game loop stopped in a ${kind} battle`);
  }
  world('trail'); startBattle(foe()); dialog = null; FR(5); const hp = team.map(m => m.hp); for (const m of team) m.hp = 0; FR(5);
  if (want() !== null) F(`losing a battle plays '${want()}'`); team.forEach((m, i) => { m.hp = hp[i]; }); B = null;
  // a real whiteout: the team is healed at once, but the battle is over and lost, so the fade home stays quiet
  world('trail'); startBattle(foe()); dialog = null; FR(10); for (const m of team) m.hp = 0; FR(5); const fadeKeys = [];
  whiteout(); for (let k = 0; k < 25; k++) { FR(1); if (scene === 'battle') fadeKeys.push(want()); }
  if (!fadeKeys.length || fadeKeys.some(k => k !== null)) F(`the fade home after a whiteout played ${JSON.stringify([...new Set(fadeKeys)])}`);
  FR(10); if (want() !== 'home') F(`after a whiteout Palm Haven plays '${want()}'`); clear();

  // a badge in battle plays its jingle after the level-up sound, then the victory music comes back
  world('trail'); startBattle(trainerMon(lid, trainerTeam(lid)[0], 0, 1), lid); dialog = null; B.foe.hp = 0; B.gone.foe = true; for (const m of B.trainer.team) m.hp = 0; FR(10);
  const nb = badges.length; badges.push('__test'); FR(3);
  if (MUS.jg.T !== MUSIC_TRACKS.badge) F('a new badge did not start the badge jingle');
  else { FR(Math.ceil((MUS.jg.end - __ac.currentTime) * 60) + 5); if (MUS.jg.end || want() !== 'victory' || !MUS.bg.lane) F('the victory music did not come back after the badge jingle'); }
  badges.length = nb; B = null;

  // healing at an Inn: the heal jingle plays after the existing sound, then the Inn music picks up where it was
  world('center', 4, 3); FR(60); const pos0 = MUS.bg.pos; player.dir = 'up'; healerMenu(); __pick('HEAL'); __press('a');
  if (MUS.jg.T !== MUSIC_TRACKS.heal) F('healing at the Inn did not play the heal jingle');
  else { FR(Math.ceil((MUS.jg.end - __ac.currentTime) * 60) + 5); if (want() !== 'inn' || !MUS.bg.lane || MUS.bg.pos < pos0) F('the Inn music did not come back after the heal jingle'); }
  clear();
  // the jingle answers the heal itself, not words on screen: a dialog that merely shows the healing sentence plays nothing
  world('center', 4, 3); FR(60); say(['Your team is fully healed!']); FR(3); if (MUS.jg.end) F('a dialog that only shows the healing words played the heal jingle'); clear();
  // the audio clock jumps (page paused) during the heal jingle: the jingle is over, so none of its notes play late
  // over the Inn music that comes back
  world('center', 4, 3); FR(60); player.dir = 'up'; healerMenu(); __pick('HEAL'); __press('a'); FR(20);
  if (MUS.jg.T !== MUSIC_TRACKS.heal) F('the heal jingle did not start (pause during the jingle)');
  else { const jl = MUS.jg.lane, n2 = __ac.oscs.length; __ac.currentTime += 30; FR(2); const late = __ac.oscs.slice(n2).filter(o => o.lane === jl).length;
    if (late) F(`${late} heal jingle notes played late, after a pause, over the returning Inn music`);
    if (want() !== 'inn' || !MUS.bg.lane || MUS.jg.end) F('the Inn music did not come back after a pause during the heal jingle'); }
  clear();

  // the page was paused (Android stops the frames, the audio clock runs on): no burst on resume, nothing in the past
  world('starlight'); FR(60); const n0 = music().length; __ac.currentTime += 30; FR(1); const burst = music().slice(n0);
  const perStep = MUSIC_TRACKS.city._v.length, steps = Math.ceil(MUS_AHEAD / MUSIC_TRACKS.city._dt) + 2;
  if (burst.length > perStep * steps) F(`${burst.length} notes scheduled at once after a pause (a burst)`);
  if (burst.some(o => o.t0 < __ac.currentTime - 1e-6)) F('notes scheduled in the past after a pause');
  FR(60); if (!music().slice(n0).some(o => o.t0 > __ac.currentTime - .5)) F('music did not carry on after a pause');

  // the page is hidden (the app goes to the background): the music goes quiet at once and nothing is scheduled, even if
  // frames keep coming; shown again, it carries on from where it was with no burst. The sound effects' path is untouched.
  { world('town'); FR(60); const vis = h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); };
    vis(true); const nh = MUS.n; FR(120);
    if (MUS.bus.gain.value !== 0) F('hiding the page did not silence the music');
    if (MUS.n !== nh) F(`${MUS.n - nh} music notes scheduled while the page was hidden`);
    __ac.currentTime += 20; const n3 = __ac.oscs.length; vis(false); FR(2); const back = __ac.oscs.slice(n3).filter(isMusic);
    if (MUS.bus.gain.value !== MUS_LEVEL || !back.length || want() !== 'home') F('the music did not come back when the page was shown again');
    if (back.some(o => o.t0 < __ac.currentTime - 1e-6) || back.length > MUSIC_TRACKS.home._v.length * (Math.ceil(MUS_AHEAD / MUSIC_TRACKS.home._dt) + 2)) F('the music came back with a burst or late notes');
    delete document.hidden; }

  // few oscillators at once (music only): in steady play on the busiest tracks, and over everything above (which
  // switches track every few frames, far faster than a player can)
  const poly = list => { const ev = []; for (const o of list) if (o.t1 > o.t0) ev.push([o.t0, 1], [o.t1, -1]); ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let c = 0, m = 0; for (const [, d] of ev) { c += d; m = Math.max(m, c); } return m; };
  info.maxOscAll = poly(music()); info.notes = music().length;
  { const seg = start => { start(); FR(60); const n1 = music().length; FR(600); return poly(music().slice(n1)); }; // after a second to settle
    info.maxOsc = Math.max(seg(() => world('launch')), seg(() => { world('trail'); startBattle(trainerMon(lid, trainerTeam(lid)[0], 0, 1), lid); dialog = null; })); B = null; }
  if (info.maxOsc > 10) F(`${info.maxOsc} music oscillators sound at once in steady play`);
  if (info.maxOscAll > 24) F(`${info.maxOscAll} music oscillators sound at once while switching tracks`);

  // MUSIC and SOUND off: the lane fades out and nothing more is scheduled; on again: it plays
  for (const [name, off, on] of [['MUSIC', () => { musicOn = false; }, () => { musicOn = true; }], ['SOUND', () => { soundOn = false; }, () => { soundOn = true; }]]) {
    world('town'); FR(60); const lane = MUS.bg.lane; off(); FR(2); const n1 = MUS.n; FR(240);
    if (MUS.n !== n1) F(`${MUS.n - n1} notes scheduled with ${name} off`);
    if (!lane || lane.gain.value !== 0) F(`${name} off did not fade the music out`);
    if (MUS.live) F(`the sequencer is still live with ${name} off`);
    on(); FR(60); if (MUS.n === n1 || want() !== 'home') F(`music did not come back with ${name} on`);
  }
  if (MUS.err) F(`the sequencer recorded a fault: ${MUS.err && MUS.err.message}`);
  if (!alive()) F('game loop stopped');
  return { bad, info };
}

// in a Node sandbox like the battle sim's tools: no AudioContext, a stub DOM; loading and ticking must be harmless
function nodeSandbox() {
  const stub = new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : stub, apply: () => stub, construct: () => stub, set: () => true });
  const store = {}, ctx = { console, Math, JSON, Date, setTimeout, clearTimeout, performance: { now: () => Date.now() }, document: stub, Image: function () { return stub; }, navigator: stub, requestAnimationFrame: () => 0, addEventListener: () => { }, getComputedStyle: () => stub, devicePixelRatio: 1,
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
  ctx.window = ctx; vm.createContext(ctx);
  for (const f of ['data.js', 'game.js', 'monsters.js']) vm.runInContext(fs.readFileSync(path.join(WEB, f), 'utf8'), ctx, { filename: f });
  return vm.runInContext(`(() => { const out = [];
    for (const s of ['title', 'simidle', 'battle', 'world']) { scene = s; musicTick(); musicTick(); }
    if (AC) out.push('an AudioContext exists'); if (MUS.n) out.push(MUS.n + ' notes'); if (MUS.err) out.push('fault: ' + MUS.err.message);
    for (const k of Object.keys(MUSIC_TRACKS)) { const T = musTrack(k); if (!T) out.push(k + ': will not play'); for (const b of MUSIC_TRACKS[k]._bad) out.push(k + ': ' + b); }
    return out; })()`, ctx).concat(brokenScores(ctx));
}
// malformed scores are refused before anything is parsed: never played, and never a parser that cannot finish
function brokenScores(ctx) {
  const lead = [['lead', .02, 'C5:8']], broken = { 'tempo 0': { bpm: 0, v: lead }, 'negative tempo': { bpm: -60, v: lead }, 'step 0': { bpm: 100, step: 0, v: lead },
    'bar 0': { bpm: 100, bar: 0, v: lead }, 'loop past the end': { bpm: 100, loop: 64, v: lead }, 'negative loop': { bpm: 100, loop: -8, v: lead },
    'loop between steps': { bpm: 100, loop: 2.5, v: [['lead', .02, 'C5:8 D5:8']] }, 'zero-length note': { bpm: 100, v: [['lead', .02, 'C5:0 D5:8']] },
    'fractional note': { bpm: 100, v: [['lead', .02, 'C5:1.5 D5:6.5']] }, 'zero-length chord': { bpm: 100, ch: 'C:0 G', v: [['harp', .01, '@C3 1 5']] },
    'zero-length pattern step': { bpm: 100, ch: 'C G', v: [['harp', .01, '@C3 r:0']] } };
  const out = [];
  for (const [k, T] of Object.entries(broken)) { ctx.__t = T; ctx.__k = k;
    try { out.push(...vm.runInContext(`(() => { MUSIC_TRACKS.__t = __t; const r = musTrack('__t'); delete MUSIC_TRACKS.__t;
      return r ? ['a malformed score (' + __k + ') would be played'] : __t._bad && __t._bad.length ? [] : ['a malformed score (' + __k + ') is silent but not reported']; })()`, ctx, { timeout: 1000 })); }
    catch (e) { out.push(`a malformed score (${k}) stopped the parser: ${e.message}`); } }
  return out;
}

(async () => {
  const t0 = Date.now(), fails = [], F = m => fails.push(m);
  // 1. score data: every track parses cleanly and loops; checked in Node, as the battle sim's tools would load it
  let sandbox; try { sandbox = nodeSandbox(); } catch (e) { sandbox = ['loading in a Node sandbox threw: ' + e.message]; }
  for (const m of sandbox) F(`no-audio sandbox / score data: ${m}`);

  const b = await chromium.launch();
  const open = async (music, noAudio, refuse, page = path.join(WEB, 'index.html'), ready = () => scene === 'title' && !!menu, em) => {
    const p = await b.newPage({ viewport: { width: 480, height: 432 } }), perr = []; p.on('pageerror', e => perr.push(e.message));
    await p.addInitScript(harness, [music, noAudio, refuse, em]);
    await p.goto('file://' + page);
    await p.waitForFunction(`typeof __frames === 'function' && typeof SPR !== 'undefined' && SPR.player && (__frames(2), (${ready})())`, null, { timeout: 15000, polling: 20 });
    return { p, perr };
  };
  // 2. the running game with a fake AudioContext
  { const { p, perr } = await open(null, false);
    const r = await p.evaluate(`(${checks})()`).catch(e => ({ bad: ['checks threw: ' + e.message], info: {} }));
    const errs = await p.evaluate(() => __errs.slice()); await p.close();
    for (const m of r.bad) F(m); for (const e of [...new Set(errs.concat(perr))]) F('page error: ' + e);
    if (r.info.areas) { const by = {}; for (const [a, k] of Object.entries(r.info.areas)) (by[k] = by[k] || []).push(a);
      console.log('tracks by area: ' + Object.entries(by).map(([k, a]) => `${k}: ${a.join(' ')}`).join(' | ')); console.log(`music notes scheduled: ${r.info.notes}; most music oscillators at once: ${r.info.maxOsc} in steady play, ${r.info.maxOscAll} while switching tracks every few frames`); } }
  // 3. no Web Audio at all: input, title, field, battle; nothing breaks
  { const { p, perr } = await open(null, true);
    const r = await p.evaluate(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ' })); __frames(5); __press('a'); __frames(60); const t = time; startBattle(newMon(DATA.species[2].id, 5)); dialog = null; __frames(60);
      return { ac: !!AC, n: MUS.n, err: MUS.err && MUS.err.message, moved: time > t, errs: __errs.slice() }; });
    await p.close();
    if (r.ac || r.n || r.err) F(`without Web Audio: AudioContext ${r.ac}, ${r.n} notes, fault ${r.err}`); if (!r.moved) F('without Web Audio: the game loop stopped');
    for (const e of [...new Set(r.errs.concat(perr))]) F('without Web Audio: page error: ' + e); }
  // 4. MUSIC:OFF in the pause menu survives a restart, leaves SOUND alone, and fits the menu when scrolled to
  { const { p } = await open(null, false);
    const r1 = await p.evaluate(() => { __press('a'); __frames(30); for (let k = 0; k < 20 && dialog; k++) __press('b'); __press('start'); for (let k = 0; menu && k < menu.items.length && !menu.items[menu.i].label.startsWith('MUSIC:'); k++) __press('down');
      const lab = menu && menu.items[menu.i].label; __press('a'); return { lab, after: menu && menu.items[menu.i].label, stored: localStorage.getItem('mc_music'), sound: localStorage.getItem('mc_sound'), musicOn, soundOn, idx: menu && menu.i,
        // the scrolled menu: the MUSIC row is drawn inside the menu box and on screen (widths in Courier New's advance,
        // 1229/2048 em, as texttest.js pins them, whatever fonts this machine has)
        fit: (() => { const T0 = text, got = []; text = function (s, x, y, c, size = 8) { if (s === 'MUSIC:OFF') got.push([x, x + s.length * size * 1229 / 2048, y]); return T0.apply(this, arguments); }; __frames(1); text = T0;
          return got.length ? got[0].concat(menu.x + menu.w, VH) : null; })() }; });
    await p.close();
    if (r1.lab !== 'MUSIC:ON' || r1.after !== 'MUSIC:OFF' || r1.stored !== '0' || r1.musicOn !== false || r1.soundOn !== true || r1.sound !== null) F(`pause menu MUSIC toggle: ${JSON.stringify(r1)}`);
    if (!r1.fit) F('the MUSIC:OFF row was not drawn when the menu scrolled to it');
    else if (r1.fit[1] > r1.fit[3] - 1.5 || r1.fit[2] > r1.fit[4]) F(`the MUSIC:OFF row runs out of the pause menu: x ${r1.fit[0].toFixed(1)}..${r1.fit[1].toFixed(1)} (box right ${r1.fit[3]}), y ${r1.fit[2]}`);
    const { p: p2 } = await open(r1.stored, false);
    const r2 = await p2.evaluate(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ' })); __frames(60); const nTitle = MUS.n; __press('a'); __frames(120); for (let k = 0; k < 20 && dialog; k++) __press('b'); __press('start');
      return { musicOn, soundOn, labels: menu && menu.items.map(i => i.label), n: MUS.n, nTitle, sfx: window.__ac ? __ac.oscs.length : -1 }; });
    await p2.close();
    const row = k => (r2.labels || []).find(l => l.startsWith(k + ':')); // by label: another menu entry may come before them
    if (r2.musicOn !== false || row('SOUND') !== 'SOUND:ON' || row('MUSIC') !== 'MUSIC:OFF') F(`MUSIC:OFF did not survive a restart: ${JSON.stringify(r2)}`);
    if (r2.n) F(`${r2.n} music notes scheduled after a restart with MUSIC:OFF`);
    if (!(r2.sfx > 0)) F('with MUSIC:OFF the sound effects stopped too'); }
  // 5. storage that refuses (full or unavailable): MUSIC still toggles for this session, its label follows and nothing
  //    throws; the setting just does not persist. A refused read at start leaves music on.
  { let r; try { const { p, perr } = await open(null, false, true);
      r = await p.evaluate(() => { __press('a'); __frames(30); for (let k = 0; k < 20 && dialog; k++) __press('b'); __press('start');
        for (let k = 0; k < menu.items.length && !menu.items[menu.i].label.startsWith('MUSIC:'); k++) __press('down');
        const start = musicOn, e0 = __errs.length; __press('a'); const off = { musicOn, label: menu.items[menu.i].label };
        __press('a'); const on = { musicOn, label: menu.items[menu.i].label }; return { start, off, on, errs: __errs.slice(e0) }; });
      r.perr = perr; await p.close(); } catch (e) { r = { fatal: e.message.split('\n')[0] }; }
    if (r.fatal) F(`with storage refusing the MUSIC setting the game did not start: ${r.fatal}`);
    else { if (r.start !== true) F('a refused read of the MUSIC setting did not leave music on');
      if (r.errs.length || r.perr.length) F(`selecting MUSIC with storage refusing writes threw: ${r.errs.concat(r.perr)[0]}`);
      if (r.off.musicOn !== false || r.off.label !== 'MUSIC:OFF' || r.on.musicOn !== true || r.on.label !== 'MUSIC:ON') F(`MUSIC with storage refusing writes: setting and label went ${JSON.stringify([r.off, r.on])}`); } }
  // 7. the Inn heal jingle with a wide host font (0.700 em: the healing sentence wraps) and with the healing sentence
  //    reworded (in a scratch copy of the game): it answers the heal, whatever the words are or how they wrap
  { const SENT = 'Your team is fully healed!', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcheal-'));
    try {
      for (const f of ['index.html', 'data.js', 'assets.js', 'game.js', 'monsters.js', 'CREDITS.txt']) fs.copyFileSync(path.join(WEB, f), path.join(dir, f));
      const mon = fs.readFileSync(path.join(dir, 'monsters.js'), 'utf8'); fs.writeFileSync(path.join(dir, 'monsters.js'), mon.split(SENT).join('Everyone is rested and ready.')); // if already reworded, the live sentence is the test
      for (const [what, page, em] of [['a 0.700 em host font', path.join(WEB, 'index.html'), .7], ['the healing sentence reworded', path.join(dir, 'index.html'), 0]]) {
        const { p, perr } = await open(null, false, false, page, undefined, em);
        const r = await p.evaluate(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyX' }));
          checkTrainers = () => false; tryEncounter = () => false; resetWorld(null); dialog = menu = fadeTo = null; fade = 0; scene = 'world'; setArea('center'); player = ent(4, 3, SPR.player, 'up'); buddy = ent(4, 4, buddyArt());
          __frames(60); healerMenu(); __pick('HEAL'); __press('a'); const lines = dialog ? dialog.pages[0] : null;
          return { jingle: MUS.jg.T === MUSIC_TRACKS.heal, lines, errs: __errs.slice() }; });
        await p.close();
        if (!r.jingle) F(`with ${what} the Inn heal played no jingle (the dialog read ${JSON.stringify(r.lines)})`);
        for (const e of [...new Set(r.errs.concat(perr))]) F(`with ${what}: page error: ${e}`);
      }
    } catch (e) { F('heal jingle (font, words): ' + e.message.split('\n')[0]); } finally { fs.rmSync(dir, { recursive: true, force: true }); } }
  // 6. the battle-sim app, assembled as battle-sim/build.sh assembles it: no music in its menus, battles or wins (it
  //    never had any, and its settings offer only Sound); its sound effects still play
  { const SIMWEB = path.join(__dirname, '..', '..', 'battle-sim', 'web'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsim-'));
    try {
      for (const f of ['data.js', 'assets.js', 'game.js', 'monsters.js', 'CREDITS.txt']) fs.copyFileSync(path.join(WEB, f), path.join(dir, f));
      for (const f of ['odds.js', 'sim.js', 'sim.css']) fs.copyFileSync(path.join(SIMWEB, f), path.join(dir, f));
      const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').replace('</head>', '<link rel="stylesheet" href="sim.css">\n</head>')
        .replace('<script src="data.js">', '<div id="sim" hidden></div>\n<script src="data.js">').replace('</body>', '<script src="odds.js"></script>\n<script src="sim.js"></script>\n</body>');
      if (!html.includes('sim.js') || !html.includes('id="sim"')) throw new Error('index.html no longer has the hooks battle-sim/build.sh edits');
      fs.writeFileSync(path.join(dir, 'index.html'), html);
      const { p, perr } = await open(null, false, false, path.join(dir, 'index.html'), () => typeof SIM !== 'undefined' && scene === 'simidle');
      const r = await p.evaluate(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyX' })); __frames(60);
        simStart(); for (let k = 0; k < 30 && !(B && B.mode === 'menu' && !dialog); k++) __press('a'); __frames(120);
        const inBattle = scene === 'battle'; B.foe.hp = 0; B.gone.foe = true; for (const m of B.trainer.team) m.hp = 0; __frames(120);
        return { ac: AC === window.__ac && !!AC, inBattle, music: __ac.oscs.filter(o => o.hops === 5).length, sfx: __ac.oscs.filter(o => o.hops === 2).length, err: MUS.err && MUS.err.message, errs: __errs.slice() }; });
      await p.close();
      if (!r.ac || !r.inBattle) F(`battle sim: setup failed ${JSON.stringify(r)}`);
      if (r.music) F(`the battle sim played ${r.music} music notes (it has no music)`);
      if (!(r.sfx > 0)) F('the battle sim lost its sound effects');
      for (const e of [...new Set(r.errs.concat(perr))]) F('battle sim: page error: ' + e);
    } catch (e) { F('battle sim: ' + e.message.split('\n')[0]); } finally { fs.rmSync(dir, { recursive: true, force: true }); } }
  await b.close();
  const u = [...new Set(fails)];
  console.log(u.length ? `MUSICTEST FAILED (${u.length})\n` + u.join('\n') : `MUSICTEST PASSED (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  process.exit(u.length ? 1 : 0);
})().catch(e => { console.error('MUSICTEST ERROR:', e); process.exit(2); });

'use strict';
// ===== MC Battle Sim: team builder + AI battles on top of the main game's battle engine =====
// Loaded after the main game's data.js / assets.js / game.js / monsters.js (copied at build time),
// so the battle code, damage calc and info screens are the main game's own. This file only
// wraps a few hooks (intro, AI move choice, foe teams, faint handling, results).
const SIM_V = '0.34.1';
const SKEY = 'mcsim_v1';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ALL_IDS = DATA.species.map(s => s.id);
const STAT_L = { hp: 'HP', atk: 'ATK', def: 'DEF', spa: 'S. ATK', spd: 'S. DEF', spe: 'SPD' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];

// ---------- saved state ----------
let SIM_ITEMS = true; // random sets get held items (tournament can turn this off)
const HOLD = Object.keys(ITEMS).filter(k => ITEMS[k].effect && ITEMS[k].effect.kind === 'hold'); // held items (main v0.13+)
let SIM = load();
function load() {
  let s = null; try { s = JSON.parse(localStorage.getItem(SKEY)); } catch (e) { }
  s = s || {};
  s.teams = (s.teams || []).map(t => ({ name: t.name, mons: t.mons.filter(m => SPECIES[m.id]).map(fixSpec) })).filter(t => t);
  s.opts = Object.assign({ team: 0, foe: 'random', foeSize: 6, foeLevel: 'match', levelRule: 'asis', items: 'off', time: 'real', ai: 'smart', hint: 'off' }, s.opts || {});
  if (!s.teams.length) s.teams.push({ name: 'TEAM 1', mons: randomTeam(6, 50, true) });
  return s;
}
function save() { try { localStorage.setItem(SKEY, JSON.stringify(SIM)); } catch (e) { } }

// a "spec" is the editable recipe for a monster: {id, lv, nature, ability, moves:[ids], iv, ev}
function legalMoves(id, lv) {
  const s = SPECIES[id], out = [];
  for (const [l, mv] of s.moves) if (!out.includes(mv)) out.push(mv); // v0.26.6: any level-up move can be taught early by Skill Seed
  for (const mv of [].concat(s.teach || [], s.tutor || [], s.seed || [])) if (!out.includes(mv)) out.push(mv); // Skill Seed / tutor moves
  return out.filter(m => MOVES[m]);
}
function abilitiesOf(id) { return SPECIES[id].abilities; } // v0.26: all always active
function holdDesc(k) { return ITEMS[k].desc || ''; }
function randomItem(moves) { // a sensible held item: type boosters only for a type it attacks with; 15% none
  if (!HOLD.length || Math.random() < .15) return null;
  const types = new Set(moves.map(m => MOVES[m].type)), ok = HOLD.filter(k => { const h = ITEMS[k].effect.hold; return h.hook !== 'type_boost' || types.has(h.type); });
  return pick(ok);
}
function fixSpec(m) {
  m.lv = clamp(m.lv | 0 || 50, 1, 100);
  if (!NATURES[m.nature]) m.nature = NATURE_IDS[0];
  delete m.ability; // v0.26.12: abils = the picked abilities (from the species pool, at most abilN), all active
  m.abils = (Array.isArray(m.abils) ? m.abils : []).filter((a, i, l) => SPECIES[m.id].abilities.includes(a) && l.indexOf(a) === i).slice(0, abilN(m.id)); if (!m.abils.length) m.abils = rollAbils(m.id);
  if (m.gender === undefined) m.gender = rollGender(m.id);
  m.iv = Object.fromEntries(STATS.map(k => [k, clamp((m.iv || {})[k] ?? 31, 0, 31)]));
  m.ev = Object.fromEntries(STATS.map(k => [k, clamp((m.ev || {})[k] | 0, 0, 252)]));
  m.moves = (m.moves || []).filter(x => MOVES[x]).slice(0, MAX_MOVES);
  if (!m.moves.length) m.moves = autoMoves(m.id, m.lv, false);
  if (!HOLD.includes(m.item)) m.item = null;
  return m;
}
function autoMoves(id, lv, random) { // best damaging moves (STAB first, varied types) + maybe one status move
  const s = SPECIES[id], pool = legalMoves(id, lv);
  const score = mv => { const M = MOVES[mv]; return M.category === 'status' ? -1 : M.power * (s.types.includes(M.type) ? 1.5 : 1) * M.accuracy / 100 * (random ? .7 + Math.random() * .6 : 1); };
  const dmg = pool.filter(m => MOVES[m].category !== 'status').sort((a, b) => score(b) - score(a));
  const out = [], types = new Set();
  for (const m of dmg) if (out.length < 3 && !types.has(MOVES[m].type)) { out.push(m); types.add(MOVES[m].type); }
  const st = pool.filter(m => MOVES[m].category === 'status');
  if (st.length && out.length < MAX_MOVES) out.push(random ? pick(st) : st[0]);
  for (const m of dmg) if (out.length < MAX_MOVES && !out.includes(m)) out.push(m);
  for (const m of pool) if (out.length < MAX_MOVES && !out.includes(m)) out.push(m);
  return out;
}
function randomSpec(lv, perfect, id) {
  id = id || pick(ALL_IDS);
  const s = SPECIES[id], b = s.base;
  const top = STATS.filter(k => k !== 'hp').sort((x, y) => b[y] - b[x]);
  const ev = Object.fromEntries(STATS.map(k => [k, 0])); ev[top[0]] = 252; ev[top[1]] = 252; ev.hp = 4;
  const iv = perfect ? Object.fromEntries(STATS.map(k => [k, 31])) : rollIVs();
  // nature: boost the best stat, cut the weaker attack stat when possible
  const down = b.atk >= b.spa ? 'spa' : 'atk', nat = NATURE_IDS.find(n => NATURES[n].up === top[0] && NATURES[n].down === (down === top[0] ? top[4] : down));
  const moves = autoMoves(id, lv, true);
  return { id, lv, nature: perfect && nat ? nat : rollNature(), gender: rollGender(id), abils: rollAbils(id), moves, iv, ev, item: SIM_ITEMS ? randomItem(moves) : null };
}
function randomTeam(n, lv, perfect) { const ids = ALL_IDS.slice().sort(() => Math.random() - .5); return Array.from({ length: n }, (_, i) => randomSpec(lv, perfect, ids[i % ids.length])); }
function makeMon(sp, lvOverride) {
  const lv = lvOverride || sp.lv;
  const m = { id: sp.id, lv, xp: xpFor(lv), moves: sp.moves.map(id => ({ id, pp: MOVES[id].pp })), gender: sp.gender !== undefined ? sp.gender : rollGender(sp.id), abils: sp.abils && sp.abils.length ? sp.abils.slice() : rollAbils(sp.id), status: null, hp: 0, iv: { ...sp.iv }, ev: { ...sp.ev }, nature: sp.nature, item: sp.item || null };
  m.hp = maxHp(m); return m;
}
const specStats = sp => { const m = makeMon(sp); return Object.fromEntries(STATS.map(k => [k, k === 'hp' ? maxHp(m) : statOf(m, k)])); };

// ---------- battle hooks ----------
let SIM_FOES = [], simLast = null, simTurns = 0;
const foeName = s => typeof s === 'string' ? s.replace(/\bWild /g, 'Foe ').replace(/\bwild /g, 'foe ') : s;
const _say = say; say = function (msgs, done) { return _say(msgs.map(foeName), done); };
const _text = text; text = function (str, ...a) {
  if (scene === 'battle' && typeof str === 'string') {
    if (str === 'WILD') str = 'FOE TEAM'; else if (str.startsWith('PODS x')) {
      str = `T${simTurns + 1}` + (LIVE.res ? ` WIN ${Math.round(LIVE.res.p * 100)}%${LIVE.res.done ? '' : '…'}` : '');
      const h = THINK.me; if (SIM.opts.hint === 'on') str += h && h.best ? ` ${h.done ? 'TIP' : 'tip'} ${h.best.label.replace('SWITCH ', '>')}` : ' tip…';
      if (str.length > 18) a[3] = Math.min(a[3] || 8, 4.2);
    } else if (str === 'POD') str = 'QUIT'; else str = foeName(str);
  }
  return _text(str, ...a);
};
const _drawWorld = drawWorld; drawWorld = function () { if (scene === 'world') return _drawWorld(); g.fillStyle = '#2b2f45'; g.fillRect(0, 0, VW, VH); };
titleMenu = function () { };
// ---------- turn hooks (main v0.13 does switch-first order, pivots, trainer switching, forced picks) ----------
// The sim only decides what the foe does (AI setting) and waits for the Optimal AI to finish thinking.
const _battleTurn = battleTurn;
battleTurn = function (action) {
  if (SIM.opts.ai === 'optimal' && THINK.foe && !THINK.foe.done) { B.mode = 'msg'; B.thinking = true; THINK.pending = action; return; }
  B.thinking = false;
  THINK.use = SIM.opts.ai === 'optimal' && THINK.foe && THINK.key === liveKey() ? THINK.foe.best : null;
  simTurns++;
  return _battleTurn(action);
};
const _foeSwitchChoice = foeSwitchChoice;
foeSwitchChoice = function () {
  if (SIM.opts.ai === 'random') return -1;
  if (SIM.opts.ai === 'optimal' && THINK.use) return THINK.use.type === 'switch' ? THINK.use.i : -1;
  return _foeSwitchChoice(); // Smart: the main game's trainer switching
};
const _foeMove = foeMove;
foeMove = function () {
  const lk = lockedMove(B.foe, 'foe');
  let mv;
  if (lk) mv = B.foe.moves.find(m => m.id === lk);
  else if (SIM.opts.ai === 'random') mv = B.foe.moves[rnd(B.foe.moves.length)];
  else if (SIM.opts.ai === 'optimal' && THINK.use && THINK.use.type === 'move') mv = B.foe.moves[THINK.use.i];
  else mv = ODDS.aiPick(B.foe, lead(), 'foe');
  if (mv.pp > 0) mv.pp--;
  return mv.id;
};
checkFaint = function () {
  if (B.over) return;
  const foe = B.foe, me = lead();
  if (foe.hp <= 0) {
    const out = [waitBars, faintAnim('foe'), msg(`Foe ${nameOf(foe)} fainted!`)];
    if (!bench('foe').length) return seq(out, () => simFinish(true));
    return seq(out, () => switchFoe(SIM.opts.ai === 'random' ? bench('foe')[0] : aiPick(), () => checkFaint()));
  }
  if (me.hp <= 0) {
    const out = [waitBars, faintAnim('me'), msg(`${nameOf(me)} fainted!`)];
    if (!team.some(m => m.hp > 0)) return seq(out, () => simFinish(false));
    return seq(out, () => pickSwitch('Choose your next monster', i => switchMe(i, () => checkFaint())));
  }
  B.mode = 'menu';
};
battleCatch = function () { say(['Quit this battle?', 'Press RUN to forfeit.'], () => B.mode = 'menu'); };
battleRun = function () { B.mode = 'msg'; say(['You forfeited the battle.'], () => simFinish(false)); };
endBattle = function () { simFinish(false); };

// ---------- live win odds (recomputed whenever the battle is waiting for your command) ----------
const LIVE = { key: null, job: null, res: null };
function liveKey() { return [simTurns, B.foe && SIM_FOES.indexOf(B.foe), team.map(m => m.hp + (m.status || '')).join(), SIM_FOES.map(m => m.hp + (m.status || '')).join(), JSON.stringify(B.st)].join('|'); }
function liveOdds() {
  if (!B || B.over || B.mode !== 'menu' || dialog || fadeTo) return;
  const k = liveKey(); if (k === LIVE.key) return;
  LIVE.key = k; if (LIVE.job) LIVE.job.cancelled = true; LIVE.res = null;
  const job = ODDS.run(ODDS.liveState(SIM.opts.ai), { runs: 600, chunk: 30, onUpdate: r => { if (LIVE.job === job) LIVE.res = r; } });
  LIVE.job = job;
  // Optimal foe: think while you choose (it never sees your choice). Hint: same search for your side.
  for (const k of ['foe', 'me']) if (THINK[k]) THINK[k].cancelled = true;
  THINK.foe = THINK.me = null; THINK.key = k;
  const st = ODDS.liveState(SIM.opts.ai);
  if (SIM.opts.ai === 'optimal') THINK.foe = ODDS.think(st, 'foe', { budgetMs: 1000, onUpdate: j => { if (j.done && THINK.pending && THINK.foe === j) { const a = THINK.pending; THINK.pending = null; battleTurn(a); } } });
  if (SIM.opts.hint === 'on') THINK.me = ODDS.think(st, 'me', { budgetMs: 1000 });
}
const THINK = { foe: null, me: null, key: null, pending: null, use: null };
const _drawBattle = drawBattle;
drawBattle = function () {
  _drawBattle();
  if (B && B.thinking && B.mode !== 'info') { box(0, 100, 160, 44); text('The foe is thinking' + '.'.repeat(1 + Math.floor(time * 3) % 3), 9, 118, C.uiB, 7); const j = THINK.foe; if (j) text(`${j.runs} battles simulated`, 9, 132, '#7a84a0', 5.5); }
};
const _updateBattle = updateBattle; updateBattle = function (dt) { liveOdds(); return _updateBattle(dt); };
INFO_TARGETS[1].unshift('WIN ODDS', 'AI OPTIONS');
const _drawBattleInfo = drawBattleInfo;
drawBattleInfo = function () {
  const v = B.info, page = INFO_TARGETS[v.tgt][v.page], n0 = texts.length;
  _drawBattleInfo();
  if (page !== 'WIN ODDS' && page !== 'AI OPTIONS') return;
  texts = texts.filter((t, i) => i < n0 || t.x < 37 || t.y <= 14); // drop the stock panel's text
  box(37, 14, 121, 129);
  if (page === 'AI OPTIONS') return drawOptions();
  const X = 42, RX = 153, dark = '#5a6070', r = LIVE.res;
  if (!r) { text('Simulating…', (X + RX) / 2, 70, dark, 6, { center: true }); return; }
  const p = r.p, bd = r.breakdown, col = p >= .6 ? '#38a050' : p <= .4 ? '#d04838' : '#c07018';
  text('YOU WIN', X, 24, dark, 4.6); text(`${Math.round(p * 100)}%`, X, 42, col, 14);
  text(`±${Math.round(r.ci * 100)}%  ${r.runs} sims${r.done ? '' : '…'}`, RX, 30, dark, 4.4, { right: true });
  text(`quick est. ${Math.round(bd.quick * 100)}%`, RX, 38, dark, 4.4, { right: true });
  g.fillStyle = '#d04838'; g.fillRect(X, 46, RX - X, 4); g.fillStyle = '#38a050'; g.fillRect(X, 46, Math.round((RX - X) * p), 4);
  const row = (y, label, a, b, fa) => {
    text(label, X, y, dark, 4.4); text(a, X + 46, y, C.uiB, 5, { right: true }); text(b, RX, y, C.uiB, 5, { right: true });
    g.fillStyle = '#d8dce8'; g.fillRect(X + 50, y - 4, 70 - 22, 3); g.fillStyle = '#4890e8'; g.fillRect(X + 50, y - 4, Math.round(48 * Math.max(0, Math.min(1, fa))), 3);
  };
  text('YOU', X + 46, 60, dark, 4, { right: true }); text('FOE', RX, 60, dark, 4, { right: true });
  row(70, 'MONS LEFT', `${bd.mons[0]}/${bd.size[0]}`, `${bd.mons[1]}/${bd.size[1]}`, bd.mons[0] / Math.max(1, bd.mons[0] + bd.mons[1]));
  row(80, 'TEAM HP', `${Math.round(bd.hp[0] * 100)}%`, `${Math.round(bd.hp[1] * 100)}%`, bd.hp[0] / Math.max(.01, bd.hp[0] + bd.hp[1]));
  row(90, 'SPEED', `${bd.speed[0]}`, `${bd.speed[1]}`, bd.speed[0] / Math.max(1, bd.speed[0] + bd.speed[1]));
  row(100, 'MATCHUPS', `${Math.round(bd.matchup * 100)}%`, `${Math.round((1 - bd.matchup) * 100)}%`, bd.matchup);
  g.fillStyle = '#9aa4c0'; g.fillRect(X, 106, RX - X, 1);
  text(`Avg battle: ${r.avgTurns.toFixed(1)} more turns`, X, 115, dark, 4.4);
  text(`${bd.outspeed} of your mons outspeed foe lead`, X, 123, dark, 4.4);
  text(`Foe AI: ${{ smart: 'Smart', random: 'Random', optimal: 'Optimal (sim as Smart)' }[SIM.opts.ai]}. You: Smart.`, X, 131, dark, 4);
  text('Speed = active monsters. Matchups = pairs won.', X, 138, dark, 4);
};

function drawOptions() {
  const X = 42, RX = 153, dark = '#5a6070';
  const block = (y0, title, j, empty) => {
    text(title, X, y0, dark, 4.6);
    if (!j) { text(empty, X, y0 + 9, dark, 4.4); return y0 + 14; }
    text(`${j.runs} sims${j.done ? '' : '…'}`, RX, y0, dark, 4.2, { right: true });
    const os = j.opts.slice().sort((a, b) => (b.p || 0) - (a.p || 0)).slice(0, 5);
    os.forEach((o, i) => {
      const y = y0 + 9 + i * 8, best = j.best === o, c = best ? '#38a050' : o.on ? C.uiB : '#a0a6b8';
      text((best ? '> ' : '  ') + o.label, X, y, c, 4.4);
      text(o.n ? `${Math.round(o.p * 100)}%` : '-', RX - 14, y, c, 4.4, { right: true }); text(`${o.n}`, RX, y, dark, 3.8, { right: true });
    });
    return y0 + 12 + os.length * 8;
  };
  const y = block(24, 'FOE OPTIONS (foe win %)', THINK.foe, SIM.opts.ai === 'optimal' ? 'Thinking…' : 'Set Foe AI to Optimal to see.');
  block(Math.max(y + 4, 76), 'YOUR OPTIONS (your win %)', THINK.me, 'Turn on Hint to see.');
  text('Grey = ruled out early. Right: sims run.', X, 140, dark, 3.8);
}

function simFinish(won) {
  if (B) B.over = true; if (LIVE.job) LIVE.job.cancelled = true; LIVE.res = null; for (const k of ['foe', 'me']) if (THINK[k]) THINK[k].cancelled = true; THINK.pending = null;
  const res = { won, turns: simTurns, mine: team.map(m => [m.id, m.hp, maxHp(m)]), foes: SIM_FOES.map(m => [m.id, m.hp, maxHp(m)]) };
  goScene('simidle', () => { B = null; showUI('results', res); });
}

function simStart(foeSpecs) {
  const o = SIM.opts, mySpecs = SIM.teams[o.team].mons;
  if (!mySpecs.length) return alertBox('Your team is empty.');
  const lvOv = o.levelRule === 'asis' ? 0 : +o.levelRule;
  if (!foeSpecs) {
    if (o.foe === 'random') {
      const lv = o.foeLevel === 'match' ? (lvOv || Math.round(mySpecs.reduce((a, m) => a + m.lv, 0) / mySpecs.length)) : +o.foeLevel;
      foeSpecs = randomTeam(+o.foeSize, lv, false);
    } else foeSpecs = (SIM.teams[+o.foe] || SIM.teams[0]).mons;
  }
  simLast = JSON.parse(JSON.stringify(foeSpecs));
  team = mySpecs.map(s => makeMon(s, lvOv)); storage = [];
  SIM_FOES = foeSpecs.map(s => makeMon(s, lvOv));
  seen = ALL_IDS.slice(); caught = ALL_IDS.slice();
  bag = {}; // no items in battle (main v0.21.1)
  window.MC_HOUR = o.time === 'day' ? 12 : o.time === 'night' ? 23 : null;
  THINK.pending = null; THINK.foe = THINK.me = null; simTurns = 0; LIVE.key = null; LIVE.res = null; if (LIVE.job) LIVE.job.cancelled = true; hideUI();
  menu = null; dialog = null; card = null; teamView = null; indexView = null;
  startBattle(SIM_FOES[0]);
  B.trainer = { id: null, def: { class: '', name: 'FOE TEAM' }, team: SIM_FOES, i: 0 }; // 'Foe' names + full foe PARTY page (main v0.12+)
  say([`Battle start! The foe has ${SIM_FOES.length} monster${SIM_FOES.length > 1 ? 's' : ''}.`, `The foe sent out ${nameOf(SIM_FOES[0])}!`, `Go, ${nameOf(lead())}!`], () => B.mode = 'menu');
}

// Android back: UI screens step back; battle uses the game's own B handling.
window.gameBack = function () {
  if (uiOpen()) { if (uiBack()) return 'ok'; return 'exit'; }
  if (fadeTo) return 'ok';
  keys.b = 1; setTimeout(() => keys.b = 0, 80); return 'ok';
};

// ---------- DOM UI ----------
let ui, uiStack = [];
const sprURL = {};
function spr(id, cls = 'spr') { if (!sprURL[id]) sprURL[id] = MSPR[id].front.toDataURL(); return `<img class="${cls}" src="${sprURL[id]}" alt="">`; }
const typeChip = t => `<span class="ty" style="background:${TYPECOL[t]}">${t}</span>`;
const natLabel = n => { const x = NATURES[n]; return x.up && x.up !== x.down ? `${x.name} (+${STAT_L[x.up]} −${STAT_L[x.down]})` : `${x.name} (neutral)`; };
function uiOpen() { return !ui.hidden; }
function hideUI() { ui.hidden = true; $('#app').classList.remove('dim'); }
function showUI(name, arg, push = false) {
  if (!push) uiStack = [];
  uiStack.push([name, arg]); ui.hidden = false; scene = 'simidle'; render();
}
function uiBack() { if (uiStack.length > 1) { uiStack.pop(); render(); return true; } return false; }
function alertBox(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; ui.appendChild(d); setTimeout(() => d.remove(), 1800); }
function render() {
  const [name, arg] = uiStack[uiStack.length - 1];
  ui.innerHTML = VIEWS[name](arg); ui.scrollTop = 0;
  BIND[name] && BIND[name](arg);
}
const sel = (name, opts, cur) => `<select data-o="${name}">${opts.map(([v, l]) => `<option value="${v}"${String(v) === String(cur) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
function monRow(sp, i) {
  const st = specStats(sp);
  return `<div class="mon" data-i="${i}">${spr(sp.id)}<div class="mi"><b>${SPECIES[sp.id].name}</b> <small>Lv ${sp.lv}</small><div>${SPECIES[sp.id].types.map(typeChip).join('')}</div>
    <small>${sp.moves.map(m => MOVES[m].name).join(' · ')}</small><small class="dim">${(sp.abils || []).map(a => ABIL[a].name).join(', ')} · ${natLabel(sp.nature)}${sp.item ? ' · ' + ITEMS[sp.item].name : ''} · HP ${st.hp} SPD ${st.spe}</small></div></div>`;
}
const VIEWS = {
  home() {
    const o = SIM.opts, T = SIM.teams;
    const teamOpts = T.map((t, i) => [i, `${t.name} (${t.mons.length})`]);
    return `<h1>BATTLE SIM <small>v${SIM_V}</small></h1>
    <section><h2>YOUR TEAM</h2>${sel('team', teamOpts, o.team)}
      <div class="row">${T[o.team].mons.map(m => spr(m.id, 'mini')).join('') || '<small class="dim">empty</small>'}</div>
      <div class="btns"><button data-a="edit">EDIT</button><button data-a="new">NEW</button><button data-a="dup">COPY</button><button data-a="del" class="warn">DELETE</button></div></section>
    <section><h2>OPPONENT</h2>${sel('foe', [['random', 'Random team']].concat(teamOpts.map(([i, l]) => [i, 'Preset: ' + l])), o.foe)}
      ${o.foe === 'random' ? `<label>Size ${sel('foeSize', [1, 2, 3, 4, 5, 6].map(n => [n, n]), o.foeSize)}</label>
      <label>Level ${sel('foeLevel', [['match', 'Match mine'], [5, 5], [10, 10], [25, 25], [50, 50], [75, 75], [100, 100]], o.foeLevel)}</label>` : ''}</section>
    <section><h2>RULES</h2>
      <label>Levels ${sel('levelRule', [['asis', 'As set'], [50, 'All Lv 50'], [100, 'All Lv 100'], [5, 'All Lv 5']], o.levelRule)}</label>
      <label>Foe AI ${sel('ai', [['optimal', 'Optimal (tests every option)'], ['smart', 'Smart'], ['random', 'Random (wild)']], o.ai)}</label>
      <label>Hint ${sel('hint', [['off', 'Off'], ['on', 'Show my best move']], o.hint)}</label>

      <label>Time ${sel('time', [['real', 'Real clock'], ['day', 'Day'], ['night', 'Night']], o.time)}</label>
      <label>Sound ${sel('sound', [[1, 'On'], [0, 'Off']], soundOn ? 1 : 0)}</label></section>
    <div class="btns"><button data-a="odds">CHECK ODDS</button></div>
    <button class="go" data-a="battle">BATTLE!</button>
    <p class="dim tiny">Roster ${ALL_IDS.length} species · ${Object.keys(MOVES).length} moves · data from Monster Catcher</p>`;
  },
  team(ti) {
    const t = SIM.teams[ti];
    return `<div class="top"><button data-a="back">◀</button><input class="nm" data-a="name" maxlength="14" value="${esc(t.name)}"></div>
    ${t.mons.map((m, i) => `<div class="slot">${monRow(m, i)}<div class="sbtn"><button data-up="${i}"${i ? '' : ' disabled'}>▲</button><button data-rm="${i}" class="warn">✕</button></div></div>`).join('')}
    <div class="btns">${t.mons.length < 6 ? '<button data-a="add">+ ADD</button>' : ''}<button data-a="rand">RANDOMIZE</button><button data-a="json">JSON</button><button data-a="done" class="ok">DONE</button></div>`;
  },
  mon([ti, mi]) {
    const sp = SIM.teams[ti].mons[mi], S = SPECIES[sp.id], st = specStats(sp), pool = legalMoves(sp.id, sp.lv);
    const evT = STATS.reduce((a, k) => a + sp.ev[k], 0);
    const moveOpt = cur => [['', '—']].concat(pool.map(m => [m, `${MOVES[m].name} · ${MOVES[m].type} ${MOVES[m].category === 'status' ? 'status' : MOVES[m].power}`])).concat(cur && !pool.includes(cur) ? [[cur, MOVES[cur].name + ' (not legal)']] : []);
    return `<div class="top"><button data-a="back">◀</button><b>${S.name}</b></div>
    <div class="hero">${spr(sp.id, 'big')}<div>${S.types.map(typeChip).join('')}<p class="dim">${esc(S.desc || '')}</p></div></div>
    <label>Species ${sel('id', DATA.species.map(s => [s.id, `${s.name} (${s.types.join('/')})`]), sp.id)}</label>
    <label>Level <input type="number" data-f="lv" min="1" max="100" value="${sp.lv}"></label>
    <label>Nature ${sel('nature', NATURE_IDS.map(n => [n, natLabel(n)]), sp.nature)}</label>
    <label>Held item ${sel('item', [['', 'None']].concat(HOLD.map(k => [k, ITEMS[k].name])), sp.item || '')}</label>
    ${sp.item ? `<p class="dim tiny">${esc(holdDesc(sp.item))}</p>` : ''}
    <label>Gender ${S.female == null ? '<b>Genderless</b>' : sel('gender', [['M', 'Male'], ['F', 'Female']], sp.gender || 'M')}</label>
    <p class="dim tiny"><b>Abilities</b> (pick up to ${abilN(sp.id)} from the pool, all active):</p>${S.abilities.map(a => `<div class="tiny" style="display:flex;gap:6px;align-items:flex-start;margin:3px 0"><input type="checkbox" style="width:auto;flex:none" data-ab="${a}"${(sp.abils || []).includes(a) ? ' checked' : ''}><span><b>${esc(ABIL[a].name)}</b>: ${esc(ABIL[a].desc)}</span></div>`).join('')}
    <p class="dim tiny"><b>Egg groups:</b> ${S.eggGroups.join(' / ')}</p>
    <h2>MOVES</h2>${[...Array(MAX_MOVES).keys()].map(i => sel('mv' + i, moveOpt(sp.moves[i]), sp.moves[i] || '')).join('')}
    <h2>STATS <small class="dim">EV ${evT}/510</small></h2>
    <table class="st"><tr><th></th><th>BASE</th><th>IV</th><th>EV</th><th>STAT</th></tr>
    ${STATS.map(k => { const nm = k === 'hp' ? 1 : natMult(makeMon(sp), k); return `<tr><td class="${nm > 1 ? 'up' : nm < 1 ? 'dn' : ''}">${STAT_L[k]}</td><td>${S.base[k]}</td>
      <td><input type="number" min="0" max="31" data-iv="${k}" value="${sp.iv[k]}"></td><td><input type="number" min="0" max="252" step="4" data-ev="${k}" value="${sp.ev[k]}"></td><td><b>${st[k]}</b></td></tr>`; }).join('')}</table>
    <div class="btns"><button data-a="maxiv">IV 31</button><button data-a="zeroiv">IV 0</button><button data-a="clrev">CLEAR EV</button><button data-a="rmon">RANDOM</button></div>
    <button class="go" data-a="back">DONE</button>`;
  },
  odds() {
    ensureFoe();
    const o = SIM.opts, r = PRE.res, bd = r && r.breakdown, lvOv = o.levelRule === 'asis' ? 0 : +o.levelRule;
    const pct = x => Math.round(x * 100) + '%';
    const bar = (label, a, b, f) => `<div class="ob"><span>${label}</span><b>${a}</b><i><u style="width:${Math.round(clamp(f, 0, 1) * 100)}%"></u></i><b>${b}</b></div>`;
    return `<div class="top"><button data-a="back">◀</button><b>WIN ODDS</b></div>
    <section><h2>YOU · ${esc(SIM.teams[o.team].name)}</h2><div class="row">${SIM.teams[o.team].mons.map(m => spr(m.id, 'mini')).join('')}</div>
    <h2>FOE · ${o.foe === 'random' ? 'RANDOM TEAM' : esc((SIM.teams[+o.foe] || {}).name || '')}</h2><div class="row">${PRE.foe.map(m => `<span class="fm">${spr(m.id, 'mini')}<small>L${lvOv || m.lv}</small></span>`).join('')}</div></section>
    <section class="odds"><div class="pct ${r && r.p >= .6 ? 'win' : r && r.p <= .4 ? 'lose' : ''}" id="op">${r ? pct(r.p) : '…'}</div>
    <p class="dim tiny" id="oi">${r ? `±${pct(r.ci)} · ${r.runs} simulated battles · quick estimate ${pct(bd.quick)} · avg ${r.avgTurns.toFixed(1)} turns${r.draws ? ` · ${r.draws} draws` : ''}` : 'simulating…'}</p>
    ${bd ? bar('Monsters', bd.mons[0], bd.mons[1], bd.mons[0] / (bd.mons[0] + bd.mons[1])) + bar('Team HP', pct(bd.hp[0]), pct(bd.hp[1]), bd.hp[0] / (bd.hp[0] + bd.hp[1] || 1)) + bar('Lead speed', bd.speed[0], bd.speed[1], bd.speed[0] / (bd.speed[0] + bd.speed[1])) + bar('Matchups won', pct(bd.matchup), pct(1 - bd.matchup), bd.matchup) : ''}
    <p class="dim tiny">Each battle is played out with the real battle code: damage rolls, crits, accuracy, speed, abilities. You are played by the Smart AI; the foe by its AI setting (${o.ai === 'smart' ? 'Smart' : 'Random'}). Matchups = share of 1v1 pairings your side KOs first.</p></section>
    <button class="go" data-a="fight">BATTLE THIS TEAM</button>
    <div class="btns">${o.foe === 'random' ? '<button data-a="reroll">REROLL FOE</button>' : ''}<button data-a="back">BACK</button></div>`;
  },
  json(ti) {
    return `<div class="top"><button data-a="back">◀</button><b>TEAM JSON</b></div>
    <p class="dim tiny">Copy this to back up a team or feed it to the command-line odds tool. Paste a team here and press APPLY to import.</p>
    <textarea id="tj" spellcheck="false">${esc(JSON.stringify(SIM.teams[ti].mons))}</textarea>
    <div class="btns"><button data-a="copy">COPY</button><button data-a="apply" class="ok">APPLY</button></div>`;
  },
  results(r) {
    const row = list => list.map(([id, hp, mx]) => `<div class="rm${hp > 0 ? '' : ' fnt'}">${spr(id, 'mini')}<small>${hp}/${mx}</small></div>`).join('');
    return `<h1 class="${r.won ? 'win' : 'lose'}">${r.won ? 'VICTORY!' : 'DEFEAT'}</h1><p class="dim">${r.turns} turn${r.turns === 1 ? '' : 's'}</p>
    <section><h2>YOU</h2><div class="row">${row(r.mine)}</div><h2>FOE</h2><div class="row">${row(r.foes)}</div></section>
    <button class="go" data-a="rematch">REMATCH</button>
    <div class="btns">${SIM.opts.foe === 'random' ? '<button data-a="newfoe">NEW RANDOM FOE</button>' : ''}<button data-a="savefoe">SAVE FOE TEAM</button><button data-a="edit">EDIT TEAM</button><button data-a="home">MENU</button></div>`;
  },
};
const on = (sel, ev, fn) => ui.querySelectorAll(sel).forEach(el => el.addEventListener(ev, e => fn(el, e)));
const PRE = { foe: null, res: null, job: null };
function preState() {
  const o = SIM.opts, lvOv = o.levelRule === 'asis' ? 0 : +o.levelRule, mine = SIM.teams[o.team].mons;
  ensureFoe();
  return { me: mine.map(s => makeMon(s, lvOv)), foe: PRE.foe.map(s => makeMon(s, lvOv)), foeAI: o.ai };
}
function ensureFoe() {
  const o = SIM.opts, lvOv = o.levelRule === 'asis' ? 0 : +o.levelRule, mine = SIM.teams[o.team].mons;
  if (!PRE.foe) {
    if (o.foe === 'random') { const lv = o.foeLevel === 'match' ? (lvOv || Math.round(mine.reduce((a, m) => a + m.lv, 0) / Math.max(1, mine.length))) : +o.foeLevel; PRE.foe = randomTeam(+o.foeSize, lv, false); }
    else PRE.foe = JSON.parse(JSON.stringify((SIM.teams[+o.foe] || SIM.teams[0]).mons));
  }
}
const BIND = {
  odds() {
    if (!PRE.foe || !PRE.res || PRE.res.key !== PRE.foe) {
      if (PRE.job) PRE.job.cancelled = true;
      if (!SIM.teams[SIM.opts.team].mons.length) { alertBox('Your team is empty.'); return uiBack(); }
      const st = preState(); PRE.res = null;
      const job = ODDS.run(st, { runs: 1500, chunk: 40, onUpdate: r => { if (PRE.job !== job) return; r.key = PRE.foe; PRE.res = r; const top = uiStack[uiStack.length - 1][0]; if (top === 'odds') { const y = ui.scrollTop; render(); ui.scrollTop = y; } } });
      PRE.job = job;
    }
    on('[data-a]', 'click', el => {
      const a = el.dataset.a;
      if (a === 'back') { if (PRE.job) PRE.job.cancelled = true; uiBack(); }
      else if (a === 'reroll') { PRE.foe = null; PRE.res = null; render(); }
      else if (a === 'fight') { if (PRE.job) PRE.job.cancelled = true; simStart(PRE.foe); }
    });
  },
  json(ti) {
    on('[data-a]', 'click', el => {
      const a = el.dataset.a, ta = $('#tj');
      if (a === 'back') uiBack();
      else if (a === 'copy') { ta.select(); try { navigator.clipboard.writeText(ta.value).then(() => alertBox('Copied.'), () => { document.execCommand('copy'); alertBox('Copied.'); }); } catch (e) { document.execCommand('copy'); alertBox('Copied.'); } }
      else if (a === 'apply') {
        try { const v = JSON.parse(ta.value), list = (Array.isArray(v) ? v : v.mons).filter(m => SPECIES[m.id]).slice(0, 6).map(fixSpec); if (!list.length) throw 0; SIM.teams[ti].mons = list; save(); alertBox('Team imported.'); uiBack(); }
        catch (e) { alertBox('Not a valid team.'); }
      }
    });
  },
  home() {
    on('select', 'change', el => { const k = el.dataset.o; if (k === 'sound') { soundOn = el.value === '1'; localStorage.setItem('mc_sound', el.value); } else SIM.opts[k] = /^\d+$/.test(el.value) && k !== 'foe' ? +el.value : el.value; if (k === 'team') SIM.opts.team = +el.value; save(); render(); });
    on('[data-a]', 'click', el => {
      const a = el.dataset.a, o = SIM.opts;
      if (a === 'edit') showUI('team', o.team, true);
      else if (a === 'new') { SIM.teams.push({ name: 'TEAM ' + (SIM.teams.length + 1), mons: [] }); o.team = SIM.teams.length - 1; save(); showUI('team', o.team, true); }
      else if (a === 'dup') { const t = JSON.parse(JSON.stringify(SIM.teams[o.team])); t.name = (t.name + ' 2').slice(0, 14); SIM.teams.push(t); o.team = SIM.teams.length - 1; save(); render(); }
      else if (a === 'del') { if (SIM.teams.length < 2) return alertBox('Keep at least one team.'); if (el.textContent !== 'SURE?') { el.textContent = 'SURE?'; return; } const d = o.team; SIM.teams.splice(d, 1); if (o.foe !== 'random') { const f = +o.foe; o.foe = f === d ? 'random' : String(f > d ? f - 1 : f); } o.team = 0; save(); render(); }
      else if (a === 'battle') simStart();
      else if (a === 'odds') { PRE.foe = null; showUI('odds', null, true); }
    });
  },
  team(ti) {
    const t = SIM.teams[ti];
    on('.mon', 'click', el => showUI('mon', [ti, +el.dataset.i], true));
    on('[data-up]', 'click', el => { const i = +el.dataset.up; [t.mons[i - 1], t.mons[i]] = [t.mons[i], t.mons[i - 1]]; save(); render(); });
    on('[data-rm]', 'click', el => { t.mons.splice(+el.dataset.rm, 1); save(); render(); });
    on('[data-a="name"]', 'input', el => { t.name = el.value.toUpperCase() || 'TEAM'; save(); });
    on('[data-a]', 'click', el => {
      const a = el.dataset.a;
      if (a === 'back' || a === 'done') uiBack();
      else if (a === 'json') showUI('json', ti, true);
      else if (a === 'add') { const lv = t.mons.length ? t.mons[t.mons.length - 1].lv : 50; t.mons.push(randomSpec(lv, true)); save(); showUI('mon', [ti, t.mons.length - 1], true); }
      else if (a === 'rand') { const n = Math.max(t.mons.length, 1), lv = t.mons.length ? t.mons[0].lv : 50; t.mons = randomTeam(n === 1 && !t.mons.length ? 6 : n, lv, true); save(); render(); }
    });
  },
  mon([ti, mi]) {
    const sp = SIM.teams[ti].mons[mi], upd = () => { save(); const y = ui.scrollTop; render(); ui.scrollTop = y; };
    on('select', 'change', el => {
      const k = el.dataset.o, v = el.value;
      if (k === 'id') { const n = +v; Object.assign(sp, { id: n, gender: rollGender(n), abils: rollAbils(n), moves: autoMoves(n, sp.lv, false) }); }
      else if (k.startsWith('mv')) { const i = +k[2], ms = sp.moves.slice(); ms[i] = v; sp.moves = ms.filter((m, j) => m && ms.indexOf(m) === j); if (!sp.moves.length) sp.moves = [v || legalMoves(sp.id, sp.lv)[0]]; }
      else sp[k] = v;
      upd();
    });
    on('[data-f="lv"]', 'change', el => { sp.lv = clamp(+el.value || 1, 1, 100); upd(); });
    on('[data-ab]', 'change', el => { const a = el.dataset.ab, l = (sp.abils || []).filter(x => x !== a); if (el.checked) { l.push(a); while (l.length > abilN(sp.id)) l.shift(); } sp.abils = l.length ? l : [a]; upd(); });
    on('[data-iv]', 'change', el => { sp.iv[el.dataset.iv] = clamp(+el.value | 0, 0, 31); upd(); });
    on('[data-ev]', 'change', el => { const k = el.dataset.ev, other = STATS.reduce((a, s) => a + (s === k ? 0 : sp.ev[s]), 0); sp.ev[k] = clamp(+el.value | 0, 0, Math.min(252, 510 - other)); upd(); });
    on('[data-a]', 'click', el => {
      const a = el.dataset.a;
      if (a === 'back') return uiBack();
      if (a === 'maxiv') STATS.forEach(k => sp.iv[k] = 31);
      if (a === 'zeroiv') STATS.forEach(k => sp.iv[k] = 0);
      if (a === 'clrev') STATS.forEach(k => sp.ev[k] = 0);
      if (a === 'rmon') Object.assign(sp, randomSpec(sp.lv, true));
      upd();
    });
  },
  results() {
    on('[data-a]', 'click', el => {
      const a = el.dataset.a;
      if (a === 'rematch') simStart(simLast);
      else if (a === 'newfoe') simStart();
      else if (a === 'savefoe') { SIM.teams.push({ name: ('FOE ' + (SIM.teams.length + 1)).slice(0, 14), mons: JSON.parse(JSON.stringify(simLast)) }); save(); alertBox('Saved as a preset team.'); }
      else if (a === 'edit') { showUI('home'); showUI('team', SIM.opts.team, true); }
      else if (a === 'home') showUI('home');
    });
  },
};

// ---------- boot (after the main game's art is ready) ----------
const _initArt = initArt;
initArt = function () {
  _initArt();
  ui = document.getElementById('sim');
  scene = 'simidle'; fade = 0;
  if (!AREA) AREA = { indoor: true, quiet: true, name: 'SIM', route: null }; // main v0.12 reads AREA every frame outside battle
  if (SIM.opts.team >= SIM.teams.length) SIM.opts.team = 0;
  if (SIM.opts.foe !== 'random' && !SIM.teams[+SIM.opts.foe]) SIM.opts.foe = 'random';
  showUI('home');
};
// typing in the builder must not reach the game's key handler (it calls preventDefault on WASD etc.)
addEventListener('keydown', e => {
  if (!ui || ui.hidden) return;
  if (e.target.matches && e.target.matches('input,select,textarea')) e.stopImmediatePropagation();
  else if (e.key === 'Escape') { uiBack(); e.stopImmediatePropagation(); }
}, true);

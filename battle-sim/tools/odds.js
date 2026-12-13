#!/usr/bin/env node
// Headless win-odds for arbitrary teams, using the main game's battle code + battle-sim/web/odds.js.
// Usage:
//   node tools/odds.js teams.json [--runs 2000] [--level 50] [--ai smart|random]
//   node tools/odds.js --mine "MOSSVINE:50,GALEFINCH:50" --foe "THORNET:50,DEWMITE:48" [--runs N]
// teams.json: {"mine":[spec...], "foe":[spec...]}. A spec is what the sim's TEAM JSON button exports:
//   {id|name, lv, nature, ability, moves:[ids], iv:{..}, ev:{..}}; missing fields get IV 31 / EV 0 /
//   first ability / best legal moves. Optional battle state per monster: hp (number) or hpPct (0-100), status ("psn").
// Reads the main game's web code from ../source/web (or --web DIR) and the data from ../source/data.
'use strict';
const fs = require('fs');
const args = process.argv.slice(2), opt = {};
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; else opt.file = args[i]; }
if (!opt.file && !opt.mine) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 11).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(1); }
const ctx = require('./ctx')({ web: opt.web }), load = ctx.run;

// input
let teams;
if (opt.file) teams = JSON.parse(fs.readFileSync(opt.file, 'utf8'));
else { const parse = s => s.split(',').map(t => { const [n, lv] = t.trim().split(':'); return { name: n, lv: +lv || 50 }; }); teams = { mine: parse(opt.mine), foe: parse(opt.foe || '') }; }
const res = load(`(() => {
  const IN = ${JSON.stringify({ teams, level: +opt.level || 0, runs: +opt.runs || 2000, ai: opt.ai || 'smart' })};
  const byName = n => { const s = DATA.species.find(s => s.name === String(n).toUpperCase()); if (!s) throw new Error('Unknown species: ' + n); return s.id; };
  const build = list => list.map(x => {
    const sp = fixSpec(Object.assign({}, x, { id: x.id || byName(x.name) }));
    const m = makeMon(sp, IN.level);
    if (x.hp != null) m.hp = Math.max(0, Math.min(maxHp(m), x.hp)); else if (x.hpPct != null) m.hp = Math.round(maxHp(m) * x.hpPct / 100);
    if (x.status) m.status = x.status;
    return m;
  });
  const st = { me: build(IN.teams.mine), foe: build(IN.teams.foe), foeAI: IN.ai };
  if (!st.me.length || !st.foe.length) throw new Error('Both teams need at least one monster.');
  const r = ODDS.run(st, { runs: IN.runs, chunk: 100, sync: true });
  const desc = l => l.map(m => nameOf(m) + ' L' + m.lv + ' ' + m.hp + '/' + maxHp(m) + (m.status ? ' ' + m.status.toUpperCase() : '') + (m.item ? ' @' + ITEMS[m.item].name : '') + ' [' + m.moves.map(x => MOVES[x.id].name).join(', ') + ']');
  return { r, mine: desc(st.me), foe: desc(st.foe) };
})()`, 'input');

const { r } = res, b = r.breakdown, pct = x => (x * 100).toFixed(1) + '%';
console.log('YOU:\n  ' + res.mine.join('\n  ') + '\nFOE:\n  ' + res.foe.join('\n  '));
console.log(`\nWIN ODDS  ${pct(r.p)}  ±${pct(r.ci)}  (${r.runs} sims, ${r.draws} draws, avg ${r.avgTurns.toFixed(1)} turns, ${r.ms} ms)`);
console.log(`quick estimate ${pct(b.quick)}`);
console.log(`| Factor | You | Foe |\n|---|---|---|\n| Monsters left | ${b.mons[0]}/${b.size[0]} | ${b.mons[1]}/${b.size[1]} |\n| Team HP | ${pct(b.hp[0])} | ${pct(b.hp[1])} |\n| Lead speed | ${b.speed[0]} | ${b.speed[1]} |\n| Matchups won | ${pct(b.matchup)} | ${pct(1 - b.matchup)} |`);
if (opt.json) console.log(JSON.stringify({ p: r.p, ci: r.ci, runs: r.runs, breakdown: b }));

#!/usr/bin/env node
// AI vs AI tournament: random species pairings (1v1) and random teams, random sets at equal level,
// played headless with the main game's battle code. Logs every battle and writes a balance report.
// Usage: node tools/tournament.js [--pairs 20000] [--teams 5000] [--size 3] [--level 50]
//          [--items on|off] [--ai smart|optimal] [--runs 120] [--out ../tournament] [--seed-note "text"]
//   --ai optimal: both sides use the Optimal search (--runs rollouts per decision; much slower).
// Output in --out: battles.csv, battles.json, summary.json, report.html
'use strict';
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), opt = {};
for (let i = 0; i < args.length; i += 2) opt[args[i].replace(/^--/, '')] = args[i + 1];
const IN = { pairs: +(opt.pairs ?? 20000), teams: +(opt.teams ?? 5000), size: +opt.size || 3, level: +opt.level || 50, ai: opt.ai || 'smart', runs: +opt.runs || 120, items: opt.items !== 'off' };
const OUT = path.resolve(opt.out || path.join(__dirname, '..', '..', 'tournament'));
fs.mkdirSync(OUT, { recursive: true });
const ctx = require('./ctx')();
const t0 = Date.now();

const raw = ctx.run(`(() => {
  const IN = ${JSON.stringify(IN)};
  const battles = []; SIM_ITEMS = IN.items;
  const set = sp => ({ id: sp.id, gender: sp.gender, nature: sp.nature, item: sp.item || null, moves: sp.moves.slice() });
  const deciders = IN.ai === 'optimal' ? side => s => ODDS.think(s, side, { sync: true, budgetMs: 1e9, maxRuns: IN.runs, minEach: 10 }).best : null;
  function play(kind, A, Bs) {
    const st = { me: A.map(s => makeMon(s)), foe: Bs.map(s => makeMon(s)), foeAI: 'smart' };
    const used = {}; // "side:slot:move" -> count
    const log = (m, mv, side) => { const k = side + ':' + (side === 'me' ? st.me : st.foe).findIndex(x => x.id === m.id) + ':' + mv; used[k] = (used[k] || 0) + 1; };
    const dec = { log }; if (deciders) { dec.me = deciders('me'); dec.foe = deciders('foe'); }
    const r = ODDS.sandbox(() => ODDS.rollout(st, 150, null, dec));
    const hp = l => l.map(m => Math.round(Math.max(0, m.hp) / maxHp(m) * 100));
    battles.push({ kind, a: A.map(set), b: Bs.map(set), win: r.win, turns: r.turns, hpA: hp(r.me), hpB: hp(r.foe), used });
  }
  const ids = DATA.species.map(s => s.id);
  for (let i = 0; i < IN.pairs; i++) {
    let x = ids[Math.floor(Math.random() * ids.length)], y; do { y = ids[Math.floor(Math.random() * ids.length)]; } while (y === x && ids.length > 1);
    play('1v1', [randomSpec(IN.level, false, x)], [randomSpec(IN.level, false, y)]);
  }
  for (let i = 0; i < IN.teams; i++) play(IN.size + 'v' + IN.size, randomTeam(IN.size, IN.level, false), randomTeam(IN.size, IN.level, false));
  const meta = { species: DATA.species.map(s => ({ id: s.id, name: s.name, types: s.types, stage: s.stage, abilities: s.abilities, bst: Object.values(s.base).reduce((a, b) => a + b, 0) })),
    moves: Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [k, { name: m.name, type: m.type, cat: m.category, pow: m.power, acc: m.accuracy }])),
    abilities: Object.fromEntries(Object.entries(ABIL).map(([k, a]) => [k, a.name])), items: Object.fromEntries(Object.entries(ITEMS).map(([k, a]) => [k, a.name])), natures: Object.fromEntries(Object.entries(NATURES).map(([k, n]) => [k, n.name])), typeCol: TYPECOL };
  return JSON.stringify({ battles, meta });
})()`);
const { battles, meta } = JSON.parse(raw);
const secs = (Date.now() - t0) / 1000;
const SP = Object.fromEntries(meta.species.map(s => [s.id, s]));

// ---------- aggregate ----------
const acc = () => ({ w: 0, n: 0 });
const add = (o, k, w) => { (o[k] = o[k] || acc()).w += w; o[k].n++; };
const itm = {}, itmSp = {}, sp1 = {}, spS = {}, spT = {}, mat = {}, ab = {}, mvCarry = {}, mvUse = {}, nat = {};
let draws = 0, turns1 = 0, turnsT = 0;
for (const b of battles) {
  if (b.win === .5) draws++;
  const sides = [[b.a, b.win, 'me'], [b.b, 1 - b.win, 'foe']];
  if (b.kind === '1v1') {
    turns1 += b.turns;
    add(sp1, b.a[0].id, b.win); add(sp1, b.b[0].id, 1 - b.win);
    if (SP[b.a[0].id].stage === SP[b.b[0].id].stage) { add(spS, b.a[0].id, b.win); add(spS, b.b[0].id, 1 - b.win); }
    add(mat, b.a[0].id + '>' + b.b[0].id, b.win); add(mat, b.b[0].id + '>' + b.a[0].id, 1 - b.win);
  } else { turnsT += b.turns; for (const [list, w] of sides) for (const m of list) add(spT, m.id, w); }
  for (const [list, w, side] of sides) list.forEach((m, slot) => {
    for (const a of SP[m.id].abilities) add(ab, a, w); /* v0.26: all abilities active */ add(nat, m.nature, w); add(itm, m.item || 'none', w); add(itmSp, (m.item || 'none') + '|' + m.id, w);
    for (const mv of m.moves) { add(mvCarry, mv, w); const k = mv + '|' + m.id; add(mvCarry, k, w); }
    for (const mv of m.moves) { const u = b.used[side + ':' + slot + ':' + mv] || 0; (mvUse[mv] = mvUse[mv] || { uses: 0, battles: 0 }).uses += u; mvUse[mv].battles++; }
  });
}
const rate = o => o && o.n ? o.w / o.n : null;
const ci = o => o && o.n ? 1.96 * Math.sqrt(Math.max(rate(o) * (1 - rate(o)), .0025) / o.n) : null;
const n1 = battles.filter(b => b.kind === '1v1').length, nT = battles.length - n1;
const species = meta.species.map(s => ({ id: s.id, name: s.name, types: s.types, stage: s.stage, bst: s.bst, r1: rate(sp1[s.id]), c1: ci(sp1[s.id]), n1: sp1[s.id] ? sp1[s.id].n : 0, rS: rate(spS[s.id]), nS: spS[s.id] ? spS[s.id].n : 0, rT: rate(spT[s.id]), cT: ci(spT[s.id]), nT: spT[s.id] ? spT[s.id].n : 0 }))
  .sort((a, b) => (b.r1 ?? b.rT ?? 0) - (a.r1 ?? a.rT ?? 0));
const matrix = meta.species.map(r => meta.species.map(c => r.id === c.id ? null : (o => o ? { r: rate(o), n: o.n } : null)(mat[r.id + '>' + c.id])));
// move impact: win rate of carriers vs the carrier species' own average (controls for who learns it)
const spAll = {}; for (const k in sp1) spAll[k] = { w: sp1[k].w, n: sp1[k].n }; for (const k in spT) { spAll[k] = spAll[k] || acc(); spAll[k].w += spT[k].w; spAll[k].n += spT[k].n; }
const moves = Object.keys(mvUse).map(mv => {
  let exp = 0, n = 0;
  for (const k in mvCarry) if (k.startsWith(mv + '|')) { const id = k.split('|')[1], o = mvCarry[k]; exp += rate(spAll[id]) * o.n; n += o.n; }
  const m = meta.moves[mv], c = mvCarry[mv];
  return { id: mv, name: m.name, type: m.type, cat: m.cat, pow: m.pow, acc: m.acc, carried: c.n, rate: rate(c), impact: n ? rate(c) - exp / n : 0, usesPer: mvUse[mv].uses / mvUse[mv].battles };
}).sort((a, b) => b.impact - a.impact);
const abilities = Object.keys(ab).map(k => ({ name: meta.abilities[k], n: ab[k].n, rate: rate(ab[k]), c: ci(ab[k]) })).sort((a, b) => b.rate - a.rate);
const items = Object.keys(itm).map(k => {
  let exp = 0, n = 0; for (const key in itmSp) if (key.startsWith(k + '|')) { const id = key.split('|')[1]; exp += rate(spAll[id]) * itmSp[key].n; n += itmSp[key].n; }
  return { name: k === 'none' ? 'No item' : meta.items[k], n: itm[k].n, rate: rate(itm[k]), impact: n ? rate(itm[k]) - exp / n : 0 };
}).sort((a, b) => b.impact - a.impact);
const natures = Object.keys(nat).map(k => ({ name: meta.natures[k], n: nat[k].n, rate: rate(nat[k]) })).sort((a, b) => b.rate - a.rate);
const summary = { when: new Date().toISOString(), params: IN, seconds: secs, battles: battles.length, n1, nT, draws, avgTurns1: n1 ? turns1 / n1 : 0, avgTurnsT: nT ? turnsT / nT : 0, species, matrix, matrixIds: meta.species.map(s => s.id), moves, abilities, items, natures, typeCol: meta.typeCol };

// ---------- files ----------
const name = id => SP[id].name;
const csv = ['kind,winner,turns,team_a,team_b,a_sets,b_sets,hp_a,hp_b'].concat(battles.map(b => [b.kind, b.win === 1 ? 'A' : b.win === 0 ? 'B' : 'draw', b.turns,
  b.a.map(m => name(m.id)).join('+'), b.b.map(m => name(m.id)).join('+'),
  '"' + b.a.map(m => `${name(m.id)}/${m.gender || '-'}/${meta.natures[m.nature]}/${m.item ? meta.items[m.item] : '-'}/${m.moves.map(x => meta.moves[x].name).join(';')}`).join(' | ') + '"',
  '"' + b.b.map(m => `${name(m.id)}/${m.gender || '-'}/${meta.natures[m.nature]}/${m.item ? meta.items[m.item] : '-'}/${m.moves.map(x => meta.moves[x].name).join(';')}`).join(' | ') + '"',
  b.hpA.join('+'), b.hpB.join('+')].join(','))).join('\n');
fs.writeFileSync(path.join(OUT, 'battles.csv'), csv);
fs.writeFileSync(path.join(OUT, 'battles.json'), '[\n' + battles.map(b => JSON.stringify(b)).join(',\n') + '\n]');
fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
const tpl = fs.readFileSync(path.join(__dirname, 'report.html'), 'utf8');
fs.writeFileSync(path.join(OUT, 'report.html'), tpl.replace('/*SUMMARY*/null', JSON.stringify(summary).replace(/</g, '\\u003c')));

const pct = x => x == null ? '-' : (x * 100).toFixed(1) + '%';
console.log(`${battles.length} battles (${n1} 1v1, ${nT} ${IN.size}v${IN.size}) at Lv${IN.level}, ${IN.ai} AI, ${secs.toFixed(1)} s → ${OUT}`);
console.log('| Species | 1v1 win | team win |\n|---|---|---|\n' + species.map(s => `| ${s.name} | ${pct(s.r1)} | ${pct(s.rT)} |`).join('\n'));

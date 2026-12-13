#!/usr/bin/env node
// Bulk test: Optimal AI vs Smart AI on mirrored random teams (same sets both sides, so only the AI differs).
// Usage: node tools/aitest.js [--battles 200] [--size 3] [--level 50] [--runs 200]   (--runs = rollouts per decision)
'use strict';
const args = process.argv.slice(2), opt = {};
for (let i = 0; i < args.length; i += 2) opt[args[i].replace(/^--/, '')] = args[i + 1];
const ctx = require('./ctx')();
const IN = { battles: +opt.battles || 200, size: +opt.size || 3, level: +opt.level || 50, runs: +opt.runs || 200 };
const t0 = Date.now();
const r = ctx.run(`(() => {
  const IN = ${JSON.stringify(IN)};
  const optimal = side => s => ODDS.think(s, side, { sync: true, budgetMs: 1e9, maxRuns: IN.runs, minEach: 12 }).best;
  let opt = 0, base = 0, draws = 0, turns = 0;
  for (let b = 0; b < IN.battles; b++) {
    const specs = randomTeam(IN.size, IN.level, false);
    const st = { me: specs.map(s => makeMon(s)), foe: specs.map(s => makeMon(s)), foeAI: 'smart' };
    const optSide = b % 2 ? 'foe' : 'me';          // alternate which side gets the Optimal AI
    const res = ODDS.sandbox(() => ODDS.rollout(st, 150, null, { [optSide]: optimal(optSide) }));
    const optWon = optSide === 'me' ? res.win : 1 - res.win; opt += optWon; if (res.draw) draws++; turns += res.turns;
    const res2 = ODDS.sandbox(() => ODDS.rollout(st, 150));   // baseline: Smart vs Smart, same teams
    base += optSide === 'me' ? res2.win : 1 - res2.win;
    if ((b + 1) % 25 === 0) console.log('  ' + (b + 1) + '/' + IN.battles + ': Optimal ' + (opt / (b + 1) * 100).toFixed(1) + '%, control ' + (base / (b + 1) * 100).toFixed(1) + '%');
  }
  return { opt: opt / IN.battles, base: base / IN.battles, draws, turns: turns / IN.battles };
})()`);
const ci = p => 1.96 * Math.sqrt(p * (1 - p) / IN.battles);
console.log(`${IN.battles} mirrored ${IN.size}v${IN.size} battles at Lv${IN.level}, ${IN.runs} rollouts per Optimal decision (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
console.log(`| Matchup | Win rate for the "Optimal" seat |\n|---|---|\n| Optimal vs Smart | ${(r.opt * 100).toFixed(1)}% ±${(ci(r.opt) * 100).toFixed(1)} |\n| Smart vs Smart (control) | ${(r.base * 100).toFixed(1)}% ±${(ci(r.base) * 100).toFixed(1)} |`);
console.log(`avg ${r.turns.toFixed(1)} turns, ${r.draws} draws`);

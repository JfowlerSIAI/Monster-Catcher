'use strict';
// Loads the main game's battle code + battle-sim odds.js/sim.js into a Node vm with a stub DOM.
// Returns the vm context; run code in it with ctx.run(src). Usage: require('./ctx')({ web })
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process'), os = require('os');
const ROOT = path.resolve(__dirname, '..');
module.exports = function (opt = {}) {
const MAIN = path.resolve(ROOT, '..', 'source');
const WEB = path.resolve(opt.web || path.join(MAIN, 'web'));

// fresh data.js from the master data (scratch copy; the main source is never written)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mcodds-'));
fs.cpSync(path.join(MAIN, 'data'), path.join(tmp, 'data'), { recursive: true }); fs.mkdirSync(path.join(tmp, 'web'));
cp.execFileSync('python3', ['-I', path.join(MAIN, 'tools', 'build_data.py'), tmp]);
const dataJs = fs.readFileSync(path.join(tmp, 'web', 'data.js'), 'utf8');
fs.rmSync(tmp, { recursive: true, force: true });

// a do-nothing browser: any property, call or `new` returns the same stub
const stub = new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : stub, apply: () => stub, construct: () => stub, set: () => true });
const store = {};
const ctx = { console, Math, JSON, Date, setTimeout, clearTimeout, performance: { now: () => Date.now() }, document: stub, Image: function () { return stub; }, navigator: stub, requestAnimationFrame: () => 0, addEventListener: () => { }, getComputedStyle: () => stub, devicePixelRatio: 1,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
ctx.window = ctx; vm.createContext(ctx);
const load = (code, name) => vm.runInContext(code, ctx, { filename: name });
load(dataJs, 'data.js');
for (const f of ['game.js', 'monsters.js']) load(fs.readFileSync(path.join(WEB, f), 'utf8'), f);
load(fs.readFileSync(path.join(ROOT, 'web', 'odds.js'), 'utf8'), 'odds.js');
load(fs.readFileSync(path.join(ROOT, 'web', 'sim.js'), 'utf8'), 'sim.js'); // spec helpers (fixSpec, makeMon)

  ctx.run = (code, name = 'run') => load(code, name);
  return ctx;
};

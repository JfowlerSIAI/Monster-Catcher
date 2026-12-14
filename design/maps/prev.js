const { chromium } = require('/opt/node-tools/node_modules/playwright'); const fs = require('fs');
const WEB = '/mnt/project-files/monster-catcher/source/web/index.html';
const maps = JSON.parse(fs.readFileSync('/home/user/r12/maps.json'));
const SPEC = {
  river: { start: [20, 57], P: [[4, 13], [36, 6], [3, 57]], signs: [[22, 56], [14, 2], [33, 50]],
    npcs: [['elder', 24, 8, 'down'], ['girl', 23, 24, 'down'], ['ranger', 35, 46, 'down']],
    tr: [['hiker', 22, 43, 'left'], ['picker', 8, 33, 'down'], ['ranger', 35, 40, 'up'], ['birder', 18, 28, 'left']] },
  river_n: { start: [47, 36], P: [[15, 40], [46, 2], [3, 6]], signs: [[47, 35], [8, 2], [24, 12]],
    npcs: [['elder', 27, 28, 'down'], ['ranger', 34, 10, 'down']],
    tr: [['girl', 28, 35, 'down'], ['birder', 26, 24, 'up'], ['hiker', 38, 22, 'left'], ['bugkid', 12, 18, 'left'], ['hiker', 16, 9, 'down']] },
  spirit: { start: [12, 27], P: [], signs: [[11, 21], [14, 18], [3, 18], [24, 7]],
    buildings: [{ x: 12, y: 2, w: 5, h: 5, art: 'houseRed', door: [14, 6] }, { x: 19, y: 2, w: 5, h: 5, art: 'houseGreen', door: [21, 6] }, { x: 25, y: 2, w: 5, h: 5, art: 'healHall', door: [27, 6] }],
    npcs: [['girl', 10, 9, 'down'], ['elder', 27, 18, 'down'], ['ranger', 4, 21, 'down']], tr: [] },
};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 480, height: 432 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + WEB); await p.waitForTimeout(800);
  for (const k of [0, 1, 2]) { await p.keyboard.press('KeyZ'); await p.waitForTimeout(300); }
  for (const [name, rows] of Object.entries(maps)) {
    const s = SPEC[name];
    const url = await p.evaluate(([name, rows, s]) => {
      const m = rows.map(r => r.split('')); for (const [x, y] of s.P) m[y][x] = 'P';
      AREAS[name] = { name, MW: m[0].length, MH: m.length, map: m, route: null, start: s.start, signs: s.signs.map(([x, y]) => ({ x, y, text: [''] })), buildings: s.buildings || [], npcs: [], exit() { } };
      for (const k in DATA.trainers) if (DATA.trainers[k].area === name) DATA.trainers[k].area = 'x';
      setArea(name);
      for (const [sp, x, y, d] of [...s.npcs, ...s.tr]) npcs.push(Object.assign(ent(x, y, SPR[sp], d), { home: [x, y], r: 0, text: [''], wait: 1e9 }));
      player.x = s.start[0]; player.y = s.start[1]; player.px = player.x * 16; player.py = player.y * 16; buddy.x = player.x; buddy.y = player.y + 1; buddy.px = buddy.x * 16; buddy.py = buddy.y * 16;
      for (const n of npcs) { n.px = n.x * 16; n.py = n.y * 16; n.moving = false; }
      const src = drawWorld.toString().replace(/const cx = [^;]+;/, 'const cx = 0;').replace(/const cy = [^;]+;/, 'const cy = 0;').replace('y0 + 10', 'MH').replace('x0 + 11', 'MW').replace('function drawWorld', 'window.__dw = function');
      (0, eval)(src);
      buf.width = MW * 16; buf.height = MH * 16; g.imageSmoothingEnabled = false;
      window.__dw();
      // mark trainers with a red ring
      g.strokeStyle = '#e8445a'; g.lineWidth = 2;
      for (const [, x, y] of s.tr) { g.strokeRect(x * 16 - 1, y * 16 - 13, 18, 30); }
      const out = document.createElement('canvas'); out.width = buf.width * 2; out.height = buf.height * 2; const o = out.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(buf, 0, 0, out.width, out.height);
      const u = out.toDataURL('image/png'); buf.width = VW; buf.height = VH; g.imageSmoothingEnabled = false; return u;
    }, [name, rows, s]);
    fs.writeFileSync(`/home/user/r12/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('errors', errs); await b.close();
})();

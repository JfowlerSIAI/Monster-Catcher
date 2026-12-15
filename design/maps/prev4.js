const { chromium } = require('/opt/node-tools/node_modules/playwright'); const fs = require('fs');
const WEB = process.argv[3] || '/mnt/project-files/monster-catcher/source/web/index.html';
const maps = JSON.parse(fs.readFileSync(process.argv[2] || '/home/user/r12/maps.json'));
const SPEC = {
  starlight: { start: [46, 20], P: [[5, 35]], signs: [[45, 22], [6, 9], [36, 18], [38, 18], [12, 2], [16, 37], [16, 9], [29, 19], [16, 28], [29, 28]],
    buildings: [{"x": 3, "y": 4, "w": 5, "h": 5, "art": "gymStage", "door": [5, 8]}, {"x": 33, "y": 3, "w": 5, "h": 6, "art": "aptBlue", "door": [35, 8]}, {"x": 39, "y": 3, "w": 5, "h": 6, "art": "aptPeach", "door": [41, 8]}, {"x": 3, "y": 13, "w": 5, "h": 5, "art": "houseRed", "door": [5, 17]}, {"x": 17, "y": 12, "w": 8, "h": 7, "art": "deptStore", "door": [21, 18]}, {"x": 33, "y": 13, "w": 5, "h": 5, "art": "healHall", "door": [35, 17]}, {"x": 39, "y": 12, "w": 5, "h": 6, "art": "stall", "door": [41, 17]}, {"x": 3, "y": 23, "w": 5, "h": 5, "art": "houseGreen", "door": [5, 27]}, {"x": 8, "y": 23, "w": 5, "h": 5, "art": "aptMint", "door": [10, 27]}, {"x": 17, "y": 23, "w": 5, "h": 5, "art": "cafe", "door": [19, 27]}, {"x": 23, "y": 23, "w": 5, "h": 5, "art": "seedShop", "door": [25, 27]}, {"x": 33, "y": 23, "w": 5, "h": 5, "art": "boutique", "door": [35, 27]}, {"x": 39, "y": 23, "w": 5, "h": 6, "art": "aptPeach", "door": [41, 28]}, {"x": 17, "y": 32, "w": 5, "h": 5, "art": "houseRed", "door": [19, 36]}, {"x": 23, "y": 32, "w": 5, "h": 5, "art": "houseGreen", "door": [25, 36]}],
    npcs: [["ranger", 46, 19, "left"], ["girl", 20, 9, "down"], ["boy", 27, 6, "down"], ["elder", 12, 15, "down"], ["girl", 7, 19, "down"], ["boy", 26, 19, "down"], ["keeper", 36, 19, "down"], ["grower", 22, 29, "down"], ["sailor", 29, 24, "down"], ["hiker", 6, 32, "down"], ["picker", 38, 34, "down"], ["elder", 44, 15, "down"], ["girl", 28, 37, "down"], ["birder", 16, 26, "down"], ["boy", 41, 29, "down"]], tr: [] },
  gym4: { indoor: true, start: [5, 12], P: [], signs: [], npcs: [['boy', 2, 12, 'up']], tr: [['keeper2', 5, 2, 'down'], ['girl', 10, 4, 'left'], ['boy', 1, 6, 'right'], ['ranger', 10, 8, 'left']] },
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
      AREAS[name] = { name, indoor: !!s.indoor, paved: name === 'starlight', MW: m[0].length, MH: m.length, map: m, route: null, start: s.start, signs: s.signs.map(([x, y]) => ({ x, y, text: [''] })), buildings: s.buildings || [], npcs: [], exit() { } };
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

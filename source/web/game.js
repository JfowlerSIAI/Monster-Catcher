'use strict';
// ===== Monster Catcher — prototype v0.3 (town, Thornwild Trail, monsters, battles) =====
const TS = 16, VW = 160, VH = 144;
const buf = document.createElement('canvas'); buf.width = VW; buf.height = VH;
const g = buf.getContext('2d'); g.imageSmoothingEnabled = false;
const scr = document.getElementById('screen');
const sc = scr.getContext('2d');
let S = 3; // display scale (device px per game px)

// ---------- sprite helpers ----------
function mk(rows, pal) {
  const h = rows.length, w = rows[0].length;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  for (let j = 0; j < h; j++) {
    if (rows[j].length !== w) console.warn('bad row', j, rows[j]);
    for (let i = 0; i < w; i++) {
      const ch = rows[j][i];
      if (ch !== '.' && pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); }
    }
  }
  return c;
}
const rev = s => [...s].reverse().join('');
const mir = rows => rows.map(r => r + rev(r));
const flip = rows => rows.map(rev);
const swapRows = (rows, from, rep) => rows.map((r, i) => (i >= from && i - from < rep.length) ? rep[i - from] : r);

// Original companion creature: MOSSLING (leaf sprout critter)
const SPROUT = ['........kkk.....', '.......kgggk....', '......kgggGk....', '......kGGGk.....', '.....kkkGkkk....'];
const MOSS_FRONT = SPROUT.concat(mir([
  '...kkfff',
  '..kfffff', '.kffffff', '.kfkkfff', '.kfkwfff', '.kcffffk', '.kffffff',
  '..kFffff', '...kFFFF', '..kFFkkk', '..kkk...']));
const MOSS_BACK = SPROUT.concat(mir([
  '...kkfff',
  '..kfffff', '.kffffff', '.kffffff', '.kffffff', '.kffffff', '.kFfffff',
  '..kFFfff', '...kFFFF', '..kFFkkk', '..kkk...']));
const MOSS_SIDE = [
  '................', '......kkk.......', '.....kgggk......', '......kgGGk.....',
  '........kkk.....', '.....kkffffkk...', '....kfffffffk...', '...kfffffffffk..',
  '...kfffffkkffk..', '...kfffffkwffk..', '...kfffffffcfk..', '...kFfffffffffk.',
  '....kFFfffffk...', '.....kFFFFFFk...', '.....kFkkkFkk...', '.....kk...kk....'];
const MOSS_PAL = { k: '#1b1b2a', w: '#ffffff', g: '#9be35a', G: '#4f9e2f', f: '#7fd0a0', F: '#4c9a78', c: '#ff94ad' };
function makeMoss() {
  const P = MOSS_PAL;
  const f = mk(MOSS_FRONT, P), b = mk(MOSS_BACK, P), s = mk(MOSS_SIDE, P), l = mk(flip(MOSS_SIDE), P);
  return { down: [f, f, f], up: [b, b, b], right: [s, s, s], left: [l, l, l] };
}

// ---------- palettes / colors ----------
const C = {
  grass: '#8cd062', grassD: '#5fae46', path: '#ead9a4', pathD: '#cfbb84',
  water: '#4b9be0', waterL: '#8fd0f6', waterD: '#2e6aaa',
  k: '#1b1b2a', ui: '#f8f8f0', uiB: '#283048'
};

// ---------- CC0 art atlas (web/assets.js, built by tools/build_atlas.py; see CREDITS.txt) ----------
const IMG = {}, T = {};
const atlasImg = new Image();
function tint(c, deg) { // trainer outfits: rotate the hue of clothing pixels, keep skin and hair (hues 12-50 deg)
  if (!deg) return c;
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'); x.drawImage(c, 0, 0);
  const d = x.getImageData(0, 0, o.width, o.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const r = p[i] / 255, g2 = p[i + 1] / 255, b = p[i + 2] / 255, mx = Math.max(r, g2, b), mn = Math.min(r, g2, b), l = (mx + mn) / 2, dd = mx - mn;
    if (dd < .08) continue;
    const sat = dd / (1 - Math.abs(2 * l - 1));
    let h = mx === r ? ((g2 - b) / dd) % 6 : mx === g2 ? (b - r) / dd + 2 : (r - g2) / dd + 4; h = (h * 60 + 360) % 360;
    if (sat < .25 || (h >= 12 && h <= 50)) continue;
    h = (h + deg) % 360;
    const C2 = (1 - Math.abs(2 * l - 1)) * sat, X2 = C2 * (1 - Math.abs((h / 60) % 2 - 1)), m0 = l - C2 / 2;
    const [r1, g1, b1] = h < 60 ? [C2, X2, 0] : h < 120 ? [X2, C2, 0] : h < 180 ? [0, C2, X2] : h < 240 ? [0, X2, C2] : h < 300 ? [X2, 0, C2] : [C2, 0, X2];
    p[i] = (r1 + m0) * 255; p[i + 1] = (g1 + m0) * 255; p[i + 2] = (b1 + m0) * 255;
  }
  x.putImageData(d, 0, 0); return o;
}
function canvasTile(fn) { const c = document.createElement('canvas'); c.width = c.height = 16; fn(c.getContext('2d')); return c; }
function makeScrubTiles() {
  // sand: pale speckled ground
  T.sand = canvasTile(x => { x.fillStyle = '#ecdca4'; x.fillRect(0, 0, 16, 16); const sp = [[2, 3], [9, 1], [13, 6], [5, 9], [11, 12], [1, 13], [7, 14], [14, 15]]; x.fillStyle = '#d4bf80'; for (const [a, b] of sp) x.fillRect(a, b, 1, 1); x.fillStyle = '#fff6d8'; for (const [a, b] of sp) x.fillRect((a + 4) % 16, (b + 3) % 16, 1, 1); });
  // saw palmetto: dark fan of fronds on grass (solid)
  T.palm = canvasTile(x => {
    x.drawImage(T.grass, 0, 0); x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(8, 14, 7, 2, 0, 0, 7); x.fill();
    const fan = (len, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; for (let i = 0; i <= 8; i++) { const an = Math.PI * (.06 + i * .11); x.beginPath(); x.moveTo(8, 13); x.lineTo(8 + Math.cos(an) * len, 13 - Math.sin(an) * len * .95); x.stroke(); } };
    fan(8.5, 3.2, '#16391c'); fan(7.8, 2, '#2f7a34'); fan(5.5, 1, '#6cc25a');
    x.fillStyle = '#6b4a22'; x.fillRect(7, 12, 2, 3);
  });
  // ledge: raised grassy ridge with a shaded face; you can only hop down it
  T.ledge = canvasTile(x => { x.drawImage(T.grass, 0, 0); x.fillStyle = '#c4ec8c'; x.fillRect(0, 7, 16, 2); x.fillStyle = '#4f9a36'; x.fillRect(0, 9, 16, 4); x.fillStyle = '#2b5c20'; x.fillRect(0, 13, 16, 2); x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(0, 15, 16, 1); x.fillStyle = '#3a7a2a'; for (let i = 2; i < 16; i += 5) { x.fillRect(i, 10, 1, 3); x.fillRect(i + 1, 11, 1, 2); } });
}
// v0.16 coast art: boulders (R), lighthouse and rock-gym buildings, all drawn in code
function drawBoulder(x, base) { base(x); x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(8, 13.5, 7, 2.2, 0, 0, 7); x.fill(); x.fillStyle = '#5c5850'; x.beginPath(); x.ellipse(8, 9, 7, 5.5, 0, 0, 7); x.fill(); x.fillStyle = '#9a958a'; x.beginPath(); x.ellipse(7.5, 8.3, 6, 4.5, 0, 0, 7); x.fill(); x.fillStyle = '#c8c3b6'; x.fillRect(4, 6, 4, 2); x.fillRect(5, 5, 2, 1); x.fillStyle = '#6e6a60'; x.fillRect(9, 10, 3, 1); x.fillRect(11, 8, 1, 2); }
function makeCoastArt() {
  T.rock = canvasTile(x => drawBoulder(x, y => y.drawImage(T.sand, 0, 0)));
  const lh = document.createElement('canvas'); lh.width = 48; lh.height = 80; const x = lh.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(24, 76, 18, 4, 0, 0, 7); x.fill();
  x.fillStyle = '#283048'; x.fillRect(9, 44, 30, 32); x.fillRect(12, 18, 24, 28); // outline
  for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#f4f0e6' : '#c8302c'; const y = 20 + i * 8, w = 20 + Math.floor(i * 1.3) * 2; x.fillRect(24 - w / 2, y, w, 8); }
  x.fillStyle = '#7a1a18'; x.fillRect(30, 20, 3, 54); // shade side
  x.fillStyle = '#283048'; x.fillRect(10, 14, 28, 5); x.fillStyle = '#3a3e4c'; x.fillRect(11, 15, 26, 3); // gallery
  x.fillStyle = '#283048'; x.fillRect(15, 3, 18, 12); x.fillStyle = '#ffe860'; x.fillRect(17, 5, 14, 8); x.fillStyle = '#fff8c0'; x.fillRect(20, 6, 6, 5); // lantern
  x.fillStyle = '#c8302c'; x.fillRect(16, 0, 16, 4); x.fillRect(22, -1, 4, 2);
  x.fillStyle = '#4a2c18'; x.fillRect(20, 64, 8, 12); x.fillStyle = '#7a5030'; x.fillRect(21, 65, 6, 11); // door
  IMG.lighthouse = lh;
  const gym = document.createElement('canvas'); gym.width = 80; gym.height = 80; const y = gym.getContext('2d');
  y.drawImage(IMG.houseGreen || IMG.lab, 0, 0);
  const d = y.getImageData(0, 0, 80, 80), q = d.data;
  for (let i = 0; i < q.length; i += 4) { if (!q[i + 3]) continue; const py = Math.floor(i / 4 / 80); if (py < 41) { const l = (q[i] + q[i + 1] + q[i + 2]) / 3; q[i] = l * .95 + 20; q[i + 1] = l * .9 + 14; q[i + 2] = l * .8 + 8; } }
  y.putImageData(d, 0, 0);
  y.fillStyle = '#283048'; y.fillRect(27, 31, 26, 12); y.fillStyle = '#f2b48a'; y.fillRect(28, 32, 24, 10); y.fillStyle = '#c8705a';
  for (let i = 0; i < 5; i++) y.fillRect(31 + i * 4, 34, 2, 7 - Math.abs(i - 2)); y.fillStyle = '#fff'; y.fillRect(29, 33, 4, 1); // coquina-shell gym crest"
  IMG.gymRock = gym;
  // INN exterior (v0.18): same shape in every town, but a teal roof, cream plaster walls, a gold INN sign with a moon, and door lanterns
  const inn = document.createElement('canvas'); inn.width = 80; inn.height = 80; const z = inn.getContext('2d');
  z.drawImage(IMG.healHall, 0, 0);
  const di = z.getImageData(0, 0, 80, 80), w = di.data;
  for (let i = 0; i < w.length; i += 4) { if (!w[i + 3]) continue; const py = Math.floor(i / 4 / 80), l = (w[i] + w[i + 1] + w[i + 2]) / 3;
    if (py < 41) { w[i] = l * .35 + 10; w[i + 1] = l * 1.05 + 40; w[i + 2] = l * .95 + 40; } // teal roof
    else if (l > 60) { w[i] = Math.min(255, l * .55 + 140); w[i + 1] = Math.min(255, l * .5 + 125); w[i + 2] = Math.min(255, l * .4 + 95); } } // cream plaster
  z.putImageData(di, 0, 0);
  z.fillStyle = '#283048'; z.fillRect(19, 25, 42, 15); z.fillStyle = '#f0c030'; z.fillRect(20, 26, 40, 13); z.fillStyle = '#ffe890'; z.fillRect(20, 26, 40, 2);
  z.fillStyle = '#283048'; z.fillRect(27, 22, 1, 4); z.fillRect(52, 22, 1, 4); // hanging chains
  z.fillStyle = '#4a3aa0'; z.beginPath(); z.arc(28, 32.5, 4.5, 0, 7); z.fill(); z.fillStyle = '#f0c030'; z.beginPath(); z.arc(30, 31.5, 4, 0, 7); z.fill(); // crescent moon
  const L = { I: ['111', '010', '010', '010', '111'], N: ['1001', '1101', '1011', '1001', '1001'] }; let lx = 36;
  z.fillStyle = '#283048'; for (const ch of 'INN') { L[ch].forEach((r, ry) => [...r].forEach((c, rx) => { if (c === '1') z.fillRect(lx + rx * 1.5, 29 + ry * 1.5, 1.5, 1.5); })); lx += L[ch][0].length * 1.5 + 2; }
  for (const lx2 of [22, 54]) { z.fillStyle = '#283048'; z.fillRect(lx2, 58, 5, 8); z.fillStyle = '#ffd860'; z.fillRect(lx2 + 1, 59, 3, 6); z.fillStyle = '#fff4c0'; z.fillRect(lx2 + 1, 59, 1, 2); } // lanterns
  IMG.healHall = inn;
}
// v0.25 tiles: orange tree (O), mangrove on water (M), boardwalk planks (B); Grovepoint gym art; lagoon night glow
function drawOrangeTree(x, base) {
  base(x); x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(8, 14, 6, 2, 0, 0, 7); x.fill();
  x.fillStyle = '#6b4a22'; x.fillRect(7, 10, 2, 5);
  x.fillStyle = '#1f5a26'; x.beginPath(); x.arc(8, 7, 6.5, 0, 7); x.fill(); x.fillStyle = '#3a8a34'; x.beginPath(); x.arc(7.5, 6.5, 5.5, 0, 7); x.fill();
  x.fillStyle = '#5fb048'; x.fillRect(4, 3, 3, 2); x.fillRect(9, 4, 2, 2);
  for (const [a, b] of [[4, 7], [10, 6], [7, 9], [11, 9], [6, 4]]) { x.fillStyle = '#f08a20'; x.fillRect(a, b, 2, 2); x.fillStyle = '#ffc060'; x.fillRect(a, b, 1, 1); }
}
function makeGroveArt() {
  T.orange = canvasTile(x => drawOrangeTree(x, y => y.drawImage(T.grass, 0, 0)));
  T.in.O = canvasTile(x => drawOrangeTree(x, y => y.drawImage(T.in['.'], 0, 0)));
  T.mangrove = canvasTile(x => {
    x.strokeStyle = '#5a3a20'; x.lineWidth = 1.2; for (const [a, b] of [[3, 15], [6, 13], [10, 13], [13, 15], [8, 15]]) { x.beginPath(); x.moveTo(8, 8); x.quadraticCurveTo((a + 8) / 2, 9, a, b); x.stroke(); }
    x.fillStyle = '#1f4a2a'; x.beginPath(); x.ellipse(8, 6, 7.5, 5.5, 0, 0, 7); x.fill(); x.fillStyle = '#3a7a3a'; x.beginPath(); x.ellipse(7, 5, 6, 4, 0, 0, 7); x.fill();
    x.fillStyle = '#6aa84a'; x.fillRect(4, 3, 2, 1); x.fillRect(9, 2, 3, 1); x.fillRect(6, 6, 2, 1);
  });
  T.wall = canvasTile(x => { // v0.34: coquina block wall (K), Old Fort
    x.fillStyle = '#cbb48a'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#8a7350'; x.fillRect(0, 7, 16, 1); x.fillRect(0, 15, 16, 1); x.fillRect(7, 0, 1, 7); x.fillRect(3, 8, 1, 7); x.fillRect(12, 8, 1, 7);
    x.fillStyle = '#e8d6ae'; x.fillRect(0, 0, 16, 1); x.fillRect(0, 8, 16, 1);
    x.fillStyle = '#a08a62'; for (const [a, b] of [[2, 2], [10, 3], [5, 5], [13, 1], [1, 11], [8, 10], [14, 12], [6, 13], [10, 5]]) x.fillRect(a, b, 1, 1);
  });
  // v0.46: city ground (areas with paved:true draw '.' as pavement and ':' as asphalt road)
  T.pave = canvasTile(x => { x.fillStyle = '#d6d2c8'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#c2bdb2'; x.fillRect(0, 7, 16, 1); x.fillRect(0, 15, 16, 1); x.fillRect(7, 0, 1, 7); x.fillRect(15, 8, 1, 7); x.fillStyle = '#e6e2da'; x.fillRect(0, 0, 7, 1); x.fillRect(8, 8, 7, 1); x.fillStyle = '#b8b2a6'; for (const [a, b] of [[3, 3], [11, 4], [5, 12], [12, 11]]) x.fillRect(a, b, 1, 1); });
  T.road = canvasTile(x => { x.fillStyle = '#6e7280'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#62666f'; for (const [a, b] of [[2, 3], [9, 1], [13, 7], [5, 10], [11, 13], [1, 14], [7, 6]]) x.fillRect(a, b, 2, 1); x.fillStyle = '#7c808c'; for (const [a, b] of [[4, 6], [12, 3], [8, 12], [14, 15]]) x.fillRect(a, b, 1, 1); });
  T.board = canvasTile(x => { x.fillStyle = '#3a6a9a'; x.fillRect(0, 0, 16, 16); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#a87a4a' : '#b8885a'; x.fillRect(0, i * 4, 16, 4); x.fillStyle = '#6a4828'; x.fillRect(0, i * 4 + 3, 16, 1); } x.fillStyle = '#5a3a20'; x.fillRect(2, 0, 1, 16); x.fillRect(13, 0, 1, 16); });
  const gym = document.createElement('canvas'); gym.width = 80; gym.height = 80; const y = gym.getContext('2d');
  y.drawImage(IMG.houseGreen || IMG.lab, 0, 0);
  const d = y.getImageData(0, 0, 80, 80), q = d.data;
  for (let i = 0; i < q.length; i += 4) { if (!q[i + 3]) continue; const py = Math.floor(i / 4 / 80); if (py < 41) { const l = (q[i] + q[i + 1] + q[i + 2]) / 3; q[i] = Math.min(255, l * 1.1 + 70); q[i + 1] = l * .6 + 30; q[i + 2] = l * .2; } }
  y.putImageData(d, 0, 0);
  y.fillStyle = '#283048'; y.fillRect(27, 31, 26, 12); y.fillStyle = '#f8f4e8'; y.fillRect(28, 32, 24, 10); // blossom crest
  for (const [a, b] of [[40, 34], [36, 37], [44, 37], [38, 40], [42, 40]]) { y.fillStyle = '#ffffff'; y.fillRect(a - 1, b - 1, 3, 3); y.fillStyle = '#f8c8d8'; y.fillRect(a, b, 1, 1); }
  y.fillStyle = '#f0c030'; y.fillRect(39, 37, 3, 3); y.fillStyle = '#3a8a34'; y.fillRect(30, 34, 3, 2); y.fillRect(48, 38, 3, 2);
  IMG.gymGrove = gym;
  // v0.29: Cape Halcyon gym: white walls, navy roof, rocket crest
  const gl = document.createElement('canvas'); gl.width = 80; gl.height = 80; const z = gl.getContext('2d');
  z.drawImage(IMG.houseGreen || IMG.lab, 0, 0);
  const dl = z.getImageData(0, 0, 80, 80), ql = dl.data;
  for (let i = 0; i < ql.length; i += 4) { if (!ql[i + 3]) continue; const py = Math.floor(i / 4 / 80), l = (ql[i] + ql[i + 1] + ql[i + 2]) / 3; if (py < 41) { ql[i] = l * .35 + 10; ql[i + 1] = l * .45 + 20; ql[i + 2] = l * .8 + 60; } else { ql[i] = Math.min(255, l * .5 + 130); ql[i + 1] = Math.min(255, l * .5 + 130); ql[i + 2] = Math.min(255, l * .5 + 140); } }
  z.putImageData(dl, 0, 0);
  z.fillStyle = '#283048'; z.fillRect(27, 31, 26, 12); z.fillStyle = '#1a2040'; z.fillRect(28, 32, 24, 10); // night-sky crest
  z.fillStyle = '#f4f4f8'; z.fillRect(39, 33, 3, 6); z.fillRect(40, 32, 1, 1); z.fillStyle = '#e04028'; z.fillRect(38, 37, 1, 2); z.fillRect(42, 37, 1, 2);
  z.fillStyle = '#f8c040'; z.fillRect(39, 39, 3, 2); z.fillStyle = '#fff'; for (const [a, b] of [[31, 34], [47, 33], [33, 39], [49, 39]]) z.fillRect(a, b, 1, 1); // rocket + stars
  IMG.gymLaunch = gl;
  // v0.46: Starlight City gym: violet stage hall, gold marquee lights, star crest
  const gs = document.createElement('canvas'); gs.width = 80; gs.height = 80; const s5 = gs.getContext('2d');
  s5.drawImage(IMG.houseGreen || IMG.lab, 0, 0);
  const ds = s5.getImageData(0, 0, 80, 80), qs = ds.data;
  for (let i = 0; i < qs.length; i += 4) { if (!qs[i + 3]) continue; const py = Math.floor(i / 4 / 80), l = (qs[i] + qs[i + 1] + qs[i + 2]) / 3; if (py < 41) { qs[i] = l * .55 + 50; qs[i + 1] = l * .25 + 12; qs[i + 2] = l * .7 + 70; } else { qs[i] = Math.min(255, l * .9 + 30); qs[i + 1] = l * .8 + 18; qs[i + 2] = l * .9 + 40; } }
  s5.putImageData(ds, 0, 0);
  s5.fillStyle = '#283048'; s5.fillRect(24, 30, 32, 14); s5.fillStyle = '#2a1040'; s5.fillRect(25, 31, 30, 12); // marquee board
  for (let k = 0; k < 8; k++) { s5.fillStyle = k % 2 ? '#f8e070' : '#fff8d0'; s5.fillRect(26 + k * 4, 31, 2, 1); s5.fillRect(26 + k * 4, 42, 2, 1); }
  s5.fillStyle = '#f0d070'; s5.fillRect(39, 33, 2, 8); s5.fillRect(36, 36, 8, 2); s5.fillRect(37, 34, 1, 1); s5.fillRect(42, 34, 1, 1); s5.fillRect(37, 39, 1, 1); s5.fillRect(42, 39, 1, 1); // star
  s5.fillStyle = '#fff'; s5.fillRect(39, 36, 2, 2);
  IMG.gymStage = gs;
  // v0.46 WONDERWORLD park art (Starlight City): castle (7x7 tiles), sky wheel (5x5), recoloured fair stalls
  const cs = document.createElement('canvas'); cs.width = 112; cs.height = 112; const c6 = cs.getContext('2d');
  const tri = (x0, y0, x1, y1, x2, y2, col) => { c6.fillStyle = col; c6.beginPath(); c6.moveTo(x0, y0); c6.lineTo(x1, y1); c6.lineTo(x2, y2); c6.fill(); };
  const wall = (x, y, w, h) => { c6.fillStyle = '#283048'; c6.fillRect(x - 1, y - 1, w + 2, h + 2); c6.fillStyle = '#f4ecdc'; c6.fillRect(x, y, w, h); c6.fillStyle = '#d8ccb4'; for (let yy = y + 6; yy < y + h; yy += 7) c6.fillRect(x, yy, w, 1); c6.fillStyle = '#fffaf0'; c6.fillRect(x, y, w, 2); };
  wall(4, 56, 104, 54);                                       // curtain wall
  for (let x = 4; x < 108; x += 8) { c6.fillStyle = '#283048'; c6.fillRect(x - 1, 49, 6, 8); c6.fillStyle = '#f4ecdc'; c6.fillRect(x, 50, 4, 7); } // battlements
  wall(6, 34, 20, 76); wall(86, 34, 20, 76); wall(38, 22, 36, 88); // towers + keep
  tri(3, 36, 16, 6, 29, 36, '#283048'); tri(5, 35, 16, 9, 27, 35, '#c860a8'); tri(16, 9, 27, 35, 18, 35, '#8a3a90');
  tri(83, 36, 96, 6, 109, 36, '#283048'); tri(85, 35, 96, 9, 107, 35, '#c860a8'); tri(96, 9, 107, 35, 98, 35, '#8a3a90');
  tri(34, 24, 56, -4, 78, 24, '#283048'); tri(36, 23, 56, 0, 76, 23, '#7a5ac0'); tri(56, 0, 76, 23, 60, 23, '#4a3a90');
  for (const [x, y] of [[16, 4], [96, 4], [56, -2]]) { c6.fillStyle = '#5a4030'; c6.fillRect(x, y - 0, 1, 6); c6.fillStyle = '#f0d070'; c6.fillRect(x + 1, y + 1, 5, 3); }
  c6.fillStyle = '#2a3a70'; for (const [x, y] of [[13, 46], [13, 64], [93, 46], [93, 64], [47, 34], [61, 34], [47, 52], [61, 52]]) { c6.fillRect(x, y, 5, 8); c6.fillStyle = '#f8e070'; c6.fillRect(x + 1, y + 1, 3, 2); c6.fillStyle = '#2a3a70'; }
  c6.fillStyle = '#283048'; c6.fillRect(44, 76, 24, 36); c6.fillStyle = '#3a2a50'; c6.fillRect(46, 80, 20, 32); c6.beginPath(); c6.arc(56, 80, 10, Math.PI, 0); c6.fill(); // gate
  c6.fillStyle = '#c8a040'; for (let x = 48; x < 66; x += 4) c6.fillRect(x, 78, 1, 34); for (let y = 84; y < 112; y += 5) c6.fillRect(46, y, 20, 1);
  c6.fillStyle = '#f0d070'; c6.fillRect(55, 64, 2, 8); c6.fillRect(52, 67, 8, 2); // star crest
  IMG.castle = cs;
  const wh = document.createElement('canvas'); wh.width = 80; wh.height = 80; const w6 = wh.getContext('2d');
  w6.strokeStyle = '#6a6a7a'; w6.lineWidth = 3; w6.beginPath(); w6.moveTo(40, 36); w6.lineTo(22, 79); w6.moveTo(40, 36); w6.lineTo(58, 79); w6.stroke();
  w6.strokeStyle = '#283048'; w6.lineWidth = 4; w6.beginPath(); w6.arc(40, 36, 31, 0, 7); w6.stroke(); w6.strokeStyle = '#e8e8f4'; w6.lineWidth = 2; w6.beginPath(); w6.arc(40, 36, 31, 0, 7); w6.stroke();
  w6.lineWidth = 1; w6.strokeStyle = '#b8b8cc'; for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; w6.beginPath(); w6.moveTo(40, 36); w6.lineTo(40 + Math.cos(t) * 31, 36 + Math.sin(t) * 31); w6.stroke(); }
  const cab = ['#e8445a', '#f0a030', '#f0d040', '#4ab860', '#3a8ed0', '#7a5ac0', '#e070b0', '#40c0c0'];
  for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4 + .2, x = Math.round(40 + Math.cos(t) * 31), y = Math.round(36 + Math.sin(t) * 31); w6.fillStyle = '#283048'; w6.fillRect(x - 4, y - 2, 8, 7); w6.fillStyle = cab[k]; w6.fillRect(x - 3, y - 1, 6, 5); w6.fillStyle = '#fff'; w6.fillRect(x - 2, y, 2, 1); }
  w6.fillStyle = '#283048'; w6.fillRect(37, 33, 7, 7); w6.fillStyle = '#f0d070'; w6.fillRect(38, 34, 5, 5);
  w6.fillStyle = '#283048'; w6.fillRect(16, 74, 48, 6); w6.fillStyle = '#a87a4a'; w6.fillRect(17, 75, 46, 4); // base deck
  IMG.wheel = wh;
  const restall = (sw) => { const c = document.createElement('canvas'); c.width = IMG.stall.width; c.height = IMG.stall.height; const x = c.getContext('2d'); x.drawImage(IMG.stall, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), q = d.data; for (let i = 0; i < q.length; i += 4) { if (!q[i + 3] || Math.floor(i / 4 / c.width) > 48) continue; const [r, g2, b] = [q[i], q[i + 1], q[i + 2]]; if (r > b + 50 && r > g2 + 20) { const o = sw(r, g2, b); q[i] = o[0]; q[i + 1] = o[1]; q[i + 2] = o[2]; } }
    x.putImageData(d, 0, 0); return c; };
  IMG.stallPink = restall((r, g2, b) => [r, Math.round(b * .7 + 30), Math.round(g2 * 1.1 + 40)]);
  IMG.stallBlue = restall((r, g2, b) => [Math.round(b * .8 + 30), Math.round(g2 * .9 + 20), r]);
  // v0.46 Starlight City buildings (code-drawn): flat-roof city blocks with window grids, awnings and sign bands
  const city = (wT, hT, o) => { const W = wT * 16, H = hT * 16, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const top = o.top || 6; x.fillStyle = '#283048'; x.fillRect(1, top, W - 2, H - top);
    x.fillStyle = o.wall; x.fillRect(2, top + 1, W - 4, H - top - 2); x.fillStyle = o.wall2; x.fillRect(2, H - 20, W - 4, 19); // ground floor band
    x.fillStyle = o.roof; x.fillRect(0, top - 3, W, 5); x.fillStyle = '#283048'; x.fillRect(0, top + 2, W, 1);  // parapet
    for (let yy = top + 7; yy < H - 26; yy += 12) for (let xx = 6; xx < W - 10; xx += 10) { x.fillStyle = '#283048'; x.fillRect(xx, yy, 7, 8); x.fillStyle = o.glass || '#9fd0f0'; x.fillRect(xx + 1, yy + 1, 5, 6); x.fillStyle = '#e8f6ff'; x.fillRect(xx + 1, yy + 1, 2, 2); }
    if (o.sign) { x.fillStyle = '#283048'; x.fillRect(W / 2 - o.sign.length * 2.5 - 3, H - 30, o.sign.length * 5 + 6, 9); x.fillStyle = o.signBg || '#f8e070'; x.fillRect(W / 2 - o.sign.length * 2.5 - 2, H - 29, o.sign.length * 5 + 4, 7); x.fillStyle = '#283048'; x.font = 'bold 6px monospace'; x.textAlign = 'center'; x.fillText(o.sign, W / 2, H - 23.5); }
    if (o.awn) for (let k = 0; k < W - 4; k += 6) { x.fillStyle = (k / 6) % 2 ? '#ffffff' : o.awn; x.fillRect(2 + k, H - 21, 6, 4); }
    x.fillStyle = '#283048'; x.fillRect(W / 2 - 6, H - 16, 12, 16); x.fillStyle = o.door || '#5a3a28'; x.fillRect(W / 2 - 5, H - 15, 10, 15); x.fillStyle = '#9fd0f0'; x.fillRect(W / 2 - 3, H - 13, 6, 5);
    if (o.shopWin) { x.fillStyle = '#283048'; x.fillRect(5, H - 15, W / 2 - 14, 10); x.fillRect(W / 2 + 9, H - 15, W / 2 - 14, 10); x.fillStyle = '#bfe4f8'; x.fillRect(6, H - 14, W / 2 - 16, 8); x.fillRect(W / 2 + 10, H - 14, W / 2 - 16, 8); }
    return c; };
  IMG.aptPeach = city(5, 6, { wall: '#f0c8a0', wall2: '#d8a880', roof: '#a86a48' });
  IMG.aptBlue = city(5, 6, { wall: '#a8c8e8', wall2: '#88a8c8', roof: '#4a6a98' });
  IMG.aptMint = city(5, 5, { wall: '#b8e0c8', wall2: '#98c0a8', roof: '#4a8a68', top: 10 });
  IMG.deptStore = city(8, 7, { wall: '#f4ecdc', wall2: '#e0d0b0', roof: '#7a5ac0', sign: 'DEPT STORE', awn: '#7a5ac0', shopWin: true, glass: '#c8b8f0' });
  IMG.cafe = city(5, 5, { wall: '#f8e0d0', wall2: '#e8c0b0', roof: '#c85a48', sign: 'CAFE', awn: '#e8445a', shopWin: true, top: 14 });
  IMG.seedShop = city(5, 5, { wall: '#e0ecc8', wall2: '#c0d4a0', roof: '#4a8a3a', sign: 'SEEDS', awn: '#4ab860', shopWin: true, top: 14 });
  IMG.boutique = city(5, 5, { wall: '#f0d8f0', wall2: '#d8b8d8', roof: '#a85aa0', sign: 'GIFTS', awn: '#c860a8', shopWin: true, top: 14 });
}
// night at the lagoon: the water sparkles blue-green (strongest near you, as if your steps stir it)
let lastCam = [0, 0, 0, 0];
function drawLagoonGlow(ox, oy, x0, y0) {
  const tt = time; g.save(); g.globalCompositeOperation = 'lighter';
  for (let y = y0; y <= y0 + 10; y++) for (let x = x0; x <= x0 + 11; x++) {
    const t = tileAt(x, y); if (t !== '~' && t !== 'M') continue;
    const d = Math.hypot(x - player.x, y - player.y), near = Math.max(0, 1 - d / 3.5);
    if (near > 0) for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) { // soft glow ring where your steps stir the water
      const px = (player.px + 8) / TS, py = (player.py + 8) / TS, dd = Math.hypot(x + (sx + .5) / 4 - px, y + (sy + .5) / 4 - py), n2 = Math.max(0, 1 - dd / 3);
      if (n2 > 0) { g.fillStyle = `rgba(20,130,150,${(n2 * n2 * .6 * (.85 + .15 * Math.sin(tt * 3 + sx + sy))).toFixed(2)})`; g.fillRect(x * TS - ox + sx * 4, y * TS - oy + sy * 4, 4, 4); } }
    for (let k = 0; k < 5; k++) {
      const h = Math.sin(x * 12.9898 + y * 78.233 + k * 37.7) * 43758.5453, f = h - Math.floor(h), f2 = (f * 97.13) % 1;
      const tw = Math.sin(tt * (1.2 + f * 2.5) + f * 40) * .5 + .5, a = tw * (.35 + near);
      if (a < .3) continue;
      const sz = near > .45 ? 2 : 1;
      g.fillStyle = `rgba(${near > .3 ? '120,255,240' : '60,200,255'},${Math.min(1, a).toFixed(2)})`;
      g.fillRect(x * TS - ox + Math.floor(f * 15), y * TS - oy + Math.floor(f2 * 15), sz, sz);
    }
  }
  g.restore();
}
function makeIndoorTiles() {
  const floor = x => { x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#d6c8a6'; x.fillRect(0, 0, 8, 8); x.fillRect(8, 8, 8, 8); x.fillStyle = '#c4b28c'; x.fillRect(0, 15, 16, 1); x.fillRect(15, 0, 1, 16); };
  T.in = {
    '.': canvasTile(floor),
    W: canvasTile(x => { x.fillStyle = '#b8a6d8'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#9a86c0'; x.fillRect(0, 12, 16, 4); x.fillStyle = '#d6cbec'; x.fillRect(0, 0, 16, 2); x.fillStyle = '#7c68a4'; x.fillRect(0, 15, 16, 1); }),
    C: canvasTile(x => { floor(x); x.fillStyle = '#8a5a2e'; x.fillRect(0, 4, 16, 12); x.fillStyle = '#c08a50'; x.fillRect(0, 2, 16, 4); x.fillStyle = '#5c3a1c'; x.fillRect(0, 15, 16, 1); }),
    Q: canvasTile(x => { floor(x); x.fillStyle = '#5a6070'; x.fillRect(2, 2, 12, 13); x.fillStyle = '#9ad4f0'; x.fillRect(4, 4, 8, 6); x.fillStyle = '#d0f0ff'; x.fillRect(5, 5, 3, 2); x.fillStyle = '#3a3e4c'; x.fillRect(4, 12, 8, 2); x.fillStyle = '#48c058'; x.fillRect(11, 12, 1, 1); }),
    V: canvasTile(x => { floor(x); x.fillStyle = '#283048'; x.fillRect(1, 1, 14, 14); x.fillStyle = '#e04838'; x.fillRect(3, 3, 10, 5); x.fillStyle = '#4890e8'; x.fillRect(3, 8, 10, 3); x.fillStyle = '#fff'; x.fillRect(7, 4, 2, 6); x.fillStyle = '#f0b830'; x.fillRect(4, 12, 2, 2); x.fillRect(10, 12, 2, 2); }),
    U: canvasTile(x => { for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#a08060' : '#c4a47c'; x.fillRect(0, i * 4, 16, 4); } x.fillStyle = '#6c5038'; x.fillRect(0, 0, 1, 16); x.fillRect(15, 0, 1, 16); }),
    p: canvasTile(x => { floor(x); x.fillStyle = '#a0603a'; x.fillRect(4, 10, 8, 5); x.fillStyle = '#2f7a34'; x.beginPath(); x.arc(8, 7, 5, 0, 7); x.fill(); x.fillStyle = '#5fbf4a'; x.fillRect(6, 4, 2, 2); x.fillRect(9, 6, 2, 2); }),
    t: canvasTile(x => { floor(x); x.fillStyle = '#a06a38'; x.fillRect(0, 3, 16, 9); x.fillStyle = '#c88c50'; x.fillRect(0, 3, 16, 2); x.fillStyle = '#6c4420'; x.fillRect(1, 12, 2, 3); x.fillRect(13, 12, 2, 3); }),
    m: canvasTile(x => { floor(x); x.fillStyle = '#c04848'; x.fillRect(1, 3, 14, 10); x.fillStyle = '#e07070'; x.fillRect(2, 4, 12, 1); x.fillRect(2, 11, 12, 1); }),
    R: canvasTile(x => drawBoulder(x, floor)),
    G: canvasTile(x => { x.fillStyle = '#b8a6d8'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#9a86c0'; x.fillRect(0, 12, 16, 4); x.fillStyle = '#7c68a4'; x.fillRect(0, 15, 16, 1); // framed wall map
      x.fillStyle = '#6c4420'; x.fillRect(1, 1, 14, 12); x.fillStyle = '#6fb0d8'; x.fillRect(2, 2, 12, 10); x.fillStyle = '#9ccc7a'; x.fillRect(3, 2, 8, 3); x.fillRect(8, 4, 4, 7); x.fillStyle = '#c03028'; x.fillRect(10, 8, 1, 1); x.fillStyle = '#f0c030'; x.fillRect(10, 10, 1, 1); }),
  };
}
// furniture, drawn in the indoor palette: b bookshelf, z bed, r rug (walkable), h stool, N notice board (wall; outdoors a post),
// g bar-back shelf, w window (night sky after dark), d console desk. All solid except r.
function makeFurniture() {
  const R = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, floor = x => x.drawImage(T.in['.'], 0, 0), wall = x => x.drawImage(T.in.W, 0, 0);
  const paper = (x, a, b, w, h, c) => { R(x, c, a, b, w, h); R(x, 'rgba(40,48,72,.35)', a + 1, b + 2, w - 2, 1); if (h > 4) R(x, 'rgba(40,48,72,.35)', a + 1, b + 4, w - 3, 1); R(x, '#e04838', a + (w >> 1), b, 1, 1); };
  const cork = (x, a, b, w, h) => { R(x, '#6c4420', a, b, w, h); R(x, '#c8945a', a + 1, b + 1, w - 2, h - 2); R(x, '#a87440', a + 2, b + h - 3, 1, 1); R(x, '#a87440', a + w - 4, b + 2, 1, 1); R(x, '#a87440', a + w - 3, b + h - 2, 1, 1); };
  Object.assign(T.in, {
    b: canvasTile(x => { floor(x); R(x, '#6c4420', 1, 0, 14, 16); R(x, '#c88c50', 1, 0, 14, 1); R(x, '#3a2414', 2, 1, 12, 13);
      const BK = ['#c04848', '#4890e8', '#f0b830', '#48a058', '#7a5ac0', '#f4ecdc', '#e07070', '#2f6e8a'];
      [[1, 4, 0], [6, 4, 3], [11, 3, 5]].forEach(([y0, h, s]) => { for (let bx = 2, i = s; bx < 14; i++) { const w = i % 3 ? 1 : 2, hh = h - (i * 7 % 3 === 0 ? 1 : 0); if (i % 5 !== 4) R(x, BK[i % 8], bx, y0 + h - hh, Math.min(w, 14 - bx), hh); bx += w; } });
      R(x, '#a06a38', 2, 5, 12, 1); R(x, '#a06a38', 2, 10, 12, 1); R(x, '#a06a38', 1, 14, 14, 2); R(x, '#5c3a1c', 1, 15, 14, 1); }),
    z: canvasTile(x => { floor(x); R(x, '#6c4420', 1, 0, 14, 16); R(x, '#a06a38', 2, 0, 12, 2); R(x, '#c88c50', 2, 0, 12, 1);
      R(x, '#f8f8f0', 3, 3, 10, 4); R(x, '#d6d6e0', 3, 6, 10, 1); R(x, '#4890e8', 2, 7, 12, 8); R(x, '#8fc4f0', 2, 7, 12, 2); R(x, '#3070c0', 2, 14, 12, 1); R(x, '#3070c0', 7, 9, 2, 5); }),
    r: canvasTile(x => { R(x, '#3c5a98', 0, 0, 16, 16); R(x, '#5a7ac0', 0, 0, 16, 1); R(x, '#5a7ac0', 0, 8, 16, 1);
      for (let i = 0; i < 4; i++) { R(x, '#e0b040', 7 - i, 2 + i, 2 + i * 2, 1); R(x, '#e0b040', 7 - i, 13 - i, 2 + i * 2, 1); } R(x, '#c84848', 6, 5, 4, 1); R(x, '#c84848', 5, 6, 6, 4); R(x, '#c84848', 6, 10, 4, 1); R(x, '#f0d878', 7, 7, 2, 2); }),
    h: canvasTile(x => { floor(x); x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(8, 14, 5, 1.6, 0, 0, 7); x.fill();
      R(x, '#6c4420', 4, 9, 1, 5); R(x, '#6c4420', 11, 9, 1, 5); R(x, '#4a2c18', 7, 10, 2, 3); R(x, '#a06a38', 4, 11, 8, 1);
      x.fillStyle = '#6c4420'; x.beginPath(); x.ellipse(8, 7.5, 5.5, 4, 0, 0, 7); x.fill(); x.fillStyle = '#c04848'; x.beginPath(); x.ellipse(8, 6.5, 4.5, 3, 0, 0, 7); x.fill(); R(x, '#e07070', 5, 5, 3, 1); }),
    N: canvasTile(x => { wall(x); cork(x, 1, 1, 14, 11); paper(x, 3, 3, 4, 6, '#f8f8f0'); paper(x, 8, 2, 5, 4, '#f8e070'); paper(x, 8, 7, 4, 3, '#f8c8d8'); }),
    g: canvasTile(x => { floor(x); R(x, '#6c4420', 0, 0, 16, 16); R(x, '#2a3444', 1, 1, 14, 9); R(x, '#46566c', 2, 1, 1, 3); R(x, '#46566c', 1, 4, 1, 2);
      [[2, '#48a058'], [6, '#c87a28'], [10, '#c04848']].forEach(([a, c], i) => { R(x, c, a, 3 + (i & 1), 3, 3 - (i & 1)); R(x, c, a + 1, 1 + (i & 1), 1, 2); R(x, 'rgba(255,255,255,.55)', a, 4 + (i & 1), 1, 1); });
      R(x, '#8ac8e8', 13, 4, 2, 2); R(x, '#8ac8e8', 13, 3, 1, 1);
      R(x, '#c08a50', 1, 6, 14, 1); for (const a of [2, 6, 10]) { R(x, '#d0f0ff', a, 8, 3, 2); R(x, '#ffffff', a, 8, 1, 1); R(x, '#8aa8c0', a + 1, 9, 1, 1); }
      R(x, '#c08a50', 0, 10, 16, 2); R(x, '#8a5a2e', 0, 12, 16, 3); R(x, '#5c3a1c', 7, 12, 1, 3); R(x, '#f0c030', 5, 13, 1, 1); R(x, '#f0c030', 9, 13, 1, 1); R(x, '#5c3a1c', 0, 15, 16, 1); }),
    w: canvasTile(x => { wall(x); R(x, '#f4ecdc', 2, 1, 12, 11); R(x, '#9ad4f0', 3, 2, 10, 9); R(x, '#d0f0ff', 4, 3, 2, 1); R(x, '#d0f0ff', 4, 4, 1, 1); R(x, '#d0f0ff', 9, 7, 2, 1);
      R(x, '#f4ecdc', 7, 2, 2, 9); R(x, '#f4ecdc', 3, 6, 10, 1); R(x, '#c08a50', 1, 11, 14, 2); }),
    d: canvasTile(x => { floor(x); R(x, '#4a5060', 0, 8, 16, 7); R(x, '#8a90a0', 0, 7, 16, 2); R(x, '#3a3e4c', 0, 15, 16, 1);
      R(x, '#283048', 2, 0, 12, 8); R(x, '#0e2a24', 3, 1, 10, 6); R(x, '#58e070', 4, 2, 5, 1); R(x, '#58e070', 4, 4, 3, 1); R(x, '#9fffc0', 8, 4, 3, 1); R(x, '#58e070', 4, 5, 6, 1); R(x, '#2a7a4a', 10, 2, 2, 1);
      R(x, '#c8ccd8', 4, 7, 8, 1); R(x, '#e04838', 3, 11, 1, 1); R(x, '#f0b830', 5, 11, 1, 1); R(x, '#48c058', 7, 11, 1, 1); R(x, '#6a7080', 10, 10, 4, 3); }),
  });
  T.in.wNight = canvasTile(x => { x.drawImage(T.in.w, 0, 0); R(x, '#283868', 3, 2, 4, 4); R(x, '#283868', 9, 2, 4, 4); R(x, '#283868', 3, 7, 4, 4); R(x, '#283868', 9, 7, 4, 4); R(x, '#f8f0a0', 4, 3, 1, 1); R(x, '#f8f0a0', 11, 8, 1, 1); R(x, '#fff8d0', 10, 3, 2, 2); });
  T.notice = canvasTile(x => { x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(8, 14.5, 6, 1.5, 0, 0, 7); x.fill(); R(x, '#4a2c18', 3, 9, 2, 6); R(x, '#4a2c18', 11, 9, 2, 6);
    R(x, '#4a2c18', 0, 1, 16, 10); cork(x, 1, 2, 14, 8); R(x, '#a85a3a', 0, 0, 16, 2); R(x, '#d07a50', 0, 0, 16, 1); paper(x, 3, 3, 4, 5, '#f8f8f0'); paper(x, 9, 3, 4, 4, '#f8e070'); });
}
function rugEdge(x, y, dx, dy) { // gold border on the sides of a rug that face something else, so any rectangle of 'r' reads as one rug
  const e = (a, b) => tileAt(a, b) !== 'r'; g.fillStyle = '#e0b040';
  if (e(x, y - 1)) g.fillRect(dx, dy, 16, 2); if (e(x, y + 1)) g.fillRect(dx, dy + 14, 16, 2); if (e(x - 1, y)) g.fillRect(dx, dy, 2, 16); if (e(x + 1, y)) g.fillRect(dx + 14, dy, 2, 16);
}
function cut(r, x = 0, y = 0, w = r[2], h = r[3]) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(atlasImg, r[0] + x, r[1] + y, w, h, 0, 0, w, h); return c; }
// character sheets: 4 frames x 4 rows (down, right, up, left), 16x32 each; game frames 0=stand, 1/2=steps
function makeHuman(name, filter) {
  const r = ATLAS[name], o = {};
  ['down', 'right', 'up', 'left'].forEach((d, row) => { o[d] = [0, 1, 3].map(f => tint(cut(r, f * 16, row * 32, 16, 32), filter)); });
  o.tall = true; return o;
}
// shared cast: makeHuman's outfit hue plus a new hair colour [dark, light]. Every sheet paints hair in the same two palette
// slots (HAIR0), so the swap is exact. Nurse hair is itself hue-shifted by tint, so swap it only with filter 0.
const HAIR0 = { player: [0x432e27, 0x6a4834], girl: [0x341e14, 0x54321e], boy: [0x1e1e26, 0x343440], elder: [0x9696a0, 0xcdcdd4], nurse: [0xaa4678, 0xd26ea0] };
function makeCast(name, filter, hair) {
  const o = makeHuman(name, filter), [a, b] = HAIR0[name];
  for (const d of ['down', 'right', 'up', 'left']) for (const c of o[d]) { const x = c.getContext('2d'), im = x.getImageData(0, 0, c.width, c.height), p = im.data;
    for (let i = 0; i < p.length; i += 4) { const v = p[i] << 16 | p[i + 1] << 8 | p[i + 2], k = v === a ? 0 : v === b ? 1 : -1; if (k >= 0) { p[i] = hair[k] >> 16; p[i + 1] = hair[k] >> 8 & 255; p[i + 2] = hair[k] & 255; } }
    x.putImageData(im, 0, 0); }
  return o;
}
function initArt() {
  for (const k in ATLAS) IMG[k] = cut(ATLAS[k]);
  T.grass = IMG.grass; T.tall = IMG.tall; T.tallTop = IMG.tallTop; T.sign = IMG.sign; T.bush = IMG.bush;
  T.flower = [IMG.flower0, IMG.flower1]; T.water = [IMG.water0, IMG.water1];
  Object.assign(SPR, { player: makeHuman('player'), elder: makeHuman('elder'), girl: makeHuman('girl'), boy: makeHuman('boy'),
    birder: makeHuman('boy', 100), beach: makeHuman('girl', 170), bugkid: makeHuman('boy', 220), ranger: makeHuman('player', 115) });
  makeScrubTiles(); makeIndoorTiles(); makeCoastArt(); makeGroveArt(); SPR.nurse = makeHuman('nurse');
  Object.assign(SPR, { sailor: makeHuman('boy', 190), hiker: makeHuman('elder', 75), keeper: makeHuman('girl', 300), keeper2: makeHuman('girl', 240), grower: makeHuman('girl', 60), picker: makeHuman('boy', 40) });
  Object.assign(SPR, { drover: makeCast('elder', 140, [0xa02810, 0xd8501c]), medium: makeCast('nurse', 0, [0x7a6a9a, 0xb0a0d0]) }); // red-haired drover (Beachline), the reading-room medium (Spirit Camp)
  IMG.fortDoor = fortDoorArt(); // storeroom door in the Old Fort's north wall
  makeFurniture();
  Object.assign(SPR, { // shared cast for new content: role names
    engineer: makeCast('boy', 250, [0xb08830, 0xe0c060]), barkeep: makeCast('nurse', 0, [0x1e1e26, 0x343440]), scholar: makeCast('elder', 0, [0x341e14, 0x54321e]),
    angler: makeCast('player', 50, [0x9696a0, 0xcdcdd4]), tourist: makeCast('girl', 210, [0xb08830, 0xe0c060]), clerk: makeCast('girl', 270, [0x1e1e26, 0x343440]),
    pilot: makeCast('player', 225, [0x6a2418, 0x963c24]), gardener: makeCast('girl', 120, [0xa0481c, 0xd0743a]), artist: makeCast('boy', 150, [0x20606a, 0x3a9aa0]),
    watcher: makeCast('player', 330, [0xc8c8d4, 0xf4f4f8]) });
  SPR.capeGran = makeCast('girl', 330, [0x9696a0, 0xcdcdd4]); // Cape Halcyon: grey-haired lady
  SPR.capeSuit = makeCast('elder', 215, [0x1e1e26, 0x343440]); // Cape Halcyon: man in a dark suit
  SPR.labTech = makeCast('nurse', 0, [0x5a3a1e, 0x8a5a2e]); // the lab sampler on the southern routes: white coat, brown hair
  SPR.pondFisher = makeCast('player', 170, [0x6a6058, 0x9a9088]); // Palm Haven's pond fisherman: teal shirt, salt-and-pepper hair
  SPR.grovePicker = makeCast('girl', 90, [0x6a2418, 0x963c24]); // Grovepoint's green-house picker: yellow top, auburn hair
  SPR.causeway = makeCast('boy', 20, [0xc8c8c8, 0xf0f0f0]); // Cape Halcyon's causeway regular: pale shirt, white hair
  SPR.actress = makeCast('girl', 10, [0x1e1e26, 0x343440]); // the actress in the STAGE show: rose top, black hair
  SPR.oldRanger = makeCast('player', 115, [0x9696a0, 0xcdcdd4]); // Spirit Camp's retired ranger: ranger green, grey hair
  SPR.daytripper = makeCast('boy', 300, [0xb08830, 0xe0c060]); // visitors along the river road and the lagoon: olive shirt, fair hair
  SPR.cityTenant = makeCast('girl', 45, [0x4a2a3a, 0x6e4258]); // Starlight's Blue Heron tenant
  SPR.cityTrumpet = makeCast('player', 195, [0xa0481c, 0xd0743a]); // Starlight's Blue Heron trumpeter
  SPR.cityRoommate = makeCast('player', 140, [0xb08830, 0xe0c060]); // Starlight: the actress's roommate on Upper Street
  SPR.cityGrove = makeCast('player', 25, [0xe0e0e0, 0xf8f8f8]); // Starlight: the old grower in the grove house
  SPR.cityMint = makeCast('boy', 270, [0x3a2416, 0x5a3a24]); // Starlight: the parent at Mint Street Flats
  SPR.cityMintKid = makeCast('girl', 30, [0x7a5a3a, 0xa88458]); // Starlight: the child at Mint Street Flats
  SPR.cityTower = makeCast('girl', 280, [0xd8d8e0, 0xf8f8fc]); // Starlight: the top-floor resident of Lakeview Tower
  SPR.cityParks = makeCast('player', 305, [0x7a5a3a, 0xa88458]); // Starlight: the parent in the red house on Lower Street
  SPR.cityParksKid = makeCast('boy', 70, [0xb08830, 0xe0c060]); // Starlight: the child in the red house on Lower Street
  SPR.citySnore = makeCast('player', 280, [0x1e1e26, 0x343440]); // Starlight: MOSSVINE's owner in the green house on Lower Street
  monSprites();
}
// Edge "lips": in this tileset the 3x3 ring pieces belong on the grass tiles around water/paths,
// with a 2x2 inner block for concave corners. Draw per 8x8 quarter. A = 3x3 ring, I = 2x2 inner block.
function lipTile(A, I, isK, x, y, dx, dy) {
  for (let qy = 0; qy < 2; qy++) for (let qx = 0; qx < 2; qx++) {
    const ex = qx ? 1 : -1, ey = qy ? 1 : -1;
    const h = isK(x + ex, y), v = isK(x, y + ey), d = isK(x + ex, y + ey);
    if (!h && !v && !d) continue;
    let img = A, tx, ty;
    if (h && v) { img = I; tx = qx; ty = qy; }
    else if (h) { tx = qx ? 0 : 2; ty = 1; }
    else if (v) { tx = 1; ty = qy ? 0 : 2; }
    else { tx = qx ? 0 : 2; ty = qy ? 0 : 2; }
    g.drawImage(img, tx * 16 + qx * 8, ty * 16 + qy * 8, 8, 8, dx + qx * 8, dy + qy * 8, 8, 8);
  }
}

// ---------- areas (maps) ----------
let MW, MH, map, signs, buildings, treeQ, AREA, areaName;
let fillMap = null;
function fill(x, y, w, h, ch) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (fillMap[j] && i >= 0 && i < fillMap[0].length) fillMap[j][i] = ch; }
function newArea(w, h) { const m = []; for (let y = 0; y < h; y++) m.push(new Array(w).fill('.')); fillMap = m; return m; }
function buildTown() {
  const W = 32, H = 28, m = newArea(W, H);
  fill(0, 0, W, 2, 'T'); fill(0, H - 2, W, 2, 'T'); fill(0, 0, 2, H, 'T'); fill(W - 2, 0, 2, H, 'T');
  fill(15, 0, 2, 2, ','); // route north gap
  fill(13, 2, 6, 1, ',');
  fill(15, 2, 2, 23, ':');            // main N-S path
  fill(12, 10, 8, 6, ':');            // plaza
  fill(14, 12, 4, 2, '*');            // plaza flower bed
  fill(7, 8, 1, 2, ':'); fill(7, 9, 8, 1, ':');     // lab walkway
  fill(7, 21, 1, 2, ':'); fill(7, 22, 8, 1, ':');   // home walkway
  fill(24, 18, 1, 1, ':'); fill(17, 18, 8, 1, ':'); // green house walkway
  fill(17, 24, 8, 1, ':');            // INN walkway
  fill(21, 3, 7, 4, '~'); fill(22, 7, 5, 1, '~');   // pond
  fill(3, 23, 4, 1, 'F'); fill(8, 23, 3, 1, 'F'); fill(20, 13, 1, 4, 'F'); fill(27, 13, 2, 1, 'F');
  fill(11, 3, 2, 2, 'T'); fill(19, 22, 2, 2, 'T'); fill(2, 2, 1, 3, 'T'); fill(28, 9, 2, 2, 'T');
  for (const [a, b] of [[3, 8], [4, 9], [11, 13], [11, 14], [20, 10], [21, 11], [9, 15], [10, 16], [26, 19], [27, 18], [4, 16], [3, 24], [12, 20], [13, 19], [18, 6], [19, 7], [27, 11]]) m[b][a] = '*';
  return {
    name: 'PALM HAVEN', MW: W, MH: H, map: m, route: null, start: [7, 22], // save recovery = the new-game spawn
    signs: [
      { x: 11, y: 10, text: ['PALM HAVEN', 'A quiet town where little things grow.'] },
      { x: 17, y: 3, text: ['NORTH: Thornwild Trail', 'Wild monsters roam the tall grass. Bring a partner!'] },
      { x: 9, y: 8, text: ['SPROUT LAB', 'Research on creature growth and habitats.'] },
      { x: 20, y: 7, text: ['PALM HAVEN POND', 'Please do not feed the Driplets.'] },
      { x: 27, y: 23, text: ['INN', 'Free healing for every monster. Ask about forgotten moves!'] },
      { x: 7, y: 13, text: ['ACORN MARKET', 'Seed Pods, medicine and Skill Seeds.'] },
      { x: 25, y: 18, text: ['A mailbox shaped like a MANAWEE. Its flag is up.', 'Inside: a seed catalog,', 'and a postcard of a different MANAWEE mailbox.'] },
    ],
    buildings: [
      { x: 5, y: 16, w: 5, h: 5, art: 'houseRed', door: [7, 20], home: true },
      { x: 22, y: 13, w: 5, h: 5, art: 'houseGreen', door: [24, 17], text: ['It\'s locked. A note: "Gone fishing at the pond."'], get enter() { return townAnglerAtPond() ? undefined : ['town_green', 3, 5]; } },
      { x: 22, y: 19, w: 5, h: 5, art: 'healHall', door: [24, 23], enter: ['center', 5, 7] },
      { x: 2, y: 9, w: 5, h: 6, art: 'stall', door: [4, 14], shop: 'acorn_market' },
      { x: 5, y: 3, w: 5, h: 5, art: 'lab', door: [7, 7], text: ['The doors won\'t open.', 'A sign reads: "Closed today. Out collecting samples!"'] },
    ],
    npcs: [
      ['elder', 21, 9, () => altLines(['Driplets splash around this pond every spring.', 'Your MOSSLING looks healthy. Good care!'], [
        { when: { months: [12, 1, 2], hours: [5, 9] }, lines: ['Cold snap last night.', 'Three big green lizards fell right out of my tree.', 'Stiff as boards at sunrise.', 'By lunch they were back up there, sulking.'] },
        { when: { weather: 'rain' }, lines: ['Rain on the pond. Every ring is a raindrop, or a Driplet.', 'Hard to tell which. That is half the fun.'] },
        { when: { night: true }, lines: ['Something blinks over the water some nights.', 'A GLIMMOTH down from THORNWILD, I expect.'] },
        { when: { has: 'coquina', badgesMax: 1, chance: 0.5 }, lines: ['A COQUINA BADGE! Did BEA give you the rock speech?', 'She has been giving it for thirty years.'] },
        { when: { badges: 2, chance: 0.5 }, lines: ['More badges every time you come home.', 'The pond hasn\'t changed. That\'s what ponds are for.'] },
      ], 'town-pond-elder')],
      ['girl', 13, 15, () => altLines(['Oh! A MOSSLING!', 'It follows you everywhere. So cute!'], [
        { when: { date: '5-29' }, lines: ['Where\'s your oak leaf? Everybody wears one today!', 'No leaf, you get pinched. Those are the rules.', 'I don\'t make them.'] },
        { when: { night: true }, lines: ['It\'s way past my bedtime.', 'Don\'t tell anyone you saw me.'] },
        { when: { badges: 1, badgesMax: 1, chance: 0.5 }, lines: ['Is that a real badge? Can I hold it?', '...Can I look at it, then?'] },
        { when: { badges: 2, chance: 0.5 }, lines: ['Everyone at the ACORN MARKET is talking about you.', 'I told them I knew you first.'] },
      ], 'town-plaza-girl')],
      ['boy', 18, 4, () => altLines(['The tall grass up north is full of wild monsters.', 'Some only come out at night!'], [
        { when: { date: '6-1' }, lines: ['First day of storm season. Time to buy batteries.', 'I\'ll find last year\'s batteries in July.', 'Still in the bag.'] },
        { when: { date: '11-30' }, lines: ['Last day of storm season! Taking the shutters down.', '...Next weekend. Probably.'] },
        { when: { night: true }, lines: ['It\'s night! The glowing moths are out on THORNWILD.', 'I can see them blinking from my window.'] },
        { when: { badges: 1, chance: 0.5 }, lines: ['You went all the way past THORNWILD?', 'Is it all tall grass up there?', 'I bet it\'s all tall grass.'] },
      ], 'town-north-boy')],
      ['hiker', 18, 13, () => altLines(['The royal palms were here first.', 'They\'re the true natives.', 'Queen palms are newer, and there are far more of them.', 'King palms only just turned up.', 'Every gardener in PALM HAVEN has an opinion', 'on which one has the better claim.'], [
        { when: { weather: 'rain' }, lines: ['Good soaking rain. Saves me hauling the hose.'] },
        { when: { night: true }, lines: ['The flowers close up at night.', 'Sensible of them. I should do the same.'] },
        { when: { months: [3, 4, 5], chance: 0.4 }, lines: ['Everything in this bed is blooming at once.', 'The bees can\'t decide where to start.'] },
        { when: { badges: 3, chance: 0.3 }, lines: ['Three badges? The flower bed and I are very impressed.'] },
      ], 'town-plaza-gardener'), undefined, { still: true, dir: 'left', when: () => cond({ hours: [6, 21] }) }],
      ['scholar', 14, 3, () => { flags.town_land = 1; return altLines(['Have you got a minute to talk about land?', '...No? Quite right, you\'ve a journey ahead.', 'I\'ll catch you up.'], [
        { when: { date: '9-2' }, lines: ['Today is the birthday of a great man.', 'You\'ve likely never heard of him.', 'That\'s rather the problem, you see.'] },
      ], 'town-north-scholar'); }, undefined, { still: true, dir: 'right', when: () => !badges.length }],
      ['pondFisher', 24, 8, () => altLines(['Shh. They\'re biting.', '...Well. Something is nibbling.'], [
        { when: { weather: 'rain' }, lines: ['A little rain never stopped a fish from eating.', 'Or a fisherman from sitting.'] },
        { when: { hours: [5, 7] }, lines: ['First light is the best time on this pond.', 'The fish are still sleepy. So am I.'] },
        { when: { hours: [16, 18] }, lines: ['Evening bite. The pond goes all gold this time of day.'] },
        { lines: ['I never feed the Driplets. I only offer them worms.', 'They always decline.'] },
        { lines: ['Caught a boot here once. Threw it back.', 'It wasn\'t my size.'] },
      ], 'town-pond-angler'), undefined, { still: true, dir: 'up', when: townAnglerOut }],
      ['artist', 28, 6, () => altLines(['Painting the pond. Third try this week.', 'The pond keeps changing. I keep starting over.'], [
        { when: { weather: 'rain' }, lines: ['Rain. I\'ll paint it from memory.', 'It always looks better from memory anyway.'] },
        { when: { hours: [17, 18] }, lines: ['The light goes soft this time of day.', 'I have about ten minutes of it. Please talk quietly.'] },
        { when: { badges: 2, chance: 0.4 }, lines: ['You\'re back! I put you in the painting last time.', 'Just a small dot by the path. That\'s you.'] },
        { lines: ['I tried painting the Driplets once.', 'I got one tail and a lot of splashes.'] },
      ], 'town-pond-artist'), undefined, { still: true, dir: 'left', when: () => !isNight() }],
      ['bugkid', 11, 19, () => altLines(['I\'m practicing for THORNWILD.', 'These are just regular bugs, though.'], [
        { when: { weather: 'rain' }, lines: ['The bugs all went under the leaves.', 'Smart bugs. I\'m soaked.'] },
        { when: { badges: 1, chance: 0.5 }, lines: ['Did you see any THORNETS up north?', 'I\'m not scared of them. I\'m just not going yet.'] },
      ], 'town-yard-bugkid'), undefined, { when: () => cond({ hours: [8, 18] }) }],
    ],
    exit(nx, ny) { if (ny < 0 && nx >= 15 && nx <= 16) return ['trail', nx + 4, AREAS.trail.MH - 1]; },
  };
}
// Palm Haven green house: the angler fishes the pond 5-10 and 16-18 and is home, door open, the rest of the day.
// While you are in town the door follows whether he is standing at the pond this visit.
function townAnglerOut() { const w = questNeed('wes'); return w ? w.area === 'town' : cond({ hours: [5, 10] }) || cond({ hours: [16, 18] }); } // a quest waiting on him keeps him put
function townAnglerAtPond() { return areaName === 'town' ? npcs.some(n => n.home && n.home[0] === 24 && n.home[1] === 8) : townAnglerOut(); }
// Thornwild Trail (v0.10): saw-palmetto scrub maze, 40x60. Legend: T tree/bush, Y saw palmetto, . grass,
// , tall grass, : dirt path, ; sand, ~ water, F fence, L ledge (hop down only), * flowers.
// Two ways north from the entrance: a tall-grass maze (west) or Ranger's Walk with trainers (east);
// ledges on the far east are a one-way shortcut back south. Trainers come from data/trainers.json.
function buildTrail() {
  const ROWS = [
    'TTTTTTTTTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTT:::::::::TTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTT:::::::::TTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTT::.......TTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTT::.,,,,..TTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTT::.,,,,..TTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTT::.......TTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTT::....;;;;;~~~~~~~~~~~~TTTTT',
    'TTT,,,TTTTTT::....;;;;;~~~~~~~~~~~~TTTTT',
    'TTT,,,TTTTTT::....;;;;;~~~~~~~~~~~~TTTTT',
    'TTT,,,TTTTTT::::::;;;;;~~~~~~~~~~~~TTTTT',
    'TTT,,,TTTTTT::....;;;;;~~~~~~~~~~~~TTTTT',
    'TTT.........::,,,.;;;;;~~~~~~~~~~~~TTTTT',
    'TTT.**......::,,,.;;;;;~~~~~~~~~~~;;;TTT',
    'TTTTTTTTTTTT::,,,.;;;;;~~~~~~~~~~~;;;TTT',
    'TTTTTTTTTTTT::,,,.;;;;;;;;;;;;;;;;;;;TTT',
    'TTTTTTTTTTT.::TTTTTTTTT;;;;;;;;;;;;;;TTT',
    'TTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT..........::,,,,,,....,,,,,.........TT',
    'TT...*......::,,,,,,.*..,,,,,..*......TT',
    'TT....*.....::,,,,,,.............*....TT',
    'TT.::::::::::::::::::::::::::::::::::.TT',
    'TT.::::::::::::::::::::::::::::::::::.TT',
    'TTT.....,,............................TT',
    'TTT,,,,,,,,,,TTTTTTTTTTTTTT.::.F.....TTT',
    'TTT,,,,,,,,,,TTTTTTTTTTTTTT.::.F....YTTT',
    'TTT,,,,,,,,YYTTTTTTTTTTTTTTY::.F.....TTT',
    'TT.T,,TT,,,YYTTTTTTTTTTTTTTY::.F.....TTT',
    'TT.T,,TT,,,,,TTTTTTTTTTTTTT.::.FLLLLLTTT',
    'TT.T,,TT,,,,,TT;;;;;;;;;;;;.::.F.....TTT',
    'TT.T,,,,,,,,,TT;;;;;;;;;;;;.::.F.....TTT',
    'TT.T,,,,,,TT,TT;~~~~~~~~~;T.::.F,,...TTT',
    'TT.T,,,,,,TT,TT;~~~~~~~~~;T.::.F,,...TTT',
    'TT.T,,,Y,,TT,TT;~~~~~~~~~;T.::YF,,...TTT',
    'TT.,,,,Y,,TT,TT;~~~~~~~~~TT.::YF.....TTT',
    'TTT,,,,,,,,,,TT;~~~~~~~~~TT.::.F.....TTT',
    'TTT,TTT,,,,,,TT;~~~~~~~~~TT.::.FLLLLLTTT',
    'TTT,TTT,,,,,,TT;~~~~~~~~~TT.::.F.....TTT',
    'TTT,,,,,,,,,,TT;~~~~~~~~~TT.::.F...,,TTT',
    'TTT,,,,,,YYY,TTTT~~~~~~~TTT.::.F...,,TTT',
    'TTT,,,,,,YYY,TTTTTTTTTTTTTTY::.FY..,,TTT',
    'TTT,,,,,,,,,,TTTTTTTTTTTTTT.::.F.....TTT',
    'TTTTT,,,,,,,,TTTTTTTTTTTTTT.::.F.....TTT',
    'TTTTT,,,,,,,,TTTTTTTTTTTTTT.::.FLLLLLTTT',
    'TTT,,,,,,,,,,TTTTTTTTTTTTTT.::.F.....TTT',
    'TT......,,..................::.......TTT',
    'TT......::::::::::::::::::::::::......TT',
    'TT......::::::::::::::::::::::::......TT',
    'TT.................::.......YY........TT',
    'TT.................::.......YY........TT',
    'TT.,,,,,...........::..*..,,,,,,,,....TT',
    'TT.,,,,,....*......::.....,,,,,,,,....TT',
    'TT.,,,,,.....*.....::.....,,,,,,,,....TT',
    'TT.,,,,,..TT.......::.....,,,,,,,,....TT',
    'TTTTTT....TT....*..::...*.........TTTTTT',
    'TTTTTT.............::.............TTTTTT',
    'TTTTTTTTTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = m.length;
  return {
    name: 'THORNWILD TRAIL', MW: W, MH: H, map: m, route: 'thornwild', start: [19, 56],
    signs: [
      { x: 21, y: 56, text: ['THORNWILD TRAIL', 'NORTH: Beacon Inlet Road.  SOUTH: Palm Haven.'] },
      { x: 17, y: 47, text: ['WEST: Tall grass. Wild monsters everywhere!', "EAST: Ranger's Walk. Local trainers love a battle."] },
      { x: 33, y: 26, text: ['LEDGES AHEAD', 'Hop down for a quick way back south. No climbing up!', 'A pamphlet is pinned to the post.', '"CONTRA THE RANGER, ON LEDGES."'] },
      { x: 30, y: 26, get text() { return ['OLD FENCE', 'Painted on the rail: "THIS FENCE IS HERE FOR A REASON."', 'Under it, in newer paint: "WHAT REASON?"', 'Under that: "FIND OUT FIRST. THEN ASK AGAIN."'].concat(flags.fence ? ['Under that, in fresh paint: "FOUND OUT. IT STAYS."'] : []); } }, // fifth page once flags.fence is set
      { x: 17, y: 11, text: ['SANDBAR COVE', 'Beachcombers welcome. Please leave the shells for others.'] },
      { x: 20, y: 5, text: ['NORTH: Beacon Inlet Road', 'Ranger station ahead.'] },
    ],
    buildings: [],
    npcs: [
      ['girl', 15, 52, () => altLines(['Weaken a wild monster before you throw a SEED POD.', "It's much easier to catch!"], [
        { when: { seen: 10, chance: 0.5 }, lines: ['Ten kinds of monster already? I\'ve seen four.', 'Three, if you don\'t count the BURRBIT that follow me.'] },
      ], 'trail-south-girl')],
      ['boy', 24, 50, ['Trainers battle anyone who walks into their line of sight.', 'Sneak past them through the tall grass if you want!']],
      ['elder', 5, 22, () => altLines(['Wild monsters change with the hour.', 'Fluffy birds by day, glowing moths by night.'], [
        { lines: ['The old folks ate the heart of the palm.', '"Swamp cabbage," they called it.', 'The palm did not care for that.', 'That\'s why we mostly just admire them now.'] },
        { when: { weather: 'rain' }, lines: ['On rainy days the DEWMITE bubbles fill right up.', 'You can hear them sloshing about in the grass.'] },
      ], 'trail-west-elder')],
      ['labTech', 28, 17, () => altLines(['I\'m with the SPROUT LAB. We\'re out collecting samples.', 'Lake water this morning. And whatever lives in it.'], [
        { when: { weather: 'rain' }, lines: ['Rain doesn\'t stop the sampling.', 'It just makes the labels run.'] },
        { lines: ['The note on the lab door? That\'s us.', 'We really are out collecting samples. Every day.'] },
      ], 'trail-cove-lab'), undefined, { still: true, dir: 'up', when: () => cond({ hours: [6, 10] }) }],
      ['girl', 21, 15, () => altLines(['The cove is warm as bathwater by July.', 'Warmer, some days. I don\'t ask why.'], [
        { when: { weather: 'rain' }, lines: ['I\'m already wet. The rain can\'t do anything to me.'] },
      ], 'trail-cove-swimmer'), undefined, { still: true, dir: 'right', when: () => cond({ months: [6, 7, 8, 9], hours: [10, 17] }) }],
      ['birder', 4, 47, () => altLines(['Shh. Watch the grass. See the blinking?', 'GLIMMOTH blink in time with the stars.', 'I\'m counting along.'], [
        { when: { weather: 'rain' }, lines: ['No stars tonight, so no blinking.', 'The GLIMMOTH have gone somewhere dry. So should I.'] },
        { lines: ['A boy from PALM HAVEN asked me about the glowing moths.', 'I told him: after dark, out here. Bring a grown-up.'] },
      ], 'trail-maze-mothwatch'), undefined, { still: true, dir: 'up', when: () => isNight() }],
      ['picker', 34, 50, () => altLines(['Good kite wind today. Watch the grass.', 'The FLUFFINCH come bouncing after it.'], [
        { lines: ['Weekends are for kites.', 'Weekdays are for untangling them.'] },
      ], 'trail-meadow-kite'), undefined, { still: true, dir: 'up', when: () => cond({ dow: [0, 6], hours: [9, 17], weather: [null, 'sun'] }) }],
      ['boy', 5, 25, () => altLines(['I came into this grass for one SEED POD.', 'That was an hour ago.'], [
        { when: { hours: [15, 18] }, lines: ['I found the way out three times.', 'I keep coming back. There\'s always one more patch.'] },
      ], 'trail-maze-kid'), undefined, { when: () => cond({ hours: [9, 18] }) }],
    ],
    exit(nx, ny) {
      if (ny >= H && nx >= 19 && nx <= 20) return ['town', nx - 4, 0];
      if (ny < 0 && nx >= 19 && nx <= 20) return ['gate', nx - 10, AREAS.gate.MH - 1];
    },
  };
}
// Stub of the next area: the road toward Beacon Inlet, closed for now.
// Beacon Inlet Road (v0.16): short coastal route, Thornwild Trail <-> Beacon Inlet. Legend as Thornwild, plus R boulder.
function buildGate() {
  // v0.26.7 (Rob: every route to Route 1's standard): west hammock grass maze vs east inlet shore with one-way
  // ledges; center blocked mid-route and by a pond, fenced west pocket (Dive Peck seed), hidden sandbar item.
  const ROWS = [
    'TTTTTTTTT::TTTTTTTTTTTTTTTTTTTTT',
    'TTTTTT...::....TTTTT;;;;~~~~~~~T',
    'TTYY.....::..*.TTTT;;;;;;~~~~~~T',
    'TT,,,,...::.......;;;;R;;;~~~~~T',
    'TT,,,,...::::::::::::;;;;;;~~~~T',
    'TT,,,,...TTTTTTTTT..:;;R;;;;~~~T',
    'TT.......TT,,,,,,T..:;;;;;;;;~~T',
    'TTFFFF...TT,,,,,,T..:;;;;R;;;~~T',
    'TT.......TT,,TT,,T..:LLLLLLL;;~T',
    'TT..*....TT,,TT,,T..:;;;;;;;;~~T',
    'TTTTT,,,,,,,,TT,,TTT:;;~~~;;;~~T',
    'TTTTT,,,,,,,,,,,,TTT:;;~~~;;R~~T',
    'TT...,,,,TTTTTTTTTTT:;;;;;;;;~~T',
    'TT..TTTT.TTTTTTTTT..:LLLLLL;;;~T',
    'TT..TTTT.,,,,,,,,T..:;;;;;;;;;~T',
    'TT.......,,,,,,,,T..:;;R;;;~~~~T',
    'TT.Y.....,,TT,,,,T..:;;;;;;~~~~T',
    'TT..,,,..,,TT,,,,...:;;;;;;;;;~T',
    'TT..,,,..,,,,,,,,TTT:LLLLLLL;;~T',
    'TTTTTTT..TTTTTT,,TTT:;;;;;;;;~~T',
    'TT,,,,,..::::::::::::;;;;R;;;~~T',
    'TT,,,,,..::TTTTTTTTT;;;;;;;;;~~T',
    'TT,,YY,..::T,,,,,,,T;;~~~~;;;~~T',
    'TT.......::T,,,,,,,T;;~~~~;;R~~T',
    'TT..*....::T,,TT,,,TT;;;;;;;;~~T',
    'TTTTT....::,,,TT,,,TT;;;;;;;;~~T',
    'TT.......::,,,,,,,,TTTTTT;;;;~~T',
    'TT.,,,,..::TTTTT,,,TTTTTT;;;;~~T',
    'TT.,,,,..::....T,,,......;;;;~~T',
    'TT.,,,,..::....T,,,.Y..;;;;;;~~T',
    'TT......~~~~~~~T....*..;;;R;;~~T',
    'TTTTT,,,~~~~~~~TTTTTTTT;;;;;;~~T',
    'TT,,,,,,,::...........;;;;;;;~~T',
    'TT,,,,,,,::::::::::::::;;;;;;~~T',
    'TT,,,,,..::...........;;;;;;;~~T',
    'TT.......::..*....YY..;;;;;;;~~T',
    'TT.Y.....::...........;;;;;;;~~T',
    'TT.......::...........;;;;;;;~~T',
    'TT.......::...........;;;;;;;~~T',
    'TTTTTTTTT::TTTTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length; fillMap = m;
  return {
    name: 'BEACON INLET ROAD', MW: W, MH: H, map: m, route: 'inlet_road', start: [9, 38],
    signs: [{ x: 11, y: 38, text: ['BEACON INLET ROAD', 'NORTH: Beacon Inlet   SOUTH: Thornwild Trail'] }, { x: 8, y: 2, text: ['BEACON INLET', 'Home of the red lighthouse and the COQUINA BADGE.'] },
      { x: 2, y: 12, text: ['COASTAL HAMMOCK', 'Oak shade and cool ground, on the way to the inlet.'] }],
    buildings: [],
    npcs: [
      ['boy', 12, 3, () => altLines(['Crews just cleared the storm trees.', 'Coquill love the rocks by the water.'], [
        { when: { night: true }, lines: ['See the shallows glowing? LAMPKRILL.', 'They light up the whole inlet road at night.'] },
        { when: { weather: 'rain' }, lines: ['Another storm and they\'ll be clearing trees again.', 'I\'m going to stand somewhere with no trees.'] },
      ], 'gate-north-boy')],
      ['birder', 3, 15, () => altLines(['GULLIT follow the fishing boats in from the inlet.', 'Where there\'s a boat, there\'s a GULLIT begging.'], [
        { when: { hours: [5, 8] }, lines: ['Early is best for birds.', 'FLUFFINCH come bouncing through the hammock at dawn.'] },
        { when: { weather: 'rain' }, lines: ['Birds sit tight in the rain.', 'So do birders. I\'m mostly sitting tight.'] },
        { lines: ['This hammock is the only shade on the whole road.', 'Every bird on the road stops here. So does everyone else.'] },
      ], 'gate-hammock-birder'), undefined, { still: true, dir: 'right', when: () => !isNight() }],
      ['labTech', 28, 28, () => altLines(['SPROUT LAB, collecting samples.', 'Morning was THORNWILD lake water. Now, the inlet.'], [
        { when: { weather: 'rain' }, lines: ['Rain water is a sample too.', 'Today I have plenty.'] },
        { lines: ['Salt water, fresh water, rain water. We test it all.', 'Little monsters grow differently in each.'] },
      ], 'gate-shore-lab'), undefined, { still: true, dir: 'right', when: () => cond({ hours: [11, 14] }) }],
      ['sailor', 28, 35, () => altLines(['Dawn and dusk, the inlet fish come close to shore.', 'The rest of the day they\'re out with the boats.'], [
        { when: { weather: 'rain' }, lines: ['Fish don\'t mind rain. They\'re already wet.'] },
        { lines: ['A GULLIT stole my bait again.', 'Then it stood there waiting for more. Bold little thing.'] },
      ], 'gate-shore-angler'), undefined, { still: true, dir: 'right', when: () => cond({ hours: [5, 8] }) || cond({ hours: [17, 19] }) }],
      ['girl', 28, 32, () => altLines(['Every night the inlet lights up.', 'LAMPKRILL swarm toward the lighthouse.', 'I watch from here.'], [
        { when: { weather: 'rain' }, lines: ['Rain on the water, and still the LAMPKRILL glow.', 'Like the whole inlet is full of stars.'] },
        { when: { hours: [16, 18] }, lines: ['Not dark yet. I come early for a good spot.'] },
      ], 'gate-shore-nightwatch'), undefined, { still: true, dir: 'right', when: () => cond({ hours: [16, 5] }) }],
    ],
    exit(nx, ny) {
      if (ny >= H && nx >= 9 && nx <= 10) return ['trail', nx + 10, 0];
      if (ny < 0 && nx >= 9 && nx <= 10) return ['beacon', nx + 6, AREAS.beacon.MH - 1];
    },
  };
}
// Beacon Inlet (v0.16): lighthouse town on the inlet; Gym 1 (Rock, Leader Bea).
function buildBeacon() {
  const W = 32, H = 26, m = newArea(W, H);
  fill(0, 0, W, 2, 'T'); fill(0, H - 2, W, 2, 'T'); fill(0, 0, 2, H, 'T'); fill(W - 2, 0, 2, H, 'T');
  fill(15, 7, 2, 19, ':');                 // main N-S path to the south gate
  fill(3, 10, 20, 2, ':');                 // Harbor Street
  fill(0, 12, 3, 2, ':'); fill(3, 12, 1, 1, ':'); // west road (closed for now)
  fill(7, 9, 1, 1, ':'); fill(22, 9, 1, 1, ':'); fill(16, 7, 1, 3, ':');
  fill(6, 19, 1, 1, ':'); fill(11, 19, 1, 1, ':'); fill(6, 20, 9, 1, ':');
  fill(23, 2, 7, 7, ';');                  // lighthouse mound
  fill(22, 9, 5, 15, ';'); fill(27, 9, 3, 15, '~'); fill(25, 22, 2, 2, '~'); // beach + inlet
  for (const [a, b] of [[28, 8], [29, 3], [23, 7], [29, 7], [24, 14], [26, 17], [23, 21], [26, 11], [29, 5]]) m[b][a] = 'R';
  fill(2, 2, 2, 6, 'T'); fill(12, 0, 2, 10, ':'); // v0.25: north road to Turtle Beach fill(19, 15, 2, 2, 'T'); fill(2, 22, 4, 2, 'T');
  fill(3, 17, 1, 1, 'Y'); fill(13, 14, 1, 1, 'Y'); fill(20, 2, 1, 1, 'Y'); fill(18, 22, 1, 1, 'Y');
  for (const [a, b] of [[9, 9], [13, 12], [18, 12], [4, 21], [12, 22], [20, 19], [8, 13]]) m[b][a] = '*';
  return {
    name: 'BEACON INLET', MW: W, MH: H, map: m, route: null, start: [15, 22],
    signs: [
      { x: 14, y: 12, text: ['BEACON INLET', 'Where the light never goes out.'] },
      { x: 18, y: 7, text: ['BEACON INLET GYM', 'Leader: BEA, the lighthouse keeper. Type: ROCK'] },
      { x: 9, y: 8, text: ['INN', 'Free healing for every monster.'] },
      { x: 24, y: 10, text: ['TIDE MARKET', 'Coastal goods, medicine and Skill Seeds.'] },
      { x: 4, y: 12, text: ['WEST: LOXAHATCHEE RIVER', 'Closed: high water. (Coming soon!)'] },
      { x: 11, y: 3, text: ['NORTH: TURTLE BEACH', 'Dunes, nesting turtles, and the road to GROVEPOINT.'] },
      { x: 21, y: 3, text: ['BEACON LIGHT', 'Built to guide boats through the inlet rocks.'] },
      { x: 22, y: 22, get text() { return beaconTides(); } },
    ],
    buildings: [
      { x: 5, y: 4, w: 5, h: 5, art: 'healHall', door: [7, 8], enter: ['center_b', 5, 7] },
      { x: 14, y: 2, w: 5, h: 5, art: 'gymRock', door: [16, 6], enter: ['gym1', 5, 12] },
      { x: 19, y: 4, w: 5, h: 6, art: 'stall', door: [21, 9], shop: 'beacon_market' },
      { x: 25, y: 2, w: 3, h: 5, art: 'lighthouse', door: [26, 6], text: ['The lighthouse door is locked.', 'A note: "Lamp maintenance. Ask Bea at the gym."'], get enter() { return badges.includes('coquina') ? ['beacon_light', 3, 5] : undefined; } }, // open once you hold the COQUINA BADGE
      { x: 4, y: 14, w: 5, h: 5, art: 'houseRed', door: [6, 18], get text() { return altLines(['Nobody answers. You hear gulls on the roof.', 'A list is nailed to the door.', '"THINGS I GOT WRONG THIS YEAR."', 'It is long, neatly kept, and was updated yesterday.'],
        [{ when: { months: [8, 9, 10] }, lines: ['Nobody answers.', 'A sheet of plywood leans by the door, ready.', 'Someone has painted on it: \'NOT THIS YEAR, THANK YOU.\''] }], 'beacon-red-door'); } },
      { x: 9, y: 14, w: 5, h: 5, art: 'houseGreen', door: [11, 18], text: ['It\'s locked. A note: "Out on the boat. Back at sunset."'], get enter() { return beaconBoatHome() ? ['beacon_green', 3, 5] : undefined; } },
    ],
    reads: [{ x: 24, y: 14, text: ['A smooth rock on the harbor beach.', 'Someone has painted on it: "THERE WON\'T BE A HURRICANE."'] }],
    npcs: [
      ['elder', 20, 13, () => altLines(['When waves hit the rocks just right, PUFFSTONE spray goes up like geysers.'], [
        { when: { months: [8, 9, 10] }, lines: ['Storm way out over the ocean.', 'My grandson showed me the spaghetti.', 'Every strand points somewhere different.', 'So I made a casserole.'] },
      ], 'beacon-harbor-elder')],
      ['girl', 9, 11, () => altLines(['Gym Leader BEA has kept the light for thirty years.', 'Her monsters are as tough as the inlet rocks!'], [
        { when: { weather: 'rain' }, lines: ['BEA says the light matters most on nights like this.', 'Rain or no rain, it goes on at dusk.'] },
        { when: { has: 'coquina', chance: 0.5 }, lines: ['You beat BEA? Then go see the lighthouse!', 'She lets badge holders climb up to the lamp.'] },
      ], 'beacon-street-girl')],
      ['boy', 24, 18, () => altLines(['At night the water glows. LAMPKRILL!', 'Don\'t mistake them for the lighthouse.'], [
        { when: { night: true }, lines: ['There! See the glow under the water? LAMPKRILL!', 'The bright one way out is the lighthouse. I think.'] },
      ], 'beacon-beach-boy')],
      ['beach', 13, 21, ['Rock types shrug off normal hits.', 'Grass and Water moves crack them, though.']],
      ['elder', 22, 12, () => { const base = ['Forty years forecasting storms for this harbor.', 'I\'ve almost never been wrong.', 'The secret is careful study.', 'Pay no attention to the rock.'];
        return altLines(base, [
          { when: { weather: 'rain' }, lines: base.concat(['Rain, is it? Well.', 'The rock doesn\'t say anything about rain.']) },
          { when: { badges: 4, chance: 0.5 }, lines: ['A young fellow from the city tried to buy my rock.', 'Said it beats the PRAIRIETON lab.', 'I told him it\'s not for sale.', 'Also, it\'s just a rock.'] },
        ], 'beacon-harbor-weatherman'); }, undefined, { still: true, dir: 'right', when: () => cond({ hours: [6, 21] }) }],
      ['girl', 23, 2, ['We got split up at the market.', 'Neither of us had any way to call the other.', 'So we each went where the other would think to go,', 'when they\'d think to go there.', 'The lighthouse, at noon. Ten minutes, start to finish.'], undefined, { still: true, dir: 'right', when: () => cond({ hours: [11, 13] }) }],
      ['boy', 24, 2, ['I was early. She was right on time.', 'Lunch is on whoever was late. Nobody was.'], undefined, { still: true, dir: 'left', when: () => cond({ hours: [11, 13] }) }],
      ['watcher', 27, 8, () => altLines(['The MONARCHS come back every autumn.', 'We wait for them. We\'re very good at waiting.'], [
        { when: { months: 10 }, lines: ['Every October the MONARCHS gather by the light,', 'waiting for a fair wind over the water.', 'Raise your cup with me, then.', 'To the MONARCH over the water!'] },
        { when: { badges: 4, chance: 0.5 }, lines: ['Do you know,', 'the QUEEN society sent us a card this year.', 'We returned it unopened, naturally.', 'But it was very correctly addressed.'] },
        { lines: ['MONARCH SOCIETY, BEACON INLET chapter.', 'We count butterflies.', 'Mostly we count the days till autumn.'] },
      ], 'beacon-mound-watcher'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [7, 19] }) }],
      ['sailor', 5, 23, () => altLines(['The harbor charges every boat a mooring fee.', 'Then it splits it evenly among the whole town.', 'My share last year: twelve dollars and a fish.', 'I\'m not complaining.'], [
        { lines: ['ROOK fishes this wall every day.', 'He talks to the fish more than to people.', 'They listen better.'] },
      ], 'beacon-wall-sailor'), undefined, { still: true, dir: 'right', when: () => cond({ hours: [5, 21] }) }],
      ['scholar', 11, 10, () => altLines([flags.town_land ? 'Ah, you again! Have you got a minute to talk about land?' : 'Have you got a minute to talk about land?', 'Tax windows, and people brick up their windows.', 'Tax houses, and you get fewer houses.', 'Tax land, and you get exactly as much land as before.', 'Think about it!'], [
        { when: { date: '9-2' }, lines: ['Today is the birthday of a great man.', 'You\'ve likely never heard of him.', 'That\'s rather the problem, you see.'] },
      ], 'beacon-street-scholar'), undefined, { still: true, dir: 'down', when: () => badges.length === 1 }],
      ['engineer', 3, 14, () => altLines(['The county wants the old THORNWILD fence pulled down.', 'Nobody knows what it\'s for.', 'My boss says that\'s just why we can\'t pull it down yet.', 'So here we sit.'], [
        { when: { flag: 'fence' }, lines: ['Turns out the fence holds the whole trail together.', 'Glad we asked first.'] },
        { when: { weather: 'rain' }, lines: ['Rain day. We sit in the truck instead of out here.', 'Very different kind of sitting.'] },
      ], 'beacon-road-crew'), undefined, { still: true, dir: 'up', when: () => cond({ hours: [7, 18] }) && (() => badges.length >= 1)() }],
      ['artist', 19, 10, () => altLines(['Five minutes of sea air, then back behind the counter.', 'Everyone buys SEED PODS.', 'The TIDE PEARL just sits on its shelf, looking expensive.'], [
        { when: { badges: 4 }, lines: ['A gentleman paid me with an IMPERIAL NOTE last week.', 'Fifty cents.', 'I framed it. It\'s worth more on the wall.'] },
        { when: { weather: 'rain' }, lines: ['Rainy days, folks come in just to stand under the roof.', 'I count it as business.'] },
      ], 'beacon-market-clerk'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [8, 19] }) }],
    ],
    exit(nx, ny) {
      if (ny >= H && nx >= 15 && nx <= 16) return ['gate', nx - 6, 0];
      if (ny < 0 && nx >= 12 && nx <= 13) return ['beach', nx - 3, AREAS.beach.MH - 1];
      if (nx < 0) return 'High water has closed the river road. (Coming soon!)';
    },
  };
}
// Beacon Inlet green house: out on the boat from 5:00, home (door open) from sunset, 19:00
function beaconBoatHome() { return cond({ hours: [19, 4] }); }
// harbor tide board: two highs and two lows a day, each about 50 minutes later than the day before
function beaconTides() {
  const d = clockNow(), day = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5, hi = (day * 50 + 250) % 745;
  const t = m => { m = Math.round(m) % 1440; const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0'); return `${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`; };
  return ['HARBOR TIDES', `HIGH: ${t(hi)} and ${t(hi + 745)}.`, `LOW: ${t(hi + 372)} and ${t(hi + 1117)}.`];
}
function roomsSouth() { // rooms inside Palm Haven, Beacon Inlet and the southern routes
  AREAS.town_green = buildRoom({ name: 'GREEN HOUSE', out: ['town', 24, 18],
    rows: ['WWWwwWWW',
           'Wbb..tpW',
           'W......W',
           'Wz..rr.W',
           'W...rrhW',
           'W..mm..W'],
    npcs: [['pondFisher', 4, 2, () => altLines(['Come in, come in. Mind the tackle box.', 'I\'m home whenever the fish aren\'t biting.', 'Which is most of the day.'], [
      { when: { hours: [11, 15] }, lines: ['Too hot to fish at midday.', 'The fish agree. They\'re down deep, napping.'] },
      { when: { hours: [21, 4] }, lines: ['Early night for me.', 'First light comes quick on the pond.'] },
      { when: { badges: 2, chance: 0.4 }, lines: ['The whole town says you\'re collecting badges.', 'I collect lures. Same idea. Fewer battles.'] },
    ], 'town-green-angler'), undefined, { still: true, when: () => !townAnglerOut() }]],
    reads: [
      { x: 1, y: 1, text: ['TACKLE SHELF', 'Hooks sorted by size.', 'Lures sorted by how lucky they feel.'] },
      { x: 2, y: 1, text: ['TACKLE SHELF', 'A tin labeled "GOOD WORMS."', 'Another labeled "OTHER WORMS."'] },
      { x: 5, y: 1, get text() { return ['FISHING LOG', dayPick('town-green-log', ['Tuesday: one sunfish. Put it back. It seemed relieved.', 'Wednesday: nothing. Lovely morning, though.', 'Friday: the big one got away again. Third Friday running.', 'Saturday: offered a Driplet a worm. Declined again.', 'Sunday: dawn and dusk. Dreamed of fish in between.'])]; } },
      { x: 1, y: 3, text: ['A neatly made bed.', 'A floppy fishing hat hangs on the bedpost.'] },
      { x: 3, y: 0, get text() { return isNight() ? ['The window looks out toward the pond.', 'Dark now. The fish have the pond to themselves.'] : ['The window looks out toward the pond.', 'He can check the water without leaving the house.']; } },
      { x: 4, y: 0, get text() { return isNight() ? ['The window looks out toward the pond.', 'Dark now. The fish have the pond to themselves.'] : ['The window looks out toward the pond.', 'He can check the water without leaving the house.']; } },
    ] });
  const view = (n, d) => () => isNight() ? n : d;
  AREAS.beacon_green = buildRoom({ name: 'GREEN HOUSE', out: ['beacon', 11, 19],
    rows: ['WwWWWWWW',
           'W.bbt..W',
           'W......W',
           'W.rr..zW',
           'Wprr...W',
           'W..mm..W'],
    npcs: [['pilot', 6, 2, () => altLines(['Back at sunset, like the note says.', 'Every day for twenty years.', 'The boat knows the way home by now.'], [
      { when: { hours: [0, 4] }, lines: ['Can\'t sleep? Me neither.', 'Boat goes out again at five. The fish don\'t wait.'] },
      { lines: ['GULLIT follow my boat all day, begging.', 'I tell them it\'s a working boat. They don\'t care.'] },
      { lines: ['The inlet rocks shift a little every storm.', 'The light stays put. That\'s what it\'s for.'] },
    ], 'beacon-green-pilot'), undefined, { still: true, dir: 'left', when: beaconBoatHome }]],
    reads: [
      { x: 2, y: 1, text: ['TIDE TABLES', 'Every high and low tide of the year, in tiny print.'] },
      { x: 3, y: 1, text: ['TIDE TABLES', 'Last year\'s. Kept just in case.'] },
      { x: 4, y: 1, text: ['CHART', 'A chart of the inlet. Every rock is circled in red.', 'Some of them twice.'] },
      { x: 6, y: 3, text: ['A narrow bunk, made up tight.', 'Not a wrinkle. You could bounce a COQUILL off it.'] },
      { x: 1, y: 0, text: view(['The lighthouse beam crosses the window.', 'Once every few seconds, all night long.'], ['The window looks out over the harbor.', 'Every mooring is empty. The boats are all out.']) },
    ] });
  AREAS.beacon_light = buildRoom({ name: 'LIGHTHOUSE', out: ['beacon', 26, 7],
    rows: ['WWWwWWW',
           'Wbb..UW',
           'W.....W',
           'Wth...W',
           'W....pW',
           'W..m..W'],
    warps: [{ x: 5, y: 1, to: 'beacon_lamp', tx: 1, ty: 2, dir: 'down' }],
    reads: [
      { x: 1, y: 1, text: ['KEEPER\'S SHELF', 'Thirty years of storm logs, all in BEA\'s handwriting.'] },
      { x: 2, y: 1, text: ['KEEPER\'S SHELF', 'Books on knots, on weather, and on knots in bad weather.'] },
      { x: 1, y: 3, get text() { return ['LOGBOOK', dayPick('beacon-light-log', ['Lit at dusk. Out at dawn. All well.', 'Fog. Lit early. The boats came in slow and safe.', 'LAMPKRILL thick under the light tonight.', 'Storm. The light held. So did the rock.', 'Gulls on the gallery again. Shooed. Returned.'])]; } },
      { x: 3, y: 0, text: view(['A narrow window in the thick wall.', 'The beam from above lights the sand outside.'], ['A narrow window in the thick wall.', 'Sand, rocks, and the inlet beyond.']) },
    ] });
  AREAS.beacon_lamp = { name: 'LAMP ROOM', indoor: true, quiet: true, center: true, route: null, MW: 7, MH: 6, start: [1, 2], signs: [], buildings: [],
    map: ['WwwwwwW',
          'WU....W',
          'W.....W',
          'W.tt..W',
          'W....dW',
          'WWWWWWW'].map(r => r.split('')),
    warps: [{ x: 1, y: 1, to: 'beacon_light', tx: 5, ty: 2, dir: 'down' }],
    npcs: [['engineer', 4, 4, () => altLines(['BEA said you\'d be by.', 'Mind the brass. I just polished it.'], [
      { when: { night: true }, lines: ['The lamp\'s lit. Try not to look straight at it.', 'Boats see it from far out past the inlet.'] },
      { lines: ['Lamp maintenance is mostly polishing.', 'The rest is climbing stairs and complaining about them.'] },
      { lines: ['LAMPKRILL gather under the light at night.', 'From up here they look like a second beam on the water.'] },
    ], 'beacon-lamp-keeper'), undefined, { still: true, dir: 'up' }]],
    reads: [
      { x: 2, y: 3, text: view(['THE LENS', 'Lit. Rings of glass throw the light far out to sea.'], ['THE LENS', 'Rings of glass taller than you, polished to a shine.']) },
      { x: 3, y: 3, text: view(['THE LENS', 'Lit. Rings of glass throw the light far out to sea.'], ['THE LENS', 'Rings of glass taller than you, polished to a shine.']) },
      { x: 5, y: 4, text: ['LAMP CONTROLS', 'One big switch marked ON. The OFF side is taped over.'] },
      ...[2, 3, 4, 5].map(x => ({ x, y: 0, text: view(['THE VIEW', 'The beam sweeps the dark inlet, around and around.'], ['THE VIEW', 'The whole inlet, and TURTLE BEACH running north.']) })),
    ],
    exit() { } };
}
// Gym 1 (Beacon Inlet, Rock): rock-lane climb. Lanes zigzag up; each gym trainer watches the lane you must cross.
function buildGym1() {
  const m = ['WWWWWWWWWWWW', 'WRR......RRW', 'W..........W', 'WRRRR..RRRRW', 'W..........W', 'W...RRRRRRRW', 'W..........W', 'WRRRRRRR...W', 'W..........W', 'W...RRRRRRRW', 'W..........W', 'WRRRRRRR...W', 'W..........W', 'W....mm....W'].map(r => r.split(''));
  return {
    name: 'BEACON INLET GYM', indoor: true, quiet: true, MW: 12, MH: 14, map: m, route: null, start: [5, 12],
    signs: [], buildings: [],
    npcs: [['boy', 2, 12, () => altLines(['Gym guide here! Bea uses ROCK types, and she plays a long game.', 'Talk to her gym team for tips. Then climb the lanes to reach her!'], [
      { when: { has: 'coquina', chance: 0.6 }, lines: ['You beat BEA! The gym team is still picking up pebbles.', 'Come back with more badges. She will be ready.'] },
    ], 'gym1-guide')]],
    exit(nx, ny) { if (ny >= 14 && nx >= 5 && nx <= 6) return ['beacon', 16, 7]; },
  };
}
// ---------- v0.25: Turtle Beach (Route 5), Grovepoint (Gym 2: Bug/Grass, Leader Clem), Glowwater Lagoon (Route 7) ----------
function buildBeach() {
  // v0.26.7: winding dune path; west sea-oat dunes with a tide-pool pocket, east open beach with dune-drop ledges.
  const ROWS = [
    'TTTTTTTTT::TTTTTTTTTTTTTTTTT~~~~',
    'TTT;;;;;;::;;;;;;YTTTT;;;;;~~~~~',
    'TT;;,,,,;::;;*;;;;TTT;;;R;;;~~~~',
    'TT;;,,,,;::::::::::::;;;;;;;~~~~',
    'TT;;,,,,;;;;;;;YY;;;:;;;;;;;;~~~',
    'TT;;;;;;;TTTTT;;;;;;:;;;~~;;;~~~',
    'TTTT,,,,;TTTTT,,,,;;:;;;~~~;;~~~',
    'TT;;,,,,;,,,,,,,,,;;:;;;;~;;;;~~',
    'TT;;;;,,;,,,,,,TT;;;:LLLLLLLL;~~',
    'TT;~~;;,;,,,YY,TT;;;:;;;;;;;;;~~',
    'TT;~~~;;;,,,,,,,,;;;:;;;R;;;;;~~',
    'TT;;~;;;;;;TTTTT;;;;:;;;;;;;;~~~',
    'TTTT;;;;;;;TTTTT,,,,:;;;;;;;;~~~',
    'TT,,,,,,;;;;;;;;;;;,:;;;~~~;;~~~',
    'TT,,,,,,;;,,,,,,,;;,:;;;~~~;;~~~',
    'TT,,YY,,;;,,TT,,,;;,:LLLLLLL;;~~',
    'TT,,,,,,;;,,TT,,,;;;:;;;;;;;;;~~',
    'TT;;;;;;,,,,,,,,,;;;:;;R;;;;;;~~',
    'TTTTTT;;TTTTTTTTTTTT:;;;;;;;;~~~',
    'TT;;;;;;:::::::::::::;;;;;;;;~~~',
    'TT;,,,,;:;;;Y;;;;;;;;;;;;;;;;~~~',
    'TT;,,,,;:;;,,,,,,;;;;;;;;;R;;~~~',
    'TT;,,,,;:;;,,TT,,;;;;;;;;;;;;~~~',
    'TT;;;;;;:;;,,TT,,;;;;LLLLLL;;;~~',
    'TTTTT;;;:;;,,,,,,;;;;;;;;;;;;;~~',
    'TT,,,,,;:;;;;;;;;;;;;~~~~;;;;;~~',
    'TT,,,,,;:::::::;;;;;;~~~~;;;;;~~',
    'TT,,YY,;;;;;;:TTT;;;;;;~;;;R;;~~',
    'TT,,,,,;;;;;;:TTT;;;;;;;;;;;;;~~',
    'TTTT;;;;;;;;;:,,,,,;;;;;;;;;;;~~',
    'TT;;;;;;;;;;;:,,,,,;;;;;;;;;;;~~',
    'TT;,,,,,,;;;;:,,YY,;;;;LLLLL;;~~',
    'TT;,,,,,,;;;;:,,,,,;;;;;;;;;;~~~',
    'TT;,,TT,,;;;;:;;;;;;;;;;;;R;;~~~',
    'TT;,,TT,,;;;;:;;;;;;;;;;;;;;;~~~',
    'TT;,,,,,,TTTT:TTTTT;;;;;;;;;;~~~',
    'TT;;;;;;;TTTT:TTTTT;;;~~;;;;;~~~',
    'TTTTTT;;;;;;;:;;;;;;;;~~~;;;;~~~',
    'TT,,,,,;;;;;;:;;;;;;;;;;;;;;;~~~',
    'TT,,,,,;;:::::;;;;;;;;;;;;;;;~~~',
    'TT,,YY,;;:;;;;;;;;;;;;;;R;;;;~~~',
    'TT;;;;;;;:;;TTT;;;;;;;;;;;;;;~~~',
    'TT;;*;;;;:;;TTT;;;;;;;;;;;;;;~~~',
    'TT;;;;;;;:;;;;;;;;;;;;;;;;;;;~~~',
    'TT;Y;;;;;::;;;;;;;;;;;;;;;;;;~~~',
    'TT;;;;;;;::;;;;;;;;;;;;;;;;;;~~~',
    'TT;;;;;;;::;;;;;;;;;;;;;;;;;;~~~',
    'TTTTTTTTT::TTTTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length; fillMap = m;
  return {
    name: 'TURTLE BEACH', MW: W, MH: H, map: m, route: 'turtle_beach', start: [9, 46],
    signs: [
      { x: 11, y: 41, text: ['TURTLE BEACH', 'NORTH: Grovepoint   SOUTH: Beacon Inlet'] },
      { x: 19, y: 20, text: ['NESTING BEACH', 'Lights out after dark! SHELLHATCH dig out of the dunes at night.'] },
      { x: 11, y: 2, text: ['GROVEPOINT', 'Citrus capital of the coast. Home of the BLOSSOM BADGE.'] },
      { x: 4, y: 17, text: ['TURTLE NEST', 'Staked and roped off. Please walk around.', 'Someone has written a date on the stake, and drawn a smile.'] },
    ],
    buildings: [],
    npcs: [
      ['elder', 8, 16, () => altLines(['I mark every turtle nest with a little stake.', 'The hatchlings come out at night and head for the brightest horizon: the sea.'], [
        { when: { night: true }, lines: ['Shh. Something is hatching tonight. Somewhere.', 'I\'ll know which nest in the morning, by the tiny tracks.'] },
        { when: { weather: 'rain' }, lines: ['Rain packs the sand down tight over the nests.', 'The little ones dig out anyway. Stubborn things.'] },
      ], 'beach-dune-elder')],
      ['girl', 20, 40, () => altLines(['Careful in the surf! SAILSTING wash up after a storm.', 'Even stranded ones can still sting.'], [
        { when: { weather: 'rain' }, lines: ['Storm\'s coming in.', 'Tomorrow the tideline will be all SAILSTING.', 'Blue sails everywhere. Don\'t touch a single one.'] },
      ], 'beach-surf-girl')],
      ['girl', 6, 10, () => altLines(['There\'s a whole world in this tide pool.', 'Baby COQUILL, I think. Or pebbles. Hard to tell.'], [
        { when: { weather: 'rain' }, lines: ['The rain makes rings all over the tide pool.', 'Everything in there is hiding. Smart.'] },
      ], 'beach-pool-girl'), undefined, { still: true, dir: 'left', when: () => cond({ hours: [8, 17] }) }],
      ['boy', 25, 30, ['This whole beach is my kingdom!', '...Okay, when the tide comes in,', 'just this mound is my kingdom.', 'But when it goes out again: whole beach. Obviously.'], undefined, { still: true, dir: 'down', when: () => !isNight() }],
      ['tourist', 28, 38, () => altLines(['Sixty-two degrees and sunny! Beach weather!', 'Why is every local wrapped up in a parka?'], [
        { when: { weather: 'rain' }, lines: ['A little rain! Back home this would all be snow.', 'I\'m staying right here. It\'s still beach weather.'] },
      ], 'beach-shore-visitor'), undefined, { still: true, dir: 'right', when: () => cond({ months: [12, 1, 2], hours: [8, 16] }) }],
      ['labTech', 24, 20, () => altLines(['Last stop of the day: sand from the nesting beach.', 'Then back to the lab to label it all. Very carefully.'], [
        { when: { weather: 'rain' }, lines: ['Wet sand from a wet beach.', 'These samples will take a week to dry.'] },
        { lines: ['Lake water, inlet water, beach sand. That\'s one day.', 'Tomorrow we do it all again, to see what changed.'] },
      ], 'beach-nest-lab'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [15, 19] }) }],
      ['keeper2', 21, 22, () => altLines(['Lights out tonight. SHELLHATCH are digging out.', 'All the porch lights on the dunes are off. We asked.'], [
        { when: { weather: 'rain' }, lines: ['No moon tonight, with the rain.', 'Darker is better for the hatchlings.', 'Darker is worse for my shins.'] },
        { lines: ['I walk the nesting beach every night.', 'I say "lights out" so often I say it at home now.'] },
      ], 'beach-nest-watch'), undefined, { still: true, dir: 'down', when: () => isNight() }],
    ],
    exit(nx, ny) {
      if (ny >= H && nx >= 9 && nx <= 10) return ['beacon', nx + 3, 0];
      if (ny < 0 && nx >= 9 && nx <= 10) return ['grove', nx + 7, AREAS.grove.MH - 1];
    },
  };
}
function roomsMid() { // rooms inside Grovepoint and the mid-coast areas
  AREAS.grove_green = buildGroveGreen();
  AREAS.grove_red = buildGroveRed();
}
function buildGrove() {
  const W = 34, H = 28, m = newArea(W, H);
  fill(0, 0, W, 2, 'T'); fill(0, H - 2, W, 2, 'T'); fill(0, 0, 2, H, 'T'); fill(W - 2, 0, 2, H, 'T');
  fill(29, 2, 3, 24, '~'); fill(28, 2, 1, 24, ';'); fill(28, 9, 1, 3, '~');          // lagoon shore on the east
  fill(16, 0, 2, H, ':');                                                            // main N-S street
  fill(0, 13, 28, 2, ':');                                                           // Grove Street (west road closed)
  fill(24, 13, 10, 2, 'B');                                                          // boat dock to Shipwreck Reef
  fill(21, 9, 1, 4, ':'); fill(26, 9, 1, 4, ':'); fill(11, 8, 1, 5, ':'); fill(21, 21, 1, 2, ':'); fill(26, 21, 1, 2, ':'); fill(18, 22, 9, 1, ':');
  for (let y = 17; y <= 23; y += 2) for (let x = 3; x <= 13; x += 2) m[y][x] = 'O';  // orange grove
  for (let y = 3; y <= 9; y += 2) for (let x = 3; x <= 7; x += 2) m[y][x] = 'O';
  fill(19, 2, 2, 1, 'T'); fill(2, 24, 2, 2, 'T');
  for (const [a, b] of [[14, 4], [19, 11], [13, 16], [24, 24], [10, 25], [3, 12]]) m[b][a] = '*';
  for (const [a, b] of [[15, 9], [23, 10], [28, 20]]) m[b][a] = 'Y';
  m[15][27] = 'N';                                                                   // dock notice post
  return {
    name: 'GROVEPOINT', MW: W, MH: H, map: m, route: null, start: [16, 25],
    signs: [
      { x: 15, y: 12, text: ['GROVEPOINT', 'Sweet as the orange blossoms in spring.'] },
      { x: 14, y: 8, text: ['GROVEPOINT GYM', 'Leader: CLEM, the grove keeper. Type: BUG'] },
      { x: 20, y: 10, text: ['INN', 'Free healing for every monster.'] },
      { x: 27, y: 10, text: ['GROVE MARKET', 'Fresh citrus, fine medicine and Skill Seeds.'] },
      { x: 2, y: 15, text: ['WEST: CITRUS RIDGE', 'Route 6. Orange groves on the old sand ridge.'] },
      { x: 23, y: 15, text: ['BOAT DOCK', 'Trips to SHIPWRECK REEF. BLOSSOM BADGE holders only.'] },
      { x: 18, y: 2, text: ['NORTH: GLOWWATER LAGOON', 'Come back after dark. Stir the water and see!'] },
    ],
    buildings: [
      { x: 9, y: 3, w: 5, h: 5, art: 'gymGrove', door: [11, 7], enter: ['gym2', 5, 12] },
      { x: 19, y: 4, w: 5, h: 5, art: 'healHall', door: [21, 8], enter: ['center_g', 5, 7] },
      { x: 24, y: 3, w: 5, h: 6, art: 'stall', door: [26, 8], shop: 'grove_market' },
      { x: 19, y: 17, w: 5, h: 5, art: 'houseRed', door: [21, 21], // a winter house: open on winter evenings, shut up for the summer
        get enter() { return groveRedOpen() ? ['grove_red', 3, 5] : undefined; },
        get text() { const t = ['Nobody\'s home. A basket of oranges sits by the door.'];
          return cond({ months: [3, 4, 5, 6, 7, 8, 9, 10] }) ? (questNeed('vern') ? t : t.concat(['A note: "Gone north till November.', 'Please water the hibiscus. V & B."']))
            : cond({ hours: [7, 18] }) ? t.concat(['From the porch, a man calls out:', '"Door sticks. Come by after supper!"']) : t; } },
      { x: 24, y: 17, w: 5, h: 5, art: 'houseGreen', door: [26, 21], // open except while she is out picking (6:00-11:59)
        get enter() { return groveGreenHome() ? ['grove_green', 3, 5] : undefined; }, text: ['It\'s locked. A note: "Picking in the grove. Back by noon."'] },
    ],
    npcs: [
      ['elder', 9, 15, () => altLines(['These groves have fed the coast for a hundred years.', 'BLOSSBEE pollinate them, RINDLET roll out of them.'], [
        { when: { date: '6-10' }, lines: ['A white rose? A few of us old-timers wear one.', 'Always on the tenth of June.', 'It\'s somebody\'s birthday.', 'Somebody who never quite made it home.'] },
        { when: { months: [12, 1, 2], hours: [5, 9] }, lines: ['Frost on the grass this morning.', 'The trees came through fine.', 'Oranges are tougher than they look. So are growers.'] },
        { when: { months: [3, 4], night: false, chance: 0.5 }, lines: ['Smell that? Blossom time.', 'In spring the BLOSSBEE work so hard the whole grove hums.'] },
        { lines: ['The big freeze came the winter of \'94.', 'It killed the groves up north. Every tree.', 'Down on the south coast, one lady\'s trees bloomed.', 'She mailed a sprig of orange blossom to a railroad man.', 'Proof her coast hadn\'t frozen.', 'He laid track all the way down to see.'] },
      ], 'grove-elder')],
      ['girl', 22, 12, () => altLines(['Gym Leader CLEM never lets a fight slow down.', 'Her team keeps getting faster and faster!'], [
        { when: { weather: 'rain' }, lines: ['Rain again!', 'CLEM says the groves drink it up and grow while we sleep.'] },
        { when: { has: 'blossom', chance: 0.5 }, lines: ['You beat CLEM? She went straight back out to train.', 'I\'ve never seen her smile so much after losing.'] },
        { when: { quest: 'seed_spray', chance: 0.3 }, lines: ['HAL\'s trees look better than they have in years.', 'Somebody finally brought him that SKILL SEED.'] },
        { when: { night: true }, lines: ['The INN lamp stays lit all night.', 'The nurse says monsters don\'t keep hours.', 'So neither does she.'] },
      ], 'grove-girl')],
      ['boy', 12, 22, () => altLines(['The oranges here are sour until winter. Then they\'re perfect.'], [
        { when: { months: [12, 1, 2] }, lines: ['It\'s winter! Told you. Try one now. Perfect, right?'] },
        { when: { months: [6, 7, 8, 9] }, lines: ['In summer the trees are full of little green oranges.', 'Hard as rocks. I checked. Don\'t check.'] },
        { when: { badges: 3, chance: 0.3 }, lines: ['That\'s a lot of badges. Do they jingle when you walk?', 'Mine would. If I had any.'] },
        { when: { night: true }, lines: ['Mom says come home when the streetlight comes on.', 'We don\'t have a streetlight. I just go when she yells.'] },
      ], 'grove-boy')],
      // the survey-taker: here until the second badge
      ['clerk', 18, 11, ['Survey two: do the orange trees ever talk to you?', 'Four percent: yes. One percent: "only in winter."', 'I\'ve stopped asking follow-ups.'], undefined, { when: () => cond({ hours: [9, 17] }) && (() => nellStop() === 'grove')(), still: true, dir: 'right' }],
      // winter people at the red house: out front by day, Nov-Feb
      ['angler', 20, 23, () => altLines(['Back for the winter!', 'Up north the snow\'s up to the windowsills.', 'Two days in the car. We stopped once, for oranges.'], [
        { when: { weather: 'rain' }, lines: ['A little rain! Bev says it beats shoveling.', 'Bev is right.'] },
        { when: { months: 2, chance: 0.5 }, lines: ['Couple more weeks, then we start north.', 'We stop in the city on the way. Bev likes the lights.'] },
      ], 'grove-vern'), undefined, { when: () => cond({ months: [11, 12, 1, 2], hours: [7, 18] }), still: true, dir: 'up' }],
      // the green-house picker, out in the north grove until noon
      ['grovePicker', 4, 6, () => altLines(['Can\'t stop long. Noon comes fast in the grove.', 'Pick from the bottom of the tree up.', 'Saves your knees for later.'], [
        { when: { months: [12, 1, 2], hours: [6, 8] }, lines: ['Ice on the leaves this morning.', 'Gloves on, and keep picking.'] },
        { when: { weather: 'rain' }, lines: ['Wet fruit bruises. I\'ll pick the low ones and hope.'] },
      ], 'grove-picker'), undefined, { when: () => !groveGreenHome() }],
      // the reef boat captain, on the shore by the dock
      ['sailor', 28, 12, () => altLines(['See the keys out past the bridges?', 'Every one has declared itself a country at least once.', 'Most of them surrendered the same afternoon,', 'and asked for foreign aid.'], [
        { when: { flagNot: 'grove_capt', has: 'blossom' }, set: 'grove_capt', lines: ['Hm-hm-hm, bonnie boat, hm-hm...', 'Oh! Just an old rowing song.', 'About a prince on the run, rowed over the sea to safety.', 'The REEF boat leaves whenever you\'re ready.'] },
        { when: { flagNot: 'grove_capt' }, set: 'grove_capt', lines: ['Hm-hm-hm, bonnie boat, hm-hm...', 'Oh! Just an old rowing song.', 'About a prince on the run, rowed over the sea to safety.', 'Earn CLEM\'s BLOSSOM BADGE and I\'ll run you out to the REEF.'] },
        { when: { night: true }, lines: ['Night crossing? The wake glows all the way out.', 'Lean over the side and you\'ll see.'] },
        { when: { weather: 'rain' }, lines: ['Little rain never stopped a boat.', 'Wreck divers like it. Fewer tourists.'] },
      ], 'grove-captain'), undefined, { still: true, dir: 'down' }],
      ['keeper', 24, 16, () => altLines(['I\'m from a little colony across the bay.', 'Nobody owns a lot. We lease them from the colony.', 'The founders said it had a fair hope of working.', 'It did, so the name stuck.'],
        [{ lines: ['The ferry from the colony gets in at seven.', 'I shop the market and sit here till it goes back.'] }], 'grove-ferry'), undefined, { when: () => cond({ hours: [6, 20] }), still: true, dir: 'up' }],
      ['grower', 23, 11, ['My grove\'s worth twice what I paid for it.', 'Did I grow better oranges? No.', 'They built a boat dock.'], undefined, { still: true, dir: 'right', when: () => cond({ hours: [7, 19] }) }],
      // a visitor who travels town to town: here while the player holds exactly two badges
      ['scholar', 24, 11, () => altLines(['You hear that? The dock made her rich.', 'Now: who paid for the dock?'], [
        { when: { date: '9-2' }, lines: ['Today is the birthday of a great man.', 'You\'ve likely never heard of him.', 'That\'s rather the problem, you see.'] },
      ], 'grove-visitor'), undefined, { when: () => badges.length === 2, still: true, dir: 'left' }],
      ['girl', 27, 12, () => altLines(['Nobody ever argues with my uncle about his land ideas.', 'They just never stay long enough to hear them.'],
        [{ lines: ['I\'m minding the fruit stand while my uncle has lunch.', 'He has lunch for a long time.'] }], 'grove-niece'), undefined, { when: () => cond({ hours: [8, 18] }) }],
      ['watcher', 14, 16, () => altLines(['Why pine for a MONARCH that flies off every winter?', 'The QUEEN stays in Sabalia all year round.', 'Some of us value loyalty.'], [
        { when: { weather: 'rain' }, lines: ['No butterflies in the rain.', 'They hang under the leaves and wait.', 'So do I. Under the INN roof.'] },
      ], 'grove-butterflies'), undefined, { when: () => cond({ hours: [7, 19] }) }],
      ['keeper2', 15, 8, ['White blossoms on a cream field. Metal on metal!', 'It\'s lovely.', 'It\'s also against every rule of heraldry.', 'Don\'t tell CLEM I said so.'], undefined, { when: () => cond({ hours: [6, 20] }), still: true, dir: 'left' }],
      ['grower', 2, 12, () => altLines(['The ridge growers aren\'t bad folks.', 'They\'ve just got the water numbers wrong.', 'We ought to sit down together with a good map.', 'It\'s all a misunderstanding.'], [
        { when: { weather: 'rain' }, lines: ['Rain! Nobody\'s arguing about water today.', 'Give it till Thursday.'] },
      ], 'grove-water'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [7, 19] }) }],
      ['picker', 26, 16, () => altLines(['Oranges go out on the morning boat.', 'Empty crates come back on the evening one. Every day.'], [
        { when: { months: [12, 1, 2, 3] }, lines: ['Busiest time of year. Every crate on the coast is full.'] },
        { when: { weather: 'rain' }, lines: ['Wet crates weigh double. My back knows.'] },
      ], 'grove-dockhand'), undefined, { when: () => cond({ hours: [6, 17] }), still: true, dir: 'up' }],
      ['bugkid', 8, 24, () => altLines(['A RINDLET fell off a tree and rolled away.', 'I\'ve been chasing it since breakfast. It\'s winning.'], [
        { when: { weather: 'rain' }, lines: ['RINDLET roll faster in the rain.', 'I give up for today.'] },
      ], 'grove-chaser'), undefined, { when: () => cond({ hours: [7, 19] }) }],
      ['beach', 28, 24, () => altLines(['On a still night you can see the glow from right here.', 'The whole lagoon, flickering. Better than fireworks.'], [
        { when: { months: [11, 12, 1, 2, 3, 4, 5] }, lines: ['Cold nights, the glow out there goes rainbow.', 'COMBGLIM, the captain says. I just call it pretty.'] },
      ], 'grove-shore'), undefined, { when: () => isNight(), still: true, dir: 'right' }],
    ],
    reads: [
      { x: 27, y: 15, get text() { return altLines(['DOCK BOARD', 'REEF BOAT: leaves when you\'re ready.', 'Comes back when you are.'], [
        { when: { months: [12, 1, 2] }, lines: ['DOCK BOARD', 'FREEZE WATCH tonight. Check your sprinklers.', 'Captain, check your hat.'] },
        { lines: ['DOCK BOARD', 'FOR SALE: orange crates, lightly used.', 'Smell included, no charge.'] },
        { lines: ['DOCK BOARD', 'WANTED: crate stackers, mornings.', 'Must be able to lift a crate without eating from it.'] },
        { lines: ['DOCK BOARD', 'Whoever keeps leaving oranges on the captain\'s seat:', 'he knows it\'s you.'] },
      ], 'grove-board'); } },
      { x: 13, y: 23, text: ['A tag is nailed to the trunk: "OLD SUE. Still bearing."', 'She has more oranges than the young trees around her.'] },
    ],
    exit(nx, ny) {
      if (ny >= H && nx >= 16 && nx <= 17) return ['beach', nx - 7, 0];
      if (ny < 0 && nx >= 16 && nx <= 17) return ['lagoon', nx - 6, AREAS.lagoon.MH - 1];
      if (nx < 0 && ny >= 13 && ny <= 14) return ['ridge', AREAS.ridge.MW - 1, ny];
      if (nx >= W && ny >= 13 && ny <= 14) return badges.includes('blossom') ? ['reef', 0, ny] : 'The captain only takes BLOSSOM BADGE holders out to SHIPWRECK REEF.';
      if (nx >= W) return 'No boats from here.';
    },
  };
}
// Grovepoint houses: the green house is open except 6:00-11:59 (its owner is out picking); the red house is a winter
// house, open Nov-Feb after dark and shut Mar-Oct. Rooms are registered in roomsMid().
function groveGreenHome() { return !!questNeed('rosa') || !cond({ hours: [6, 11] }); } // home all day while a quest waits on her
function groveRedOpen() { return cond({ months: [11, 12, 1, 2], night: true }); }
function buildGroveGreen() {
  return buildRoom({ name: 'GREEN HOUSE', out: ['grove', 26, 22],
    rows: ['WWwWWNWW',
           'Wzb...pW',
           'W......W',
           'W..th..W',
           'W....rrW',
           'W..mm..W'],
    npcs: [['grovePicker', 5, 2, () => altLines(['Home for the day. I pick from first light to noon.', 'Every day since I was twelve.', 'Fruit picks best while it\'s cool.', 'After that the grove is an oven.'], [
      { when: { hours: [22, 5] }, lines: ['It\'s the middle of the night.', 'Pickers are up at five, you know.', 'Shut the door gently on your way out.'] },
      { when: { hours: [18, 21] }, lines: ['Feet up, supper done. Best part of a picking day.'] },
      { when: { months: 10, chance: 0.5 }, lines: ['The winter people next door come back next month.', 'I always leave a basket of oranges on their step.'] },
      { when: { months: 11, chance: 0.5 }, lines: ['VERN and BEV are back next door. I left them a basket.', 'VERN says he could smell it from the road.'] },
      { lines: ['Picking is mostly ladders. Up, down, move it, up, down.', 'The oranges are the easy part.'] },
    ], 'grove-green-home'), undefined, { when: groveGreenHome, still: true, dir: 'down' }]],
    reads: [
      { x: 5, y: 0, text: ['PICKING TICKETS', 'Boxes picked, by the day. The best day is circled twice.', 'It was a Tuesday.'] },
      { x: 2, y: 1, text: ['Seed catalogs and a ladder repair manual.', 'Also one very thick book about oranges.'] },
      { x: 3, y: 3, text: ['A canvas picking bag, folded on the table.', 'It still smells of oranges.'] },
      { x: 1, y: 1, text: ['The bed is made up tight. Pickers rise before the sun.'] },
    ] });
}
function buildGroveRed() {
  return buildRoom({ name: 'RED HOUSE', out: ['grove', 21, 22],
    rows: ['WWwWWwWW',
           'Wzz.b.pW',
           'W......W',
           'W.tt...W',
           'W....rrW',
           'W..mm..W'],
    npcs: [['angler', 5, 3, () => altLines(['Evening! Bev turned in early. Sun all day wears her out.', 'Come by in daylight. I\'m out front, counting POUCHBILL.'], [
      { when: { months: 2, chance: 0.5 }, lines: ['Packing already.', 'Bev says we go home with more than we brought.', 'Mostly oranges.'] },
      { lines: ['Up north they ask what we do all winter.', 'I tell them: same as up north, minus the shovel.'] },
    ], 'grove-vern-home'), undefined, { when: groveRedOpen, still: true, dir: 'down' }]],
    reads: [
      { x: 3, y: 0, text: ['A calendar. NOV 1 is circled: "ARRIVE."', 'MAR 1 is circled: "CITY, THEN HOME."', 'The days in between are crossed off, one by one.'] },
      { x: 4, y: 1, text: ['Paperbacks with sand in the pages.', 'A road atlas, folded open at the long way down.'] },
      { x: 2, y: 3, text: ['A basket of oranges.', 'The tag says: "Welcome back! From next door."'] },
      { x: 1, y: 1, text: ['Two beds pushed together. Two sun hats hang on the posts.'] },
    ] });
}
// Gym 2 (Grovepoint, Bug/Grass): an indoor orange orchard. Rows of trees with gaps; gym team stands at the row ends.
function buildGym2() {
  const m = ['WWWWWWWWWWWW', 'W....OO....W', 'W..........W', 'WOOOO..OOOOW', 'W..........W', 'WOOOOOOO...W', 'W..........W', 'W...OOOOOOOW', 'W..........W', 'WOOOOOOO...W', 'W..........W', 'Wp........pW', 'W..........W', 'W....mm....W'].map(r => r.split(''));
  return {
    name: 'GROVEPOINT GYM', indoor: true, quiet: true, MW: 12, MH: 14, map: m, route: null, start: [5, 12],
    signs: [], buildings: [],
    npcs: [['boy', 2, 12, () => altLines(['Gym guide here! CLEM uses BUG and GRASS types, and her team is FAST.', 'Talk to her pickers for tips. Then weave through the rows to reach her!'], [
      { when: { has: 'blossom', chance: 0.5 }, lines: ['You beat CLEM! The pickers can\'t stop talking about it.', 'Come back with more badges. Her swarm grows with you.'] },
    ], 'gym2-guide')]],
    reads: [
      { x: 9, y: 0, text: ['GYM RULES', '1. No picking the fruit. 2. No climbing the trees.', '3. A RINDLET falling on your head is not a battle.'] },
      { x: 1, y: 11, text: ['A potted orange seedling.', 'The label on the pot says "NEXT YEAR\'S GYM."'] },
    ],
    exit(nx, ny) { if (ny >= 14 && nx >= 5 && nx <= 6) return ['grove', 11, 8]; },
  };
}
// v0.29: Gym 3 (Cape Halcyon, Electric/Flying): a launch control room. Rows of consoles; crew stand at the row ends.
function buildGym3() {
  const m = ['WWWWWWWWWWWW', 'W....RR....W', 'W..........W', 'WCCCC..CCCCW', 'W..........W', 'WR..CCCCCCCW', 'W..........W', 'WCCCCCCC..RW', 'W..........W', 'W..CCCCCCCCW', 'W..........W', 'Wp........pW', 'W..........W', 'W....mm....W'].map(r => r.split(''));
  return {
    name: 'CAPE HALCYON GYM', indoor: true, quiet: true, MW: 12, MH: 14, map: m, route: null, start: [5, 12],
    signs: [], buildings: [],
    npcs: [['boy', 2, 12, () => ['juno', 'rigel', 'lyra'].every(k => beaten.includes(k)) ? ['The launch director is polling the room...', 'Propulsion: GO. Guidance: GO. Crew: ...GO.', 'You are GO for VEGA!'] : ['Gym guide here! VEGA uses ELECTRIC and FLYING types.', 'Her team hits hard and fast. Talk to the launch crew for tips, then weave through the consoles to reach her!']]], // once her crew is beaten: the go poll
    exit(nx, ny) { if (ny >= 14 && nx >= 5 && nx <= 6) return ['cape', 21, 7]; },
  };
}
function buildLagoon() {
  // v0.26.7: two tidal creeks cut the shore road; cross by the mangrove boardwalk loops or the west hammock
  // (one-way ledge south). Boardwalk piers end in dead ends.
  const ROWS = [
    'TTTTTTTTTT::TTTTTTTTTTTTTTTTTTTT',
    'TT........::..;~~~~~~~~~~~~~~~~T',
    'TT.,,,,,..::..;~MM~~~~~~MM~~~~~T',
    'TT.,,,,,..::..;~M~~~~~~~~M~~~~~T',
    'TT.,,YY,..::..;BBBBBBBBB~~~~~~~T',
    'TT.,,,,,..::..;B~~~~~~~B~~MM~~~T',
    'TT........::..;B~MM~~~~B~~~M~~~T',
    'TTTTTT....::..;B~M~~~~~BBBBB~~~T',
    'TT,,,,,...::..;B~~~~~~~~~~~B~~~T',
    'TT,,~~,...::..;B~~~MM~~~~~~B~~~T',
    'TT,~~~,...:::::B~~~M~~~BBBBBBB~T',
    'TT,,~,,...::..;B~~~~~~~B~~~~~B~T',
    'TT,,,,,...::..;BBBBBBBBB~MM~~B~T',
    'TT........::..;~~~~~~~~B~M~~~B~T',
    'TTTTT..~~~~~~~~~~MM~~~~B~~~~BB~T',
    'TT,,,,.~~~~~~~~~~M~~~~~B~~~~B~~T',
    'TT,,,,....::..;~~~~~~~~BBBBBB~~T',
    'TT,,YY....::..;~~~~~~~~B~~~~~~~T',
    'TT,,,,,,..::..;;;~~~~MMB~~~~~~~T',
    'TT,,,,,,..::....;~~~~M~B~~~~~~~T',
    'TTTTTT,,..::....;~~~~~~B~MM~~~~T',
    'TT........::....;BBBBBBB~~M~~~~T',
    'TT.,,,,...::::::BB~~~~~B~~~~~~~T',
    'TT.,,,,...::....;B~MM~~BBBBBB~~T',
    'TT.,,,,...::....;B~M~~~B~~~~B~~T',
    'TT........::....;B~~~~~B~MM~B~~T',
    'TT..TTTTT.::....;BBBBBBB~M~~B~~T',
    'TT..TTTTT.::....;~~~~~~~~~~~B~~T',
    'TT,,,,,,..::....;~~~MM~~BBBBB~~T',
    'TT,,,,,,..::....;~~~M~~~B~~~~~~T',
    'TT,,YY,,..::....;~~~~~~~B~~MM~~T',
    'TT,,,,,,..::....;BBBBBBBB~~M~~~T',
    'TT,,,,,,..::....;;~~~~~~B~~~~~~T',
    'TTLLLLL~~~~~~~~~~;~~MM~~B~~MM~~T',
    'TT.....~~~~~~~~~~;~~M~~~B~~~M~~T',
    'TT.,,,,...::.....;~~~~~~B~~~~~~T',
    'TT.,,,,...::::::::BBBBBBBBB~~~~T',
    'TT.,,YY...::.....;~~~~~~~~B~~~~T',
    'TT.,,,,...::.....;~MM~~~~~B~MM~T',
    'TT........::.....;~M~~~~~~B~M~~T',
    'TTTT..TTTT::.....;~~~~BBBBB~~~~T',
    'TT,,,,....::.....;~~~~B~~~~~~~~T',
    'TT,,,,....::.....;~~~~B~~MM~~~~T',
    'TT,,YY....::.....;~~~~B~~M~~~~~T',
    'TT........::.....;;~~~BBBBB~~~~T',
    'TT.*......::.....;;~~~~~~~~~~~~T',
    'TT........::.....;;;~~~~~~~~~~~T',
    'TTTTTTTTTT::TTTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length; fillMap = m;
  m[8][16] = 'B';                                                                    // one-plank viewing step off the first loop
  m[3][14] = 'N'; m[20][15] = 'N';                                                   // notice posts: shore road, tour landing
  return {
    name: 'GLOWWATER LAGOON', MW: W, MH: H, map: m, route: 'lagoon', start: [10, 46], glow: true,
    signs: [
      { x: 12, y: 43, text: ['GLOWWATER LAGOON', 'NORTH: Cape Halcyon   SOUTH: Grovepoint'] },
      { x: 12, y: 2, text: ['NORTH: CAPE HALCYON', 'Cross the bridge to the Space Coast.'] },
      { x: 13, y: 9, text: ['LAGOON BOARDWALK', 'Mangroves, seagrass and over 2,000 kinds of animals.'] },
      { x: 24, y: 45, text: ['FUTURE SITE OF LAGOON HEIGHTS', 'Waterfront homesites, selling fast!', 'Every lot dry at low tide.'] },
    ],
    buildings: [],
    npcs: [ // lines change after dark and with the season (what glows: Jun-Sep, October, Nov-May)
      ['elder', 13, 8, () => altLines(['On summer nights tiny GLOWMOTE make every ripple flash blue.', 'In the cool months COMBGLIM drift in and shimmer like rainbows.'], [
        { when: { hours: [18, 20] }, lines: ['When a rocket goes up at dusk,', 'the smoke catches the last of the sunlight.', 'It blooms over the lagoon like a giant COMBGLIM.', 'The real ones get jealous.'] },
        { when: { night: true, months: [6, 7, 8, 9] }, lines: ['There. See it? Every ripple, blue.', 'That\'s GLOWMOTE. Millions of them, thinking one thought.'] },
        { when: { night: true, months: 10 }, lines: ['October: blue sparks AND rainbows.', 'GLOWMOTE and COMBGLIM, both at once. Only this month.'] },
        { when: { night: true }, lines: ['Cold water tonight. That shimmer is COMBGLIM.', 'Scoop one up and it turns to clear glass. Put it back.'] },
      ], 'lagoon-elder')],
      ['boy', 16, 25, () => altLines(['MANAWEE graze the seagrass right under this boardwalk.', 'Slow down when you see one!'], [
        { when: { night: true }, lines: ['Shh. A MANAWEE is sleeping right under us.', 'Hear it humming? Mom says that\'s how they snore.'] },
        { when: { months: [11, 12, 1, 2, 3] }, lines: ['There\'s a warm outflow by the power plant.', 'In winter the MANAWEE crowd round it.', 'Best hot tub on the coast, and they never pay the bill.'] },
      ], 'lagoon-boy')],
      ['sailor', 7, 13, () => altLines(['Everyone says buy land, they aren\'t making any more of it.', 'Then what do they think my dredge does all day?'], [
        { when: { night: true }, lines: ['Dredge is off for the night.', 'Too many little lights in the water.', 'Feels rude to churn them up.'] },
      ], 'lagoon-dredge'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [6, 22] }) }],
      ['hiker', 14, 21, ['Glowing water? I\'ll want a proper study.', 'Controls. A second lagoon to compare.', 'CAPTAIN LOU says his tour is the best on the coast.', 'Well, obviously. Everyone knows that.'], undefined, { still: true, dir: 'right', when: () => cond({ hours: [7, 20] }) }],
      ['daytripper', 14, 23, () => altLines(['First night tour!', 'CAPTAIN LOU says keep your hands in the boat.', 'Then he says stir the water with your hand. I\'m confused.'], [
        { when: { weather: 'rain' }, lines: ['Rain on a glow tour. Every drop lights up when it lands!'] },
        { when: { quest: 'crate_lagoon', chance: 0.5 }, lines: ['CAPTAIN LOU handed out oranges on the boat.', 'Real GROVEPOINT oranges! I ate three.'] },
      ], 'lagoon-tourist'), undefined, { when: () => cond({ hours: [19, 23] }) && (() => isNight())(), still: true, dir: 'up' }],
      ['watcher', 16, 8, () => altLines(['For a hundred years they called the VICEROY a copycat.', 'A harmless pretender.', 'Then someone finally checked with the birds.', 'Every bit as bitter as the real thing!'], [
        { when: { night: true }, lines: ['Butterflies roost at night. So should I, really.', 'But the VICEROY SOCIETY never misses a glow.'] },
      ], 'lagoon-butterflies'), undefined, { still: true, dir: 'right', when: () => cond({ hours: [7, 22] }) }],
      ['keeper2', 6, 6, () => altLines(['I paint the lagoon every day. It never sits still.', 'The water, I mean. The ROOTWADE never move.'], [
        { when: { night: true }, lines: ['You can\'t paint the glow. I\'ve tried.', 'It just looks like blue paint.'] },
        { when: { weather: 'rain' }, lines: ['Rain makes the colors run. Today I\'m painting the rain.'] },
      ], 'lagoon-artist'), undefined, { when: () => cond({ hours: [7, 21] }) }],
      ['beach', 8, 39, () => altLines(['I\'m counting MANAWEE. Four so far.', 'One of them might be a log.'], [
        { when: { night: true }, lines: ['Mom says I can stay till the glow comes up. Then bed.'] },
      ], 'lagoon-counter'), undefined, { when: () => cond({ hours: [7, 21] }) }],
      ['bugkid', 13, 18, () => altLines(['ROOTWADE walk on their roots! I tried it.', 'I fell in.'], [
        { when: { weather: 'sun' }, lines: ['Too hot! Even the POUCHBILL are just floating.'] },
      ], 'lagoon-bugkid'), undefined, { when: () => cond({ hours: [8, 19] }) }],
    ],
    reads: [
      { x: 14, y: 3, text: ['LAGOON FISH FARMERS: MINUTES', 'Motion: everyone buys a water filter. Agreed by all.', 'Order of who buys first: no agreement.', 'Lagoon a little greener than last year: noted.', 'Others should go first: agreed by all.', 'Coffee: fine.', 'Hold the same meeting next year: carried.'] },
      { x: 15, y: 20, text: ['CAPTAIN LOU\'S GLOW TOURS', 'Nightly from dusk, off the boardwalk.', 'JUN-SEP: GLOWMOTE. NOV-MAY: COMBGLIM.', 'OCTOBER: both!'] },
    ],
    exit(nx, ny) {
      if (ny >= H && nx >= 10 && nx <= 11) return ['grove', nx + 6, 0];
      if (ny < 0 && nx >= 10 && nx <= 11) return ['cape', nx + 5, AREAS.cape.MH - 1];
    },
  };
}
// v0.27 Route 6, CITRUS RIDGE (Lake Wales Ridge orange groves). Built to the Thornwild standard: no through road.
// East-west you either weave the orchard rows, or drop off the ledges into the south scrub and loop round.
// The north strip is cut by a thicket; the west dunes ledge down onto the Bigwater road (closed for now).
function buildRidge() {
  const ROWS = [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT.,,,,,,,,,......TT....,,,,,,,,,,............TT',
    'TT..........RR....TT..............RRR.........TT',
    'TT.,,,,,,,,,,,....TT.................,,,,,,,..TT',
    'TT,,,,,,,,,,,,OOOOOOOOOOOOOOOO..OO...,,,~~,,..TT',
    'TT,,RR,,,,,,,,O.........,,,,,....O...,,~~~~,..TT',
    'TT,,RR,,,,,,,,O.........,,,,,....O...,,~~~~,..TT',
    'TT,,,,,,,,,,,,OO..OOOOOOOOOOOOOOOO...,,~~~~,..TT',
    'TT,,,,,,,RR,,,.,,,,,,............O...,,,,,,,..TT',
    'TT,,,,,,,,,,,,.,,,,,,............O............TT',
    'TT,,,,,,,,,,,,OOOOOOOOOOOOO..OOOOO............TT',
    'TTLLLL..LLLLLLO.*........O...,,,.O............TT',
    ':::::::::::::.O....,,,O..O...,,,.O..::::::::::::',
    ':::::::::::::.O....,,,O......,,,.O..::::::::::::',
    'TT;;;;;;;;;;;;O.............*....O............TT',
    'TT;;;;;;;RR;;;OOOO..OOOOOOOOOOOOOO.,,,,,,,,,TTTT',
    'TT;;;,,,;;;;;;O.....,,,,,,,........,,,,,,,,,TTTT',
    'TT;;;,,,;;;;;;O.....,,,,,,,........,,,,,,,,,TTTT',
    'TT;;;;;;;;;;;;OOOOOOOOOOOOOOOO..OO.,,,,,,,,,TTTT',
    'TT;;;;;;;;;;;;..........T..........,,,,,,,,,TTTT',
    'TTLLLLLLLLL..LLLLLLLLLLLLLLLLLLLLL..........TTTT',
    'TT,,,,,,,,,,,,T;;;;;;;;;;;;;;;;;;;LLLLLLLLLLTTTT',
    'TT.,,,,,,,,,,,T;;;;;;;;;;;;;;;;;;;;;;;;;;;;;..TT',
    'TT,,,,,,,,,,,,T,,,,,,,,,,,RR,,,,;;;;;;;;;;;;..TT',
    'TT,,,,,,,,,,,,T,,,TT,,,,,,RR,,,,;;;;;;;;;;;;..TT',
    'TT,,,,,,,,,,,,,,,,TT,,,,,,,,,,,,;;;;;;;;;;;;..TT',
    'TT,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,;;;;;;;;;;;;..TT',
    'TTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length;
  return {
    name: 'CITRUS RIDGE', MW: W, MH: H, map: m, route: 'ridge', start: [44, 13],
    signs: [
      { x: 44, y: 12, text: ['ROUTE 6: CITRUS RIDGE', 'WEST: Bigwater   EAST: Grovepoint'] },
      { x: 3, y: 15, text: ['WEST: BIGWATER', 'The road washed out in the last storm. (Coming soon!)'] },
      { x: 29, y: 4, text: ['RIDGE GROVE', 'Pickers only between the rows. Mind the bees!'] },
      { x: 5, y: 27, text: ['SOUTH: BONE VALLEY PITS', 'Old phosphate diggings and fossil beds.'] },
      { x: 33, y: 3, text: ['RIDGE SUMMIT. Elevation: about three hundred feet.', 'Climbers are asked to sign the register.'] },
    ],
    buildings: [],
    npcs: [
      ['elder', 36, 10, () => { const base = ['This ridge was an island once, when the sea was higher.', 'The sand underfoot is old beach. That is why the oranges love it.'];
        return altLines(base, [
          { when: { months: [12, 1, 2], hours: [5, 9] }, lines: ['Frost on the low groves this morning. Not a speck up here.', 'Cold air runs downhill, like water. The ridge stays warm.'] },
          { lines: base.concat(['There\'s a grove town south of here called FROSTPROOF.', 'They named it that to sell land. Nobody asked the frost.']) },
        ], 'ridge-elder'); }],
      ['bugkid', 8, 26, () => altLines(['RINDLET roll off the trees when they are ripe.', 'If one bumps you, it means it likes you!'], [
        { when: { night: true }, lines: ['At night the GLIMMOTH come out over the rows.', 'I counted nine from my porch. Then I fell asleep.'] },
        { when: { weather: 'rain' }, lines: ['RINDLET love puddles. They roll right through them.', 'Then they roll into me. Muddy!'] },
      ], 'ridge-bugkid')],
      // the survey-taker: on the ridge until the third badge
      ['clerk', 36, 25, () => altLines(['I\'m surveying hikers on CITRUS RIDGE.', '96% say the view is lovely.', 'The other 4% say they\'re a SKINKLET.', 'I didn\'t even print that box.', 'Every survey I run, same 4%.', 'I\'m starting to think it\'s the same SKINKLET.'], [
        { when: { weather: 'rain' }, lines: ['Rain kept most people home today.', 'The 4% still turned up.', 'They all say they\'re a SKINKLET.', 'I didn\'t even print that box.', 'Every survey I run, same 4%.', 'I\'m starting to think it\'s the same SKINKLET.'] },
      ], 'ridge-nell'), undefined, { when: () => cond({ hours: [9, 17] }) && (() => nellStop() === 'ridge')(), still: true, dir: 'down' }],
      ['grower', 43, 11, () => altLines(['Grovepoint says it\'s all a "misunderstanding."', 'Course they do. That\'s exactly what you\'d say,', 'if you were the ones taking the water.'], [
        { when: { weather: 'rain' }, lines: ['Rain! Every grower on the ridge is smiling today.', 'Even me.'] },
      ], 'ridge-water'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [7, 19] }) }],
      ['elder', 30, 17, () => altLines(['My grandfather planted these rows dead straight.', 'They looked grand on the county map.', 'First crop was a marvel. The second never did as well.', 'Trees don\'t read maps.'], [
        { when: { months: [12, 1, 2, 3], chance: 0.5 }, lines: ['Harvest time. The whole ridge smells like a juice stand.'] },
      ], 'ridge-rows'), undefined, { when: () => cond({ hours: [7, 19] }) }],
      ['watcher', 26, 3, () => altLines(['Look at the hind wing.', 'A VICEROY has a black line across it. A MONARCH, none.', 'So the pretender is the only one with the line.', 'Make of that what you will.'],
        [{ lines: ['The butterflies come up the ridge in the morning.', 'The sun reaches the hilltop first. They know it.'] }], 'ridge-wings'), undefined, { when: () => cond({ hours: [7, 19] }) }],
      ['grower', 32, 4, () => altLines(['Listen at a hive in spring. A new queen toots,', 'and queens still in their cells quack back.', 'Rival claimants, every one.', 'Only one of them gets the throne.'], [
        { when: { months: [3, 4], chance: 0.5 }, lines: ['Hear that? Spring. The hives are fit to burst.'] },
      ], 'ridge-hives'), undefined, { still: true, dir: 'left', when: () => cond({ hours: [7, 19] }) }],
      ['hiker', 17, 3, () => altLines(['A runaway prince once hid in this oak from the soldiers,', 'or so they say.', 'My cousin in GROVEPOINT swears it was her oak.', 'That prince got around.'],
        [{ lines: ['Best shade on the ridge, under this oak.', 'The pickers eat lunch here. I come early for a spot.'] }], 'ridge-oak'), undefined, { still: true, dir: 'right', when: () => cond({ hours: [7, 19] }) }],
      ['picker', 18, 15, () => altLines(['Break time.', 'Sit in the shade between the rows. The ridge goes quiet.'], [
        { when: { weather: 'sun' }, lines: ['Hot one. Even the SKINKLET are diving under the sand.'] },
        { when: { quest: 'crate_cape', chance: 0.4 }, lines: ['JUNE\'s juice made it all the way to the Cape?', 'She\'ll be telling us about it for a month.'] },
        { when: { months: [12, 1, 2] }, lines: ['Peak season. IDA picks twice as fast as me.', 'Don\'t tell her I said that.'] },
        { when: { months: [6, 7, 8, 9] }, lines: ['Summer is slow on the ridge. Hot, and nothing to pick.', 'We mend ladders and nap.'] },
      ], 'ridge-picker'), undefined, { when: () => cond({ hours: [6, 18] }) }],
      ['engineer', 5, 15, () => altLines(['The BIGWATER road washed out clean.', 'We\'re waiting on gravel. And trucks. And weather.'], [
        { when: { weather: 'rain' }, lines: ['Rain again. This is how it washed out the first time.'] },
      ], 'ridge-crew'), undefined, { still: true, dir: 'left', when: () => cond({ hours: [7, 18] }) }],
    ],
    reads: [
      { x: 26, y: 11, text: ['A ribbon is tied round this tree. A tag: "MINE. - IDA"'] },
    ],
    exit(nx, ny) {
      if (nx >= W && ny >= 13 && ny <= 14) return ['grove', 0, ny];
      if (nx < 0) return 'The BIGWATER road washed out in the last storm. (Coming soon!)';
      if (ny >= H && nx >= 6 && nx <= 7) return ['bone', nx, 0];
    },
  };
}
function roomsNorth() { // rooms along the Beachline, River Road, Spirit Camp and the Old Fort
  AREAS.spirit_parlor = spiritParlour();
  AREAS.fort_casemate = fortCasemate();
}
// v0.30 BEACHLINE (Route 8, real anchor: SR 528 scrub and pastures west of the Space Coast). South: Cape Halcyon.
// North (Starlight City) closed for now. Two fenced pastures, a power-line scrub with a one-way ledge onto the
// tortoise sandhill, a palmetto maze with a hidden pocket, and a pond loop with a ledge back to the road.
function buildBeachline() {
  const ROWS = [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    '::..............::.,,,,,,,,,,,,,TT',
    '::FFFFFFFFFFFF..::.,,,,,,,,,,Y,,TT',
    'TTF,,,,,,,,,,F..::.,,,,,,,,,,,,,TT',
    'TTF,R,,,,,,,,F..::.,R,,,R,,,R,,RTT',
    'TTF,,,,,,~~~,F..::....,,,,,,,,,,TT',
    'TTF,,,,,,~~~,...::.,,,,,,,,,,,..TT',
    'TTF,,,,,,,,,,...::.,,,YY,,,,,,..TT',
    'TTF,,,,,,,,,,F..::.,,,,,,,Y,,,,,TT',
    'TTF,,,,,,,,,,F..::.,,,,,,,,,,,,,TT',
    'TTFFFFFFFFFFFF..::..............TT',
    'TT...:::::::::::::......,,......TT',
    'TT...:::::::::::::......,,...YY.TT',
    'TT,,,::,,,,,,,,YYYLLLLLLLLLLLLLLTT',
    'TT,,,::,,,,,,,,YYY;;;;;;;;;;;;;;TT',
    'TT,,,::YYYYYYYYYYY;;;;;;;;;;;R;;TT',
    'TTYYY::,,,,,,,,YYY;;R;;;;;;;;;;;TT',
    'TT,,,::,,,,,,,,YYY;;;;;;;R;;;;;;TT',
    'TT,,,::YYY,,YYYYYY;;;,,,;;;;;;;;TT',
    'TT,,,::,,,,,,,,...;;;,,,;;,,,;;;TT',
    'TT,,,::,,,,,,,,...;;;;;;;;,,,;R;TT',
    'TT,,,::YYYYYYYYYYY;;;;R;;;,,,;;;TT',
    'TTY,Y::,,,,,,,,YYY;;;;;;;;;;;;;;TT',
    'TT,,,::,,,,,,,,YYY;;;;;;;;;R;;;;TT',
    'TT,,,::YYYYY,YYYYY;,,;;;;;;;;;;;TT',
    'TT.,,::,,,,,,,,YYY;,,;;;;;;;;;;;TT',
    'TT,,,::,,,,,,,,YYY;;;;;;;;;;;;;;TT',
    'TT...:::::::::::::..............TT',
    'TT...:::::::::::::TTTT..TTTTTTTTTT',
    'TT..............::..............TT',
    'TTFFFFFFFFFFF.YY::.,,,,,,,,,,,,,TT',
    'TTF,,,,,,,,,F.YY::.,,,~~~~~~~,,,TT',
    'TTF,,,,,,,,,F.YY::.,,,~~~~~~~,,,TT',
    'TTF,,,RR,,,,F.YY::.,,,~~~~~~~,,,TT',
    'TTF,,,RR,,,,....::.,,,~~~~~~~,,,TT',
    'TTF,,,,,,,,,....::.,,,~~~~~~~,,,TT',
    'TTF,,,,,,,,,F...::.,,,,,,,,,,,,,TT',
    'TTF,,,,,,,,,F...::.,,,,,,,,,,,,,TT',
    'TTFFFFFFFFFFF...::.,,,,,,,,,,,,,TT',
    'TT,,,,,,,,,,,,,,::LLLLLLLLLLLLLLTT',
    'TT,,,,,,,,,,,,,,::::::::::::::::::',
    'TTTTTTTTTTTTTTTT::::::::::::::::::',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length;
  return {
    name: 'BEACHLINE', MW: W, MH: H, map: m, route: 'beachline', start: [32, 41],
    signs: [
      { x: 30, y: 40, text: ['ROUTE 8: BEACHLINE', 'WEST: Starlight City   EAST: Cape Halcyon'] },
      { x: 18, y: 2, text: ['WEST: STARLIGHT CITY', 'The highway is open. Drive safe!'] },
      { x: 14, y: 6, text: ['PALMETTO RANCH', 'Please close the gate behind you. The cattle wander.'] },
      { x: 18, y: 28, text: ['GOPHER TORTOISE SANDHILL', 'Protected burrows. Look, but do not dig!'] },
      { x: 14, y: 9, text: ['The name on the mailbox has been painted over.', 'More than once.', 'Underneath, very faintly: \'MAC...\''] },
    ],
    buildings: [],
    npcs: [
      ['ranger', 15, 4, () => altLines(['The highway crews finally packed up.', 'STARLIGHT CITY is just west of here. Enjoy the lights!'], [
        { when: { weather: 'rain' }, lines: ['In the rain, everybody slows down for about a mile.', 'Then they forget.'] },
        { when: { badges: 4, chance: 0.25 }, lines: ['Four badges! You\'ve walked this road more than I have.', 'And I patrol it.'] },
        { when: { night: true }, lines: ['Quiet out here at night. Just the power lines humming.', 'And something in the pasture, chewing.'] },
        { lines: ['Storm coming?', 'Watch the all-night diner by the highway.', 'Short menu, start worrying. Lights off? Time to go.'] }], 'beachline-ranger')],
      ['elder', 8, 29, () => altLines(['One tortoise burrow can house hundreds of other creatures.', 'Snakes, frogs, owls... the tortoise lets them all in.'], [
        { when: { weather: 'rain' }, lines: ['Rain fills up the low burrows.', 'So everybody crowds into the high ones.', 'The tortoise never says a word.'] },
        { lines: ['A BURROWEE digs a new burrow every year or so.', 'The old ones never stay empty long.', 'Somebody always moves in.'] }], 'beachline-elder')],
      ['girl', 24, 41, () => altLines(['No beach out here, huh? Everyone asks.', 'It\'s called BEACHLINE because it\'s the line from STARLIGHT CITY out to the beaches.', 'Folks drive it every weekend. The scrub is just what you pass on the way!'], [
        { when: { dow: [0, 6], hours: [7, 11] }, lines: ['Here they come!', 'Half of STARLIGHT CITY, off to the beaches.', 'Tonight they\'ll all drive back, pink as shrimp.'] }], 'beachline-girl')],
      ['boy', 31, 12, () => altLines(['The ospreys here nest on top of the power poles!', 'When a storm rolls in, their feathers stand straight up.'], [
        { when: { weather: 'rain' }, lines: ['Look up at the poles! Feathers up, every one.', 'I told you. Nobody ever believes me.'] }], 'beachline-boy')],
      ['elder', 18, 39, () => altLines(['BEACHLINE? Bah.', 'When they built this road it was the BEE LINE.', 'Straight as a bee flies, out to the coast.', 'Then they renamed it for the tourists.'], [
        { lines: ['I used to count the cars. A dozen a day, back then.', 'Now I count the gaps between them. Fewer every year.'] }], 'beachline-oldtimer'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [7, 19] }) }],
      ['drover', 14, 8, beachDrover, undefined, { still: true, when: () => cond({ hours: [6, 20] }) && (() => [flags.roy_c, flags.roy_m, flags.roy_i].filter(Boolean).length >= 2 || badges.length >= Object.keys(BADGES).length)() }],
      ['grower', 14, 10, () => altLines(['See those cows way out there?', 'From here they look about the size of mice.', 'Fella told me that pasture\'s worth a thousand an acre now.', 'Same cows. Same grass.'], [
        { when: { weather: 'rain' }, lines: ['Rain\'s good for the grass, and the cows know it.', 'Look at \'em out there. Happy as anything.'] }], 'beachline-fence'), undefined, { still: true, dir: 'left', when: () => cond({ hours: [7, 19] }) }],
      ['keeper2', 7, 8, () => altLines(['My mare SORREL won\'t set hoof in a field with molehills.', 'Smart girl. Her kind learned that lesson a long time ago.'], [
        { when: { night: true }, lines: ['SORREL\'s asleep on her feet out there.', 'I\'m about to do the same.'] }], 'beachline-mare'), undefined, { still: true, dir: 'right', when: () => cond({ hours: [6, 21] }) }],
      ['hiker', 31, 7, () => altLines(['When I was ten, some grown-ups crowned me king.', 'It was a mix-up. A big one.', 'After that I turned the spit in a big kitchen.', 'Now I keep the hawks. Much nicer.'], [
        { when: { weather: 'rain' }, lines: ['The hawks don\'t mind the rain.', 'I mind it for them. Somebody has to.'] }], 'beachline-hawks'), undefined, { still: true, dir: 'up', when: () => cond({ hours: [7, 19] }) }],
      ['ranger', 21, 25, () => altLines(['How many burrows on this hill?', 'I guessed 300 and wrote it down before I counted.', 'Real count: 280.', 'A made-up number on paper beats no number at all.'], [
        { lines: ['The BURROWEE here are the size of cookies.', 'Their burrows go down farther than I can see.', 'Nobody knows how far.'] }], 'beachline-count'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [7, 19] }) }],
      ['clerk', 18, 3, ['Do you drive the BEACHLINE for the beaches?', 'Yes: 61%. For the scrub: 35%.', '"I am a SIGNIT": 4%. I didn\'t print that box either.'], undefined, { still: true, dir: 'left', when: () => cond({ hours: [9, 17] }) && (() => nellStop() === 'beachline')() }],
      ['artist', 27, 11, () => altLines(['Out here you can see the stars.', 'In STARLIGHT CITY you can\'t see a single one. I checked.'], [
        { lines: ['Out here the stars come right down to the scrub.', 'Watch the horizon. Sometimes one moves. That\'s a rocket.'] }], 'beachline-stars'), undefined, { still: true, dir: 'up', when: () => isNight() }],
      ['engineer', 3, 13, () => altLines(['The crew packed up last week.', 'I stayed to fetch the orange barrels.', 'The SIGNIT keep moving them. I\'ve been here a while.'], [
        { when: { weather: 'rain' }, lines: ['No road work in the rain.', 'So I sit here and watch the SIGNIT point at things.'] }], 'beachline-barrels'), undefined, { when: () => !isNight() }],
    ],
    exit(nx, ny) {
      if (nx >= W && ny >= 41 && ny <= 42) return ['cape', 0, ny - 29];   // v0.42 (Rob): Cape's WEST road (Starlight is due west)
      if (nx < 0 && ny >= 2 && ny <= 3) return ['starlight', AREAS.starlight.MW - 1, ny + 18];   // v0.46: Starlight City open
    },
  };
}
// the ranch hand at the PALMETTO RANCH gate: a new line on each of the first talks, then they take turns daily
function beachDrover() {
  const L = [
    ['There\'s a fellow in a book who puts it best:', 'his foot on his native heath, and his name his own.', 'Mine? Well. Call me ROY.'],
    ['Folk call me ROY. In the old tongue it only means \'red.\'', 'Can\'t imagine why they picked it.'],
    ['Long arms? Aye.', 'I can tie my boot laces standing up straight.', 'Handy for a drover. Handier for the top shelf.'],
    ['Up north the old cattle were black, you know.', 'Only the drovers were red.', 'In the old days, a drover kept your herd safe,', 'for a small fee.', 'Odd how herds went missing when nobody paid it.'],
  ], s = flagCount('beachline_roy');
  flags.roy = 1;
  if (s < L.length) { flags.beachline_roy = s + 1; return L[s]; }
  return dayPick('beachline-roy', L.slice(1));
}

// launch range events: launchTick runs every world frame, launchDraw after the world is drawn, launchGlow outdoors after the night
// tint and the weather (what gives light stays bright), launchNotice gives lines for notice boards
function launchTick(dt) { launchStep(dt); }
function launchDraw() { launchPaint(); }
function launchGlow() { launchShine(); }
function launchNotice() { return launchNoticeLines(); }
// v0.31 LAUNCH RANGE (dead end east of Cape Halcyon; real anchor: Cape Canaveral pads + Mosquito Lagoon). Opens with the
// LIFTOFF BADGE (so gym 3's far-away species stay uncatchable until you beat Vega). Two fenced pads, crawlerway,
// scrub fields with ledges, lagoon beach with a sandbar pocket; the lagoon glows at night.
function buildLaunch() {
  const ROWS = [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT..FFFFFFFFFFFF,,,.~~~~~~~~~~~~~~TT',
    'TT..F::::::::::F,,,.~~~~~~~~~~~~~~TT',
    'TT..F::::RR::R:F,,,.~~~~~~~~~~~~~~TT',
    'TT..F::::RR::::F,,,;;;;;;;;;~~~~~~TT',
    'TT..F::::::::::F,,,,,,,,,;;;~~~~~~TT',
    'TT..F::::::::::F,,,,,,,,,;;;~~~~~~TT',
    'TT..F::::::::::FLL,,YY,,,;~~~~~~~~TT',
    'TT..FFFFF::FFFFF..,,,,,,,;~~~~~~~~TT',
    'TT,,,,,,.::.......,,,,,,,;~~~~~~~~TT',
    'TT,,,,,,.::.......LLLL,,,;;;~~~~~~TT',
    '::::::::::::::::::....,,,;;;;;;~~~TT',
    '::::::::::::::::::....,,,;;;~;;~~~TT',
    'TT..............::....,,,;;;~~~~~~TT',
    'TT,,,,,,,,,,....::.......;;;~~~~~~TT',
    'TT,,,,,,,,,,...FFFFFFFFFF;;;~~~~~~TT',
    'TT,,RR,,,,,,...F::::::::F;;;~~~~~~TT',
    'TT,,RR,,,,,,...F:::RR:::F;;;~~~~~~TT',
    'TT,,,,,,,,,,:::::::RR:::F;;;~~~~~~TT',
    'TT,,,,,,,,,,::::::::::::F;;;~~~~~~TT',
    'TT,,,,,,YY,,...F::::::::F;;;~~~~~~TT',
    'TT,,,,,,,,,,...F::::::::F;;;~~~~~~TT',
    'TT,,,,,,,,,,...FFFFFFFFFF;;;~~~~~~TT',
    'TT,,,,,,,,,,.,,,,,,,,,,,,;;;~~~~~~TT',
    'TT,,,,,,,,,,.,,,,,,,,,,,,;;;~~~~~~TT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length;
  return {
    name: 'LAUNCH RANGE', MW: W, MH: H, map: m, route: 'launch_range', start: [1, 12], glow: true,
    signs: [
      { x: 3, y: 11, text: ['LAUNCH RANGE', 'Authorized crews only. Watch for falling debris!'] },
      { x: 11, y: 10, get text() { return ['PAD A', 'Gantry live. Keep clear of the tower.', 'The white cloud off the tower is the rocket breathing.', 'Super-cold oxygen sighs all day.', ...launchBoardA(), ...(launchPadUp() ? [launchBestView] : [])]; } }, // last page: the live count
      { x: 14, y: 21, get text() { return altLines(['PAD B', 'Scrubbed launch. The tower hums at night.'], [
        { lines: ['PAD B', 'Scrubbed launch. The tower hums at night.', 'Scrub reason: hydrogen leak.', 'Hydrogen leaks through everything, given time.'] },
        { lines: ['PAD B', 'Scrubbed launch. The tower hums at night.', 'Scrub reason: a JAYSKIT family', 'nested on the service arm.', 'The pad will wait.'] }], 'launch-padb').concat(launchPadBSign()); } }, // its one morning is pasted over it
      { x: 18, y: 14, text: ['CRAWLERWAY', 'SPEED LIMIT: 1. Strictly enforced, mostly by physics.'] },
    ],
    buildings: [],
    npcs: [
      ['elder', 24, 14, () => launchTalk(rangeBirder) || altLines(['The lagoon here glows at night, just like Glowwater.', 'Rockets go up, and the water lights up green below them.'], [
        { lines: ['The lagoon here glows at night, just like Glowwater.', 'Rockets go up, and the water lights up green below them.', 'The range keeps people out, so the birds moved in.', 'Best birding on the whole coast', 'is behind a launch fence.'] }], 'launch-elder')],
      ['ranger', 6, 13, () => rangeCount() || altLines(['Badge checked. Welcome to the range, crew!', 'Some of the gear out here wanders off on its own...'], [
        { lines: ['Badge checked. Welcome to the range, crew!', 'Some of the gear out here wanders off on its own...', 'Every part of a crewed rocket is built', '1.4 times stronger than it needs to be.', 'That\'s the rule. My patience is only rated at 1.0.'] },
        { lines: ['A pair of KNOCKLET once pecked', 'two hundred holes in a rocket.', 'Launch waited a month.', 'The fix: plastic owls, balloons with big eyes,', 'and a review board, of course.'] },
        { lines: ['Scrubbed again. Same fishing boat in the hazard area.', 'Lovely fellow. Waves back every time.', 'Never reads the notices.'] }], 'launch-ranger')],
      ['engineer', 8, 11, () => launchTalk('crew') || altLines(['Rollout was at dawn. It rides out lying down,', 'then we stand it up on the pad. Gently.'], [
        { when: { night: true }, lines: ['With a rocket on the pad, the lights stay on all night.', 'From the causeway it looks like a candle.'] },
        { when: { weather: 'sand' }, lines: ['Sand in everything. The rocket is wrapped up tight.', 'I am not.'] }], 'launch-crew'), undefined, { still: true, dir: 'up', when: () => cond({ hours: [6, 21] }) }],
      ['beach', 13, 10, () => launchTalk(rangePhoto) || ['I set my cameras round the pad the night before.', 'They trigger on sound. The rocket takes its own picture.'], undefined, { still: true, dir: 'up', when: () => cond({ hours: [7, 21] }) }],
      ['artist', 26, 18, ['There\'s only so much room in the high, slow orbits.', 'Whoever got a spot first sits on it for free, forever.', 'Land is land, even up there.'], undefined, { still: true, dir: 'right', when: () => cond({ hours: [8, 18] }) }],
      ['picker', 30, 12, () => launchTalk(rangeAngler) || altLines(['The fishing\'s good right up to the fence.', 'Nobody else is allowed this close. More for me.'], [
        { when: { night: true }, lines: ['Cast at night and the line glows all the way down.', 'The fish don\'t mind. I think they like it.'] }], 'launch-angler'), undefined, { still: true, dir: 'right' }],
      ['gardener', 13, 23, () => altLines(['Every burrow on the range has a number.', 'I\'m up to 412. The tortoises were here first.'], [
        { when: { weather: 'rain' }, lines: ['Rain brings everybody out of their burrows.', 'Tortoises, snakes, frogs. One burrow, a whole crowd.'] },
        { when: { hours: [11, 15], months: [5, 6, 7, 8, 9] }, lines: ['Too hot for the tortoises at midday.', 'They\'re all home with the fan on. So to speak.'] }], 'launch-tortoise'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [7, 18] }) }],
    ],
    reads: [
      { x: 8, y: 9, text: ['A camera strapped to the fence, aimed at the pad.', 'A tag: "SOUND TRIGGERED. PLEASE DON\'T CLAP."'] },
    ],
    exit(nx, ny) { if (nx < 0 && ny >= 12 && ny <= 13) return ['cape', AREAS.cape.MW - 1, ny]; },
  };
}
// Launch Range: what some of its people say while a launch is on (phases as in launchState)
const launchBestView = 'BEST VIEW: THREE STEPS IN THROUGH THE PAD GATE.', rangeSpot = ['Best view is three steps in through the pad gate.', 'No closer. The tower means it.']; // the climb is above the screen from the sign and the road
function launchPadUp() { const s = launchState(); return !!s.ev && s.ev.pad === 'A' && s.t < 0 && s.phase !== 'scrub'; } // PAD A's rocket waiting on the pad
function rangeCount() { const l = launchTalk('count'); return l && launchPadUp() ? l.concat(rangeSpot) : l; } // the count, and where to stand to see it
const rangeBirder = { flight: ['Watch the water under it!'], after: ['Every bird on the lagoon went up with it.', 'They\'re all coming back down now, complaining.'], final: ['Here it comes. The herons always know first.'] };
const rangePhoto = { count: ['My cameras are set. They trigger on sound.', 'So nobody sneeze.'], final: ['Come on, come on...'], flight: ['YES! Click click click click!'],
  after: ['Got it! Probably. I\'ll know when I pick up the cameras.'], scrub: ['Scrubbed. My cameras will sit out there all night.', 'Lots of lovely pictures of a rocket not going anywhere.'] };
const rangeAngler = { count: ['They\'ll chase the boats off soon.', 'Not me. I\'m on the shore.'], flight: ['Hold your hat!'], after: ['The fish go mad after a launch. Watch this.'] };
// ---------- launches. PAD A flies on most days at a time set by the date (the same for everyone that day); PAD B keeps its
// board. Everything reads the clock through clockNow(). Test override: window.MC_LAUNCH = s puts a PAD A liftoff s seconds
// from now. It is read once and cleared, and the forced count runs on game time, so it plays even with MC_DATE frozen.
// Scenery only: no dialogs, no menus, nothing moves the player; nothing at all indoors, in battle or away from these areas.
const launchView = { launch: 1, cape: .5, lagoon: .35, beachline: .35, beach: .15 }; // outdoor areas that see and hear a launch: loudness
// distant views: where the light rises on screen (x, y), which way people turn, seconds before the sound arrives
const launchFar = { cape: [124, 62, 'right', 5], lagoon: [100, 46, 'up', 7], beachline: [118, 56, 'right', 8], beach: [80, 24, 'up', 13] };
const launchPad = { A: [156, 82], B: [316, 306] }, launchPads = ['A', 'B']; // world px on the range: rocket centre x, base y (on the pad deck)
function launchSlot(d) { // PAD A's liftoff on the day of d, in minutes after midnight, or -1 for no launch that day
  const r = dayRoll('padA', 100, d), t = dayRoll('padA:t', 997, d), am = r >= 16 && r < 27 && !(d.getMonth() === 6 && d.getDate() === 16);
  return r < 16 ? -1 : am ? 400 + t % 220 : 1040 + t % 190; // 16% of days none; 11% a morning (6:40-10:19); the rest early evening (5:20-8:29 PM)
}
const launchScrub = d => dayRoll('padA:s', 14, d) === 0; // now and then the count stops at T-31 seconds
const launchDay = (d, k) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + k);
const launchAt = (d, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m); // m minutes after local midnight on d's date, by the calendar (right on the days the clocks change)
const launchSerial = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; // a day number for d's local date: differences count calendar days
function launchPadB(d) { const m = d.getHours() * 60 + d.getMinutes(); return d.getMonth() !== 6 || d.getDate() !== 16 ? null : m >= 540 && m < 572 ? 'today' : m >= 572 && m < 720 ? 'flew' : null; } // PAD B's one morning, as every board tells it
function launchAgain() { const n = clockNow(), x = launchNext(n, n.getTime() + 36e5), k = x ? launchSerial(x) - launchSerial(n) : -1; // when a scrubbed launch tries again, in words
  return k === 1 ? 'tomorrow' : k > 1 ? `on ${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][x.getDay()]}` : 'another day'; }
function launchFind(now) { // the launch whose day is under way: { pad, at (ms), key, scrub, dusk } from 5 h before liftoff to 2 h after
  const ms = now.getTime(), day = launchDay(now, 0);
  if (now.getMonth() === 6 && now.getDate() === 16) { const at = launchAt(day, 572).getTime(); if (ms >= at - 1920e3 && ms < at + 72e5) return { pad: 'B', at, key: at / 6e4, scrub: false, dusk: false }; }
  const m = launchSlot(day); if (m < 0) return null;
  const at = launchAt(day, m).getTime(); if (ms < at - 18e6 || ms > at + 72e5) return null;
  return { pad: 'A', at, key: at / 6e4, scrub: launchScrub(day), dusk: (m >= 1100 && m <= 1210) || m <= 425 };
}
function launchNext(now, after) { // the next PAD A attempt (Date) later than `after` ms: a day that will scrub still counts until its count stops at T-31 s
  for (let k = 0; k < 14; k++) { const d = launchDay(now, k), m = launchSlot(d), a = m >= 0 && launchAt(d, m).getTime(); if (m >= 0 && a > after && !(launchScrub(d) && now.getTime() >= a - 31e3)) return launchAt(d, m); }
  return null;
}
// the count: the clock holds at T-9:00 for ten planned minutes, so it reads ten minutes less than the time left before T-19:00
const launchClock = t => t < -1140 ? -t - 600 : t < -540 ? 540 : -t;
const launch2 = n => (n < 10 ? '0' : '') + n;
function launchHMS(s) { s = Math.max(0, Math.ceil(s)); return `${s / 3600 | 0}:${launch2((s / 60 | 0) % 60)}:${launch2(s % 60)}`; }
function launchSpan(s) { s = Math.max(0, Math.ceil(s)); const mt = Math.ceil(s / 60), h = mt / 60 | 0, m = mt % 60; // minutes rounded up first, then split
  return s < 60 ? `${s} seconds` : h ? `${h} hour${h > 1 ? 's' : ''}${m ? `, ${m} minute${m > 1 ? 's' : ''}` : ''}` : `${m} minute${m > 1 ? 's' : ''}`; }
function launchWhen(d, now) { // "TONIGHT, 6:47 PM", "TOMORROW, 7:05 AM", "FRIDAY, 6:12 PM"
  const k = launchSerial(d) - launchSerial(now), h = d.getHours(), tm = `${(h + 11) % 12 + 1}:${launch2(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`;
  return `${k === 0 ? (h >= 17 ? 'TONIGHT' : 'TODAY') : k === 1 ? 'TOMORROW' : ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][d.getDay()]}, ${tm}`;
}
// where the day's launch stands right now, for lines and signs: { ev, t, phase, now }. phase: none, stand (rocket on the pad),
// count (the last hour), final (last minute), flight (first 3 minutes), booster (the first stage coming home), after, scrub
let launchEv = null, launchT = -1e9, launchSync = 0, launchShake = 0, launchSnd = 0, launchDrone = 0, launchCues = 0, launchCueKey = null;
function launchState() {
  const now = clockNow(); let ev = launchEv && launchEv.forced != null && time - launchEv.forced < 7200 ? launchEv : launchFind(now);
  const t = !ev ? -1e9 : ev.forced != null ? time - ev.forced : (now.getTime() - ev.at) / 1000;
  const phase = !ev ? 'none' : ev.scrub && t >= -31 ? 'scrub' : t < -3600 ? 'stand' : t < -60 ? 'count' : t < 0 ? 'final' : t < 180 ? 'flight' : ev.pad === 'A' && t >= 420 && t < 540 ? 'booster' : 'after';
  return { ev, t, phase, now };
}
// a person's word on the launch, or null when there is nothing to say (then they say their usual lines). who: a role name
// (count, eager, crew) or { phase: lines }; hold = true leaves them their own lines during the planned hold
function launchTalk(who, hold) {
  const s = launchState(), t = s.t, p = s.phase, B = s.ev && s.ev.pad === 'B', P = B ? 'PAD B' : 'PAD A', left = launchSpan(launchClock(t));
  const L = {
    stand: { count: [`It's on the pad. Liftoff is in ${launchSpan(-t)}.`, 'They light it when the clock runs out. Not a second later.'], eager: [`The rocket's out on ${P}!`, 'You can see it from the range.'], crew: B ? ['A rocket on PAD B. In all my years.'] : ['Ours is on PAD A.', `Fueling starts in ${launchSpan(-t - 3600)}.`] },
    count: { count: t > -1140 && t < -540 ? ['T-minus 9 minutes and holding.', 'It\'s a planned hold. Nobody panic.'] : [`T-minus ${left}.`, 'See the white cloud? It\'s fueled.'], eager: [`T-minus ${left}! I'm not blinking.`], crew: [`T-minus ${left}.`, 'I should be at my console. This is my break.'] },
    final: { count: [`T-minus ${Math.max(1, Math.ceil(-t))}! Watch ${P}!`], eager: ['Shh! Here it comes!'], crew: ['Shh. Final count.'] },
    flight: { count: ['LOOK! Up! There it goes!'], eager: ['It\'s GOING! It\'s really going!'], crew: [B ? 'PAD B! In all my years.' : 'Go, go, go...'] },
    booster: { count: ['Wait for it...', 'BA-BOOM! The first stage is home.'], eager: ['Did you hear the booms? It came back down!'], crew: ['First stage is home. We fly it again next month.'] },
    after: { count: [B ? 'PAD B went up. I don\'t know what to do with myself.' : 'Did you see it? Right on time.'], eager: ['Did you see it?! I want to do it again!'], crew: [B ? 'PAD B flew. Somebody pinch me.' : 'Did you see it? That one was ours.', 'Next one\'s already in the hangar.'] },
    scrub: { count: ['Scrubbed at T-31 seconds.', `They'll try again ${launchAgain()}. So will I.`], eager: ['They stopped the clock. Scrub.', 'I had my whole face ready.'], crew: ['Scrub. The computer saw something it didn\'t like.', 'Good. That\'s its job.'] },
  }[p];
  const r = typeof who === 'string' ? L && L[who] : who[p];
  return r && !(p === 'after' && t > 3600) && !(hold && p === 'count' && t > -1140 && t < -540) ? r : null;
}
// the PAD A sign's last page and the Inn boards' launch notice
function launchBoardA() {
  const s = launchState(), t = s.t, n = s.ev && s.ev.pad === 'A' ? s.ev : null;
  if (n && s.phase === 'scrub') { const nx = launchNext(s.now, s.now.getTime() + 36e5); return ['HOLD AT T-MINUS 0:00:31. SCRUBBED.', `NEXT TRY: ${nx ? launchWhen(nx, s.now) : 'TBD'}.`]; }
  if (n && t < 0) return [t > -1140 && t < -540 ? 'COUNTDOWN: T-MINUS 0:09:00, HOLDING.' : `COUNTDOWN: T-MINUS ${launchHMS(launchClock(t))}.`];
  const nx = launchNext(s.now, s.now.getTime());
  return [n ? `LIFTOFF ${launchWhen(new Date(s.now.getTime() - t * 1000), s.now).split(', ')[1]}. NEXT: ${nx ? launchWhen(nx, s.now) : 'TBD'}.` : `NEXT LAUNCH: ${nx ? launchWhen(nx, s.now) : 'TBD'}.`];
}
function launchPadBSign() { const s = launchState(), pb = launchPadB(s.now);
  return !pb ? [] : ['Pasted over it this morning:', 'LIFTOFF 9:32 AM.', pb === 'flew' ? 'STATUS: All stations nominal.' : `COUNTDOWN: T-MINUS ${launchHMS(launchClock(Math.min(-1, s.t)))}.`]; }
function launchNoticeLines() {
  const s = launchState(), n = s.ev && s.ev.pad === 'A' ? s.ev : null, nx = launchNext(s.now, s.now.getTime()), b = launchDay(s.now, 14);
  const a = n && s.phase === 'scrub' ? `PAD A scrubbed. Next try: ${nx ? launchWhen(nx, s.now) : 'TBD'}.`
    : n && s.t >= 0 && s.t < 7200 ? `PAD A flew at ${launchWhen(new Date(s.now.getTime() - s.t * 1000), s.now).split(', ')[1]}. Next: ${nx ? launchWhen(nx, s.now) : 'TBD'}.`
    : `PAD A: next launch ${nx ? launchWhen(nx, s.now) : 'TBD'}.`;
  const pb = launchPadB(s.now), net = `no earlier than ${launchMon[b.getMonth()]} ${b.getDate()}.`;
  return [a, pb === 'today' ? 'PAD B: LIFTOFF 9:32 AM TODAY.' : pb === 'flew' ? `PAD B flew at 9:32 AM. Next: ${net}` : `PAD B: ${net}`];
}
// ----- per frame (launchTick): keep the day's launch in step, count it, sound it, turn heads. Cheap when nothing is near.
function launchStep(dt) {
  if (window.MC_LAUNCH != null) { const s = +window.MC_LAUNCH; window.MC_LAUNCH = null; if (s === s) launchEv = { pad: 'A', forced: time + s, key: Date.now(), scrub: false, dusk: false }; launchSync = 0; }
  launchShake = 0;
  const ms = performance.now(); if (ms - launchMs > 1000 || areaName !== launchIn) launchSync = 0; launchMs = ms; launchIn = areaName; // after a pause or in a new area, read the clock again now
  const v = launchView[areaName]; if (!v || AREA.indoor) { launchSync = 0; return; }
  if (launchEv && launchEv.forced != null) { launchT = time - launchEv.forced; if (launchT > 7200) launchEv = null; }
  else if ((launchSync -= dt) <= 0) { launchSync = 1; const now = clockNow(); launchEv = launchFind(now); launchT = launchEv ? (now.getTime() - launchEv.at) / 1000 : -1e9; }
  else if (launchEv) launchT += dt;
  const ev = launchEv; if (!ev || launchT < -10 || ev.scrub) { launchUnwatch(); return; }
  if (launchCueKey !== ev.key) { launchCueKey = ev.key; launchCues = 0; if (ev.forced != null) ev.dusk = launchDusk(); }
  const t = launchT, far = launchFar[areaName], [px, py] = launchPad[ev.pad];
  const dist = far ? 0 : Math.hypot(player.x * TS + 8 - px, player.y * TS + 8 - py) / TS, ts = t - (far ? far[3] : dist / 40); // sound arrives later from far away
  if (t >= 0 && t < 80 && flags.launch_last !== ev.key && launchClear() && launchTrue(ev)) { const fresh = journalLaunch(ev); flags.launch_last = ev.key; if (fresh || ev.forced != null) flags.launch_seen = flagCount('launch_seen') + 1; } // witnessed: outdoors, in sight, while the rocket or its light is still climbing
  // the rumble: a low drone and a crackle, built up and let down; a whump at ignition; the double boom when the first stage lands
  if (ts >= -3 && ts < 45) {
    const env = (ts < 0 ? .4 : ts < 6 ? .4 + ts * .1 : ts < 18 ? 1 : 1 - (ts - 18) / 27) * v, near = !far;
    if (!(launchCues & 1)) { launchCues |= 1; if (ts < -1) tone(70, .7, 'sawtooth', .05 * v, 0, 38); }
    if ((launchDrone -= dt) <= 0) { launchDrone = .4; tone(near ? 36 + Math.random() * 8 : 30 + Math.random() * 5, .6, 'sawtooth', .045 * env, 0, 27); }
    if ((launchSnd -= dt) <= 0) { launchSnd = near ? .06 + Math.random() * .05 : .14 + Math.random() * .1; tone((near ? 60 : 45) + Math.random() * (near ? 150 : 50), .04 + Math.random() * .06, 'square', .03 * env * (.5 + Math.random() * .5)); }
    if (near && ts > -.5 && ts < 22) launchShake = (ts < 2 ? 1 : ts < 10 ? 1.8 : 1.8 - (ts - 10) / 7) * Math.max(.35, Math.min(1, 1.3 - dist / 25));
    else if (!near && ts > 1 && ts < 9 && v >= .5) launchShake = .6; // windows rattle in town
  }
  if (ev.pad === 'A' && ts >= 452 && ts < 460 && !(launchCues & 2)) { launchCues |= 2; const b = Math.min(1, v * 2); tone(52, .45, 'square', .08 * b, 0, 26); tone(52, .45, 'square', .08 * b, .3, 26); tone(110, .12, 'sawtooth', .04 * b, .02); tone(110, .12, 'sawtooth', .04 * b, .32); }
  // people turn to look while it climbs and while the first stage comes home
  const look = (t > -3 && t < 50) || (ev.pad === 'A' && t > 425 && t < 470), lk = t > 400 ? ev.key + .5 : ev.key;
  if (!look) launchUnwatch();
  else if (!dialog) for (const n of npcs) {
    if (n.trainer || n.act || n.lookKey === lk) continue;
    n.lookKey = lk; if (!n.lookDir) n.lookDir = n.dir; n.dir = far ? far[2] : launchFace(px - n.x * TS - 8, py - 40 - n.y * TS); n.wait = 1e9; launchWatching = true;
  }
}
let launchMs = 0, launchIn = null, launchWatching = false; // the page clock and the area at the last tick; whether anyone is turned to watch
function launchUnwatch() { // everyone turned to watch gets their way of facing and their walk back (not mid-conversation)
  if (!launchWatching || dialog) return; launchWatching = false;
  for (const n of npcs) if (n.lookDir) { n.dir = n.lookDir; n.lookDir = null; n.wait = n.still ? 1e9 : 1 + Math.random() * 2; }
}
function launchClear() { // the sky can be seen: the page is showing and nothing covers the world (a dialog box at the foot of the screen does not)
  return !document.hidden && !menu && !card && !tcView && !indexView && !scopeView && !pcView && !teamView && !fadeTo && !(fade > 0) && !(encFlash > 0); // the flash before a battle covers it too
}
function launchTrue(ev) { // before counting a launch as seen, ask the clock itself: a count cached across a pause or a clock change can be wrong
  if (ev.forced != null) return true;
  const t = (clockNow().getTime() - ev.at) / 1000; if (t >= 0 && t < 80) return true; launchSync = 0; return false;
}
const launchFace = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
const launchDusk = () => { const d = clockNow(), m = d.getHours() * 60 + d.getMinutes(); return (m >= 1100 && m <= 1210) || (m >= 380 && m <= 425); }; // high smoke still in sunlight after sunset (or before sunrise)
// ----- drawing: the pads, the rocket, the climb and the smoke on the range; a light in the sky from farther off. By day it is all
// one pass (launchDraw). Once the night tint is on, launchDraw draws only the things (pads, towers, rockets, smoke in shadow) and
// launchGlow, after the tint, draws what gives light (flames, the climbing light, the landing burn, the sunlit plume, warning lights,
// the green lagoon) and the light the flames and the pad lamps throw on what is near them.
let launchLayer = 0, launchDk = 0, launchNite = false, launchShX = 0, launchShY = 0; // layer: 0 = everything, 1 = the things, 2 = the lights; dk: how dark it is for thrown light (0-1); isNight() this frame; this frame's shake
const launchStands = (pad, t) => !!launchEv && launchEv.pad === pad && (t < 0 || (launchEv.scrub && t < 10800)) && t > -18000; // a rocket on that pad
const launchDrift = t => t > 6 ? (t - 6) * (t - 6) * .35 : 0; // the rocket leans east once it clears the tower, px
let launchArt = null;
function launchSprites() { // built on first use: towers, pad decks and the two rockets, in the game's pixel style
  const k = '#1b1b2a', P = { k, w: '#f4f4ee', s: '#c4c8d2', d: '#3c3c4c', g: '#8a8e9a', r: '#d0463c', y: '#f0c040', o: '#c0502e', O: '#7a2e1a', c: '#a8a8b0', C: '#6c6c78', b: '#2a2a3a' };
  const body = (w, n) => Array(n).fill(w), A = ['...kk...', '..kwsk..', '..kwsk..', '.kwwssk.', ...body('.kwwssk.', 10), '.kddddk.', ...body('.kwwssk.', 4), '.kddddk.', '.kddddk.',
    ...body('.kwwssk.', 10), '.kwrrsk.', '.kwrrsk.', ...body('.kwwssk.', 10), '.kggddk.', 'kgkddkgk', 'k.kddk.k', '..kkkk..'];
  const Bb = ['....kk....', '...kwsk...', '...kwsk...', '..kwwssk..', '..kwwssk..', '..kddddk..', '..kwwssk..', '..kwwssk..', '.kwwwsssk.', '.kwwwsssk.', '.kddddddk.', ...body('.kwwwsssk.', 5),
    '.kbbbsssk.', '.kbbbsssk.', ...body('.kwwwsssk.', 6), '.kdddddddk', ...body('.kwwwsssk.', 6), '.kwwwbbbk.', '.kwwwbbbk.', ...body('.kwwwsssk.', 12), '.kbbbsssk.', '.kbbbsssk.', ...body('.kwwwsssk.', 4),
    'kkwwwsssk.', 'kkwwwssskk', 'k.kdddddk.', '..kd.d.dk.', '..kk.k.kk.'].map(r => r.length === 10 ? r : (r + '..........').slice(0, 10));
  const tw = []; for (let i = 0; i < 70; i++) tw.push(['ooooooo', 'oO...Oo', 'o.O.O.o', 'o..O..o', 'o.O.O.o', 'oO...Oo'][i % 6]);
  const tower = mk(['...k...', '...k...', '...k...', '...k...', '...k...', '..ykk..', 'kkkkkkk', ...tw, 'OOOOOOO'], P);
  const deck = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(1, h - 3, w - 1, 3); x.fillStyle = P.C; x.fillRect(0, 0, w, h - 3); x.fillStyle = P.c; x.fillRect(1, 1, w - 2, h - 13);
    x.fillStyle = '#b8b8c0'; for (let i = 3; i < w - 3; i += 6) x.fillRect(i, 3, 3, 1); x.fillStyle = P.k; x.fillRect((w >> 1) - 6, h - 11, 12, 8);
    x.fillStyle = P.y; for (let i = 0; i < w; i += 4) x.fillRect(i, h - 13, 2, 2); x.fillStyle = '#4a4a56'; x.fillRect((w >> 1) - 5, h - 10, 10, 2); return c; };
  launchArt = { A: mk(A, P), B: mk(Bb, P), tower, deckA: deck(32, 30), deckB: deck(32, 30) };
}
// round smoke puffs, shaded from the top left, one small canvas per radius and palette (built once): 0 = smoke, 1 = smoke in low sun
let launchBlobs = null;
const launchTints = [['#9ea4b2', '#c3c7d1', '#ffffff', '#e8eaf0'], ['#c07890', '#f0a8a0', '#fff4c8', '#ffd0a8']], launchBloom = ['#a8d8ff', '#ffb8e0', '#ffe6a0', '#c8f0ff'];
function launchBlob(r, lit) {
  if (!launchBlobs) { launchBlobs = [[], []]; for (let p = 0; p < 2; p++) for (let k = 1; k <= 14; k++) { const n = k * 2 + 2, c = document.createElement('canvas'), P = launchTints[p]; c.width = c.height = n; const x = c.getContext('2d');
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = i + .5 - n / 2, dy = j + .5 - n / 2, d = Math.hypot(dx, dy); if (d > k + .2) continue;
      x.fillStyle = d > k - .8 && dy > 0 ? P[0] : dx + dy > k * .45 ? P[1] : dx + dy < -k * .7 ? P[2] : P[3]; x.fillRect(i, j, 1, 1); }
    launchBlobs[p].push(c); } }
  return launchBlobs[lit ? 1 : 0][Math.max(1, Math.min(14, Math.round(r))) - 1];
}
function launchCloud(x, y, r, lit) { const c = launchBlob(r, lit); g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); }
// a small flat puff for distant trails: two overlapping rectangles
function launchPuff(x, y, r, col) { const a = Math.max(1, Math.round(r)), b = Math.max(1, Math.round(r * .62)); g.fillStyle = col; g.fillRect(Math.round(x) - a, Math.round(y) - b, a * 2, b * 2); g.fillRect(Math.round(x) - b, Math.round(y) - a, b * 2, a * 2); }
const launchRnd = (i, k) => { const h = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return h - Math.floor(h); };
let launchK = null; // each smoke particle's fixed numbers, worked out once: 4 for each of the 56 ground-cloud puffs, then 4 for each of the 110 column puffs
function launchConsts() { launchK = new Float32Array(56 * 4 + 110 * 4); for (let i = 0; i < 56; i++) for (let k = 0; k < 4; k++) launchK[i * 4 + k] = launchRnd(i, k + 1); for (let j = 0; j < 110; j++) for (let k = 0; k < 4; k++) launchK[224 + j * 4 + k] = launchRnd(j, k + 5); }
const launchHash = (a, b) => { let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663); h = Math.imul(h ^ h >>> 13, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; }; // a fixed 0-1 number for a pair of whole numbers, without trigonometry
const launchZ = t => t <= 0 ? 0 : 3.2 * t * t; // height climbed, px, t seconds after liftoff
// the people standing in front of the pad structures are drawn again over them
function launchFront1(e, baseY, x0, x1, ox, oy) { if (!e || !e.spr || e.spr.none || e.py + 12 < baseY || e.px + 16 < x0 || e.px > x1) return;
  g.drawImage(e.spr[e.dir][frameOf(e)], e.px - ox, e.py - oy - (e.spr.tall ? 12 : 2) - hopY(e)); }
function launchFront(baseY, x0, x1, ox, oy) { launchFront1(buddy, baseY, x0, x1, ox, oy); for (const n of npcs) launchFront1(n, baseY, x0, x1, ox, oy); launchFront1(player, baseY, x0, x1, ox, oy); }
function launchRange(ox, oy) {
  if (!launchArt) launchSprites();
  const t = launchEv ? launchT : -1e9, night = launchNite, L = launchLayer;
  for (const pad of launchPads) {
    const [px, py] = launchPad[pad], sx = px - ox, sy = py - oy;
    if (sx < -40 || sx > VW + 40 || sy < -10 || sy > VH + 90) continue;
    const mine = launchEv && launchEv.pad === pad, standing = launchStands(pad, t), deck = pad === 'A' ? launchArt.deckA : launchArt.deckB;
    if (L !== 2) { g.drawImage(deck, sx - 12, sy - 16); g.drawImage(launchArt.tower, sx + 9, sy - 76); }
    if (L !== 1 && night && Math.floor(time * 1.2) % 2) { // the tower's warning light, with a little halo once it is dark
      if (launchDk) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4 * launchDk; g.fillStyle = '#ff4030'; g.fillRect(sx + 11, sy - 77, 3, 3); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      g.fillStyle = '#ff4030'; g.fillRect(sx + 12, sy - 76, 1, 1);
    }
    const R = pad === 'A' ? launchArt.A : launchArt.B, rw = R.width, rh = R.height;
    if (standing && L !== 2) {
      if (!(t > -240)) { g.fillStyle = '#7a2e1a'; g.fillRect(sx + 4, sy - rh + 14, 5, 2); } // the access arm, swung away for the last four minutes
      g.drawImage(R, sx - (rw >> 1), sy - rh);
      if (t > -3600 && !(launchEv.scrub && t > 1800)) for (let i = 0; i < 6; i++) { // vents: cold oxygen boiling off, carried west on the sea breeze
        const a = (time * .45 + i / 6) % 1, vy = i % 2 ? sy - 30 : sy - 42;
        g.globalAlpha = (1 - a) * .8; launchCloud(sx - 4 - a * 16, vy + a * 3, 1 + a * 2.5);
      }
      g.globalAlpha = 1;
    }
    if (L !== 2) launchFront(py - 2, px - 24, px + 24, ox, oy);
    if (mine && !launchEv.scrub && t > -3 && t < 240) launchBurn(pad, sx, sy, t, R, ox, oy);
  }
}
// ignition, liftoff and the smoke it leaves on the range (the smoke and the rocket are things, the flame is a light)
function launchBurn(pad, sx, sy, t, R, ox, oy) {
  const rw = R.width, rh = R.height, z = launchZ(t), bx = sx + Math.round(launchDrift(t)), by = sy - z, L = launchLayer, K = launchK || (launchConsts(), launchK);
  g.globalAlpha = 1;
  if (L !== 2) {
    // the ground cloud: steam rolling out of both ends of the flame trench, along the ground, then slowly up and away west
    for (let i = 0; i < 56; i++) {
      const te = -2.6 + i * .16, age = t - te; if (age < 0) break;
      const y = sy + 8 + (K[i * 4] - .3) * 14 - Math.min(18, age * .5) - K[i * 4 + 3] * 6; if (y < -20 || y > VH + 20) continue;
      const side = i % 2 ? 1 : -1, d = (14 + K[i * 4 + 1] * 22) * 2.6 * (1 - Math.exp(-age / 2.6)), x = sx + 4 + side * (8 + d) - age * 1.4, r = 2 + Math.min(9, age * 1.1) * (.6 + K[i * 4 + 2] * .5);
      if (x < -20 || x > VW + 20) continue;
      g.globalAlpha = Math.min(1, age * 1.5) * Math.max(0, 1 - age / 180); launchCloud(x, y, r);
    }
    // the column it climbs out of, drifting west as it spreads
    for (let j = 0; j < 110; j++) {
      const te = j * .075, age = t - te; if (age < 0) break;
      const c = 224 + j * 4, h = launchZ(te), y = sy - h - 4 + (K[c + 1] - .5) * 4; if (y < -20 || y > VH + 20) continue;
      const x = sx + launchDrift(te) - age * (1 + h * .01) + (K[c] - .5) * Math.min(9, 1.5 + age * .45), r = (1.3 + Math.min(8, age * .4)) * (.6 + K[c + 2] * .8) * (h < 30 ? 1.4 : 1);
      if (x < -20 || x > VW + 20) continue;
      g.globalAlpha = Math.max(0, 1 - age / 200) * (.6 + K[c + 3] * .4); launchCloud(x, y, r);
    }
    g.globalAlpha = 1;
  }
  if (t < 14 && by > -40) { // the rocket and its flame
    const fl = launchFlame(t), f = L === 1 ? 0 : Math.random() * 3;
    if (L !== 2) g.drawImage(R, bx - (rw >> 1), by - rh);
    if (L !== 1) {
      g.fillStyle = '#e8702a'; g.fillRect(bx - 4, by, 8, Math.round(fl * .8 + f));
      g.fillStyle = '#ffd24a'; g.fillRect(bx - 3, by, 6, Math.round(fl * .6 + f));
      g.fillStyle = '#fffbe8'; g.fillRect(bx - 2, by, 4, Math.round(fl * .35 + f * .5));
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .35 * (1 - .85 * (L === 2 ? launchDk : 0)); g.fillStyle = '#ff9a40'; // glow round the flame (at night the thrown light does most of this)
      g.fillRect(bx - 12, by - 4, 24, Math.round(fl + 12)); g.fillRect(bx - 7, by - 9, 14, Math.round(fl + 22)); g.restore();
    }
  }
}
const launchFlame = t => t < 0 ? 3 + (t + 3) * 2 : 10 + Math.min(10, t * 4); // the flame's length, px
// the sky: the light climbing away, its trail, the first stage's landing burn, and at dusk the plume lit by the sun.
// It rises from (Sx, Sy) on screen, straight up at first, then leans east (right) as it heads downrange.
const launchSinT = Array.from({ length: 64 }, (_, i) => Math.sin(i * Math.PI / 32)), launchSin = a => launchSinT[Math.round(a * 10.186) & 63]; // a sine read from a 64-step table
const launchWob = y => launchSin(time * .7 + y); // the bloom's rows ripple slowly
function launchPath(Sx, Sy, sz, u, o) { const k = Math.max(0, Math.min(80, u)) / 80; return o ? Sy - (Sy - 8) * (1 - (1 - k) * (1 - k)) : Sx + 38 * sz * Math.pow(k, 1.6); } // o: 0 = x, 1 = y
function launchSky(Sx, Sy, t, sz, lit, pad, from) {
  const T = 80, path = launchPath, dark = launchNite && !lit, sh = launchLayer !== 1, nk = launchLayer === 2 ? launchDk : 0; // sh: this pass draws the lights; nk: how dark it is round them
  if (sh && t > -3 && t < 6 && from <= 0) { const a = (t < 0 ? (t + 3) / 3 : 1 - t / 6) * .5; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = '#ff9a50'; // the glow of ignition over the horizon
    g.fillRect(Math.round(Sx - 7 * sz), Sy - 1, Math.round(14 * sz), 3); g.fillRect(Math.round(Sx - 3 * sz), Sy - 3, Math.round(6 * sz), 6);
    if (nk) launchLamp(0, Sx, Sy, 24 * sz, 8 * sz, a * nk * 1.6, 'lighter'); // at night the whole sky over there lights up
    g.restore(); }
  if (t < Math.max(0, from)) return;
  if (lit ? sh : launchLayer !== 2) for (let k = 1; k <= 40; k++) { // the trail: thick and bright near the rocket, spreading, thinning and drifting as it ages (in sunlight it is a light)
    const u = t - k * 1.6; if (u < from) break; const age = t - u, x = path(Sx, Sy, sz, u, 0) - age * .06 + Math.sin(u * .19) * Math.min(5, age * .03) * sz, y = path(Sx, Sy, sz, u, 1) + age * .015, a = Math.max(0, 1 - age / 300) * Math.min(1, (u - from + .5) / 3) * (age < 20 ? .9 : .5 + .4 * Math.max(0, 1 - (age - 20) / 60));
    if (a <= 0 || y < -8) continue; g.globalAlpha = a * (dark ? .45 : .8); const r = (.6 + Math.min(2.4, age * .025)) * sz * (1.3 - u / T * .6);
    if (r >= 1.4) launchCloud(x, y, r, lit); else launchPuff(x, y, Math.max(.6, r), lit ? '#ffd0b0' : dark ? '#9aa0b0' : '#e8eaf0');
  }
  g.globalAlpha = 1;
  if (sh && lit && t > 30) { // high enough to catch the sun after it has set down here: a glowing bloom with ribbons trailing under it
    const R = Math.min(24, 3 + (t - 30) * .1) * sz, jx = path(Sx, Sy, sz, 56, 0) - (t - 56) * .04, jy = Math.max(path(Sx, Sy, sz, 56, 1), R * .9 + 2) + 6, a = Math.min(1, (t - 30) / 40) * Math.max(0, Math.min(1, (620 - t) / 240));
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { g.globalAlpha = a * (.22 - i * .035); g.fillStyle = launchBloom[i]; const rr = R * (1 - i * .2), hh = rr * .8; // a dome, row by row
      for (let y = 0; y < hh; y += 2) { const w = rr * Math.sqrt(1 - (y / hh) * (y / hh)) * (1 + .06 * launchWob(y)); g.fillRect(Math.round(jx - w), Math.round(jy - y - 2), Math.round(w * 2), 2); } }
    for (let i = 0; i < 6; i++) { const fx = jx - R * .7 + i * R * .28, len = R * (.5 + launchRnd(i, 3) * .9); g.globalAlpha = a * .32; g.fillStyle = i % 2 ? '#ffd0e8' : '#c0e4ff';
      for (let s = 0; s < len; s += 2) g.fillRect(Math.round(fx + launchSin(s * .3 + time * .5 + i) * 1.5), Math.round(jy + s), 1, 2); }
    g.restore();
  }
  if (sh && t < T) { // the light itself, shrinking as it goes
    const x = Math.round(path(Sx, Sy, sz, t, 0)), y = Math.round(path(Sx, Sy, sz, t, 1)), fade = t > 60 ? (T - t) / 20 : 1, big = sz >= .5 && t < 45;
    if (nk) { // at night: the plume just behind it lit by its own flame, and a halo
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ff9a40';
      for (let k = 1; k <= 10; k++) { const u = t - k * .5; if (u < Math.max(0, from)) break; g.globalAlpha = nk * fade * (1 - k / 11) * .7; g.fillRect(Math.round(path(Sx, Sy, sz, u, 0)) - (big ? 1 : 0), Math.round(path(Sx, Sy, sz, u, 1)) + 2, big ? 3 : 1, 2); }
      launchLamp(0, x + .5, y + 2, big ? 11 : 6, big ? 11 : 6, nk * fade * .7, 'lighter'); g.restore(); }
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4 * fade; g.fillStyle = '#ffb060'; if (big) { g.fillRect(x - 3, y, 7, 4); g.fillRect(x - 1, y - 2, 3, 8); } else g.fillRect(x - 1, y - 1, 4, 4); g.restore();
    g.globalAlpha = fade; g.fillStyle = '#ffd060'; g.fillRect(x - 1, y, big ? 3 : 2, big ? 5 : 2); g.fillStyle = '#ffffff'; g.fillRect(x, y, big ? 1 : 1, big ? 3 : 1); g.globalAlpha = 1;
  }
  if (sh && pad === 'A' && t > 428 && t < 462) { // the first stage coming home on its landing burn, sinking out of sight
    const k = (t - 428) / 34, x = Math.round(Sx + 22 * sz), y = Math.round(8 + (Sy - 4) * k);
    if (nk) { g.save(); launchLamp(0, x, y + 2, 6, 6, nk * .8 * (k > .85 ? (1 - k) / .15 : 1), 'lighter'); g.restore(); } // its glow at night
    g.globalAlpha = k > .85 ? (1 - k) / .15 : 1; g.fillStyle = '#ffd060'; g.fillRect(x - 1, y, 2, 3); g.fillStyle = '#fff6d0'; g.fillRect(x - 1, y + 1, 2, 1); g.fillStyle = '#e8702a'; g.fillRect(x - 1, y + 3, 2, 1 + (Math.random() * 2 | 0)); g.globalAlpha = 1;
  }
}
function launchPaint() { // launchDraw: everything by day, only the things once the night tint is on; then the shake, the whole picture nudged a pixel or two
  const near = !AREA.indoor && launchView[areaName] && (areaName === 'launch' || (launchEv && !launchEv.scrub && launchT >= -3 && launchT <= 700)), n = near ? nightAmt() : 0;
  launchNite = !!near && isNight(); launchLayer = n > 0 ? 1 : 0; launchDk = Math.max(0, Math.min(1, n * 1.5 - .5)); launchShX = launchShY = 0;
  g.save(); launchPaint1(); g.restore();
  if (launchShake > 0) { const a = Math.round((Math.random() * 2 - 1) * launchShake), b = Math.round((Math.random() * 2 - 1) * launchShake); if (a || b) g.drawImage(buf, a, b); launchShX = a; launchShY = b; }
}
function launchShine() { // launchGlow: the lights, when launchPaint left them for after the tint, nudged with the picture when it shakes
  if (launchLayer !== 1) return; launchLayer = 2;
  g.save(); g.translate(launchShX, launchShY); launchPaint1(); g.restore(); launchLayer = 0;
}
// the light thrown on what is near, after the tint: color-dodge brings back the colours the night took (and more, close in). The pad
// lamps round a standing rocket; the flame on the deck, the tower, the ground cloud and the ground round the pad, fading as the rocket
// climbs away; and close round the flame, the rocket's tail and the column it climbs out of
function launchRelight(ox, oy) {
  const k = launchDk, t = launchEv ? launchT : -1e9; if (k <= 0) return;
  for (const pad of launchPads) {
    const sx = launchPad[pad][0] - ox, sy = launchPad[pad][1] - oy;
    if (sx < -130 || sx > VW + 130 || sy < -90 || sy > VH + 90) continue;
    if (launchStands(pad, t)) { launchLamp(1, sx + 4, sy + 2, 34, 20, k * .8); launchLamp(1, sx, sy - 22, 12, 34, k * .6); }
    if (!launchEv || launchEv.pad !== pad || launchEv.scrub || !(t > -3 && t < 60)) continue;
    const z = launchZ(t), on = (t < 0 ? (t + 3) / 3 : 1) * (.88 + Math.random() * .12), r = 62 + Math.min(60, z * .3), by = sy - z;
    launchFire(sx + 4, sy + 4, r, r * .62, k * on * 1.3 / (1 + z * z / 30000));
    if (t < 14 && by > -60) launchFire(sx + launchDrift(t), by + launchFlame(t) * .4, 26, 26, k * on);
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
const launchFire = (x, y, rx, ry, a) => { launchLamp(2, x, y, rx, ry, a, 'multiply'); launchLamp(0, x, y, rx, ry, a); }; // firelight: the night's blue taken out, then warm light in
// light pools for the glow pass, built on first use: rings stepping down from the middle; 0 = a flame's warm light, 1 = the pad lamps' white,
// 2 = the warm filter under firelight. Drawn stretched to (rx, ry) round (x, y) at strength a, with color-dodge unless op says otherwise
let launchLamps = null;
const launchRing = [1, .86, .72, .59, .47, .36, .26, .17, .09];
function launchLamp(kind, x, y, rx, ry, a, op) {
  if (!launchLamps) launchLamps = ['rgb(184,96,22)', 'rgb(132,130,96)', 'rgb(255,214,130)'].map(col => { const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const cx = c.getContext('2d'); cx.fillStyle = col;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = Math.hypot(i + .5 - n / 2, j + .5 - n / 2) / (n / 2); if (d < 1) { cx.globalAlpha = launchRing[d * launchRing.length | 0]; cx.fillRect(i, j, 1, 1); } }
    return c; });
  const w = Math.round(rx) * 2, h = Math.round(ry) * 2, l = Math.round(x) - (w >> 1), tp = Math.round(y) - (h >> 1);
  if (!(a > .01) || w < 2 || h < 2 || l > VW || tp > VH || l + w < 0 || tp + h < 0) return;
  g.globalCompositeOperation = op || 'color-dodge'; g.globalAlpha = Math.min(1, a); g.drawImage(launchLamps[kind], l, tp, w, h);
}
// the Annex's countdown clock on the back wall: little amber digits, T-minus before liftoff and T-plus for the hour after
const launchDigits = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
let launchWall = null, launchWallAt = -1;
function launchWallClock(ox, oy) {
  if (launchWallAt !== Math.floor(time * 4)) { launchWallAt = Math.floor(time * 4); launchWall = launchState(); } // read the clock four times a second
  const x0 = 4 * TS - ox + 1, y0 = 2 - oy, s = launchWall, live = s.ev && s.phase !== 'scrub' && s.t < 3600 && s.t > -18000, c = live ? Math.abs(Math.ceil(s.t < 0 ? launchClock(s.t) : s.t)) : 0;
  g.fillStyle = '#3a3a48'; g.fillRect(x0, y0, 30, 11); g.fillStyle = '#101018'; g.fillRect(x0 + 1, y0 + 1, 28, 9);
  g.fillStyle = s.phase === 'scrub' ? '#e04040' : s.t >= 0 && live ? '#60e070' : '#ffb030';
  const h = c / 3600 | 0, m = (c / 60 | 0) % 60, x = c % 60, d = [h % 10, -1, m / 10 | 0, m % 10, -1, x / 10 | 0, x % 10];
  for (let i = 0, px = x0 + 2; i < 7; i++) { if (d[i] < 0) { g.fillRect(px, y0 + 4, 1, 1); g.fillRect(px, y0 + 6, 1, 1); px += 2; continue; }
    const f = live || s.phase === 'scrub' ? launchDigits[d[i]] : '000000111000000'; for (let k = 0; k < 15; k++) if (f[k] === '1') g.fillRect(px + k % 3, y0 + 3 + (k / 3 | 0), 1, 1); px += 4; }
}
function launchPaint1() { // one pass, as launchLayer says
  const L = launchLayer, ox = lastCam[0], oy = lastCam[1];
  if (areaName === 'cape_annex') launchWallClock(ox, oy);
  if (L === 2 && areaName === 'launch') launchRelight(ox, oy); // the light thrown on the range goes down first, under the lights themselves
  const ev = launchEv, v = launchView[areaName]; if (!ev || !v || AREA.indoor || ev.scrub || launchT < -3 || launchT > 700) { if (areaName === 'launch') launchRange(ox, oy); return; }
  const t = launchT, far = launchFar[areaName];
  if (L !== 1 && areaName === 'launch' && launchNite && t > -1 && t < 120) { // the lagoon lights up green under a night launch
    const k = Math.min(1, (t + 1) / 4) * Math.min(1, (120 - t) / 60); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#50ff90';
    for (let y = lastCam[3]; y <= lastCam[3] + 10; y++) for (let x = lastCam[2]; x <= lastCam[2] + 11; x++) { if (tileAt(x, y) !== '~') continue;
      for (let j = 0; j < 4; j++) { const f = launchHash(x * 7 + j, y), tw = launchSin(time * (2 + f * 3) + f * 30) * .5 + .5; if (tw < .35) continue;
        g.globalAlpha = k * tw * .8; g.fillRect(x * TS - ox + Math.floor(f * 15), y * TS - oy + Math.floor(launchHash(y * 5 + j, x) * 15), 2, 1); } }
    g.restore(); }
  if (far) launchSky(far[0], far[1], t, v >= .3 ? 1 : .45, ev.dusk, ev.pad, 0);
  else { // on the range: from the moment the rocket is above the top of the screen, follow it as a light in the sky
    const px = launchPad[ev.pad][0] - ox, sy = launchPad[ev.pad][1] - oy, from = Math.sqrt(Math.max(0, sy + 24) / 3.2);
    launchSky(Math.max(8, Math.min(140, px)), sy > -16 ? 10 : Math.min(46, 10 + (-16 - sy) * 2.2), t, 1, ev.dusk, ev.pad, sy > -16 ? from : 0);
    launchRange(ox, oy); // the pads and their smoke stand in front of the sky
  }
  if (L !== 1 && t > -3 && t < 16) { const ts = t, a = (ts < 0 ? (ts + 3) / 3 : ts < 4 ? 1 : 1 - (ts - 4) / 12) * (far ? .07 : .14) * (.85 + Math.random() * .15); // the flash of ignition over everything
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = '#ffc890'; g.fillRect(-launchShX, -launchShY, VW, VH); g.restore(); }
}
// v0.44 (Rob 12-14): Route 12 split in two around SPIRIT CAMP. RIVER ROAD SOUTH (Route 12, real anchor: the north-flowing
// St. Johns). South: Cape Halcyon (x20-21). North: Spirit Camp (x12-13). South x34-35: Old Fort, across the bridge.
// West bank: road bends round a tall-grass maze with ledge drops; east bank walk is reached by the bridge and loops back
// over the sandbar ford (ledge strip = one-way drop south). Draft: design/maps/river_s.py.
function buildRiver() {
  const ROWS = [
    'TTTTTTTTTTTT::TTTTTTTTTTTT~~~~~~TTTTTTTT',
    'TTTTTTTTTTTT::TTTTTTTTTTTT~~~~~~TTTTTTTT',
    'TT,,,,,,,,,.::...........;~~~~~~;,,,,,TT',
    'TT,TTT,,,,,.::..,,,,.....;~~~~~~;,,,,,TT',
    'TT,TTT,,,,,.::..,,,,.....;~~~~~~;,,,,,TT',
    'TT,,,,,,,,,.::..,,,,..YY.;~~~~~~;,,,,,TT',
    'TT,,,,,,,,,.::...........;~~~~~~;.....TT',
    'TT,,,,,,,,,.::...........;~~~~~~;.....TT',
    'TT,,,,,~~,,.::...........;~~~~~~;..RR.TT',
    'TT,,,,,~~,,.::...........;~MM~~~;..RR.TT',
    'TT,,,,,,,,,.::,,,,,,,,...;~MM~~~;.....TT',
    'TTTTT,,,,,,.::,,,,,,,,...;~MM~~~;.....TT',
    'TTTTT,,,,,,.::::::::::...;~~~~~~;,,,,,TT',
    'TTTT.,,,,,,.::::::::::...;~~~~~~;,,,,,TT',
    'TT..................::,,,;~~~~~~;,,,,,TT',
    'TTLLLLLLL..LLLLLLLL.::,,,;~~~~~~;,,,,,TT',
    'TT,,,,,,,,,,,,,,,,,.::,,,;~~~~~~;,,,,,TT',
    'TT,,,,,,,,,,,,,,,,,.::,,,;~~~~~~;,,,,,TT',
    'TT,,,TTT,,,,,,,,,,,.::,,,;~~~~~~;,,,,,TT',
    'TT,,,TTT,,,,,,,,,,,.::,,,;~~~~~~;,,,,,TT',
    'TT,,,TTT,,,,~~~~,,,.::,,,;~~~~~~;.....TT',
    'TT,,,,,,,,,,~~~~,,,.::...;;;;~~~;.....TT',
    'TT,,,,,,,,,,~~~~,,,.::...;~~;;;;;.....TT',
    'TT,,,,,,,,,,,,,YY,,.::...;~~~~~~;.....TT',
    'TT,,,,,,,,,,,,,,,,,.::...;~~~~~~;,,,,,TT',
    'TT,,,,,,,,,,,,,,,,,.::...;~~~~~~;,,,,,TT',
    'TT....::::::::::::::::...;~~~~~~;,,,,,TT',
    'TT....::::::::::::::::...;~~~~~~;,,,,,TT',
    'TT....::.................;~~~~~~;,,,,,TT',
    'TT....::.................;~~~~~~;,,,,,TT',
    'TT,,,,::.,,,,,,,,,,,..,,,;~~~~~~;LLLLLTT',
    'TT,,,,::.,,,,,,,,,,,..,,,;~~~~~~;.....TT',
    'TT,,,,::.,,,TT,,,,,,..,,,;~~~~~~;.....TT',
    'TT,,,,::.,,,TT,,,,,,..,,,;~~~~~~;.....TT',
    'TT,,,,::.,,,,,,,~~,,..,,,;~~~~~~;.....TT',
    'TT,,,,::.,,,,,,,~~,,..,,,;~~~~~~;,,,,,TT',
    'TT,,,,::.,TTT,,,,,,,..,,,;~~~~~~;,,,,,TT',
    'TT,,,,::.,,,,,,,,,,,..,,,;~~~~~~;,,,,,TT',
    'TT....::..............,,,;~~~~~~;,,,,,TT',
    'TT....::::::::::::::::...;~~~~~~;,,,,,TT',
    'TT....::::::::::::::::...;~~~MM~;,,,,,TT',
    'TT,,,,,,,,,,,,,,,,,,::...;~~~MM~;,,,,,TT',
    'TT,,,,,,,,,,,,~~~,,,::...;~~~MM~;,,,,,TT',
    'TT,,TT,,,,,,,,~~~,,,::...;~~~~~~;.....TT',
    'TT,,TT,,,,,,,,,,,,,,::...;~~~~~~;...YYTT',
    'TT,,,,,,,,,,,,,,,,,,::...;~~~~~~;...YYTT',
    'TTLLLLLLLL..LLLLLLLL::...;~~~~~~;...YYTT',
    'TT..................::...;~~~~~~;.....TT',
    'TT..................:::::BBBBBBBB:::..TT',
    'TT..................:::::BBBBBBBB:::..TT',
    'TT.,,,,,,,,,,,,,,,..::...;~~~~~~;.::..TT',
    'TT.,,,,,,,,,,,,,,,..::,,,;~~~~~~;.::..TT',
    'TT.,,,~~~,,,,,,,,,..::,,,;~~~~~~;,::,,TT',
    'TT.,,,~~~,,,,,,,,,..::,,,;~~~~~~;,::,,TT',
    'TT.,,,,,,,,,,YY,,,..::,,,;~~~~~~;,::,,TT',
    'TT.,,,,,,,,,,,,,,,..::,,,;~~~~~~;,::,,TT',
    'TT.,,,,,,,,,,,,,,,..::,,,;~~~~~~;,::,,TT',
    'TT..................::...;~~~~~~;.::TTTT',
    'TTTTTTTTTTTTTTTTTTTT::TTTT~~~~~~TT::TTTT',
    'TTTTTTTTTTTTTTTTTTTT::TTTT~~~~~~TT::TTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length;
  return {
    name: 'RIVER ROAD SOUTH', MW: W, MH: H, map: m, route: 'river_road', start: [20, 57],
    signs: [
      { x: 19, y: 57, text: ['ROUTE 12: RIVER ROAD SOUTH', 'NORTH: Spirit Camp   SOUTH: Cape Halcyon'] },
      { x: 14, y: 2, text: ['NORTH: SPIRIT CAMP', 'A quiet camp with an INN. Readings daily.'] },
      { x: 33, y: 50, text: ['SOUTH: OLD FORT', 'The coquina fort. Open dawn to dusk, they say.'] },
      { x: 22, y: 36, text: ['RIVER ROAD BASS DERBY', 'Prizes for the HEAVIEST fish and the LONGEST fish.', 'In thirty years, no single fish has ever won both.'] },
      { x: 22, y: 47, text: ['OLD KING\'S ROAD', 'Laid out for a king across the sea.', 'He never came to see it.'] },
      { x: 25, y: 19, get text() { return ['RIVER GAUGE', 'A painted heron marks the depth.', cond({ weather: 'rain' }) ? 'Today the water is at its knees, and rising.' : 'Today the water is at its ankles.']; } },
    ],
    buildings: [],
    npcs: [
      ['elder', 24, 8, () => altLines(['This river flows NORTH. One of the few that does.', 'Old-timers say that is why the river spirits are so restless.'], [
        { when: { night: true }, lines: ['Hear that? The river spirits.', '...Or a SNAPLING calling for its mother.', 'Hard to tell, after dark.'] },
        { when: { weather: 'rain' }, lines: ['Rain upriver means high water here tomorrow.', 'A river that flows NORTH is never in a hurry.'] }], 'river-elder')],
      ['girl', 23, 24, () => altLines(['At low water you can cross on the sandbar.', 'Watch your step, the gators like it too!'], [
        { when: { hours: [7, 10], weather: null, chance: 0.5 }, lines: ['The gators sun on the sandbar in the morning.', 'By noon it\'s too hot even for them. They slide back in.'] }], 'river-girl')],
      ['ranger', 35, 46, () => altLines(['The old fort is just south of the bridge.', 'The east bank path loops back north over the sandbar.'], [
        { when: { night: true }, lines: ['The fort storeroom locks up at dusk.', 'You can still hear the drills from here, every night.'] }], 'river-ranger')],
      ['sailor', 33, 20, () => altLines(['Every morning I toast a clam shell on the fire,', 'and fish wherever the cracks point.', 'Silly? Maybe.', 'But the bass have never once guessed where I\'d be.'], [
        { lines: ['Caught nothing yesterday. Nothing the day before.', 'The bass are getting nervous. I can tell.'] }], 'river-shell'), undefined, { still: true, dir: 'left', when: () => cond({ hours: [5, 17] }) }],
      ['gardener', 25, 28, () => altLines(['Pulled a whole basket of FLOATBLOOM out this morning.', 'By lunch the river had sent another basket.', 'It\'s a friendly sort of war.'], [
        { when: { weather: 'rain' }, lines: ['Rain makes them grow faster.', 'I may be here all year.'] }], 'river-weeds'), undefined, { still: true, dir: 'right', when: () => cond({ hours: [7, 17] }) }],
      ['daytripper', 24, 13, () => altLines(['We paddled up from the Cape this morning.', 'Up the map, but down the river. It still feels wrong.'], [
        { when: { weather: 'rain' }, lines: ['We\'re waiting out the rain.', 'The canoe\'s half full of river already.', 'A little more won\'t hurt.'] }], 'river-canoe'), undefined, { still: true, dir: 'right', when: () => cond({ hours: [8, 17] }) }],
      ['picker', 24, 44, ['Night fishing.', 'The LUNKERLING have their own lures. On their heads.', 'So we just sit here, glowing at each other.'], undefined, { still: true, dir: 'right', when: () => isNight() }],
      ['bugkid', 10, 28, ['Look at the grass! It\'s glittering!', 'That\'s DEWMITE. They only do it at dawn. I set an alarm.'], undefined, { when: () => cond({ hours: [5, 8] }) }],
    ],
    exit(nx, ny) {
      if (ny >= H && nx >= 20 && nx <= 21) return ['cape', nx - 5, 0];   // Cape's NORTH road
      if (ny < 0 && nx >= 12 && nx <= 13) return ['spirit', nx, AREAS.spirit.MH - 1];
      if (ny >= H && nx >= 34 && nx <= 35) return ['fort', nx, 0];
    },
  };
}
// v0.44 RIVER ROAD NORTH (Route 13): Spirit Camp (east rows 36-37) to Prairieton (north x6-7, closed for now).
// A creek cuts the route (two bridges); the sink marsh has a boardwalk cross as a shortcut, or go round by the
// east loop / west sandhill road. North woods ledge down onto the Prairieton road. Draft: design/maps/river_n.py.
function buildRiverN() {
  const ROWS = [
    'TTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT,,,,::.N..........YYY.........RR....,,,,,,,,..TT',
    'TT,,,,::.,,,,,,,,...YYY.........RR....,,,,,,,,..TT',
    'TT,,,,::.,,,,,,,,.......,,,,,,........,,,TTT,,,,TT',
    'TT,,,,::.,,,,,,,,.......,,,,,,........,,,TTT,,,,TT',
    'TT~~,,::................,,,,,,........,,,,,,,,,,TT',
    'TT~~,,::..............................,,,,,,,,,,TT',
    'TT,,,,::LLLLLLLLLLLLLL..LLLLLLLLLLLLLL,,,,,,,,,,TT',
    'TT,,,,::..............................,,,,,,,,,,TT',
    'TT....::::::::::::::::::::::::::::::::..........TT',
    'TT....::::::::::::::::::::::::::::::::LLLLLL.LLLTT',
    'TT,,,,,,,,::,,,,,,,,,,,,,BB,,,,,,,,,::,,,,,,,,,,TT',
    'TT,,,,,,,,::,,,R,,,,,,,,,BB,,,,,,,,,::,,,,,,,,,,TT',
    'TT,,YY,,,,::,,,,~~~~~~~~~BB~~~~~~~~~::,,,,,,,,,,TT',
    'TT,,YY,,,,::,,,,~~MMM~~~~BB~~~~~~~~~::,,,,TTT,,,TT',
    'TT,,,,,,,,::,,,,~~MMM~~~~BB~~~~~~~~~::,,,,TTT,,,TT',
    'TT,,,,,,,,::,,,,~~~~~~~~~BB~~~~~~~~~::,,,,TTT,,,TT',
    'TT,,,,,,,,::,,,,~~~~~~~~~BB~~~~~~~~~::,,,,,,,,,,TT',
    'TT,,,,,,,,::,,,,BBBBBBBBBBBBBBBBBBBB::,,,,,,,,,,TT',
    'TT,,,,,RR,::,,,,BBBBBBBBBBBBBBBBBBBB::,,,,,,,,,,TT',
    'TT,,,,,RR,::,,,,~~~~~~~~~BB~~~~~~~~~::,,,,,,,,,,TT',
    'TT,,,,,,,,::,,,,~~~~~~~~~BB~~~~MMM~~::,,YY,,,,,,TT',
    'TT,,,,,,,,::,,,,~~~~~~~~~BB~~~~MMM~~::,,YY,,,,,,TT',
    'TT,YYY,,,,::,,,,~~~~~~~~~BB~~~~~~~~~::,,,,,,,,,,TT',
    'TT,YYY,,,,::,,,,~~~~~~~~~BB~~~~~~~~~::,,,,,,~~,,TT',
    'TT,,,,,,,,::,,,,,,,,,,,,,BB,,,,,,,,,::,,,,,,~~,,TT',
    'TT,,,,,,,,::,,,,,,,,,,,,,BB,,,,,,,,,::,,,,,,,,,,TT',
    'TT........::.............BB.........::,,,,,,,,,,TT',
    'TT;;;;;;;;BB;;;;;;;;;;;;;BB;;;;;;;;;BB;;;;;;;;;;TT',
    'TT~~~~~~~~BB~~~~~~~~~~~~~~~~~~~~~~~~BB~~~~~~~~~~TT',
    'TT~~~~~~~~BB~~~~~~~~~~~~~~~~~~~~~~~~BB~~~~~~~~~~TT',
    'TT~~~~~~~~BB~~~~~~~~~~~~~~~~~~~~~~~~BB~~~~~~~~~~TT',
    'TT;;;;;;;;BB;;;;;;;;;;;;;;;;;;;;;;;;BB;;;;;;;;;;TT',
    'TT,,,,,,,,::,,......................::,,,,,,,,,,TT',
    'TT,,,,,,,,::,,......................::,,,,,,,,,,TT',
    'TT,,~~,,,,::::::::::::::::::::::::::::::::::::::::',
    'TT,,~~,,,,::::::::::::::::::::::::::::::::::::::::',
    'TT,,,,,,,,,,,,..,,,,,,,,,,,,,,~~,,,,,,,,,,,,,,..TT',
    'TTTTT,,,,,,,,,..,,,,TTT,,,,,,,~~,,,,,,,,,,YY,,..TT',
    'TTTTT,,,,,,,,,..,,,,,,,,,,,,,,,,,,,,,,,,,,YY,,..TT',
    'TT..............................................TT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length;
  return {
    name: 'RIVER ROAD NORTH', MW: W, MH: H, map: m, route: 'river_north', start: [47, 36],
    signs: [
      { x: 47, y: 38, text: ['ROUTE 13: RIVER ROAD NORTH', 'NORTH: Prairieton   EAST: Spirit Camp'] },
      { x: 8, y: 2, text: ['NORTH: PRAIRIETON', 'The road is closed for repairs. (Coming soon!)'] },
      { x: 24, y: 12, text: ['SINK MARSH BOARDWALK', 'Stay on the boards. The marsh floor is deeper than it looks.'] },
    ],
    buildings: [],
    reads: [{ x: 9, y: 2, text: ['A FADED HANDBILL', '"HOMESITES NEAR STARLIGHT CITY! $10 A LOT!"', 'Small print: "23 lots to the acre."', 'STARLIGHT CITY is a very long walk from here.'] }],
    npcs: [
      ['elder', 27, 28, () => altLines(['This boardwalk was built for birders.', 'Now the KEENLING use it more than people do.'], [
        { when: { night: true }, lines: ['A WAILSTILT tonight. Hear it?', 'Birders come for miles to hear that scream.', 'Then most of them go home early.'] },
        { lines: ['My back lot dropped into a sinkhole last spring.', 'Gone, in one afternoon.', 'The tax man came out, had a good look,', 'and reassessed it as lakefront.'] }], 'rivern-elder')],
      ['ranger', 34, 10, () => altLines(['PRAIRIETON is just up the road, but it is closed for repairs.', 'Come back once the crews are done!'], [
        { lines: ['Past PRAIRIETON is spring country.', 'There was a town up there of twelve people.', 'The mayor used to be a mermaid.', 'Nobody thought that was odd.'] },
        { lines: ['The old road to PRAIRIETON cost a few thousand to build,', 'back in the day.', 'Fixing that same road now costs eight times as much.', 'Nobody can tell me where it goes.', 'The INN still heals you for free, mind. Don\'t ask how.'] }], 'rivern-ranger')],
      ['hiker', 8, 29, () => altLines(['Bass bite best at dawn. My brother says dusk.', 'We\'ve argued about it for twenty years.'], [
        { when: { hours: [5, 7] }, lines: ['Dawn! Hear that splash? Write it down!'] }], 'rivern-dawn'), undefined, { still: true, dir: 'down' }],
      ['elder', 7, 29, () => altLines(['Dusk. Always dusk.', 'So now we\'re writing it up together,', 'and each of us checks the other\'s numbers.', 'Loser buys the bait. That\'s the whole prize.'], [
        { when: { hours: [17, 19] }, lines: ['Dusk! There goes one. Put it in the report.'] }], 'rivern-dusk'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [6, 21] }) }],
      ['engineer', 8, 5, ['Road\'s closed. We\'re waiting on a part.', 'It\'s coming from PRAIRIETON. By this road.'], undefined, { still: true, dir: 'left', when: () => cond({ hours: [7, 16], dow: [1, 2, 3, 4, 5] }) }],
      ['boy', 20, 33, ['The creek\'s cold, even in summer.', 'It comes up out of the ground somewhere upstream.'], undefined, { when: () => cond({ months: [5, 6, 7, 8, 9], hours: [9, 18] }) }],
      ['birder', 30, 6, ['That GULLOFT has been riding the marsh wind', 'since breakfast. Hasn\'t flapped once.', 'I\'m starting to take it personally.'], undefined, { still: true, dir: 'up', when: () => cond({ hours: [7, 18] }) }],
      ['grower', 46, 10, () => altLines(['I live past the loop. Sixty years I\'ve walked this road.', 'The marsh changes every year. The road never does.'], [
        { when: { months: [3, 4, 5] }, lines: ['Spring. The SNAPLING cross this road to the marsh.', 'I stop the traffic for them. Both cars.'] }], 'rivern-road'), undefined, { still: true, dir: 'left', when: () => cond({ hours: [6, 20] }) }],
      ['daytripper', 46, 38, () => altLines(['Is SPIRIT CAMP close? I came a long way for a reading.', '...No, don\'t tell me. I want it to be a surprise.'], [
        { when: { night: true }, lines: ['Camping out tonight. I could ask the way...', '...but then it wouldn\'t be a surprise.'] }], 'rivern-daytripper'), undefined, { still: true, dir: 'up', when: () => cond({ hours: [8, 18] }) }],
    ],
    exit(nx, ny) {
      if (nx >= W && ny >= 36 && ny <= 37) return ['spirit', 0, ny - 17];
      if (ny < 0) return 'The road to PRAIRIETON is closed for repairs. (Coming soon!)';
    },
  };
}
// v0.34 dead ends (Rob 12-14 "do the first 5"; Launch Range was already built).
// SHIPWRECK REEF (real anchor: 1715 treasure fleet wrecks off the Treasure Coast). Boat from Grovepoint's dock (BLOSSOM BADGE).
// Sand cays joined by wreck timbers: landing cay -> north bar -> NE cay (ledge down) -> the wreck -> south reef bar, SW spit pocket.
function buildReef() {
  const ROWS = [
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~R;;;;;;;;;,,,,,,;R~~~~~~;;;;;Y~~',
    '~~~~;,,,,,,,,R,,,,,,;;BBBBBB;,,,,;~~',
    '~~~~;,,,,,,,,;,,,,,,;;~~~~~~;,,,,;~~',
    '~~~~;;;;;;;;;;;;;;;;;;~~~~~~;,,,,;~~',
    '~~~~~~~~~BB~~~~~~~~~~~~~~~~~;,,,,;~~',
    '~~~~~~~~~BB~~~~~~~~~~~~~~~~~Y;;;;;~~',
    '~~~~~~~~~BB~~~~~~~~~~~~~~~~~;;;;;;~~',
    '~~~~~~~~~BB~~~~~~~~~~~~~~~~~;;;;;;~~',
    '~~~~~~;;;;;;Y;~~~~~~~~~~~~~~LLLLLL~~',
    '~~~~~~;,,,,,;;~~~~~;;;;;;;;;;;;;;;~~',
    '~~~~~~;,,,,,;;~~~~~;,,,;;;;;;;;;;;~~',
    '~~~~~~;,,,,,;;~~~~~;,,,RRR;;;;;;;;~~',
    'BBBBBB;;;;;;;;BBBBB;,,,;;;;;~~~~~~~~',
    'BBBBBB;;;;;;;;BBBBB;;;;;;;;;~~~~~~~~',
    '~~~~~~;;;;;;;Y~~~~~;;;;;,,,;~~~~~~~~',
    '~~~~~~;;,,,,,;~~~~~;;;R;,,,;~~~~~~~~',
    '~~~~~~;;,,,,,;~~~~~;;R;;,,,;~~~~~~~~',
    '~~~~~~;;,,,,,;~~~~~;;;;;;;;;~~~~~~~~',
    '~~~~~~Y;;;;;;;~~~~~~~~~~BB~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~BB~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~BB~~~~~~~~~~',
    '~~~~~~~~;;;;;;;;;Y;;;;;;;;;,,,,;~~;~',
    '~~;;;~~~;;,,,,,,;;;;;;;;;;;,,,,;~~;~',
    '~~,,;;;;;;,,,,,,RR;,,,,,,;;,,,,BBB;~',
    '~~,,;~~~;;,,,,,,;;;,,,,,,;;,,,,;~~;~',
    '~~;;;~~~;;;;;;;;;;;,,,,,,;Y;;;;;~~;~',
    '~~~~~~~~;Y;;;;;;;;;;;;;;;;;;;;;;~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length;
  return {
    name: 'SHIPWRECK REEF', MW: W, MH: H, map: m, route: 'shipwreck_reef', start: [1, 13],
    signs: [
      { x: 6, y: 12, text: ['SHIPWRECK REEF', 'A treasure fleet sank here in a hurricane, three hundred years ago.'] },
      { x: 19, y: 10, text: ['THE WRECK', 'Divers: mind the coin crabs. They do not share.'] },
    ],
    buildings: [],
    npcs: [
      ['sailor', 7, 15, () => { const base = ['Boat back to GROVEPOINT leaves whenever you like.', 'Just walk back down the dock.'];
        return altLines(base, [
          { when: { chance: 0.125 }, lines: base.concat(['Out in the KEYS, a tourist said one sentence at dinner.', 'Everybody already knew it.', 'A hundred days later, on the same morning,', 'a hundred islanders all wanted my ferry.']) },
          { lines: ['Biggest thing I ever reeled in?', 'Half of a rocket\'s nose cone.', 'A crew came out in a fast boat and asked for it back.', 'Very polite.'] },
        ], 'reef-sailor'); }],
      ['elder', 9, 22, () => altLines(['On foggy nights you can hear singing from the wreck.', 'BILGEWISP rise out of the old timbers and hum along.'], [
        { when: { weather: 'rain' }, lines: ['Weather like this sank the fleet.', 'Three hundred years on, the sea still hasn\'t settled.'] },
        { when: { night: true }, lines: ['Hear that? No? Wait for the fog. Then you\'ll hear it.'] },
      ], 'reef-elder')],
      ['sailor', 11, 15, () => altLines(['LAND HO!'], [{ when: { night: true }, lines: ['LAND HO! ...Sorry. Habit. We landed hours ago.'] }], 'reef-deckhand'), undefined, { still: true, dir: 'right', when: () => cond({ hours: [7, 20] }) }],
      ['hiker', 12, 15, ['Improved or unimproved?'], undefined, { still: true, dir: 'left', when: () => cond({ hours: [7, 20] }) }],
      ['pilot', 20, 1, ['Out in the KEYS, every island makes its own rules.', 'Don\'t like yours? Walk one bridge over.', 'That\'s about all the government there is.'], undefined, { still: true, dir: 'down', when: () => cond({ hours: [7, 20] }) }],
      ['birder', 31, 6, () => altLines(['GULLIT follow every boat out here.', 'They can tell which ones have sandwiches.'], [
        { when: { weather: 'rain' }, lines: ['Rain. The GULLIT have all gone quiet.', 'Even they take a day off.'] },
      ], 'reef-gulls'), undefined, { when: () => cond({ hours: [7, 19] }) }],
      ['beach', 26, 24, () => altLines(['Wreck diving is mostly waiting.', 'For the tide, for the light, for the COINCLAW to move.'], [
        { when: { night: true }, lines: ['No diving at night. The BILGEWISP get curious.'] },
      ], 'reef-diver'), undefined, { still: true, dir: 'left', when: () => cond({ hours: [6, 21] }) }],
    ],
    reads: [
      { x: 13, y: 2, text: ['A cannon, crusted over with coral.', 'A BEAKFIN is nibbling at the muzzle.'] },
      { x: 23, y: 12, text: ['Ballast stones from the old fleet.', 'The tide piles them up a little higher every year.'] },
      { x: 16, y: 24, text: ['An anchor fluke sticks up out of the sand.', 'The rest of it goes down a long way.'] },
    ],
    exit(nx, ny) { if (nx < 0 && ny >= 13 && ny <= 14) return ['grove', AREAS.grove.MW - 1, ny]; },
  };
}
// BONE VALLEY PITS (real anchor: Polk County phosphate mines and fossil beds). South of Citrus Ridge.
// Haul-road loop around flooded pit lakes and spoil mounds; NE spoil bench drops by ledge; SW ledge into a fossil pocket.
function buildBone() {
  const ROWS = [
    'TTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT,,,,::;,,,,,,,,,,;~~~~~~~;,,,,,,,,,,TT',
    'TT,,,,::;,,,,,,RR,,;~~~~~~~;,,,,,,,,,,TT',
    'TT,,,,::;,~~~,,,,,,;~~~~~~~;,,,,,,,,,,TT',
    'TT,,,,::;,~~~,,,,,,;~~~~~~~;,,,,,,,,,,TT',
    'TT,,,,::;,,,,,,,,,,;~~~~~~~;,,,,,,,,,,TT',
    'TT,,,,::;RRRRR;RRR;;~~~~~~~;,,,,,,,,,,TT',
    'TT,,,,::;,,,,,,,,,;;~~~~~~~;LLLLL;;LLLTT',
    'TT,,,,::;,,RR,,,,,;;~~~~~~~;;;;;;;;;;;TT',
    'TT,,,,::;,,RR,,,,,;;~~~~~~~;;;;;;;RRR;TT',
    'TT,,,,::;,,,,,,,,,;;;;;;;;;;;;;;;;;;;;TT',
    'TT;;;;::;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;TT',
    'TT;;;;::::::::::::::::::::::::::;;;;;;TT',
    'TT;;;;::::::::::::::::::::::::::;;;;;;TT',
    'TT,,,,,,,,,,,;;;;;;;;;;;;;;;;;::;,,,,,TT',
    'TT,,,,,,,,,,,;~~~~~~~~~~~~~~;;::;,,,,,TT',
    'TT,,~~~,,,,,,;~~~~~~~~~~~~~~;;::;,,,,,TT',
    'TT,,~~~,,,,,,;BB,,,~~~~~~~~~;;::;,,RR,TT',
    'TT,,~~~,,,,,,;~~,,,~~~~~~~~~;;::;,,RR,TT',
    'TT,,,,,,,,,,,;~~~~~~~~~~~~~~;;::;,,,,,TT',
    'TT,,,,,,,,,,,;~~~~~~~~~~~~~~;;::;,,,,,TT',
    'TTLLLL;RRRRR;;;;;;;;;;;;;;;;;;::;,,,,,TT',
    'TT;;;;RR;;;;::::::::::::::::::::;,,,,,TT',
    'TT;,,,;R;;;;::::::::::::::::::::;,,,,,TT',
    'TT;,,,;R;;;;,,,,,,,,,,,,,,,,,,;;;,,,,,TT',
    'TT;,,,;;;;;;,,,,,,,,RR,,,,,,,,;;RRRRRRTT',
    'TTR;;;;R;;;;,,,,,,,,,,,,,,,,,,;;;;;;;;TT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length;
  m[7][8] = 'N';                                                                     // old shift board by the diggings
  return {
    name: 'BONE VALLEY PITS', MW: W, MH: H, map: m, route: 'bone_valley', start: [6, 1],
    signs: [
      { x: 8, y: 2, text: ['BONE VALLEY PITS', 'Old phosphate diggings. Fossil hunters welcome. Keep out of the pit lakes!'] },
      { x: 12, y: 12, text: ['FOSSIL BED', 'Shark teeth older than Sabalia itself. Some of them still bite.'] },
    ],
    buildings: [],
    npcs: [
      ['elder', 9, 12, () => altLines(['The pits dug up teeth the size of your hand.', 'TOOTHSHARD float right out of the spoil piles at night.'], [
        { when: { night: true }, lines: ['There. See them? Little black teeth, floating.', 'Don\'t point at them. They don\'t care for it.'] },
      ], 'bone-elder')],
      ['ranger', 31, 12, () => altLines(['That white stack drips something nasty.', 'GYPSOOZE ooze out of it. Grass never grows back where they crawl.'], [
        { when: { weather: 'sand' }, lines: ['Sand in the wind today. Cover your face near the stack.'] },
        { when: { night: true }, lines: ['The stack glows a little at night.', 'I don\'t like to think about why.'] },
      ], 'bone-ranger')],
      ['elder', 22, 15, () => altLines(['They dug a fortune out of this valley.', 'Funny thing is, the valley was worth that fortune.', 'Before anyone lifted a shovel.'], [
        { when: { weather: 'sand' }, lines: ['Dust like this, every day, my whole working life.', 'I don\'t miss the dust. I miss the noise, a little.'] },
      ], 'bone-oldhand'), undefined, { when: () => cond({ hours: [7, 19] }) }],
      ['hiker', 34, 9, ['My family has always tipped our hats to moles.', 'Even BUCKETLING.', 'Something about a molehill and a king\'s horse, long ago.', 'We were on the mole\'s side.'], undefined, { still: true, dir: 'down', when: () => cond({ hours: [7, 19] }) }],
      // the survey-taker, at the end of her rounds (once you hold every badge)
      ['clerk', 10, 25, () => quests.show_skinklet === 'done' ? ['I finally surveyed the SKINKLET themselves.', '96% hissed. 4% said they were people.', 'I\'ve decided to retire.']
        : ['Surveying the pits today. Mostly dust.', 'The SKINKLET won\'t stop for a clipboard. Not yet.'], undefined, { when: () => cond({ hours: [9, 17] }) && (() => nellStop() === 'bone')(), still: true, dir: 'down' }],
      ['beach', 2, 26, () => altLines(['I found a shark tooth! And another. And another.', 'This whole valley used to be ocean, Dad says.'], [
        { when: { weather: 'sand' }, lines: ['Sandstorm! Good for fossils. The wind digs for you.'] },
      ], 'bone-kid'), undefined, { when: () => !isNight(), still: true, dir: 'up' }],
      ['engineer', 31, 25, () => altLines(['We\'re planting the pits back. Grass, then pines.', 'Then maybe a lake you can swim in. Someday.'], [
        { when: { chance: 0.4 }, lines: ['GYPSOOZE keep crawling over the new grass.', 'So we keep planting. They\'re slower than we are.'] },
        { when: { weather: 'sand' }, lines: ['No planting in this wind. The seed ends up in GROVEPOINT.'] },
      ], 'bone-planter'), undefined, { when: () => cond({ hours: [7, 17] }), still: true, dir: 'left' }],
    ],
    reads: [
      { x: 8, y: 7, text: ['SHIFT BOARD', 'Last entry: "Pit 9 flooded overnight.', 'Everyone home early."', 'The pits closed for good that spring.'] },
      { x: 36, y: 10, text: ['A heap of spoil rock, dug up and left behind.', 'Every chunk is full of tiny fossil shells.'] },
    ],
    exit(nx, ny) { if (ny < 0 && nx >= 6 && nx <= 7) return ['ridge', nx, AREAS.ridge.MH - 1]; },
  };
}
// SPIRIT CAMP (real anchor: Cassadaga spiritualist camp). North of River Road.
// A lane loop round Spirit Pond; seance circle in the west hammock; ledges off the north woods; SE pocket behind trees.
function buildSpirit() {
  const ROWS = [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT,,,,,,,,,.***...................TT',
    'TT,TT,,,,,,.***...................TT',
    'TT,TT,,,,,,.......................TT',
    'TT,,,,,,,,,.......................TT',
    'TTLLL..........................LLLTT',
    'TT,,,::::::::::::::::::::::::::,,,TT',
    'TT,,,::::::::::::::::::::::::::,,,TT',
    'TT,,,::........;~~~~~~~~;....::,,,TT',
    'TT,,,::.,,,,,,.;~~~~~~~~;,,,,::,,,TT',
    'TT,,,::.,,,,,,.;~~~~~~~~;,,,,::,,,TT',
    'TT,,,::.,,**,,.;~~MMMM~~;,,,,::,,,TT',
    'TT,,,::.,,**,,.;~~MMMM~~;,Y,,::,,,TT',
    'TT,,,::.,,,,,,.;~~MMMM~~;,,,,::,,,TT',
    'TT,,,::.,,,,,,.;~~~~~~~~;,,Y,::,,,TT',
    'TT,,,::.,,,,,,.;~~~~~~~~;,,,,::,,,TT',
    'TT,,,::.,,,,,,.;~~~~~~~~;,,,,::,,,TT',
    'TT,,,::......................::,,,TT',
    ':::::::::::::::::::::::::::::::,,,TT',
    ':::::::::::::::::::::::::::::::...TT',
    'TT.,,,,,,,,.::N...............T...TT',
    'TT,,,,,,,,,.::.,,,,,,,,,,,,,,,TTTTTT',
    'TT,~~,,,,,,.::.,,,,,TTT,,,,,,,T...TT',
    'TT,~~,,,,,,.::.,,,,,TTT,,,,,,,..,,TT',
    'TT,,,,,,,,,.::.,,,,,,,,,,,,,,,T.,,TT',
    'TTTT,,,,,,,.::.,,,,,,,,,,,,,,,T.,,TT',
    'TT..........::....................TT',
    'TTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length;
  return {
    name: 'SPIRIT CAMP', MW: W, MH: H, map: m, route: 'spirit_camp', start: [12, 28], glow: true,
    signs: [
      { x: 11, y: 21, text: ['SPIRIT CAMP', 'Readings daily. Please keep your voice down near the pond.', 'Est. 1894. MANTIC MONDAYS: all readings half price.'] },
      { x: 14, y: 18, text: ['SPIRIT POND', 'Lights are often seen over the water. Do not follow them.'] },
      { x: 24, y: 6, text: ['SPIRIT CAMP INN', 'Rest for travelers and their monsters.'] },
      { x: 3, y: 18, text: ['WEST: RIVER ROAD NORTH', 'Route 13 to Prairieton.   SOUTH: Route 12'] },
    ],
    buildings: [
      { x: 12, y: 2, w: 5, h: 5, art: 'houseRed', door: [14, 6], get enter() { return spiritParlourOpen() ? ['spirit_parlor', 3, 5] : undefined; }, // open during reading hours
        text: ['A sign on the door: "READINGS BY APPOINTMENT."', 'Under it: "Predictions graded and posted every January."', 'Somewhere inside, a cat is purring.'] },
      { x: 19, y: 2, w: 5, h: 5, art: 'houseGreen', door: [21, 6], get text() { return ['The porch light flickers on as you knock...', '...and off again. Nobody answers.'].concat(cond({ hours: 0 }) ? ['Something on the porch glows, just for you.'] : []); } },
      { x: 25, y: 2, w: 5, h: 5, art: 'healHall', door: [27, 6], enter: ['center_s', 5, 7] },
    ],
    reads: [{ x: 14, y: 21, text: () => ['CAMP NOTICES', dayPick('spirit-notices', ['Found: a lantern, still lit. Nobody remembers lighting it.', 'Please do not feed the WISPLET.',
      'Lantern walk round the pond on the longest night.', 'Message circle at the seance ring, evenings at seven.', 'Quiet hours begin at dusk. The pond appreciates it.'])] }],
    npcs: [
      ['girl', 10, 9, () => altLines(['A WISPLET bobbed over the pond last night.', 'I followed it, and somehow I ended up right back here.'], [
        { when: { night: true }, lines: ['There it is again, over the pond!', 'I\'m staying right here this time.'] }], 'spirit-girl')],
      ['elder', 27, 18, () => altLines(['SEANKIT stare at empty corners.', 'When they grow up, they stare back at whatever is there.'], [
        { when: { date: '12-21' }, lines: ['Tonight is the longest night of the year.', 'The whole camp walks round the pond with lanterns.', 'Come along.'] },
        { lines: ['The camp was here before the INN, before the road.', 'Before that it was just the pond, and the lights over it.'] }], 'spirit-elder')],
      ['ranger', 4, 21, () => altLines(['Halfway between the Cape and PRAIRIETON, this camp is where river folk rest.', 'The INN keeps a light on all night.'], [
        { when: { night: true }, lines: ['Walking the river road at night?', 'Follow the INN\'s light, not the pond\'s.'] },
        { when: { badges: 4, chance: 0.3 }, lines: ['Four badges? Folks at the INN have been talking about you.', 'Kindly, as far as I can tell.'] }], 'spirit-ranger')],
      ['medium', 12, 13, () => spiritHester(false), undefined, { still: true, dir: 'left', when: () => cond({ hours: [19, 22] }) }],
      ['birder', 24, 13, () => altLines(['I\'m a researcher from PRAIRIETON.', 'I test the mediums here with the very best methods.', 'If my best methods ever prove the mediums right,', 'I\'ll know my methods are broken.', 'They\'re my control group. Please don\'t tell them.'], [
        { lines: ['The pond lights came on at 9:42 last night.', 'I wrote it down. I write everything down.'] }], 'spirit-research'), undefined, { still: true, dir: 'left' }],
      ['hiker', 18, 3, ['Hm? No, I\'m not looking at a spirit.', 'I\'m the county land assessor.', 'I\'m picturing that lot with no cottage on it,', 'and pricing the bare ground.', 'Once you see it, you see it everywhere.', 'Like the cat hidden in a puzzle picture.'], undefined, { still: true, dir: 'up', when: () => cond({ hours: [9, 16], dow: [1, 2, 3, 4, 5] }) }],
      ['oldRanger', 30, 6, spiritOldRanger, undefined, { still: true, dir: 'down', when: () => cond({ hours: [6, 22] }) && (() => badges.length >= 3)() }],
      ['daytripper', 20, 18, ['I\'m not following the light.', 'I\'m only walking the same way it is.'], undefined, { still: true, dir: 'up', when: () => isNight() }],
      ['gardener', 20, 21, () => altLines(['The oaks drop leaves all year, so I sweep all year.', 'Some days I think we\'re both just being polite.'], [
        { when: { weather: 'rain' }, lines: ['No sweeping in the rain.', 'The oaks win today.'] }], 'spirit-sweep'), undefined, { when: () => cond({ hours: [7, 17] }) }],
      ['bugkid', 32, 21, ['My SEANKIT stares at that corner all day.', 'I asked it what\'s there.', 'It looked at me like I should know.'], undefined, { still: true, dir: 'right', when: () => cond({ hours: [7, 20] }) }],
    ],
    exit(nx, ny) {
      if (ny >= H && nx >= 12 && nx <= 13) return ['river', nx, 0];
      if (nx < 0 && ny >= 19 && ny <= 20) return ['river_n', AREAS.river_n.MW - 1, ny + 17];   // v0.44: west = Route 13
    },
  };
}
// the red house is a reading room: its medium is at home 9:00-18:59 (door open), at the seance circle 19:00-22:59, asleep otherwise
function spiritParlourOpen() { return !!questNeed('hester') || cond({ hours: [9, 18] }); }
function spiritHester(home) {
  const monday = { when: { dow: 1, chance: 0.5 }, lines: ['It\'s Monday. Prophecy\'s half price.'] };
  if (!home) return altLines(['Last year I gave a hundred readings,', 'and said how sure I was of each one.', 'Of the ones I called seven in ten, seven in ten came true.', 'The spirits aren\'t always right.', 'But they are very well calibrated.'], [monday,
    { lines: ['BEACON INLET\'s weatherman is right more often than I am.', 'But he only says one thing.'] }], 'spirit-hester-circle');
  if (areaWeather('spirit') === 'rain' && Math.random() < 0.5) return ['Rain all afternoon. I could have told you that.', 'I did tell the INN. They took the chairs in.'];
  const seen = dayPick('spirit-fortune', ['I see water, and something in it that sees you back.', 'I see a long walk, and a warm bed at the end of it.',
    'I see a small creature that trusts you completely.', 'I see rain, and you without an umbrella.', 'I see a badge. A shiny one. You will have to earn it.']);
  return altLines(['Come in, dear. Sit anywhere but the window seat.', 'That one is spoken for.'], [monday,
    { lines: ['You hear the purring too? Good.', 'Most people don\'t.'] }, { lines: ['Shall I read for you? Mm.', seen] }], 'spirit-hester-home');
}
function spiritParlour() {
  return buildRoom({ name: 'READING ROOM', out: ['spirit', 14, 7],
    rows: ['WWwWWNWW',
           'Wz..b.bW',
           'W......W',
           'W..hth.W',
           'Wp.....W',
           'WWWmWWWW'],
    npcs: [['medium', 6, 2, () => spiritHester(true), undefined, { still: true, dir: 'down', when: spiritParlourOpen }]], // in during reading hours, like her door
    reads: [
      { x: 2, y: 0, text: ['A cushion on the window seat.', 'There\'s a round dent in the middle. It\'s warm.'] },
      { x: 5, y: 0, text: () => altLines(['LAST YEAR\'S PREDICTIONS', 'Each one has a number beside it, and a tick or a cross.'], [
        { when: { months: 1 }, lines: ['LAST YEAR\'S PREDICTIONS', 'Just posted. The ink on the ticks is still wet.'] }], 'spirit-board') },
      { x: 4, y: 1, text: ['Books on dreams, tea leaves and tides.', 'One whole shelf is only about cats.'] },
      { x: 6, y: 1, text: ['HESTER\'s appointment book. Every page is full.', 'Today\'s page has one line: "A young traveler. Walk-in."'] },
      { x: 4, y: 3, text: ['A deck of cards lies face down on the velvet.', 'You get the feeling it would rather you didn\'t.'] },
    ] });
}
// retired ranger by the INN (from 3 badges): tells the THORNWILD fence story once, which sets the shared flag, then mostly talks about the camp
function spiritOldRanger() {
  const fence = ['The THORNWILD fence? I built that, forty years back.', 'Without it, folks walked round the bottom', 'of the ledges and climbed right back up.', 'The fence keeps the ledges one-way.', 'Pull it down and the whole trail goes wrong.'];
  if (!flags.fence) { flags.fence = 1; return fence; }
  return altLines(['Forty years a ranger.', 'Now I sit by the INN and let the trails come to me.'], [
    { when: { night: true }, lines: ['The INN light\'s on. Always is.', 'I used to steer home by it, off the river road.'] }, { lines: fence }], 'spirit-oldranger');
}
// OLD FORT (real anchor: St. Augustine's coquina fort). South of River Road.
// A moated coquina fort: north drawbridge and south sally port make a loop; east dune shore with a ledge.
function buildFort() {
  const ROWS = [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT::TTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT::TTTT',
    'TT,,,,,,,,,,,,,,,,,,..............::YYTT',
    'TT,,,YY,,,,,,,,,,,,,..............::YYTT',
    'TT,,,YY,,,,,,,R:::::::::::::::::::::..TT',
    'TT,,,,,,,,,,,,,:::::::::::::::::::::..TT',
    'TT,,,,,,,,,,,,,::,,,......,,,,,,,,,,,,TT',
    'TT.............::.........,,,,,,,,,,,,TT',
    'TT,,~~~~~~~~~~~BB~~~~~~~~~~~;;;;;;;;;;TT',
    'TT,,~KK~~~~~~~~BB~~~~~~~~KK~;;;;;;;;;;TT',
    'TT,,~KKKKKKKKKK..KKKKKKKKKK~;;;,,,,,,;TT',
    'TT,,~~KKKKKKKKK..KKKKKKKKK~~;;;,,,,,,;TT',
    'TT,,~~KK................KK~~;;;,,,,,,;TT',
    'TT,,~~KK.,,,,,,.....R...KK~~;;;,,,,,,;TT',
    'TT,,~~KK.,,,,,,.........KK~~;;;,,,,,,;TT',
    'TT,,~~KK.,,,,,,.........KK~~LLLLL;;LLLTT',
    'TT,,~~KK.........,,,,,..KK~~;;;;;RR;;;TT',
    'TT,,~~KK.........,,,,,..KK~~;;;;;;;;;;TT',
    'TT,,~~KK....R....,,,,,..KK~~;;;,,,,,,;TT',
    'TT,,~~KK.........,,,,,..KK~~;;;,,,,,,;TT',
    'TT,,~~KK................KK~~;;;,,,,,,;TT',
    'TT,,~~KKKKKKKKKKKKKKKK..KK~~;;;,,,,,,;TT',
    'TT,,~KKKKKKKKKKKKKKKKKBBKKK~;;;,,,,,,;TT',
    'TT,,~KK~~~~~~~~~~~~~~~BB~KK~;;;;;;;;;;TT',
    'TT,,~~~~~~~~~~~~~~~~~~BB~~~~;;;;;;;;;;TT',
    'TT,,;;;;;;;;;;;;;;;;;;;;;;;;.;;;;;;;;;TT',
    'TT,,,,,,,,YY,,,,,,,,,,RR,,,,..........TT',
    'TT,,,,,,,,,,,,,,,,,,,,,,,,,,..........TT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length;
  return {
    name: 'OLD FORT', MW: W, MH: H, map: m, route: 'old_fort', start: [34, 1],
    signs: [
      { x: 33, y: 2, text: ['OLD FORT', 'Built of coquina shell stone. Cannonballs sank into the walls instead of breaking them.'] },
      { x: 14, y: 7, text: ['NORTH GATE', 'Drawbridge open dawn to dusk. The garrison left long ago. Mostly.'] },
    ],
    buildings: [{ x: 10, y: 11, w: 1, h: 1, art: 'fortDoor', door: [10, 11], get enter() { return fortRoomOpen() ? ['fort_casemate', 4, 5] : undefined; }, // storeroom in the north wall, locked at night
      text: ['The storeroom door is locked for the night.', 'From inside comes the sound of boots, marching in step.'] }],
    reads: [
      { x: 14, y: 10, text: ['Over the gate, a royal coat of arms', 'is carved into the shell stone.'] },
      { x: 17, y: 10, text: ['Over the gate, a royal coat of arms', 'is carved into the shell stone.'] },
      { x: 20, y: 13, text: ['OLDEST BENCH IN THE OLD FORT.', 'Probably.', 'Around here, everything is the oldest something.'] },
      { x: 24, y: 16, text: ['Someone carved a name into the coquina long ago.', 'Most of it has worn away.', 'Only the last two words are left: \'...DESPITE THEM.\''] },
    ],
    npcs: [
      ['ranger', 18, 13, () => altLines(['I lock up at dusk, but the night watch never leaves.', 'DRILLSHADE still march the walls, calling the old drills.'], [
        { when: { night: true }, lines: ['Should have gone home an hour ago.', 'The DRILLSHADE always want one more count.'] },
        { when: { has: 'coquina', chance: 0.25 }, lines: ['Is that a COQUINA BADGE?', 'Same shell stone as these walls. Wear it proudly.'] }], 'fort-ranger')],
      ['boy', 30, 24, () => altLines(['The coquina here is the same shell stone COQUILL are made of!', 'They love these walls.'], [
        { lines: ['I tried to take a chip of the wall home once.', 'A COQUILL took it back. Fair enough.'] }], 'fort-boy')],
      ['elder', 17, 12, ['Everyone calls that a "crest."', 'A crest is only the bit on top of the helmet!', 'I come every Saturday to tell people.', 'Nobody has thanked me yet.'], undefined, { still: true, dir: 'up', when: () => cond({ dow: 6, hours: [8, 17] }) }],
      ['watcher', 36, 9, () => altLines(['Don\'t call it the MONARCH in front of me.', 'It was named for the wrong king, they say.', 'In our society we call it the WANDERER.', 'One day the proper name will come back.'], [
        { when: { weather: 'rain' }, lines: ['No butterflies in the rain.', 'They have more sense than I do.'] }], 'fort-dunes'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [7, 19] }) }],
      ['daytripper', 24, 3, () => altLines(['The guide says cannonballs just sank into these walls.', 'I threw a pebble at the wall.', 'It bounced. I\'m a little let down.'], [
        { when: { weather: 'rain' }, lines: ['We came all this way and it\'s raining.', 'The walls don\'t seem to mind. They\'ve seen worse.'] }], 'fort-tourist'), undefined, { when: () => cond({ hours: [8, 17] }) }],
      ['picker', 21, 14, ['We\'re on a school trip!', 'Teacher says the walls are made of shells.', 'I licked one to check. It\'s shells.'], undefined, { when: () => cond({ hours: [9, 14], dow: [1, 2, 3, 4, 5] }) }],
      ['pilot', 17, 7, () => altLines(['Ghost tour! ...Just you tonight? That\'s all right.', 'They prefer small groups.'], [
        { when: { date: '10-31' }, lines: ['Ghost tour! Biggest night of the year.', 'For them, I mean. We\'re just visiting.'] }], 'fort-ghosts'), undefined, { still: true, dir: 'down', when: () => cond({ hours: [20, 5] }) }],
    ],
    exit(nx, ny) { if (ny < 0 && nx >= 34 && nx <= 35) return ['river', nx, AREAS.river.MH - 1]; },
  };
}
// the storeroom in the fort's north wall: open dawn to dusk like the drawbridge; its door art is drawn once by initArt
function fortRoomOpen() { return !isNight(); }
function fortDoorArt() {
  return canvasTile(x => { const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
    x.drawImage(T.wall, 0, 0); R('#8a7a60', 3, 2, 10, 14); R('#2e1c0e', 4, 3, 8, 13); R('#7a4a26', 5, 4, 6, 12); R('#5a3418', 7, 4, 1, 12); R('#5a3418', 9, 4, 1, 12);
    R('#3a2414', 5, 7, 6, 1); R('#3a2414', 5, 12, 6, 1); R('#d0a848', 10, 9, 1, 2); R('#8a7a60', 3, 1, 10, 1); R('#2e1c0e', 5, 2, 6, 1); });
}
function fortCasemate() {
  return buildRoom({ name: 'STOREROOM', out: ['fort', 10, 12],
    rows: ['WWWWwWWWWW',
           'Wgg..bb.RW',
           'W........W',
           'W..t.....W',
           'Wp......pW',
           'WWWWmWWWWW'],
    npcs: [
      ['girl', 3, 2, ['I read a book proving giants built this fort.', 'Terribly convincing.', 'Then I read a book proving they didn\'t.', 'Also terribly convincing.', 'So now I just read the signs. Signs don\'t argue.'], undefined, { still: true, dir: 'left' }],
      ['elder', 7, 3, () => altLines(['The garrison kept powder in this room, once.', 'Now we keep the things people find in the walls.'], [
        { lines: ['Every so often the wall gives something back.', 'A button. A coin. Once, a whole cannonball.'] }], 'fort-docent'), undefined, { still: true, dir: 'left' }],
    ],
    reads: [
      { x: 1, y: 1, text: ['A display case: an old glass etched with a white rose,', 'two small buds, and one word.', 'The word is REDEAT.', 'The card says it means "may he come back."'] },
      { x: 2, y: 1, text: ['A block of coquina with a cannonball stuck in it.', 'The card says: "It did not break. It just sank in."'] },
      { x: 5, y: 1, text: ['Garrison records. Mostly about rations,', 'and complaints about the rations.'] },
      { x: 6, y: 1, text: ['A very old guard roster.', 'One name has the night watch every single night.', 'For a hundred years.'] },
      { x: 8, y: 1, text: ['A neat stack of cannonballs, counted every morning.', 'There is always one more than yesterday.'] },
      { x: 4, y: 0, text: ['Through the gun port: the moat, and the river beyond.', 'A good view for waiting.'] },
      { x: 3, y: 3, text: () => quests.letters_fort === 'done' ? ['An empty tray, and a card:', '"LETTERS RETURNED TO THEIR FAMILIES. THANK YOU."']
        : quests.letters_fort ? ['An empty tray, and a card:', '"LETTERS ON LOAN TO SPIRIT CAMP."'] : ['A tray of old garrison letters, waiting to be read.', 'They were found in this very wall.'] },
    ] });
}
function roomsCape() { // rooms inside Cape Halcyon and the Launch Range
  AREAS.cape_annex = buildRoom({ name: 'LAUNCH CONTROL ANNEX', out: ['cape', 6, 20],
    rows: ['WWwWWWWwWW',
           'W........W',
           'W.dddddd.W',
           'W........W',
           'Wb.......W',
           'Wb..tt..pW',
           'W........W',
           'WWWWmmWWWW'],
    npcs: [
      ['girl', 2, 3, () => launchTalk(capeWeather) || altLines(['Between launches, I forecast the picnic tables.', 'Sunny, with a chance of sandwiches.'],
        [{ when: { months: [6, 7, 8, 9], hours: [12, 19] }, lines: ['Storm season. Every afternoon, a thunderhead.', 'Every evening, we launch behind it.'] }], 'annex-weather'), undefined, { still: true, dir: 'up' }],
      ['engineer', 4, 3, () => launchTalk(capeEngines) || ['Between launches we study the last one.', 'Then the next one flies a little better.'], undefined, { still: true, dir: 'up' }],
      ['ranger', 6, 3, () => launchTalk(capeRange) || ['I watch the sky and the sea lanes.', 'Today they\'re quiet. I like quiet.'], undefined, { still: true, dir: 'up' }],
      ['elder', 7, 5, () => capeDirector(), undefined, { still: true, dir: 'left' }],
    ],
    reads: [
      { x: 4, y: 0, text: () => ['THE BIG CLOCK', ...launchBoardA()] }, { x: 5, y: 0, text: () => ['THE BIG CLOCK', ...launchBoardA()] },
      { x: 2, y: 0, text: () => capeView() }, { x: 7, y: 0, text: () => capeView() },
      { x: 1, y: 4, text: ['Binders: LAUNCH PROCEDURES, volumes 1 to 12.', 'Volume 7 is missing. Everyone says someone else has it.'] },
      { x: 1, y: 5, text: ['FLIGHT RULES. The thickest binder on the shelf.', 'Every rule in it is there because', 'something once went wrong.'] },
      { x: 4, y: 5, text: ['Coffee, and a box of donuts with one left.', 'Nobody takes the last one. It\'s been there two launches.'] }, { x: 5, y: 5, text: ['A headset, a clipboard and a cold cup of coffee.'] },
    ] });
  AREAS.cape_house = buildRoom({ name: 'HOUSE', out: ['cape', 11, 22],
    rows: ['WWwWWwWW',
           'Wb....zW',
           'W..t...W',
           'W.rrr..W',
           'W......W',
           'WWWmmWWW'],
    npcs: [['causeway', 5, 2, () => capeHomeTalk(), undefined, { still: true }]],
    reads: [
      { x: 1, y: 1, text: ['A very long book with a bookmark near the end.', 'Three weeks of causeway mornings, by the look of it.'] },
      { x: 3, y: 2, text: ['Two folded lawn chairs, a cooler and a sun hat,', 'packed and waiting by the table.'] },
      { x: 4, y: 0, text: ['A calendar. Every morning this month is circled.', 'Inside each circle, in small letters: SCRUB.'] },
    ] });
}
// v0.27 CAPE HALCYON (Space Coast town, real anchor: Titusville/Cape Canaveral). South: Glowwater Lagoon bridge.
// North Beachline, west River Road and east Launch Range are closed for now; the gym is still being built.
function buildCape() {
  const W = 32, H = 26, m = newArea(W, H);
  fill(0, 0, W, 2, 'T'); fill(0, H - 2, W, 2, 'T'); fill(0, 0, 2, H, 'T'); fill(W - 2, 0, 2, H, 'T');
  fill(15, 10, 2, 16, ':');                                 // bridge road from the lagoon
  fill(2, 12, 28, 2, ':'); fill(0, 12, 2, 2, ':'); fill(30, 12, 2, 2, ':'); // Launch Avenue (west/east closed)
  fill(15, 0, 2, 12, ':');                                  // north road (River Road; v0.42 swap with the west road)
  fill(7, 9, 1, 3, ':'); fill(12, 9, 1, 3, ':'); fill(22, 8, 1, 4, ':');
  fill(20, 15, 9, 8, ';'); fill(26, 2, 4, 10, '~'); fill(24, 15, 6, 9, '~'); // river shore + Banana River
  fill(21, 7, 2, 1, ':');                                   // v0.29: gym path
  fill(20, 16, 3, 1, 'F'); fill(20, 20, 3, 1, 'F');         // launch viewing park rails
  for (const [a, b] of [[4, 21], [14, 22], [3, 10], [18, 18], [21, 18], [9, 15]]) m[b][a] = '*';
  for (const [a, b] of [[3, 20], [13, 15], [18, 22]]) m[b][a] = 'Y';
  fill(2, 22, 3, 2, 'T');
  fill(24, 2, 2, 4, ',');                                   // the empty lot by the river, gone to weeds
  return {
    name: 'CAPE HALCYON', MW: W, MH: H, map: m, route: null, start: [15, 23],
    signs: [
      { x: 14, y: 14, text: ['CAPE HALCYON', 'Gateway to the stars.'] },
      { x: 18, y: 7, text: ['CAPE HALCYON GYM', 'Leader: VEGA, the flight director. Type: ELECTRIC and FLYING'] },
      { x: 6, y: 9, text: ['INN', 'Free healing for every monster.'] },
      { x: 11, y: 9, text: ['ORBIT MARKET', 'Launch-day supplies, medicine and Skill Seeds.'] },
      { x: 19, y: 17, text: ['LAUNCH VIEW PARK', 'On launch days the whole town stops to watch.', 'ROCKET GARDEN, rear lawn.', 'Please do not water the rockets.'] },
      { x: 3, y: 11, text: ['WEST: BEACHLINE', 'Route 8 to Starlight City.'] },
      { x: 29, y: 11, text: ['EAST: LAUNCH RANGE', 'Restricted area. Crews with the LIFTOFF BADGE only.'] },
      { x: 17, y: 2, text: ['NORTH: RIVER ROAD', 'Route 12 to Prairieton.'] },
      { x: 19, y: 16, get text() { return capeBoard(); } }, // PAD B's board: always two weeks out
      { x: 18, y: 16, get text() { return ['PAD A', ...launchBoardA()]; } }, // beside it, PAD A's own times, as on the range
      { x: 10, y: 9, text: ['SABALIA\'S REGIONAL GEM: THE MOONSTONE', 'Chosen for the Moon.', 'None has ever been found in Sabalia. Or on the Moon.'] },
      { x: 14, y: 10, text: ['RITA\'S LAUNCH-DAY SNACKS', 'Call ahead! Our number starts with 3-2-1,', 'like everyone\'s on the Cape.'] },
      { x: 19, y: 23, text: ['MOON PINE', 'Grown from a seed that flew around the Moon.', 'It behaves like any other pine.'] },
      { x: 24, y: 6, text: ['COMING SOON: LUXURY HOMES', 'The sign is faded almost white.', 'The lot is all weeds and one very old tortoise.'] },
    ],
    buildings: [
      { x: 5, y: 4, w: 5, h: 5, art: 'healHall', door: [7, 8], enter: ['center_c', 5, 7] },
      { x: 10, y: 3, w: 5, h: 6, art: 'stall', door: [12, 8], shop: 'cape_market' },
      { x: 19, y: 2, w: 5, h: 5, art: 'gymLaunch', door: [21, 6], enter: ['gym3', 5, 12] },
      { x: 4, y: 15, w: 5, h: 5, art: 'lab', door: [6, 19], get enter() { return badges.includes('liftoff') || quests.letter_moon === 'active' ? ['cape_annex', 4, 7] : undefined; }, get text() { return ['LAUNCH CONTROL ANNEX. The door is badge-locked.', ...capeGlass(), ...capeNote]; } }, // opens for LIFTOFF BADGE crews, and for anyone carrying something for the director
      { x: 9, y: 17, w: 5, h: 5, art: 'houseGreen', door: [11, 21], get enter() { return capeOut() ? undefined : ['cape_house', 3, 5]; }, text: ['It\'s locked. A note: "At the causeway for the launch!"', 'Under it, older notes: \'At the causeway.\'', '\'At the causeway.\' \'STILL at the causeway.\''] }, // open when they're home
    ],
    npcs: [
      ['elder', 9, 13, () => (!cond({ date: '12-24' }) && launchTalk(capeOldTimer)) || altLines(['I watched the first rockets go up from this very street.', 'Monsters still gather on the shore every launch night.'], [
        { when: { date: '12-24' }, lines: capeOldNight },
        { lines: ['There\'s a valve on PAD B with real flight heritage.', 'It first flew before you were born.', 'It\'s very proud. It refuses to be replaced.'] },
        { lines: ['The big assembly hangar is so tall,', 'clouds form inside it on muggy days.', 'So the tour guide says.', 'I\'ve never brought an umbrella in to check.'] },
        { when: { weather: 'rain' }, lines: ['Rain on launch day used to mean a long wait.', 'Now they fly between the showers. Show-offs.'] }], 'cape-elder')],
      ['girl', 18, 12, () => altLines(['The gym leader here trains ELECTRIC and FLYING types.', 'VEGA is back from launch season. Good luck!'], [
        { when: { has: 'liftoff', chance: 0.5 }, lines: ['VEGA told the whole street you never once scrubbed.', 'She doesn\'t say that about many people.'] },
        { when: { weather: 'rain' }, lines: ['VEGA\'s team loves a thunderstorm.', 'Maybe wait for the sun before you challenge her.'] }], 'cape-girl')],
      ['boy', 22, 19, () => launchTalk('eager') || altLines(['Sometimes a glowing rock falls near the launch range.', 'Grown-ups say it\'s just space junk. I don\'t think so.'], [
        { when: { hours: [5, 9] }, lines: ['Did you hear the BA-BOOM this morning?', 'Two booms, right together.', 'That\'s just something coming home from space.', 'Mom slept through it.'] }], 'cape-boy')],
      ['ranger', 28, 13, () => badges.includes('liftoff') ? capeGate() : ['LAUNCH RANGE is restricted.', 'Win the LIFTOFF BADGE from VEGA and you count as crew.']],
      // the Annex lawn: two engineers from different shops, the county clerk, and the survey-taker passing through
      ['capeSuit', 4, 21, capeTwice(['Our contract pays by the hour,', 'so our countdowns are very, very thorough.', 'Every step checked, reviewed, and checked again.', 'Then we break for lunch.'],
        ['I\'m reading a pamphlet on why everything', 'costs more every single year.', 'It cost forty dollars.']), undefined, { still: true, dir: 'right', when: () => cond({ hours: [7, 21] }) }],
      ['engineer', 5, 21, capeTwice(['We build one, test it till it breaks,', 'and build the next one by Friday.', 'The fellow in the tie wrote a report about us.', 'It\'s still in review.'],
        ['Two parts oxidizer to one part fuel,', 'near enough, and a dash of luck.', 'My granddad mixed his favorite drink the same way.'], capeShop), undefined, { still: true, dir: 'left', when: () => cond({ hours: [7, 21] }) }],
      ['girl', 3, 16, () => altLines(['I\'ve searched every county record', 'for that THORNWILD fence.', 'No permit. No plan.', 'Just a note in the margin:', '"Ask the ranger who built it."'],
        [{ when: { flag: 'fence' }, lines: ['The ranger at SPIRIT CAMP built that fence?', 'It\'s in the records now.', 'All it ever needed was somebody to ask.'] }], 'cape-clerk'), undefined, { when: () => cond({ hours: [8, 17] }) && (() => badges.length >= 3)(), still: true, dir: 'right' }],
      ['clerk', 10, 11, ['Survey three: has a rocket ever landed in your yard?', 'Four percent said yes.', 'Two showed me. One was a heron. One was a mailbox.'], undefined, { when: () => cond({ hours: [9, 17] }) && (() => nellStop() === 'cape')(), still: true }],
      // Launch Avenue
      ['capeGran', 12, 14, () => altLines(['Call me MA\'AM, dear. To rhyme with "jam," not "farm."', 'I\'m not royalty. I simply like things done properly.'], [
        { when: { night: true }, lines: ['Out after dark, dear? Mind the crowds on launch nights.', 'They park on my lawn and call it "the good spot."'] },
        { when: { weather: 'rain' }, lines: ['A lady never runs from the rain.', 'She walks briskly and complains afterwards.'] }], 'cape-maam'), undefined, { still: true, when: () => cond({ hours: [7, 21] }) }],
      ['keeper2', 4, 11, ['Off to STARLIGHT CITY? Their leader is SABLE.', 'Lovely name. Sable is black, you know.', 'She\'d look splendid on a field of gold.'], undefined, { when: () => !badges.includes('encore'), still: true, dir: 'left' }],
      ['keeper', 8, 11, () => altLines(['Twelve hours on the pad. Now I sleep through the launch.', 'I always do. I hear it fine in my dreams.'], [
        { when: { night: true }, lines: ['Night shift. The pad lights are so bright out there,', 'the moths think it\'s noon.'] },
        { when: { months: [6, 7, 8, 9], hours: [12, 18] }, lines: ['Afternoon storms roll in every day this time of year.', 'We launch in the gaps. There are always gaps.'] }], 'cape-tech')],
      ['sailor', 24, 14, () => launchTalk(capeAngler) || altLines(['The fish go quiet before a launch.', 'Then the whole river shivers, and they bite like mad.'], [
        { when: { night: true }, lines: ['The river glows a little at night, out by the range.', 'Stir it with your hand and it sparkles.'] },
        { when: { weather: 'rain' }, lines: ['Rain\'s good for fishing. Bad for my sandwich.'] }], 'cape-angler'), undefined, { still: true, dir: 'down' }],
      // LAUNCH VIEW PARK
      ['birder', 18, 17, () => launchTalk(capeBench, true) || ['The clock stopped at T-minus nine minutes!', 'Don\'t panic. It\'s supposed to.', 'It\'s a planned hold.', 'The clock waits. The coffee doesn\'t.'], undefined, { still: true, dir: 'right', when: () => cond({ hours: [7, 21] }) }],
      ['causeway', 21, 17, () => capeRegular(), undefined, { when: () => capeOut(), still: true, dir: 'right' }],
      ['picker', 20, 21, () => launchTalk(capeVendor) || altLines(['BOILED PEANUTS! Hot and salty.', 'Yes, they\'re supposed to be soft.', 'Launch crews buy a bag before every countdown.', 'For luck, they say.'], [
        { when: { weather: 'rain' }, lines: ['Rain or shine, the peanuts are hot.', 'The rain just adds salt.'] }], 'cape-peanuts'), undefined, { still: true, dir: 'up', when: () => cond({ hours: [8, 21] }) }],
      ['bugkid', 18, 20, ['Grandpa says buy land, they aren\'t making any more of it.', 'So I bought an acre of the MOON,', 'from a man at the market.', 'Ten dollars! They\'ve got loads.'], undefined, { when: () => cond({ hours: [8, 19] }) }],
      ['scholar', 19, 20, () => capeLandMan(), undefined, { when: () => badges.length === 3, still: true, dir: 'right' }],
      ['elder', 22, 17, ['By imperial decree, the next rocket', 'shall carry my letter to the MOON.', 'They haven\'t written back.', 'Very busy up there, I expect.'], undefined, { when: () => badges.includes('encore') && quests.letter_moon === 'done' && [0, 6].includes(clockNow().getDay()), still: true, dir: 'right' }],
      ['beach', 21, 15, () => launchTalk(capeVisitor) || ['First launch! We drove nine hours to see it.', 'The kids fell asleep in the car.', 'I\'ll wake them at T-minus one.'], undefined, { when: () => capeCrowd(), still: true, dir: 'right' }],
      ['boy', 22, 21, () => launchTalk(capeLocal) || ['Lawn chair, cooler, bug spray. You learn.', 'Tourists bring cameras. Locals bring bug spray.'], undefined, { when: () => capeCrowd(), still: true, dir: 'right' }],
    ],
    reads: [ // the Annex windows, and the chalkboard leaning on the market stall
      { x: 5, y: 19, text: () => capeWindow() },
      { x: 7, y: 19, text: () => capeNoteLines() },
      { x: 14, y: 8, text: ['LAUNCH ODDS (in chalk)', 'Next launch flies this month: 18%.', 'Next launch is announced as "two weeks away": 97%.'] },
    ],
    exit(nx, ny) {
      if (ny >= H && nx >= 15 && nx <= 16) return ['lagoon', nx - 5, 0];
      if (ny < 0 && nx >= 15 && nx <= 16) return ['river', nx + 5, AREAS.river.MH - 1];   // v0.42: north = River Road (Prairieton); v0.44 split map
      if (nx < 0 && ny >= 12 && ny <= 13) return ['beachline', AREAS.beachline.MW - 1, ny + 29]; // west = Beachline (Starlight)
      if (nx >= W && ny >= 12 && ny <= 13) return badges.includes('liftoff') ? ['launch', 0, ny] : 'LAUNCH RANGE is restricted. Crews only: show a LIFTOFF BADGE.';
    },
  };
}
// Cape Halcyon: the PAD B board, the green house family's hours at the causeway, the launch-day crowd, and lines that follow the launch
const launchMon = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const capeWhy = ['Weather.', 'Upper-level winds.', 'Range fouled by a boat.', 'Minor hydrogen leak. Tightening things.', 'Awaiting a signature.', 'Signature received. Awaiting the second.',
  'Review board in session.', 'Review of the review board.', 'Static. The fancy kind.', 'JAYSKIT nesting on the service arm.', 'Customer request.', 'A valve with flight heritage declined to open.', 'Ground equipment (a hose).', 'Polling the team... polling...'];
function capeBoard() { // always fourteen days out, one reason a day; one July morning it says something else
  const d = clockNow(), b = launchDay(d, 14), net = `NEXT LAUNCH: NO EARLIER THAN ${launchMon[b.getMonth()]} ${b.getDate()}`;
  if (launchPadB(d)) return ['PAD B', 'LIFTOFF 9:32 AM.', 'STATUS: All stations nominal.'].concat(launchPadB(d) === 'flew' ? [`${net}.`] : []); // the next date goes up once it has flown
  const doy = launchSerial(d) - launchSerial(new Date(d.getFullYear(), 0, 1)), why = capeWhy[doy % capeWhy.length];
  return ['PAD B', net, ...(Object.keys(BADGES).every(b => badges.includes(b)) ? ['(Revised.)'] : []), `STATUS: ${why === 'Range fouled by a boat.' && quests.parcel_beacon === 'done' ? 'Range fouled by fishing vessel REEL TIME.' : why}`];
}
function capeOut() { // the green house family: at the causeway every morning, and for an hour either side of a PAD A launch; home otherwise
  const s = launchState(), h = s.now.getHours();
  return (h >= 6 && h < 12) || (!!s.ev && s.ev.pad === 'A' && s.t > -3600 && s.t < 1800);
}
function capeCrowd() { const s = launchState(); return !!s.ev && s.ev.pad === 'A' && s.t > -7200 && s.t < 1800 && s.phase !== 'scrub'; } // launch-day visitors at the park
function capeTwice(a, b, role) { let n = 0; return () => (role && launchTalk(role)) || (n++ % 2 ? b : a); } // a second talk gets the second thought
function capeGate() { const s = launchState(), nx = launchNext(s.now, s.now.getTime() - 60000);
  return ['Crew! Go on through.', s.phase === 'scrub' ? 'PAD A scrubbed. They\'ll stand it down tonight.' : nx ? `PAD A goes ${launchWhen(nx, s.now)}.` : 'Keep clear of the tower.']; }
function capeGlass() { return altLines(['Through the glass: screens full of countdown clocks.'], [{ lines: ['Through the glass: someone presenting chart 47 of 112.', 'Nobody has moved in an hour.'] },
  { lines: ['Through the glass: a review board.', 'The whiteboard says \'CONFLICT OR MISTAKE?\'', '\'MISTAKE\' is circled. It is always circled.'] }], 'cape-annex-glass'); }
const capeOldNight = ['On this night long ago,', 'the first crew flew all the way round the moon.', 'My father swore they bumped the sky and cracked it.', 'Says that\'s why the stars twinkle.']; // the old-timer's one night of the year
function capeNoteLines() { const d = clockNow(), m = launchSlot(d), tm = m < 0 ? '' : launchWhen(launchAt(d, m), d).split(', ')[1]; // today's window, or the old note on a day with none
  const gone = m >= 0 && launchScrub(d) && d.getTime() >= launchAt(d, m).getTime() - 31e3; // once today's count has scrubbed, the note is out of date
  return m < 0 ? capeNoteOld : [gone ? 'A note taped to the glass, now stamped SCRUBBED:' : 'A note taped to the glass:', `'Today's window opens ${tm}. Closes ${tm}.'`, '\'Please be punctual.\'']; }
const capeNoteOld = ['An old note, still taped to the glass:', '\'Today\'s window opens 6:12 PM. Closes 6:12 PM.\'', '\'Please be punctual.\'']; // on a day with no launch
const capeNote = { *[Symbol.iterator]() { yield* capeNoteLines(); } }; // spread into the Annex door's text, read fresh each time
function capeWindow() { const s = launchState(); return s.ev && s.ev.pad === 'A' && s.t < 0 && s.t > -7200 && s.phase !== 'scrub' ? [...capeGlass(), `The biggest clock reads T-MINUS ${launchHMS(launchClock(s.t))}.`] : capeGlass(); }
const capeRegularCheer = ['Did you SEE it?! Straight up, right on time!', '...I was buying peanuts. Heard it was lovely.']; // the morning PAD B flies
function capeRegular() { // waits every morning for PAD B
  const d = clockNow(), mins = d.getHours() * 60 + d.getMinutes();
  if (d.getMonth() === 6 && d.getDate() === 16 && mins >= 572 && mins < 720) return capeRegularCheer;
  return (launchState().ev || {}).pad === 'A' && launchTalk(capeRegulars) || ['We\'ve driven out to the causeway,', 'every morning for three weeks.', 'We have a system now.', 'Lawn chairs, a cooler, a long book. Mostly the book.'];
}
function capeLandMan() { // the travelling land enthusiast, three badges in
  const d = clockNow();
  if (d.getMonth() === 8 && d.getDate() === 2) return ['Today is the birthday of a great man.', 'You\'ve likely never heard of him.', 'That\'s rather the problem, you see.'];
  return badges.includes('liftoff') ? ['Every time a rocket goes up, so does', 'the price of land in CAPE HALCYON.', 'The crews do all the work.', 'The folks who own the lots just watch from the porch.']
    : ['Ah, you again! Have you got a minute to talk about land?', '...Another time, then. I\'ll be by the rails.'];
}
// what some of the town says while a launch is on; phases as in launchState
const capeOldTimer = { flight: ['There she goes.', 'Never gets old. I\'ve tried.'], final: ['Here we go. Count it down with me.'], after: ['Did you see it? Straight up, then east over the water.', 'Same as the first ones. Faster, though.'],
  booster: ['Hear that? The first stage, landing. Imagine.', 'In my day they fell in the ocean and that was that.'], scrub: ['Scrubbed. Good. They only go when it\'s right.'] };
const capeAngler = { flight: ['Here comes the shiver...'], after: ['Told you. The fish are biting now.'], final: ['Shh. The fish know.'] };
const capeVendor = { count: ['Peanuts! Get your lucky peanuts! Countdown special!'], final: ['Quiet, everybody. Peanuts after.'], flight: ['GO! GO! ...Peanuts?'], after: ['Sold out of lucky peanuts. Worked again.'], scrub: ['Scrub! Half-price peanuts. Commiseration special.'] };
const capeLocal = { count: ['First time? Watch the base of the pad, not the top.', 'The light comes first. The sound gets here later.'], final: ['Here it comes. Wait for the sound.'], flight: ['...and THERE\'s the sound.'],
  after: ['Did you feel it in your chest? That\'s the good part.'], get scrub() { return [`Scrubbed. Happens. We'll be back ${launchAgain()}.`]; } };
const capeRegulars = { stand: ['PAD A goes up today. Very regular.', 'We\'re waiting for PAD B, though. Any day now.'], count: ['PAD A again. They\'re very good at it.', 'PAD B is the one we\'re here for. Any day now.'],
  flight: ['Oh, that\'s lovely. Very nice.', 'Not PAD B, though.'], after: ['Lovely launch. Right on time. Again.', 'PAD B tomorrow, maybe. We\'ll be here.'] };
const capeWeather = { stand: ['Weather is 90 percent GO.', 'The other ten percent is one cloud I don\'t trust.'], count: ['Weather is GO. Winds are light.', 'That cloud is behaving. For now.'],
  final: ['Weather GO.'], flight: ['Clean through the clouds. Lovely.'], after: ['Weather was GO all the way up.', 'I\'ll take the credit. Nobody else wants it.'], scrub: ['Not the weather this time. For once.'] };
const capeVisitor = { stand: ['There it is, on the pad. We can see it from here!', 'The kids want to know if it has a bathroom.'], count: ['How long now? Somebody wake the kids!'], final: ['Kids! KIDS! Wake up!'],
  flight: ['Look at it go! Kids, are you seeing this?'], booster: ['What was that boom? Is that supposed to happen?'], after: ['Nine hours in the car for that.', 'Worth every mile.'], scrub: ['Scrubbed? After nine hours in the car?', 'Well. We\'ll stay another night.'] };
const capeBench = { stand: ['It\'s on the pad. I come early for my bench.', 'Best seat in the park. I\'ve tried them all.'], count: ['Getting close. Hear how the whole park goes quiet?'], final: ['Here we go. I always count along.'],
  flight: ['Up she goes! Clean off the pad!'], booster: ['There\'s the double boom. The first stage, home again.'], after: ['Right on time. I knew it would be.'], get scrub() { return [`Scrubbed. I'll be on this bench again ${launchAgain()}.`]; } };
const capeShop = { stand: ['The rocket on the pad? We built its engines.', 'I check on them like a parent at a school play.'], count: ['It\'s fueled. I can\'t watch. I\'m watching.'], final: ['Come on, come on, come on...'],
  flight: ['YES! Those are OUR engines!'], booster: ['First stage is home. Flying again by Friday.'], after: ['Did you see that? Our engines did that.'], scrub: ['Scrub. Fine. We take it apart and find out why.', 'Honestly, that\'s my favorite part.'] };
const capeEngines = { stand: ['She\'s on the pad.', 'Fueling starts an hour before liftoff.'], count: ['Tanks are full. She\'s venting right on schedule.'], final: ['Engines GO.'],
  flight: ['Pressures good... good... good.'], booster: ['First stage is down! Ha! Back in the hangar by Friday.'], after: ['Nominal. It\'s the best word we have.'],
  scrub: ['The computer stopped the count at T-31 seconds.', 'It saw something it didn\'t like. That\'s its job.'] };
const capeRange = { stand: ['Roads and channels close an hour before liftoff.'], count: ['Range is GO. Every road and channel is clear.'], final: ['Range GO.'],
  flight: ['Tracking. Right down the line.'], after: ['Range is open again. Everybody can go home.'] };
function capeDirector() { const s = launchState(), nx = launchNext(s.now, s.now.getTime());
  return { none: ['Welcome to the floor, crew.', `Next launch: ${nx ? launchWhen(nx, s.now) : 'TBD'}. Until then, coffee.`], stand: ['Welcome to the floor, crew.', `Liftoff in ${launchSpan(-s.t)}.`],
    count: s.t > -1140 && s.t < -540 ? ['We\'re in the planned hold at T-minus 9 minutes.', 'Stretch your legs. Not too far.'] : [`T-minus ${launchSpan(launchClock(s.t))}. Everyone at their stations.`],
    final: ['Quiet on the floor, please.'], flight: ['Liftoff. Nice and clean.'], booster: ['The first stage is home. Well done, everyone.'], after: ['Good flight, everyone.', 'Now we write it all down.'],
    scrub: ['We\'re scrubbed for today.', 'Safe the vehicle. We go again when it\'s ready.'] }[s.phase] || ['Welcome to the floor, crew.']; }
function capeView() { const s = launchState(), up = s.ev && s.ev.pad === 'A' && (s.t < 0 || s.phase === 'scrub');
  return ['Far off across the scrub: the towers on the range.', up ? 'A white rocket stands on PAD A, breathing out cold clouds.' : s.ev && s.t >= 0 && s.t < 300 ? 'A column of smoke is leaning slowly west.' : 'PAD A stands empty. They\'ll roll the next one out soon.']; }
const capeHomeFlown = ['PAD A went up on time. It always does.', 'Lovely. But it isn\'t the one we\'re waiting for.']; // home after a launch that went
function capeHomeTalk() { // the green house, when the family is home from the causeway
  const s = launchState(), d = s.now;
  if (d.getMonth() === 6 && d.getDate() === 16 && d.getHours() >= 12) return ['PAD B went up this morning, and I missed it.', 'Same time next year, I suppose.'];
  if (isNight()) return ['Early to bed. We like to be on the causeway by six.', 'Six in the morning. The good spots go fast.'];
  if (s.ev && s.ev.pad === 'A' && !s.ev.scrub && s.t >= 1800) return capeHomeFlown;
  return ['Back from the causeway. Nothing went up.', 'We\'ll go again in the morning. We always do.'];
}
function roomsCity() { // rooms inside Starlight City (their doors open at the hours set in buildStarlight)
  const hr = () => clockNow().getHours(), dow = () => clockNow().getDay();
  AREAS.city_heron = buildRoom({ name: 'BLUE HERON APARTMENTS', out: ['starlight', 35, 9],
    rows: ['WWwWWNWWwW',
           'Wbbbb....W',
           'W....rr..W',
           'Wh...rr.CW',
           'Wh...rr.CW',
           'Wp...rr.pW',
           'WWWWmmWWWW'],
    npcs: [['cityTenant', 6, 2, () => !cond({ hours: [7, 9] }) && cityRain() ? ['Half the building is down here waiting out the rain.', 'It\'s the most I ever see my neighbors.']
        : altLines(['Forty flats here, and I know maybe three people.', 'One of them plays the trumpet. Everybody knows him.'], [
        { when: { hours: [7, 9] }, lines: ['Off to work. Have you seen a black umbrella?', 'Never mind. Everybody\'s umbrella is black.'] }], 'city-heron-tenant')],
      ['cityTrumpet', 7, 4, () => altLines(['I practice at night.', 'The stairwell has the best echo in the city.', 'Nobody has complained in writing. Out loud, yes.'], [
        { lines: ['When SABLE reappears, somebody plays a fanfare.', 'That\'s me. Back row, quietly, exactly on time.'] }], 'city-heron-trumpet'), undefined, { dir: 'left', when: () => hr() >= 10 && hr() <= 18 }]],
    reads: [{ x: 1, y: 1, text: ['MAILBOXES', 'Forty little doors.', 'A note on one: "Sorry about the trumpet. - 4B"'] },
      { x: 2, y: 1, text: ['MAILBOXES', 'Catalogs, mostly.', 'A postcard from the theme parks, to "EVERYONE."'] },
      { x: 3, y: 1, text: ['MAILBOXES', 'A parcel for 2C has waited here all week.', 'Somebody has drawn a face on it.'] },
      { x: 4, y: 1, text: ['MAILBOXES', 'The same flyer in every box:', '"LOST: BLACK UMBRELLA."'] },
      { x: 8, y: 3, text: ['The super\'s desk: a bell, a fern, and a sign.', '"Back in five minutes."'] },
      { x: 5, y: 0, text: () => ['TENANTS\' BOARD'].concat(dayPick('city-heron-board', [['Lost: one umbrella, black.', 'Found: eleven umbrellas, black.'], ['Quiet hours start at ten.', 'This means you, 4B.'],
        ['Free to a good home: one fern. It tried its best.'], ['Whoever keeps fixing the lobby clock: thank you.']])) },
      { x: 8, y: 0, text: () => isNight() ? ['Out the window, far off, the fountain changes color.'] : ['Out the window: Upper Street.', 'A lot of umbrellas go by.'] }] });
  AREAS.city_stagehome = buildRoom({ name: 'UPPER STREET FLATS', out: ['starlight', 41, 9],
    rows: ['WWwWWWWwWW',
           'Wz.bb...zW',
           'W........W',
           'W.rrrr.t.W',
           'W.rrrr.h.W',
           'W.......pW',
           'WWWWmmWWWW'],
    npcs: [['actress', 3, 3, () => altLines(['I\'m the one who vanishes in SABLE\'s show.', 'Rehearsal tonight. I still don\'t know how I do it.'], [
        { when: { hours: [7, 10] }, lines: ['Mornings are for sleeping. Shows end late.', '...Why are you in my kitchen?'] }], 'city-actress')],
      ['cityRoommate', 6, 4, ['She leaves a note on the door every night:', '"Rehearsal tonight. Don\'t wait up!"', 'I never do. I\'m asleep by nine.'], undefined, { still: true, dir: 'left' }]],
    reads: [{ x: 7, y: 3, text: ['A script, full of crossings-out.', 'The last page just says: "SHE VANISHES. (HOW? ASK SABLE.)"'] },
      { x: 3, y: 1, text: ['Old STAGE programs, every one signed.', 'One is signed only with a question mark.'] },
      { x: 4, y: 1, text: ['Books on stagecraft. One is called LEAVING A ROOM.', 'There is no second chapter.'] }] });
  AREAS.city_grovehouse = buildRoom({ name: 'GROVE HOUSE', out: ['starlight', 5, 18],
    rows: ['WWwWNWWwWW',
           'Wbb...OO.W',
           'W........W',
           'Wt......zW',
           'Wh..rrr..W',
           'Wp.......W',
           'WWWWmmWWWW'],
    npcs: [['cityGrove', 5, 3, () => !cond({ months: [12, 1, 2] }) && cityRain() ? ['Hear that? The trees out back are drinking.', 'Best sound in the city, and nobody downtown can hear it.']
        : altLines(['My father planted the groves. The city came later.', 'It grew right up to the porch. I didn\'t go anywhere.'], [
        { when: { months: [12, 1, 2] }, lines: ['Fruit\'s in! Take one from the bowl.', 'The old tree out back is still the sweetest in town.'] },
        { lines: ['People knock every week, wanting to buy.', 'I give each of them an orange and close the door. Politely.'] }], 'city-grove-man')]],
    reads: [{ x: 1, y: 1, text: ['Grove ledgers, one for every year.', 'Every crate and every cold night, in pencil.'] },
      { x: 2, y: 1, text: ['On the shelf, a photo of the groves before the city.', 'In one corner, a tiny red house.'] },
      { x: 4, y: 0, text: ['Letters pinned to the board, all from buyers.', 'Each one is answered in the same red pen: "NO."'] },
      { x: 6, y: 1, text: ['A little orange tree in a pot.', 'Grown from a seed of the old grove.', 'It has two oranges and a lot of opinions.'] },
      { x: 7, y: 1, text: ['Another little orange tree.', 'No oranges yet. It is taking its time.'] },
      { x: 1, y: 3, text: ['A bowl of oranges, and a note:', '"Help yourself. To the oranges."'] }] });
  AREAS.city_mint = buildRoom({ name: 'MINT STREET FLATS', out: ['starlight', 10, 28],
    rows: ['WWwWWWWwWW',
           'Wgg.zzz.bW',
           'W........W',
           'W..ttt...W',
           'W..hhh.rrW',
           'Wp.....rrW',
           'WWWWmmWWWW'],
    npcs: [['cityMint', 5, 2, () => cityRain() ? ['Rain! Every balcony on MINT STREET at once:', '"LAUNDRY IN!"', 'Then it stops, and we hang it all back out.']
        : altLines(['Three kids, two rooms, one balcony.', 'You can tell which balcony is ours. It has the most socks.'], [
        { when: { hours: [18, 21] }, lines: ['Dinner\'s at seven. Everybody\'s welcome.', 'Bring a chair. We ran out of chairs years ago.'] }], 'city-mint-parent')],
      ['cityMintKid', 7, 4, () => altLines(['From our balcony you can see the STAGE sign.', 'I count the flickers till I fall asleep.'], [
        { when: { has: 'encore', chance: 0.5 }, lines: ['You\'re the one who beat SABLE!', 'Can you do a trick? Vanish a sock. We have lots.'] }], 'city-mint-kid')]],
    reads: [{ x: 1, y: 1, text: ['Dishes, stacked by size. Somebody here has a system.'] },
      { x: 3, y: 3, text: ['The table is set for five.', 'There are three stools.'] },
      { x: 7, y: 0, text: () => areaWeather('starlight') === 'rain' ? ['Laundry on the balcony line, getting a second rinse.'] : ['Laundry on the balcony line. Mostly socks.'] },
      { x: 8, y: 1, text: ['Picture books, a cookbook,', 'and a library book that is very, very late.'] }] });
  AREAS.city_tower = buildRoom({ name: 'LAKEVIEW TOWER', out: ['starlight', 41, 29],
    rows: ['WWwWWwWWwWWW',
           'Wp...dd...pW',
           'W..........W',
           'W..rrrrrr..W',
           'W..rrrrrr..W',
           'Wp........pW',
           'WWWWWmmWWWWW'],
    npcs: [['pilot', 7, 2, () => altLines(['The STAGE champion! Of course you may come in.', 'The residents all want to ask you about SABLE.'], [
        { when: { hours: [0, 5] }, lines: ['Late night, champion? The lobby\'s yours.', 'I nod at everyone.', 'You\'re the first I\'ve let in at this hour.'] }], 'city-doorman'), undefined, { still: true, dir: 'left' }],
      ['cityTower', 3, 4, () => cityRain() ? ['From up top you can watch the storms walk in over the lake.', 'They always come at three. Set your clock by them.']
        : ['I\'ve lived on the top floor since the tower went up.', 'Every night at nine I watch the fountain.', 'Every night it ends on blue.']]],
    reads: [{ x: 5, y: 1, text: ['The guest book. Everyone signs it, even residents.', 'Your name is already in it.', 'The doorman wrote it in, in advance.'] },
      { x: 8, y: 0, text: () => isNight() ? ['Far below, LAKE LUMA.', 'The fountain cycles through every color.'] : ['Far below, LAKE LUMA, small as a stamp.'] }] });
  AREAS.city_parkhouse = buildRoom({ name: 'RED HOUSE ON LOWER STREET', out: ['starlight', 19, 37],
    rows: ['WWwWNWWwWW',
           'Wbb..zz.bW',
           'W........W',
           'Wddd.....W',
           'W........W',
           'Whhh....pW',
           'WWWWmmWWWW'],
    npcs: [['cityParks', 6, 2, () => hr() >= 22 || hr() <= 5 ? ['Shh. He only just fell asleep.', 'He rides the big one in his dreams. Every night.']
        : dow() === 1 ? ['Back from the theme parks!', 'We got home at two in the morning.', 'I need a vacation from our vacation.']
        : dow() === 5 ? ['Packing the car. Snacks, hats, more snacks.', 'The highway south is closed, so we go the long way.', 'Six hours. Worth it.']
        : ['We go to the theme parks every weekend.', 'Somebody has to. The rides get lonely.'], undefined, { when: () => dow() >= 1 && dow() <= 5 }],
      ['cityParksKid', 1, 4, () => hr() >= 21 || hr() <= 6 ? ['Zzz... the big one... again...'] : [['I rode the big one four times!', 'I only screamed for three of them.'], ['Four more sleeps till the parks!'],
        ['Three more sleeps!'], ['Two more sleeps!'], ['TOMORROW! I\'m already wearing my hat.']][dow() - 1] || ['Theme parks!'], undefined, { still: true, dir: 'up', when: () => dow() >= 1 && dow() <= 5 }]],
    reads: [{ x: 1, y: 1, text: ['Souvenirs: snow globes, a giant foam hand,', 'and a photo of the whole family screaming on a ride.'] },
      { x: 2, y: 1, text: ['More souvenirs: a hat with a propeller,', 'and a mug that says "I SURVIVED THE BIG ONE."'] },
      { x: 2, y: 3, text: ['A screen playing ride videos from the theme parks.', 'It is paused at the very top of the big drop.'] },
      { x: 4, y: 0, text: ['A calendar. Every Saturday and Sunday is circled.', 'Mondays are circled too, more faintly, with a note: "naps."'] },
      { x: 8, y: 1, text: ['Maps of the theme parks,', 'folded the wrong way so often they have new creases.'] }] });
  AREAS.city_snorehouse = buildRoom({ name: 'GREEN HOUSE ON LOWER STREET', out: ['starlight', 25, 37],
    rows: ['WWwWWWWwWW',
           'Wbb.p.p.zW',
           'W........W',
           'W..rrrr.pW',
           'W..rrrr..W',
           'Wp......pW',
           'WWWWmmWWWW'],
    npcs: [['citySnore', 2, 2, () => altLines(['He sleeps all day and snores all night. Loudly.', 'The neighbors bring earplugs when they visit. As a gift.'], [
        { lines: ['Wake him? I tried once. He rolled over onto my foot.', 'We\'re both happier this way.'] }], 'city-snore-owner')],
      ['vine', 5, 3, ['MOSSVINE is fast asleep on the rug.', 'Its vine twitches. It must be dreaming about swinging.'], undefined, { still: true }]],
    reads: [{ x: 1, y: 1, text: ['A drawer full of earplugs. The label says: "GUESTS."'] },
      { x: 4, y: 1, text: ['Every plant in the house is a little nibbled.', 'Nobody has ever seen it happen.'] },
      { x: 2, y: 1, text: ['Books on monster care. One is called SLEEPING THROUGH IT.', 'The bookmark is on page one.'] }] });
}
// v0.46 STARLIGHT CITY (gym 4; real anchor: downtown Orlando, Lake Eola fountain, citrus heritage; the theme parks are
// out of town). Rob 12-14: "more of a city feel. More stuff to buy, people, houses" + paved ground (AREA.paved).
// Street grid: Boulevard rows 20-21 (east exit: Beachline), North Rd x10-11 (Route 10, closed), South Rd x14-15
// (Route 9, closed), Center Ave x30-31, Upper St rows 10-11, Lower St rows 30-31. Draft: design/maps/starlight.py.
function buildStarlight() {
  const ROWS = [
    'TTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TT........::.*...........*....................TT',
    'TT........::.*.~~~~~~~~..*....::..............TT',
    'TT........::.*.~~~RR~~~..*....::..............TT',
    'TT........::.*.~~~RR~~~..*....::..............TT',
    'TT........::.*.~~~~~~~~..*....::..............TT',
    'TT........::.*.~~~~~~~~..*....::..............TT',
    'TT........::.*...........*....::..............TT',
    'TT........::.*...........*....::..............TT',
    'TT::::::::::::::::::::::::::::::::::::::::::::TT',
    'TT::::::::::::::::::::::::::::::::::::::::::::TT',
    'TT........::..................::..............TT',
    'TT........::Y...............Y.::..............TT',
    'TT........::..................::..............TT',
    'TT........::..................::..............TT',
    'TT........::..................::..............TT',
    'TT........::Y...............Y.::..............TT',
    'TT........::..................::..............TT',
    'TT..Y...Y.::.....Y......Y.....::.....Y....Y...TT',
    'TT::::::::::::::::::::::::::::::::::::::::::::::',
    'TT::::::::::::::::::::::::::::::::::::::::::::::',
    'TT..Y...Y.....::.Y......Y.....::...Y......Y...TT',
    'TT............::..............::..............TT',
    'TT............::..............::.Y..........Y.TT',
    'TT............::..............::..............TT',
    'TT............::..............::..............TT',
    'TT............::..............::..............TT',
    'TT............::..............::..............TT',
    'TT............::..............::..............TT',
    'TT::::::::::::::::::::::::::::::::::::::::::::TT',
    'TT::::::::::::::::::::::::::::::::::::::::::::TT',
    'TT............::..............::..............TT',
    'TTOOOOOOOO....::..............::.************.TT',
    'TTO......O....::..............::.***......***.TT',
    'TTO......O....::..............::.***......***.TT',
    'TTOOO..OOO....::..............::.************.TT',
    'TT............::..............................TT',
    'TTTTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ];
  const m = ROWS.map(r => r.split('')), W = m[0].length, H = ROWS.length;
  // the fenced lot between the DEPT. STORE and Center Ave: fence round a strip gone to palmetto scrub, its owner's chair in the gateway (26,17)
  for (let y = 13; y <= 17; y++) for (let x = 25; x <= 28; x++) if (m[y][x] === '.' && !(x === 26 && y === 17)) m[y][x] = x === 25 || x === 28 || y === 13 || y === 17 ? 'F' : 'Y'; // the palms at (28,13), (28,17) are its corner posts
  m[8][2] = 'N'; m[18][33] = 'N'; m[18][43] = 'N'; // boards on posts: STAGE BOARD, the decree board by the INN, the odds board by the market
  const B = (art, x, y, w, h, o) => Object.assign({ x, y, w, h, art, door: [x + (w >> 1), y + h - 1] }, o);
  const home = (...t) => ({ text: t });
  const hr = () => clockNow().getHours(), dow = () => clockNow().getDay(), weekday = () => dow() >= 1 && dow() <= 5;
  return {
    name: 'STARLIGHT CITY', MW: W, MH: H, map: m, route: null, start: [46, 20], paved: true,
    signs: [
      { x: 45, y: 22, text: ['STARLIGHT CITY', 'The city that never dims.'] },
      { x: 6, y: 9, get text() { return altLines(['STARLIGHT STAGE (GYM)', 'Leader: SABLE, the illusionist. Type: NORMAL and DARK'],
        [{ when: { date: '10-29' }, lines: ['STARLIGHT STAGE (GYM)', 'TONIGHT ONLY: A Highland comic opera, in revival.', 'Leader: SABLE.'] }], 'city-stage-sign'); } },
      { x: 36, y: 18, text: ['INN', 'Free healing for every monster.'] },
      { x: 38, y: 18, text: ['SPOTLIGHT MARKET', 'Show-night supplies, medicine and Skill Seeds.'] },
      { x: 12, y: 2, text: ['NORTH: ROUTE 10', 'Ocala Scrub. Road closed for now.'] },
      { x: 16, y: 37, text: ['SOUTH: ROUTE 9', 'Cowpen Prairie. Road closed for now.'] },
      { x: 16, y: 9, text: ['LAKE LUMA', 'At night the fountain lights up in every color.', 'The lake began as a sinkhole on a cattleman\'s land.', 'He let it fill, then gave it away.'] },
      { x: 29, y: 19, text: ['LUMA DEPT. STORE', 'Five floors of everything. Medicine, gear and Skill Seeds.', 'Serving the city since 1894.'] },
      { x: 16, y: 28, text: ['CORNER CAFE', 'Berries, snacks and a cold drink for the road.', 'Readers\' meetup here, first Sunday.', 'Look for the table arguing politely.'] },
      { x: 29, y: 28, text: ['SKILL SEED SHOP  |  CITY GIFTS', 'Rare Skill Seeds next door to held items for your team.'] },
      { x: 27, y: 17, get text() { const n = badges.length; return n >= Object.keys(BADGES).length ? ['PARKING $5', 'Future site of something.'] : ['LOT 1879 - FOR SALE',
        n >= 3 ? 'Prime downtown land. Price on request. Price rising.' : 'Prime downtown land. Price on request.']; } },
      { x: 10, y: 34, text: ['LOWER GROVE', 'Held in trust for the whole city since the old days.', 'You are welcome hither.'] },
    ],
    reads: [
      { x: 2, y: 8, text: () => ['STAGE BOARD', 'Nightly at 8: SABLE, THE ILLUSIONIST.', 'No two shows alike.'].concat(dayPick('city-stage-board', [['Opening act: a juggler from GROVEPOINT.', 'Oranges, mostly.'],
        ['Opening act: a GOSSIPET that does impressions.', 'Some of them are rude.'], ['Opening act: the STAGE choir, singing in rounds.'], ['Opening act: none.', 'SABLE says the empty stage is the act.'],
        ['Opening act: a pianist who plays with the lights off.']])) },
      { x: 33, y: 18, text: () => ['IMPERIAL DECREE', 'A bridge shall be built over the water to NEON BAY.', 'At once. By order of the Emperor.'].concat(badges.length >= 3
        ? ['IMPERIAL DECREE', 'Whoever calls this city "STAR CITY"', 'shall pay the Imperial Treasury twenty-five dollars.'] : []) },
      { x: 43, y: 18, text: ['ODDS BOARD (in chalk)', 'ROUTE 10 opens this year: 30%.', 'ROUTE 9 opens first: 55%.', 'PRAIRIETON road fixed by spring: 12%. (Was 40%.)',
        'Hurricane this season: 6%.', 'BEACON INLET\'s weatherman bets "no" every year.', 'He\'s up.'] },
    ],
    buildings: [
      B('gymStage', 3, 4, 5, 5, { enter: ['gym4', 5, 12] }),
      cityDoor(B('aptBlue', 33, 3, 5, 6, home('BLUE HERON APARTMENTS. The buzzer list is long.', 'Someone upstairs is practicing a trumpet.')), ['city_heron', 4, 6], () => hr() >= 7 && hr() <= 21),
      cityDoor(B('aptPeach', 39, 3, 5, 6, home('A note on the door: "Rehearsal tonight. Don\'t wait up!"')), ['city_stagehome', 4, 6], () => hr() >= 7 && hr() <= 17),
      cityDoor(B('houseRed', 3, 13, 5, 5, home('An old citrus-grove house, the last one downtown.', 'A sign says: "Not for sale. Ever."')), ['city_grovehouse', 4, 6], () => hr() >= 8 && hr() <= 19),
      B('deptStore', 17, 12, 8, 7, { shop: 'starlight_dept' }),
      B('healHall', 33, 13, 5, 5, { enter: ['center_sc', 5, 7] }),
      B('stall', 39, 12, 5, 6, { shop: 'starlight_market' }),
      B('houseGreen', 3, 23, 5, 5, home('Carved over the door: a pine tree,', 'and the words \'ROYAL IS MY RACE.\'', 'Nobody answers. Through the window, a SKILL SEED sits on the shelf like a trophy.')),
      cityDoor(B('aptMint', 8, 23, 5, 5, home('MINT STREET FLATS. Laundry hangs from every balcony.')), ['city_mint', 4, 6], () => hr() >= 7 && hr() <= 21),
      B('cafe', 17, 23, 5, 5, { shop: 'starlight_cafe' }),
      B('seedShop', 23, 23, 5, 5, { shop: 'starlight_seeds' }),
      B('boutique', 33, 23, 5, 5, { shop: 'starlight_gifts' }),
      cityDoor(B('aptPeach', 39, 23, 5, 6, home('LAKEVIEW TOWER. The doorman nods but won\'t let you in.')), ['city_tower', 5, 6], () => badges.includes('encore')),
      cityDoor(B('houseRed', 17, 32, 5, 5, home('It\'s locked. A note: "Gone to the theme parks. Back Monday!"')), ['city_parkhouse', 4, 6], weekday),
      cityDoor(B('houseGreen', 23, 32, 5, 5, home('You hear a monster snoring inside. Loudly.')), ['city_snorehouse', 4, 6], () => hr() >= 9 && hr() <= 18),
    ],
    npcs: [
      ['ranger', 45, 19, () => altLines(['Welcome to STARLIGHT CITY!', 'BEACHLINE runs east from here, out to CAPE HALCYON and the beaches.'], [
        { when: { flagNot: 'city_juice' }, set: 'city_juice', lines: ['Welcome to STARLIGHT CITY!', 'Have a little cup of juice.', 'We give one to everybody who arrives.', 'It\'s a regional custom. Nobody\'s ever turned it down.'] },
        { when: { has: 'encore', chance: 0.5 }, lines: ['Welcome back, champion!', 'The whole Boulevard heard about your win at the STAGE.'] },
        { when: { months: 12, chance: 0.5 }, lines: ['Welcome to STARLIGHT CITY!', 'In December, every palm on the Boulevard gets lights.'] },
        { when: { weather: 'rain' }, lines: ['Welcome to STARLIGHT CITY!', 'Rain comes most afternoons. It never stays long.'] }], 'city-ranger')],
      ['girl', 20, 9, () => altLines(['When the fountain lights up at night, monsters come to the lake to watch.'], [
        { when: { night: true }, lines: ['It\'s on! Red, then gold, then green...', 'Everyone argues about which color it ends on.'] },
        { when: { dow: [2, 6] }, lines: ['Our swans are plain city swans.', 'On the ridge lakes, they come from a queen\'s own flock.', 'They never let ours forget it.'] }], 'city-lake-girl')],
      ['boy', 27, 6, () => altLines(['The theme parks are way out of town.', 'Mom says we\'ll go when the highway opens.'], [
        { when: { dow: [0, 6] }, lines: ['The Lower Street family went to the theme parks again.', 'Every weekend! They take the long way round.'] },
        { when: { dow: 1, hours: [8, 20] }, lines: ['The theme park family is back.', 'Their kid has a new hat.', 'I\'m not jealous. I\'m just looking at the hat.'] }], 'city-park-boy')],
      ['elder', 12, 15, () => altLines(['All of this was orange groves when I was a boy.', 'That red house on the corner is the last of them.'], [
        { lines: ['All of this was orange groves when I was a boy.', 'Before the groves, the county was named for the mosquitoes.', 'Folks petitioned, and they renamed it for the oranges.', 'Much better for business.'] },
        { lines: ['The fellow in the red house still picks his own oranges.', 'Every winter he leaves a crate on the corner. Free.'] }], 'city-grove-elder')],
      ['girl', 7, 19, () => altLines(['SABLE\'s gym is a real theater!', 'I swear her monsters vanish right off the stage.'], [
        { when: { has: 'encore', chance: 0.5 }, lines: ['You beat SABLE? Then tell me how the vanishing works!', '...You won\'t? Fine. I\'ll figure it out myself.'] },
        { when: { hours: [19, 21] }, lines: ['The show starts at eight! I can hear the band warming up.'] }], 'city-stage-girl')],
      ['boy', 26, 19, () => altLines(['The DEPT. STORE has everything. Medicine, Skill Seeds, the works.'], [
        { when: { weather: 'rain' }, lines: ['Rain! Everybody ducks into the DEPT. STORE.', 'Then they buy something, since they\'re standing there.'] },
        { lines: ['My mom works on the third floor of the DEPT. STORE.', 'Hats and umbrellas. In this city, mostly umbrellas.'] }], 'city-store-boy')],
      ['keeper', 36, 19, () => altLines(['The INN never closes. Neither does the city!'], [
        { when: { hours: [1, 4] }, lines: ['The INN never closes. Neither does the city!', 'Well. The city does doze a little, around three.'] }], 'city-inn-keeper')],
      ['grower', 22, 29, () => altLines(['The CAFE\'s berries come from the groves out west.', 'Give one to your monster to hold. It eats it when it needs to.'], [
        { when: { dow: [1, 5] }, lines: ['The CAFE\'s lime pie is pale yellow, as it ought to be.', 'If you ever see a bright green one, somebody dyed it.'] },
        { when: { dow: [0, 4] }, lines: ['The EMPEROR pays in his own notes.', 'Fifty cents apiece, signed by hand.', 'We take them. Everyone does. He always tips.'] }], 'city-cafe-grower')],
      ['sailor', 29, 24, () => altLines(['The SKILL SEED SHOP stocks seeds you can\'t find anywhere else.'], [
        { when: { dow: [2, 5] }, lines: ['The CAFE does a pressed sandwich, Gulf-side style.', 'Yes, with salami.', 'Folks from the south coast say salami doesn\'t belong.', 'We don\'t discuss it.'] }], 'city-seed-sailor')],
      ['hiker', 6, 32, () => altLines(['They kept one orange grove in the middle of the city.', 'The trees still fruit every winter.'], [
        { when: { months: [6, 7, 8, 9] }, lines: ['Red and black check, like the old Highland plaid.', 'In this heat? Aye.', 'Every shop in the city runs the air like a glacier.', 'A man has to be ready.'] },
        { when: { dow: [0, 3] }, lines: ['The fellow who gave the city LAKE LUMA?', 'They called him the cattle king.', 'No crown. Just cows, shipped over the sea,', 'and paid for in gold coin.'] }], 'city-grove-hiker')],
      ['picker', 38, 34, () => cityCountDay() ? ['Count day. Tread softly, and don\'t wave your arms.', 'Last year somebody sneezed. Three societies lost count.'] : altLines(['This park is the quietest spot downtown.'], [
        { when: { dow: [3, 6] }, lines: ['Over on the Gulf side there\'s a town', 'where the high school has its own bagpipe band.', 'Kilts, in August. That\'s real courage.'] }], 'city-park-picker')],
      ['elder', 44, 15, () => altLines(['Dark monsters hide in the alleys after sundown.', 'A SPOTLIGHT POD helps you catch them. And ghosts, too.'], [
        { when: { dow: [1, 4] }, lines: ['That last grove house is worth a fortune now.', 'The old fellow never lifted a finger.', 'The city grew up around him.', 'He says the money\'s really the city\'s.', 'Then he keeps it.'] }], 'city-alley-elder')],
      ['girl', 28, 37, () => altLines(['Lower Street is where the locals live.', 'Tourists never make it this far south.'], [
        { when: { months: [12, 1, 2], hours: [6, 10] }, lines: ['It\'s sixty-one degrees! I had to dig out my winter coat.', 'It was in a box labeled \'probably never.\''] }], 'city-lower-girl')],
      ['birder', 16, 26, () => altLines(['SABLE\'s monsters make you miss, then hit you where it hurts.', 'Bring something that can take a lucky hit.'], [
        { when: { has: 'encore', chance: 0.5 }, lines: ['You beat SABLE! Did she hit you where it hurts?', 'Everyone does. That\'s how you know it was real.'] }], 'city-cafe-birder')],
      ['boy', 44, 28, () => altLines(['Ever wonder why it\'s called STARLIGHT? The city lights glow all night.', 'You can\'t see a single real star!'], [
        { when: { months: [6, 7, 8, 9] }, lines: ['Forecast for tomorrow: hot, with storms after two.', 'The day after: same.', 'I could record it once and take the summer off.'] }], 'city-east-boy')],
      // Lot 1879: the owner sits in his gateway; the leaflet man (4+ badges) and his neighbour (5+) stand outside the fence
      ['elder', 26, 17, () => { if (badges.length >= Object.keys(BADGES).length) { flags.city_lot_built = 1; // with every badge: his last word on the lot
          return ['I let folks park on it now. Covers the tax.', 'The tax is practically nothing.', 'But I hear the city may tax the land next year,', 'instead of the buildings.', '...I may have to build something.', 'You don\'t know any builders, do you?']; }
        return cityTurn('city-lot-owner', [['They opened the BEACHLINE, and my lot doubled in value.', 'I was napping at the time.', 'Build on it? Why would I?', 'The city makes it worth more every year.', 'And I just sit here.'],
          ['Roads get built. The lake gets lights.', 'Water comes in from miles away.', 'And all the while I sit right here in this chair.', 'It\'s a wonderful system.'],
          ['Somebody offered to build homes on my lot.', 'Homes! I said no.', 'In ten years it\'ll be worth twice as much,', 'and I\'ll have done exactly this.']]); }, undefined, { still: true, when: () => hr() >= 9 && hr() <= 14 }],
      ['scholar', 28, 18, () => altLines(cityTurn('lot-leaflets', [
        ['Ah, you again! Have you got a minute to talk about land?', 'That fellow hasn\'t lifted a finger in twenty years.', 'The city built the roads, the fountain, the lights.', 'His empty lot soaked it all up.', 'Tax the land, not the buildings!', 'Then see how long it stays empty.'],
        ['You\'ve walked half of Sabalia now. Did you notice?', 'Everywhere a new road opened, the land along it got dearer.', 'Not the houses. The land.', '...You did notice. I can tell.', 'Once you see the cat, you can\'t unsee it.']]), [
        { when: { date: '9-2' }, lines: ['Today is the birthday of a great man.', 'You\'ve likely never heard of him.', 'That\'s rather the problem, you see.'] },
        { when: { flag: 'city_lot_built' }, lines: ['Did you hear? He\'s building! Twelve flats and a bakery!', 'I\'m not crying. It\'s the wind off the lake.'] }], 'city-lot-leaflets'), undefined, { still: true, dir: 'left', when: () => badges.length >= 4 && hr() >= 11 && hr() <= 17 && ([1, 3, 5, 6].includes(dow()) || cond({ date: '9-2' })) }],
      ['hiker', 25, 18, ['Land belongs to the rightful king, if you ask me.', 'The man with the leaflets calls back:', '"Land belongs to everyone, if you ask ME."', 'Together: "Well. It certainly doesn\'t belong to HIM."'],
        undefined, { still: true, dir: 'right', when: () => badges.length >= 4 && hr() >= 12 && hr() <= 14 && ([1, 3, 5, 6].includes(dow()) || cond({ date: '9-2' })) }],
      // Upper Street: the EMPEROR strolls (weekends at CAPE HALCYON once you hold the ENCORE BADGE and his letter has gone)
      ['elder', 20, 11, () => cityTurn('emperor', [['I am the EMPEROR of SABALIA and PROTECTOR of the KEYS.', 'You may bow if you like. Most people wave.', 'I find I prefer the waving.'],
        ['I once tried to buy up every orange in Sabalia.', 'Then more boats came in.', 'Lost my whole fortune in a week.', 'So I became Emperor instead. Much steadier work.']]), undefined,
        { when: () => !(badges.includes('encore') && quests.letter_moon === 'done' && (dow() === 0 || dow() === 6)) && (hr() >= 15 ? hr() <= 20 : [0, 2, 4, 6].includes(dow()) && hr() >= 10) }],
      // Lake Luma
      ['hiker', 17, 8, () => altLines(['When the city built the LAKE LUMA fountain,', 'every lot that could see it went up in value.', 'Add it all up, and it came to about what the fountain cost.', 'Funny, that.'], [
        { lines: ['I come here every afternoon.', 'The fountain and I are about the same age.', 'It has aged better.'] }], 'city-lake-elder'), undefined, { still: true, dir: 'up', when: () => hr() >= 14 && hr() <= 17 }],
      ['keeper', 14, 4, ['The fountain finishes on green.', 'Plain green. Just look at it!', 'Half this city swears it\'s blue.', 'I think they just like to argue.'], undefined, { still: true, dir: 'right', when: () => hr() >= 20 && hr() <= 23 }],
      ['birder', 23, 4, ['It finishes on blue. A child could see that.', 'The green folks know it too.', 'They\'ll just never admit it.'], undefined, { still: true, dir: 'left', when: () => hr() >= 20 && hr() <= 23 }],
      ['picker', 20, 2, () => altLines(['Three laps of LAKE LUMA before work.', 'The fountain\'s off this early. No distractions.'], [
        { when: { months: [6, 7, 8, 9] }, lines: ['Three laps of LAKE LUMA before work.', 'Any later and the pavement starts to sizzle.'] }], 'city-jogger'),
        undefined, { when: () => hr() >= 6 && hr() <= 8 && curWeather() !== 'rain' }],
      ['keeper2', 14, 8, ['Lunch by the lake. Twenty minutes, then back.', 'The fountain doesn\'t do much at noon.', 'Still the best seat in town.'], undefined,
        { still: true, dir: 'up', when: () => weekday() && hr() >= 11 && hr() <= 13 }],
      // the STAGE: a heraldry fan by the sign, and a crowd before the show (7 PM) and after it (10 PM on)
      ['keeper2', 7, 9, ['A gold star on a purple field.', 'Metal on color. Perfectly correct!', 'Whoever painted the STAGE crest knows their heraldry.', 'Not every gym can say that.'], undefined,
        { still: true, dir: 'up', when: () => [0, 3].includes(dow()) && hr() >= 10 && hr() <= 16 }],
      ['girl', 8, 8, () => hr() === 19 ? ['Front row tonight! I saved up for weeks.', 'I\'m going to watch her hands the whole time.', 'I won\'t miss a thing.']
        : ['I watched her hands the whole time. The WHOLE time!', 'I didn\'t see a thing. Best money I ever spent.'], undefined, { still: true, dir: 'left', when: () => hr() === 19 || hr() >= 22 }],
      ['sailor', 9, 6, () => hr() === 19 ? ['My wife says SABLE pulled a GLIMMOTH out of a hat.', 'I\'ll believe it when I see it.', 'That\'s why I bought a ticket.']
        : ['She pulled TWO out of the hat tonight.', 'My wife says I owe her an apology. I owe her two.'], undefined, { still: true, dir: 'left', when: () => hr() === 19 || hr() >= 22 }],
      // BLUE HERON: the landlady out front by day
      ['keeper', 34, 9, () => altLines(['Forty flats, one front door, and one trumpet.', 'I\'ve asked him to practice in the daytime.', 'He says the stairwell sounds better at night.'], [
        { when: { dow: 5 }, lines: ['Rent day.', 'My great-great-grandfather collected rents for a duke.', 'Then a red-haired fellow met him on the road,', 'and relieved him of the lot.'] },
        { when: { weather: 'rain' }, lines: ['Wipe your feet if you go in.', 'Every flat in the building tracks in the rain.'] }], 'city-landlady'),
        undefined, { still: true, when: () => hr() >= 8 && hr() <= 18 }],
      // Center Ave: the morning rush, and the night watchman
      ['birder', 31, 12, ['Can\'t talk! My shift at the DEPT. STORE starts soon.', 'Hats and umbrellas, third floor. My son tells everyone.'], undefined, { when: () => weekday() && hr() >= 7 && hr() <= 8 }],
      ['ranger', 31, 15, ['Quiet shift. Just me, the fountain,', 'and a trumpet somewhere up in the BLUE HERON.', 'Some nights I think he\'s getting better. Some nights.'], undefined, { still: true, dir: 'left', when: () => hr() <= 4 }],
      ['engineer', 12, 21, () => altLines(['Morning. Best hour in the city.', 'Nobody out yet but me and the FLUFFINCH.'], [
        { when: { weather: 'rain' }, lines: ['Rain does half my job for me.', 'Then it leaves the other half in the gutters.'] }], 'city-sweeper'), undefined, { when: () => hr() >= 5 && hr() <= 7 }],
      // the odds board and the man who reads it
      ['sailor', 44, 18, () => altLines(['I\'ve bet against the PRAIRIETON road every season.', 'Never been wrong yet. The prize is being right.'], [
        { lines: ['They chalk the board fresh every Monday.', 'Chalk is cheap. That\'s why the numbers move so much.'] }], 'city-odds-sailor'), undefined, { still: true, when: () => [1, 4, 6].includes(dow()) && hr() >= 12 && hr() <= 17 }],
      ['angler', 43, 22, ['Heading home next week. Same traffic as coming down.', 'We wave at the same people both ways.'], undefined, { still: true, dir: 'right', when: () => cond({ months: [3, 4], hours: [9, 17] }) }],
      ['artist', 39, 22, ['I don\'t sell land.', 'I sell a paper saying you may buy the land.', 'You sell the paper to the next fellow, for more.', 'Everybody wins. Until Tuesday.'], undefined,
        { still: true, when: () => [1, 2].includes(dow()) && hr() >= 9 && hr() <= 12 }],
      // the CORNER CAFE and its regulars
      ['beach', 17, 28, () => { const d = clockNow(); return d.getHours() === 15 && d.getMinutes() >= 5 && d.getMinutes() <= 9
        ? ['Three-oh-five! Coffee time.', 'One tiny cup, strong and sweet.', 'Down on the south coast it\'s practically the law.']
        : altLines(['Nothing like a cafe that knows your order.'], [{ when: { weather: 'rain' }, lines: ['Rain? Then I stay for a second cup.', 'Nothing like a cafe that knows your order.'] },
          { when: { hours: [7, 9] }, lines: ['Same table, same cup, every morning.', 'They start mine when I turn the corner.'] }], 'city-cafe-regular'); }, undefined, { still: true, when: () => hr() >= 7 && hr() <= 18 }],
      ['bugkid', 20, 28, ['I asked for the red fizzy one with the cherry.', 'The outlaw one.', 'They said that one\'s for grown-ups.', 'So I got the one named for a cowboy king.', 'Same cherry. Way more fizz.'], undefined,
        { still: true, when: () => ([2, 4].includes(dow()) && hr() >= 15 && hr() <= 17) || (dow() === 6 && hr() >= 11 && hr() <= 14) }],
      ['keeper', 21, 28, () => altLines(['I won the CAFE\'s book review contest!', 'I reviewed a big old book about land.', 'Now half the regulars won\'t stop talking about land.', 'It\'s been years.'], [
        { lines: ['The prize was a year of free coffee.', 'I made it last three.'] }], 'city-cafe-reviewer'), undefined, { still: true, when: () => [0, 3, 5].includes(dow()) && hr() >= 17 && hr() <= 20 }],
      ['hiker', 18, 29, ['We meet once a month and agree on almost nothing.', 'Best night of my month.'], undefined,
        { still: true, dir: 'up', when: () => dow() === 0 && clockNow().getDate() <= 7 && hr() >= 17 && hr() <= 22 }],
      // MINT STREET FLATS: the owner out front
      ['hiker', 12, 28, () => altLines(['Add a floor to my building and my tax goes up.', 'So I didn\'t.', 'The empty lot next door pays almost nothing.', 'Guess which kind the city gets more of.'], [
        { when: { weather: 'rain' }, lines: ['Rain on wash day. I hold the door,', 'and the whole building runs past me with baskets.'] }], 'city-mint-owner'), undefined, { still: true, when: () => hr() >= 7 && hr() <= 9 }],
      // the flower park: the butterfly count (third Saturday in April), the milkweed patch, and one of NELL's stops (from three badges)
      ['girl', 40, 35, () => cityCountDay() ? ['It\'s count day! All three societies, one park.', 'So far they agree on every number. It\'s a little eerie.']
        : ['Once a year, all three butterfly societies', 'meet in this park to count butterflies together.', 'They always agree on the count.', 'It\'s the only thing they agree on.'], undefined, { when: () => [0, 6].includes(dow()) && hr() >= 9 && hr() <= 16 }],
      ['gardener', 34, 35, () => altLines(['The MONARCH people and the QUEEN people', 'both claim this milkweed patch.', 'Their caterpillars share it happily.', 'Caterpillars have no sense of history.'], [
        { lines: ['The count is the third Saturday in April.', 'I mow the day before. Nobody thanks me, but they notice.'] }], 'city-park-gardener'), undefined, { still: true, dir: 'right', when: () => [1, 4, 5].includes(dow()) && hr() >= 7 && hr() <= 11 }],
      ['clerk', 37, 35, () => Math.random() < .04 ? ['...Hsss. Sorry. Long day.'] : cityTurn('nell', [['Survey: which butterfly should reign?', 'MONARCH 48%. QUEEN 48%.', '"I am a SKINKLET": 4%. As usual.'],
        ['Last survey:', 'Did you answer all my other surveys honestly?', 'Ninety-six percent said yes.', 'The other four just winked.']]), undefined, { still: true, when: () => nellStop() === 'starlight' && hr() >= 10 && hr() <= 19 }],
      ['watcher', 36, 34, ['Thirty-eight. Thirty-nine.', 'Please don\'t step on the milkweed. You\'ll be counted.'], undefined, { still: true, dir: 'right', when: cityCountDay }],
      ['watcher', 41, 34, ['Thirty-nine. Agreed.', 'Write it down quickly, before anybody changes their mind.'], undefined, { still: true, dir: 'left', when: cityCountDay }],
      ['watcher', 39, 36, ['Count day is the one day we all get along.', 'Shh. Forty.'], undefined, { still: true, dir: 'up', when: cityCountDay }],
      // Lower Street after school
      ['bugkid', 32, 34, ['School\'s out! Race you to the fountain!', '...Okay, race you to the corner. The fountain\'s far.'], undefined, { when: () => weekday() && hr() >= 15 && hr() <= 17 }],
      ['boy', 32, 35, ['We\'re hunting the dark monsters in the alleys.', 'Grandpa says after sundown. Mom says after homework.'], undefined, { when: () => weekday() && hr() >= 15 && hr() <= 17 }],
    ],
    exit(nx, ny) {
      if (nx >= W && ny >= 20 && ny <= 21) return ['beachline', 0, ny - 18];
      if (ny < 0) return 'ROUTE 10 to the OCALA SCRUB is closed. (Coming soon!)';
      if (ny >= H) return 'ROUTE 9 to COWPEN PRAIRIE is closed. (Coming soon!)';
    },
  };
}
// Starlight City helpers. cityDoor: a home that opens only while open() holds (b.text shows otherwise); MC_ALLNPCS (the map test) opens them all.
// cityTurn: a character's line sets taken in turn, one per talk.
function cityRain() { return areaWeather('starlight') === 'rain'; } // for people indoors: the weather in the street (a room's own is always clear)
function cityDoor(b, to, open) { return Object.defineProperty(b, 'enter', { get: () => window.MC_ALLNPCS || open() ? to : undefined }); }
const cityTalks = {};
function cityTurn(tag, sets) { const n = cityTalks[tag] = (cityTalks[tag] || 0) + 1; return sets[(n - 1) % sets.length]; }
function cityCountDay() { const d = clockNow(); return d.getMonth() === 3 && d.getDay() === 6 && d.getDate() >= 15 && d.getDate() <= 21; } // third Saturday in April
function buildGym4() {
  const m = ['WWWWWWWWWWWW', 'W....RR....W', 'W..........W', 'WCCC.CCCC..W', 'W..........W', 'W..CCCC.CCCW', 'W..........W', 'WCC.CCCCC..W', 'W..........W', 'W.CCCCC.CC.W', 'W..........W', 'Wp........pW', 'W..........W', 'W....mm....W'].map(r => r.split(''));
  return {
    name: 'STARLIGHT STAGE', indoor: true, quiet: true, MW: 12, MH: 14, map: m, route: null, start: [5, 12],
    signs: [], buildings: [],
    npcs: [['boy', 2, 12, () => altLines(['Gym guide here! SABLE uses NORMAL and DARK types.', 'Her team plays tricks: they make you miss and slip away. Weave through the seats to reach the stage!'], [
        { when: { has: 'encore', chance: 0.5 }, lines: ['Back again? SABLE still talks about your battle.', 'Backstage, quietly, so it sounds like a secret.'] },
        { when: { hours: [19, 22] }, lines: ['Show night! The seats fill up at eight.', 'Battles before curtain, please.', 'SABLE hates starting late.'] }], 'city-gym-guide')],
      ['actress', 2, 1, ['Shh, rehearsal!', 'I step into the box, the lights go out, and...', '...and then I\'m somewhere else.', 'I\'d tell you where if I knew.'], undefined,
        { still: true, dir: 'right', when: () => clockNow().getHours() >= 18 }]], // the actress from the flats beside the BLUE HERON, at rehearsal from 6 PM
    reads: [{ x: 1, y: 3, text: () => ['A program left on a seat.', 'TONIGHT: SABLE, THE ILLUSIONIST.', dayPick('city-program', ['With the assistant who vanishes.',
        'Seats are not assigned. Neither is the ending.', 'Fanfare by the BLUE HERON trumpet.'])] },
      { x: 6, y: 1, text: ['Stage props: a box with a door, a box without a door,', 'and a box that is only a door.'] }],
    exit(nx, ny) { if (ny >= 14 && nx >= 5 && nx <= 6) return ['starlight', 5, 9]; },
  };
}
function roomsInns() { // per-INN additions (each INN is a clone of buildCenter / buildCenter2); the text tables are in INNS, after buildCenter2
  const sit = (dir, when) => ({ still: true, dir, when }), keep = (k, base, alts) => ['barkeep', 1, 1, () => { const had = allFour(), L = innLines(base, alts, 'inn-keep:' + k); // the keeper who gives the last piece sends you home
    return !had && allFour() && !flags.rcp ? L.concat(["That's all four. Tell the old lady at PALM HAVEN's INN."]) : L; }, undefined, sit('down')];
  const piece = (k, said) => ({ when: { flagNot: 'rcp_' + k }, lines: said, set: 'rcp_' + k }); // each keeper's quarter of the old card, said once on first meeting, then in rotation
  for (const [k, I] of Object.entries(INNS)) { const A = AREAS[k], U = AREAS[I.up], view = () => I.win[isNight() ? 1 : 0];
    for (const [x, y, c] of I.tiles || []) A.map[y][x] = c;
    for (const [x, y, c] of I.tiles2 || []) U.map[y][x] = c;
    A.reads.push({ x: 5, y: 0, text: view }, { x: 6, y: 2, text: () => ['The guest book is open to the latest page:', dayPick('inn-book:' + k, I.book)] });
    A.map.forEach((row, y) => row.forEach((c, x) => { if (c === 't') A.reads.push({ x, y, text: I.table }); })); // whatever is on the tables
    U.reads.push({ x: 3, y: 0, text: view }, ...[7, 8].map(x => ({ x, y: 1, text: () => dayPick('inn-shelf:' + k, I.shelf) })));
  }
  const allFour = () => ['b', 'g', 'c', 'sc'].every(k => flags['rcp_' + k]);
  AREAS.center.npcs.push(
    keep('center', ["Welcome in! I'm HATTIE. The nurse looks after monsters.", 'I look after everybody else. Mostly with soup.'], [INN_JAN25,
      { when: { hours: [5, 8], chance: .5 }, lines: ["You're up early. The coffee's on.", 'I make no other promises.'] },
      { when: { night: true, chance: .5 }, lines: ["Can't sleep? Nobody sleeps the first night of a journey.", 'Or the second. By the third you can sleep anywhere.'] },
      { when: { badges: 4, chance: .5 }, lines: ['Four badges. You used to need a stool to see over here.'] },
      { lines: ['Everyone who leaves PALM HAVEN stops in here first.', 'Most of them stop in again on the way home.'] },
      { lines: ['Your mom was in for coffee. She says eat something green.', "I told her the soup is green. She said that doesn't count."] },
      { lines: ["The stools were Gran's. So is the wobble."] }]),
    ['elder', 5, 4, () => { // the torn recipe card: hear all four pieces, then she gives you the cherry, once
      if (allFour() && !flags.rcp) { flags.rcp = 1; giveItem('mend_berry', 1); sfx.levelUp(); return ["You've heard all four pieces? Well, I'll be.", "It's a grown-up drink, so you can't have any.", 'But here: you can have the cherry.', `You received ${itemLabel('mend_berry')}!`]; }
      return innLines(['When the INNs first opened,', 'they all shared one house special, for the grown-ups.', 'Then the recipe card got torn in four.', 'Each INN kept a piece. Stubborn lot.'], [
        { when: { flag: 'rcp' }, lines: ['Four INNs, four pieces, and you heard every one.', 'Somebody should write it all down. Not me, though.'] },
        { when: { night: true, chance: .5 }, lines: ['HATTIE brings cocoa round at this hour.', 'That is the only reason I am still up.'] },
        { lines: ['Mind the third stair going up. It squeaks.', 'It has always squeaked. It always will.'] },
        { lines: ["I've sat at this table every afternoon since it was new.", 'They tried to move it once. The table and I objected.'] }], 'inn-ph-elder'); }, undefined, sit('down')],
    ['boy', 7, 3, () => innLines(['I come here after school to look at the big map.', "Someday I'm going to walk every road on it."], [
      { when: { badges: 2 }, lines: ['You went all the way to GROVEPOINT? On foot?', 'I found it on the map. It is a really long way.'] },
      { lines: ["The board says what's out tonight on THORNWILD TRAIL.", "Mom says I'm not allowed to find out in person."] }], 'inn-ph-kid'), undefined, sit('up', () => cond({ hours: [7, 19] }))]);
  AREAS.center2.npcs.push(
    ['girl', 5, 4, ["It's my board game about land.", 'Every time you pass MOTHER EARTH, you get your wages.', 'Street rent goes into a pot for the whole table.', 'Everybody does okay!'], undefined, sit('down')],
    ['boy', 6, 6, ['I made up meaner rules.', 'One player buys everything and everyone else goes broke.', 'Way more exciting. Bet my version catches on.'], undefined, sit('up')]);
  AREAS.center2.reads.push(...[5, 6].map(x => ({ x, y: 5, text: ['A homemade board game drawn on cardboard.', 'Two tin boats, one tin hat, and a lot of paper money.'] })));
  AREAS.center_b.npcs.push(
    keep('center_b', ["Welcome to BEACON INLET. I'm SAL.", "Boots by the mat if they've been in the water."], [
      piece('b', ["Welcome to BEACON INLET. I'm SAL. I keep the bar.", 'Our piece of the old card says:', "'Two measures of the smoky stuff, from over the sea.'"]), INN_JAN25,
      { ok: innRain('beacon'), lines: ['Rain on the inlet. The boats all come in early.', 'Then the stories get longer.'] },
      { when: { hours: [4, 7], chance: .5 }, lines: ['Boats are heading out. Grab a biscuit.', "The fishermen won't leave you one."] },
      { lines: ['Our piece of the old card says:', "'Two measures of the smoky stuff, from over the sea.'"] },
      { lines: ['Fishermen come in at dawn, eat, and sleep upstairs.', 'Then the night boats do the same.', 'The beds never get cold.'] },
      { lines: ["Half the boats here are named for somebody's sweetheart.", 'The rest are named for fish that got away.'] }]),
    ['beach', 5, 4, () => innLines(['Caught nothing all morning. Then everything at once.', 'Fish keep their own hours.'], [
      { ok: innRain('beacon'), lines: ['Too wet to fish. Too wet to do anything but sit here.', "I'm very good at sitting here."] }], 'inn-b-fisher'), undefined, sit('down')],
    ['sailor', 8, 4, () => innLines(['Just in off the night boat. Do I smell like fish?', "Don't answer that."], [
      { when: { hours: [17, 21] }, lines: ['The night boat leaves soon. I am resting my eyes.', 'They are very well rested.'] }], 'inn-b-sailor'), undefined, sit('down')]);
  AREAS.center2_b.npcs.push(['hiker', 5, 4, ['I came up the coast to see the red lighthouse.', "I've looked at it from that window all week. Still good."], undefined, sit('down')]);
  AREAS.center_g.npcs.push(
    keep('center_g', ["Welcome to GROVEPOINT. I'm WANDA.", 'Everything here smells of oranges. You stop noticing.'], [
      piece('g', ["Welcome to GROVEPOINT. I'm WANDA. I keep the bar.", 'Our piece of the old card says:', "'One measure, red and sweet, like a grove in spring.'", 'The pickers think it means orange juice. It does not.']), INN_JAN25,
      { when: { hours: [17, 23] }, lines: ["The grown-ups' house special gets a cherry", 'from our own hedge out back.', 'The little ridged red ones. Tart!', 'Guests make a face, then ask for another.'] },
      { ok: innRain('grove'), lines: ['Rain on the groves! The growers are dancing.', 'Quietly. But they are dancing.'] },
      { lines: ['Ours says:', "'One measure, red and sweet, like a grove in spring.'", 'The pickers think it means orange juice. It does not.'] },
      { lines: ['Pickers stay upstairs all season.', 'The ones who picked the ridge fall asleep sitting up.'] },
      { lines: ['A BLOSSBEE sat in the fruit bowl all morning.', 'Nobody had the heart to move it.'] }]),
    ['grower', 5, 4, () => innLines(['The ridge groves are thirsty this year.', 'The lagoon groves are smug about it.'], [
      { ok: innRain('grove'), lines: ['Rain at last! Even the ridge growers are smiling.', 'Not too much, mind. They have a reputation.'] }], 'inn-g-grower'), undefined, sit('down')],
    ['picker', 9, 4, ['First day picking. I ate more than I picked.', 'The boss says everyone does. The boss is still smiling.'], undefined, sit('left')]);
  AREAS.center2_g.npcs.push(
    ['gardener', 5, 4, ['Two hundred crates this week.', "The BLOSSBEE did half of it. They don't mind."], undefined, sit('down')],
    ['grower', 6, 6, ["Shh. My cousin's asleep. He picked the ridge today."], undefined, sit('up')]);
  AREAS.center_c.npcs.push(
    keep('center_c', ["Welcome to CAPE HALCYON. I'm OZZIE.", 'Launch crews eat here, so the kitchen runs on a countdown.'], [
      piece('c', ["Welcome to CAPE HALCYON. I'm OZZIE. I keep the bar.", 'Our piece of the old card says:', "'Two dashes of bitter, for luck.'", 'The launch crews love that part.']), INN_JAN25,
      { ok: innRain('cape'), lines: ['Rain at the Cape. The rockets go up anyway.', 'Everybody else comes in here instead.'] },
      { when: { has: 'liftoff', chance: .4 }, lines: ['LIFTOFF BADGE! The range will let you in now.', 'Wave at the crews. They like that.'] },
      { lines: ["Ours says: 'Two dashes of bitter, for luck.'", 'The launch crews love that part.'] },
      { lines: ['On launch nights this room empties in ten seconds flat.', 'Then it fills right back up, and everybody talks at once.'] },
      { lines: ['Night shift sleeps upstairs by day. Day shift, by night.', 'I change the sheets at noon and at midnight.'] }]),
    ['engineer', 5, 4, () => innLines(['Off shift. I promised myself I would not talk about work.', '...Did you see the tower lights? Sorry. Off shift.'], [
      { when: { hours: [5, 8] }, lines: ['Breakfast, then a twelve-hour shift.', 'I asked for soup. Apparently it is too early for soup.'] }], 'inn-c-eng'), undefined, sit('down')]);
  AREAS.center_c.reads.push({ x: 5, y: 2, text: ['A binder left on the counter, open to one page:', "'3.2.1 The INN shall heal all monsters.", "Verification method: TBD.'"] },
    { x: 10, y: 5, text: () => { const s = launchState(); return ['A monitor shows the pad camera, live.', s.ev && s.ev.pad === 'A' && !s.ev.scrub && s.t >= 0 && s.t < 3600 ? 'Smoke drifting off an empty pad.' : 'Nothing is happening, very slowly.']; } });
  AREAS.center2_c.reads.push({ x: 10, y: 5, text: () => ['A monitor shows the weather over the pads.'].concat(innForecast('launch')) });
  AREAS.center2_c.npcs.push(
    ['elder', 5, 4, ['My friend and I both believe this:', 'the throne of Sabalia should be restored.'], undefined, sit('down')],
    ['hiker', 6, 4, ["We've never agreed on anything else.", 'Forty years. Not once.'], undefined, sit('down')],
    ['keeper2', 5, 6, ['Our rightful king lives a long way off, across the sea.', 'He has never once asked us to do any of this.', 'We think that shows great dignity.'], undefined, sit('up')]);
  const summer = () => cond({ badges: 4, months: [5, 6, 7, 8, 9, 10] }); // the winter visitors, here for the summer
  AREAS.center_s.npcs.push(
    keep('center_s', ["Welcome to SPIRIT CAMP. I'm ESME.", "I had a feeling you'd stop in.", 'I have that feeling about everyone. I am usually right.'], [INN_JAN25,
      { when: { night: true, chance: .5 }, lines: ["Late, isn't it? This is when the camp is busiest.", 'Not with people, mostly.'] },
      { ok: innRain('spirit'), lines: ["Rain on the pond. The lights out there don't mind it.", 'Neither do I. It keeps the road quiet.'] },
      { lines: ['Most guests come for a reading. Some, for the quiet.', 'A few come for the pie. Those are my favorites.'] },
      { lines: ["If the lights flicker upstairs, it's the wiring.", 'Probably. The electrician left in a hurry.'] },
      { lines: ['At dusk the SEANKIT sit on the sills and watch the road.', "I don't know what they're waiting for. They don't say."] }]),
    ['keeper', 4, 7, ['Off again? The camp won\'t be the same without you.', 'You will come back again, won\'t you?'], undefined, sit('right')],
    ['gardener', 9, 4, () => innLines(['I came for one reading. That was three summers ago.', 'The INN gives me a discount now. And the good chair.'], [
      { when: { night: true, chance: .5 }, lines: ['Shh. Listen.', '...No, nothing. I just like asking people to listen.'] }], 'inn-s-guest'), undefined, sit('left')],
    ['tourist', 6, 4, () => innLines(["Vern and Bev, remember us? We're halfbacks now!"], [
      { lines: ['Vern wants to see the lights on the pond.', "I'd rather watch from in here."] }], 'inn-s-bev'), undefined, sit('down', summer)],
    ['angler', 5, 4, () => innLines(['Moved down from up north, then halfway back.', 'Snow twice a decade. Perfect.'], [
      { lines: ["Bev's getting a reading tomorrow.", "It'll say: 'You'll be back.' We always are."] }], 'inn-s-vern'), undefined, sit('down', summer)]);
  AREAS.center2_s.npcs.push(['artist', 5, 4, ['I read tea leaves. These are coffee grounds.', 'They say the same things, only louder.'], undefined, sit('down')]);
  AREAS.center2_s.reads.push(...[1, 2].map(x => ({ x, y: 6, text: ['A brass warming pan hangs by the beds.', 'A label: "For warming beds only.', 'Nothing has ever been smuggled in it. Nothing."'] })));
  AREAS.center_sc.npcs.push(
    keep('center_sc', ["Welcome to the STARLIGHT INN. I'm JULIAN.", "We never close. I've checked."], [
      piece('sc', ["Welcome to the STARLIGHT INN. I'm JULIAN. I keep the bar.", 'Our piece of the old card says:', "'Stir it, never shake it. Then one cherry.'", 'And on the back, just a year: 1894.']), INN_JAN25,
      { ok: innRain('starlight'), lines: ["Some ask for it 'dry.' In this weather? Ha."] },
      { when: { hours: [19, 23] }, lines: ["A guest wanted the grown-ups' house special 'perfect.'", "I said they're all perfect.", 'Turns out it means half sweet, half dry.', 'You learn something every night.'] },
      { lines: ["Ours says: 'Stir it, never shake it. Then one cherry.'", 'And on the back, just a year: 1894.'] },
      { lines: ['Actors come in after the STAGE show, still in costume.', 'Last night: a ghost, a pirate and a very tired horse.'] },
      { lines: ['Guests ask where the stars are. I point at the STAGE.', "That's where we keep them, here."] }]),
    ['keeper2', 2, 4, ["I'm in town for the STAGE auditions.", "I've been practicing my bow.", '...That was it. Did you miss it?'], undefined, sit('down')],
    ['birder', 9, 4, () => innLines(['The front desk said the city never sleeps.', 'I would like to, though. Just a little.'], [
      { when: { hours: [23, 3] }, lines: ['It is the middle of the night and the street is still busy.', 'Where is everyone going? Where are they coming from?'] }], 'inn-sc-guest'), undefined, sit('down')]);
  AREAS.center2_sc.npcs.push(
    ['pilot', 5, 4, ['I drive the night bus out the BEACHLINE. I sleep days.', 'The PLATEPUP wave at the headlights. I wave back.'], undefined, sit('down')],
    ['gardener', 6, 6, ['Room service brought me one orange on a silver plate.', "I've never felt so important."], undefined, sit('up')]);
}
// ---------- healing center interiors (one per town; Palm Haven's Inn) ----------
// Legend (indoor maps): . floor, W wall, C counter, Q storage PC, V battle-sim terminal, U stairs,
// p potted plant, t table, m door mat. Stairs are warp tiles; the mat row exits to the town door.
function buildCenter(up = 'center2', out = ['town', 24, 24]) {
  const m = ['WWwWWwWGNWWW', 'W.ggn....QUW', 'W.CCCCC....W', 'W.hh.......W', 'W..........W', 'Wp..htth..pW', 'W..........W', 'W....mm....W'].map(r => r.replace('n', '.').split('')); // N = notice board beside the wall map; g bar-back and h stools: the innkeeper's corner
  return {
    name: 'INN', indoor: true, quiet: true, MW: 12, MH: 8, map: m, route: null, start: [5, 6],
    signs: [], buildings: [],
    npcs: [['nurse', 4, 1, ['Welcome to the INN!'], 'heal']], reads: [],
    warps: [{ x: 10, y: 1, to: up, tx: 10, ty: 2, dir: 'down' }],
    exit(nx, ny) { if (ny >= 8 && nx >= 5 && nx <= 6) return out.slice(); },
  };
}
function buildCenter2(down = 'center') {
  const m = ['WWWwWWWWwWWW', 'W.Q..V.bb.UW', 'W..........W', 'W..........W', 'W..........W', 'W...htth..pW', 'Wzz........W', 'WWWWWWWWWWWW'].map(r => r.split('')); // b bookshelf, z guest beds, h stools
  return {
    name: 'INN 2F', indoor: true, quiet: true, MW: 12, MH: 8, map: m, route: null, start: [10, 2],
    signs: [], buildings: [], reads: [],
    npcs: [
      ['elder', 3, 3, ['I help monsters remember moves.'], 'relearn'],
      ['girl', 8, 3, ['I tutor special moves.'], 'tutor'],
    ],
    warps: [{ x: 10, y: 1, to: down, tx: 10, ty: 2, dir: 'down' }],
    exit() { },
  };
}
// ---------- Inn life: per-town people, shelves, guest books and the notice board (roomsInns() adds them to the clones) ----------
// town = the outdoor area, routes = nearby route areas (board forecast and night list), gym = that town's gym area.
// tiles = per-Inn furniture over the shared layout [x, y, char] (1F), tiles2 (2F). Everything else is text.
const INNS = {
  center: { up: 'center2', town: 'town', routes: ['trail'], tiles: [[4, 6, 'r'], [5, 6, 'r'], [6, 6, 'r'], [7, 6, 'r']], tiles2: [[1, 5, 'r'], [2, 5, 'r']],
    win: [['Through the window: the pond. A Driplet is doing laps.'], ['Through the window: porch lights, all over PALM HAVEN.']],
    table: ['A sugar bowl, a vase of hibiscus,', 'and a game of checkers nobody ever finishes.'],
    book: ['"Stopped for one night. Stayed four. Will be back."', '"The Driplets sang all night. We think it was singing."', '"Came to see my grandson. He was out. Had the soup."'],
    shelf: [["A book: 'IT IS NOT A ROACH: The Palmetto Bug, Defended.'", 'The author seems very upset about something.'],
      ['A thick stack of pages: BOOK REVIEW: THE INN MENU.', 'It runs to nine thousand words.', 'The verdict, on the last page: "The soup is fine."'],
      ['Travel guides, a cookbook,', 'and a novel with the last page torn out.'],
      ['A photo album of INN guests. Everyone is squinting.'],
      ['A bird guide. Someone drew a little hat on the FLUFFINCH.']],
    board: [
      { t: 'LOST: ONE SANDAL', x: ['Left foot, blue. Last seen near the pond.', 'If a Driplet has it, let it keep it. It looked happy.'] },
      { t: 'FOR SALE: ROWBOAT', x: ['Rowboat, two oars, sound hull. Ten dollars.', 'Ask at the INN.'] },
      { t: 'WANTED: BURRBIT WALKER', x: ['Someone to walk my BURRBIT in the mornings.', 'Seven to eight, weekdays. Ask at the INN.'] },
      { t: 'GARDEN CLUB', x: ['Garden club meets Thursday on the INN porch.', 'Bring a cutting to swap. New members welcome.'] },
      { t: 'PORCH SALE', w: { dow: [4, 5, 6] }, x: ['Porch sale this Saturday, from eight.', 'Fishing rods, a bicycle, books and jars.'] },
      { t: 'LIBRARY CART', x: ['The library cart visits the INN porch on Tuesdays.', 'Please return books by the next visit.'] },
      { t: 'NEW IN TOWN?', x: ['Welcome to PALM HAVEN! THORNWILD TRAIL is north.', 'Seed Pods and medicine at the ACORN MARKET.'] },
      { t: 'TO WHOEVER', x: ['To whoever keeps moving the stools at the bar:', 'They were fine where they were. -HATTIE'] },
      { t: 'LOST: RED KITE', x: ['Red kite, long tail. Last seen heading north.', 'If found, please leave it at the INN.'] },
      { t: 'BAKE SALE', x: ['Bake sale on Sunday for the school roof.', 'Pies, biscuits and lemon bars, on the INN porch.'] }],
    news: [
      { t: 'HOMETOWN NEWS', w: { badges: 1 }, x: () => [`Our own young trainer now holds ${innNum(badges.length)} badge${badges.length > 1 ? 's' : ''}.`, 'Their mom asked us to post this. She will be checking.'] },
      { t: 'THANK YOU', w: { quest: 'show_glimmoth' }, x: ['Thank you for showing me the moth that glows!', 'I drew it. It is on our fridge now. -MILO'] },
      { t: 'PARCEL ARRIVED', w: { quest: 'parcel_beacon' }, x: ['OPAL says ROOK got his parcel up in BEACON INLET.', 'She is already packing the next one.'] }] },
  center_b: { up: 'center2_b', town: 'beacon', routes: ['gate', 'beach'], gym: 'gym1', tiles: [[1, 0, 'w'], [3, 0, 'w'], [3, 5, 'h'], [4, 5, 't'], [7, 5, 't'], [8, 5, 'h']], tiles2: [[1, 0, 'w']],
    win: [['Through the window: the red lighthouse and the inlet.'], ['Through the window: boat lights bobbing on the inlet.']],
    table: ['A card: "No water jugs at dinner, please."', '"Some guests kept passing their cups over them', 'before a toast."'],
    book: ['"A GULLIT took my sandwich. Then my napkin."', '"Woke to the boats at four. Slept till noon."', '"Room smelled of salt and coffee. Would stay again."'],
    shelf: [["'SOLD BY THE GALLON: Land Deals of the Great Boom.'", 'Someone has underlined every page,', "and written 'RENT!' in the margins."],
      ['SABALIA GUIDEBOOK. The first page reads:', '"Confidence: high about the beaches.', 'Medium about the food. Low about the ghosts."'],
      ['KNOTS FOR EVERY OCCASION.', 'Chapter two is mostly about untying chapter one.'],
      ['A harbor logbook: every boat that ever tied up here.', 'THE SALTY BISCUIT is on every page. Always leaving.'],
      ["Last year's tide tables. Still mostly right."]],
    board: [
      { t: 'TIDES', x: ['High tide early, low by lunch, high again by supper.', 'Exact times on the tide sign by the harbor.'] },
      { t: 'BOAT FOR SALE', x: ['THE SALTY BISCUIT, eighteen feet.', 'Freshly painted on one side.', 'Viewings by appointment. Good side first.'] },
      { t: 'BAIT SHOP HOURS', x: ['The bait shop on the south wall opens at dawn.', 'Live shrimp, cut bait and ice.'] },
      { t: 'LOST: TACKLE BOX', x: ['Green, with a LAMPKRILL sticker on the lid.', 'Reward if returned to the INN.'] },
      { t: 'NET MENDING', x: ['Net mending circle, Wednesdays on the south wall.', 'Bring a net and a needle. Twine provided.'] },
      { t: 'CHOWDER NIGHT', x: ['Chowder night at the INN, Thursdays from six.', 'Bring your own bowl if you want seconds.'] },
      { t: 'PLEASE DO NOT FEED', x: ['Please do not feed the GULLIT on the porch.', 'They have friends. The friends have friends.'] },
      { t: 'FISH FRY', w: { dow: [5] }, x: ['Fish fry tonight down by the harbor.', 'Bring a plate. Bring a fish, if you have one spare.'] },
      { t: 'DECKHAND WANTED', x: ['Deckhand wanted for the early boats.', 'Must be good with knots and quiet before sunrise.'] },
      { t: 'UPWELLING SEASON', w: { months: [11, 12, 1, 2] }, x: ['The inlet runs cold. The LAMPKRILL glow brighter.', 'Bring a coat to the night docks.'] }],
    news: [
      { t: 'GYM NEWS', w: { has: 'coquina' }, x: ['BEA lost a match to a young challenger.', 'She says to come back with more badges.'] },
      { t: 'FROM ROOK', w: { quest: 'parcel_beacon' }, x: ['Got the parcel from Mom. Thanks to whoever carried it.', 'I would write more, but the fish are biting. -ROOK'] },
      { t: 'COLD TRICK', w: { quest: 'seed_frost' }, x: ["MARIN's LAMPKRILL can puff frost now.", 'MARIN thanks whoever found the SKILL SEED.'] },
      { t: 'SHELL SAVINGS', w: { quest: 'show_coquarch' }, x: ['TESS is saving up for a COQUARCH of her own.', 'Donations of nice shells are welcome.'] }] },
  center_g: { up: 'center2_g', town: 'grove', routes: ['beach', 'lagoon', 'ridge'], gym: 'gym2', launch: 3, tiles: [[1, 5, 'O'], [10, 5, 'O']], tiles2: [[10, 5, 'O']],
    win: [['Through the window: rows and rows of orange trees.'], ['Through the window: dark groves. The air smells sweet.']],
    table: ['A bowl of oranges. A card says TAKE ONE.', 'A second, smaller card says NOT THAT ONE.'],
    book: ['"The room smelled of oranges. So did my socks."', '"The pickers upstairs snore in harmony."', '"Came for a day. Picked for a week. Paid in oranges."'],
    shelf: [['A thick book:', "'MANAWEE: Much More Than You Wanted To Know.'", 'The index alone is longer than most books.'],
      ['A thick old book: PROGRESS AND POVERTY.', 'Nearly every line is underlined.', 'Chapter one has "YES!!" in the margin. Twice.'],
      ['A seed catalog with every single page folded down.'],
      ["A grower's almanac, held together with twine and hope."]],
    board: [
      { t: 'PICKERS WANTED', x: ['Pickers wanted for the ridge groves. Early start.', 'Paid by the box. Ladders provided.'] },
      { t: 'FOR SALE: LADDER', x: ['Orchard ladder, three legs, twelve feet.', 'Five dollars. Ask at the GROVE MARKET.'] },
      { t: 'LOST: STRAW HAT', x: ['Straw hat, wide brim, lost somewhere in the groves.', 'It is probably on a BLOSSBEE. Please ask nicely.'] },
      { t: 'ONE ORANGE MISSING', x: ['Someone takes one orange from every crate on the dock.', 'Just one. We think it is a JUICEJAW. We cannot prove it.'] },
      { t: 'MARMALADE CLASS', x: ['Marmalade class on Saturday morning at the INN.', 'Jars provided. Bring an apron.'] },
      { t: 'FRUIT STAND', x: ['Fruit stand by the dock, open every morning.', 'Oranges by the bag or by the crate.'] },
      { t: 'BLOSSOM WEEK', w: { months: [3, 4] }, x: ['The groves are in bloom. The whole town smells sweet.', 'Beekeepers ask: walk past the hives, do not swat.'] },
      { t: 'HARVEST', w: { months: [11, 12, 1, 2] }, x: ['Harvest season. Crates stack up on the dock every morning.', 'Please keep to the dock path before nine.'] },
      { t: 'GYM VISITORS', x: ["Visitors to CLEM's gym: please do not pick the fruit.", 'It is for the bugs.'] }],
    news: [
      { t: 'GYM NEWS', w: { has: 'blossom' }, x: ['CLEM lost a match to a young challenger!', 'She is already training for the rematch.'] },
      { t: 'TURTLE NESTS', w: { quest: 'show_shellhatch' }, x: ['COBY has made a sign: TURTLE NESTS, DO NOT STEP.', 'He has made eleven of them. Please read at least one.'] },
      { t: 'SOLD OUT', w: { quest: 'crate_lagoon' }, x: ["CAPTAIN LOU's night tours are sold out again.", 'Book early at the boardwalk.'] },
      { t: 'TASTE ONE', w: { quest: 'seed_spray' }, x: ["HAL's trees perked right up after the dry spell.", 'Free samples at his door while they last.'] }] },
  center_c: { up: 'center2_c', town: 'cape', routes: ['lagoon', 'beachline', 'river'], late: ['liftoff', 'launch'], gym: 'gym3', launch: 1, tiles: [[10, 5, 'd']], tiles2: [[10, 5, 'd']],
    win: [['Through the window: launch towers, far off.'], ['Through the window: red tower lights, blinking.']],
    table: ['Napkins on the table, covered in arithmetic.', "One just says 'MARGIN?' and is circled three times."],
    book: ['"Saw a launch from the porch! Or a very bright bird."', '"Quiet night. Then at 3 AM the whole building cheered."', '"Every conversation in the bar ends in a countdown."'],
    shelf: [["A book: 'TWO WEEKS FROM NOW: A History of Launch Dates.'", 'The bookmark has been moved back twice.'],
      ['A slim book: ONE RULE FOR WEIGHING EVIDENCE.', 'Page one is a single formula.', 'The other three hundred pages are commentary.'],
      ['A star chart with the launch towers drawn in pencil.'],
      ['A paperback mystery. Someone wrote the ending on page one,', 'then rubbed it out. You can still read it.']],
    board: [
      { t: 'CAUSEWAY CARPOOL', x: ['Launch-day carpool to the causeway. Leaves five sharp.', 'Meet on the INN porch. Four to a car.'] },
      { t: 'LOST: LUNCHBOX', x: ['Silver lunchbox, covered in stickers.', 'Left at LAUNCH VIEW PARK. Please leave it at the bar.'] },
      { t: 'QUIET PLEASE', x: ['Night crews sleep upstairs in the daytime.', 'Please keep the upstairs hall quiet until noon.'] },
      { t: 'ROCKET CLUB', w: { dow: [4, 5, 6] }, x: ['Bottle rocket club, Saturday at LAUNCH VIEW PARK.', 'Goggles required. Come with a grown-up.'] },
      { t: 'ROOM WITH A VIEW', x: ['Room for rent on Launch Avenue, by the week.', 'Ask at the ORBIT MARKET.'] },
      { t: 'PERCHSPARK NOTICE', x: ['PERCHSPARK are back on the BEACHLINE power lines.', 'They are not nesting. They are charging.'] },
      { t: 'WATCH PARTY', x: ['Launch watch party on the INN porch. Bring a chair.', 'Lemonade for the first twenty.'] },
      { t: 'FOUND', x: ['On the porch: one glove, one bolt, one tiny wrench.', 'Claim at the bar. Describe the wrench.'] }],
    news: [
      { t: 'GYM NEWS', w: { has: 'liftoff' }, x: ["VEGA's gym has a new LIFTOFF BADGE holder.", 'The LAUNCH RANGE road east of town is open to them now.'] },
      { t: 'ROCKET BIRD', w: { quest: 'show_pouchbill' }, x: ['A POUCHBILL can hold a whole fish. NOVA has checked.'] },
      { t: 'JUICE IS IN', w: { quest: 'crate_cape' }, x: ["RITA's launch-day juice has arrived. Thank you, courier!", 'Get it while it is cold.'] },
      { t: 'CAKE VIEWING', w: { quest: 'seed_peel' }, x: ["PIP's launch-day cake smells just like the groves.", 'Viewing only. Tasting on launch day.'] },
      { t: 'TICKET FOUND', w: { quest: 'ticket_cape' }, x: ['TOBY has his front-row ticket back.', 'He thanks the courier who brought it.'] }] },
  center_s: { up: 'center2_s', town: 'spirit', routes: ['spirit', 'river', 'river_n'], launch: 3, moon: true, tiles: [[8, 3, 'r'], [9, 3, 'r'], [8, 4, 'r'], [9, 4, 'r']], tiles2: [[1, 4, 'r'], [2, 4, 'r'], [1, 5, 'r'], [2, 5, 'r']],
    win: [['Through the window: the pond, very still.'], ['Through the window: small lights drift over the pond.', 'They are not fireflies.']],
    table: ['A deck of fortune cards, face down.', 'The top card is warm.'],
    book: ['"Had a reading. It said I\'d sleep well. I did."', '"Slept well. I am told I talk in my sleep. Hm."', '"Polite cat on the stairs. Apparently not the INN cat."'],
    shelf: [['A fat binder:', 'SLEEPY TEA: MUCH MORE THAN YOU WANTED TO KNOW.', 'The answer is on page 61:', "a smaller cup, a few hours earlier than you'd think."],
      ["An old visitors' log from the camp's early days.", 'Nobody here recognizes some of the handwriting.'],
      ['A crossword book, all filled in, in two different hands.', 'One of the hands is very faint.'],
      ['HOUSEPLANTS FOR SHADY ROOMS. It has been well used.']],
    board: [
      { t: 'READINGS', x: ['Readings daily at the cottages. Walk-ins welcome.', 'HESTER sees callers from nine until seven.'] },
      { t: 'QUIET BY THE POND', x: ['Please keep your voice low near SPIRIT POND.', 'Readings are in progress most afternoons.'] },
      { t: 'LOST: ONE GLOVE', x: ['Lost: one glove, left hand, brown wool.', 'Please leave it at the INN desk.'] },
      { t: 'FOUND ON THE PORCH', x: ['Found on the porch: a strong feeling.', 'Claim it at the desk. Please describe the feeling.'] },
      { t: 'LANTERN WALK', w: { dow: [4, 5, 6] }, x: ['Lantern walk Saturday at nine, from the INN porch.', 'Lanterns lent at the desk. Back by ten.'] },
      { t: 'SEANKIT', x: ['If a SEANKIT stares at a corner of your room,', 'do not move the furniture. It has its reasons.'] },
      { t: 'CHOIR', x: ['Choir practice Thursday evening. All voices welcome.', 'Seven o\'clock, upstairs at the INN.'] },
      { t: 'PORCHGLOW', x: ['PORCHGLOW gather under the porch lights after dark.', 'Please do not shoo them. They do no harm.'] },
      { t: 'RIVER ROAD', x: ['The ford on RIVER ROAD SOUTH is shallow this week.', 'Mind the SNAPLING in the shallows.'] }],
    news: [
      { t: 'A FAMILIAR FACE', w: { quest: 'show_seancat' }, x: ['ODETTE says thank you for bringing the SEANCAT by.', "She still hears purring by the window. She doesn't mind."] },
      { t: 'LETTERS ARRIVED', w: { quest: 'letters_fort' }, x: ['The old letters from the fort have reached MADAME SOL.', 'She says they were glad to arrive.'] },
      { t: 'NEW CLOAK', w: { quest: 'costume_spirit' }, x: ["MADAME VEY's new cloak came all the way from the city.", 'She says it feels haunted. She means it kindly.'] }] },
  center_sc: { up: 'center2_sc', town: 'starlight', routes: ['beachline'], gym: 'gym4', launch: 3, tiles2: [[9, 6, 'z'], [10, 6, 'z'], [10, 5, '.'], [10, 0, 'w']],
    tiles: [[10, 0, 'w'], [4, 5, '.'], [7, 5, '.'], [1, 5, '.'], [10, 5, '.'], [1, 7, 'p'], [10, 7, 'p'], [2, 5, 't'], [3, 5, 'h'], [8, 5, 'h'], [9, 5, 't'], ...[3, 4, 5, 6].flatMap(y => [[5, y, 'r'], [6, y, 'r']])],
    win: [['Through the window: busy streets, and a lot of hats.'], ['Through the window: the city lights. Not one real star.']],
    table: ['A brass lamp and the paper, open to the theater page.'],
    book: ['"Fountain view! Every color, all night long."', '"Too bright to sleep. Would not change a thing."', '"Saw the STAGE show twice. Still no idea how."'],
    shelf: [['An old novel, so well read it falls open by itself.', 'The chapter: a city magistrate defends himself,', 'with a red-hot plow blade.'],
      ['A city map folded wrong so often it only folds wrong.'],
      ['A STARLIGHT STAGE program, signed by SABLE.', 'Or by someone with very similar handwriting.'],
      ['The city phone book. Someone has circled every bakery.']],
    pin: { t: 'BOARD RULES', x: ['Post anything. Every notice must be at least two of:', 'true, kind, or needed.'] },
    board: [
      { t: 'RE: THE COFFEE', n: 3, x: ['"The INN coffee is awful."', 'Written under it: "True. Not kind. Not needed."'] },
      { t: 'LOST: ROOM KEY', x: ['Lost: a brass room key shaped like a star.', 'If found, please return it to the front desk.'] },
      { t: 'STAGE TONIGHT', x: ['STARLIGHT STAGE: a show every night.', 'SABLE never repeats a trick. Book early.'] },
      { t: 'FOUNTAIN SHOW', x: ['The LAKE LUMA fountain lights up in every color after dark.', 'Best seen from the lawn on the south side.'] },
      { t: 'A REQUEST', x: ['To the trumpet player across the street:', 'You are getting much better.', 'Please get better earlier in the day.'] },
      { t: 'LOST: GOSSIPET', x: ['Lost: one GOSSIPET, bright green. Answers to its name.', 'Reward at the SPOTLIGHT MARKET.'] },
      { t: 'CITY TOURS', x: ['Walking tours of downtown, every morning at ten.', 'Meet at the fountain. Wear comfortable shoes.'] },
      { t: 'LOBBY CHAIRS', x: ['Please return the lobby chairs to the lobby.', 'Thank you. -THE FRONT DESK'] }],
    news: [
      { t: 'GYM NEWS', w: { has: 'encore' }, x: ['SABLE lost a match to a young challenger!', 'She took a bow anyway.'] },
      { t: 'FRONT ROW', w: { quest: 'ticket_cape' }, x: ["INES says TOBY's lost ticket made it home to CAPE HALCYON.", 'The STAGE thanks the courier.'] },
      { t: 'CLOAK DELIVERED', w: { quest: 'costume_spirit' }, x: ["ODETTE's cloak reached MADAME VEY at SPIRIT CAMP.", 'Next she is making SABLE a cape that changes color.'] },
      { t: 'OPENING NIGHT', w: { quest: 'show_seancat_stage' }, x: ['DIRECTOR HALE: the ghost story opens to a full house.', 'Thank you to the SEANCAT who came to the audition.'] }] },
};
const INN_OF = {}; for (const k in INNS) INN_OF[k] = INN_OF[INNS[k].up] = INN_OF[INNS[k].town] = k; // any area -> the Inn whose board and shelf it uses
const INN_NEWS = [{ t: 'INDEX CLUB', w: { seen: 10 }, x: () => [`INDEX CLUB: the record for kinds seen this year is ${seen.length}.`, 'The record holder has not been to a single meeting.'] }];
const innNum = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n] || String(n);
const innOk = w => !w || (typeof w === 'function' ? w() : cond(w));
// altLines plus `ok: () => boolean` for conditions cond() has no key for (the weather outside: indoor `weather` is always clear)
function innLines(base, alts, tag) { return altLines(base, alts.map(a => a.ok ? Object.assign({}, a, { when: Object.assign(a.ok() ? { seen: 0 } : { badges: 99 }, a.when) }) : a), tag); }
const innRain = town => () => areaWeather(town) === 'rain';
const INN_JAN25 = { when: { date: '1-25' }, lines: ["Tonight the grown-ups' special gets something extra.", 'A spoon of something herbal, for the poet.'] };
function innPlace(a) { return DATA.routes[AREAS[a].route].name; }
function innLabel(a) { return RM_ROUTES[a] ? `ROUTE ${RM_ROUTES[a]}` : innPlace(a); }
function innPack(bits) { const out = []; for (const b of bits) { const s = out.length ? out[out.length - 1] + ' ' + b : null; if (s && wrap(s, 144).length <= 2) out[out.length - 1] = s; else out.push(b); } return out; }
function innHour(h) { return h === 0 ? 'midnight' : h === 12 ? 'noon' : `${(h + 11) % 12 + 1} ${h < 12 ? 'AM' : 'PM'}`; }
function innForecast(a) { // weather is a fixed function of area and hour (areaWeather), so this is what will really happen
  const now = clockNow(), runs = [], wx = w => ({ rain: 'rain', sand: 'sandstorms', sun: 'harsh sun', snow: 'snow' })[w] || 'clear';
  for (let k = 0; k < 6; k++) { const d = new Date(now.getTime() + k * 3600e3), w = areaWeather(a, d); if (!runs.length || runs[runs.length - 1].w !== w) runs.push({ w, h: d.getHours() }); }
  if (runs.length === 1) return [`${innPlace(a)}: ${wx(runs[0].w)} for the next six hours.`];
  return [`The next six hours on ${innPlace(a)}:`].concat(innPack(runs.map((r, i) => `${i ? innHour(r.h) : 'Now'}: ${wx(r.w)}.`)));
}
function innTonight(a) { // tonight's table for this month, commonest first; only kinds already in the INDEX are named
  const R = DATA.routes[AREAS[a].route], mo = clockNow().getMonth() + 1, s = (R.nightSeason || []).find(x => x.months.includes(mo));
  const tbl = (s ? s.table : R.night).slice().sort((p, q) => q[1] - p[1]), known = tbl.filter(([id]) => seen.includes(id)).map(([id]) => SPECIES[id].name), unk = tbl.length - known.length;
  if (!known.length) return [`After dark on ${innPlace(a)}:`, `${innNum(tbl.length)} kinds come out. You have logged none of them yet.`.replace(/^./, c => c.toUpperCase()), 'Take a lantern.'];
  return (known.length === 1 ? [`After dark on ${innPlace(a)}: ${known[0]}.`] : [`After dark on ${innPlace(a)}, commonest first:`].concat(innPack(known.map((n, i) => n + (i === known.length - 1 ? '.' : ',')))))
    .concat(unk ? [`Also ${innNum(unk)} kind${unk > 1 ? 's' : ''} you have not logged yet.`] : []);
}
function innRematch(areas) { // trainers who have rested since you beat them, on the nearby routes and in the town gym
  const ready = {}; for (const [id, t] of Object.entries(DATA.trainers)) if (areas.includes(t.area) && beaten.includes(id) && !defeated(id)) ready[t.area] = (ready[t.area] || 0) + 1;
  const out = Object.entries(ready).slice(0, 2).map(([a, n]) => AREAS[a].route ? `${n > 1 ? `${innNum(n)} trainers` : 'A trainer'} on ${innPlace(a)} ${n > 1 ? 'have' : 'has'} rested up.` : `The ${AREAS[a].name} is ready for rematches.`);
  return out.length ? { t: 'REMATCHES', x: out.map(s => s[0].toUpperCase() + s.slice(1)).concat(['They would like another go.']) } : null;
}
function innMoon() { // the real moon tonight, from the mean synodic month (good to a day)
  const d = clockNow(), t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 21), f = (((t - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530589) % 1 + 1) % 1;
  return { t: 'MOON TONIGHT', x: [['New moon tonight. The pond lights show best in the dark.'], ['A thin moon tonight, growing.'], ['Half a moon tonight, and growing.'], ['Nearly full tonight, and growing.'],
    ['Full moon tonight. Expect the cottages to be busy.'], ['Just past full tonight.'], ['Half a moon tonight, and shrinking.'], ['A thin moon tonight, nearly gone.']][Math.round(f * 8) % 8] };
}
function innShuffle(list, tag) { // the same order all day, a new one tomorrow; n = weight
  const seenT = new Set(); return list.flatMap(n => Array.from({ length: n.n || 1 }, (_, j) => [dayRoll(`${tag}:${n.t}:${j}`, 1e9), n])).sort((a, b) => a[0] - b[0]).map(p => p[1]).filter(n => !seenT.has(n.t) && seenT.add(n.t));
}
function innNotices(k) { // today's stack for an Inn's board: news about you, the forecast, town notices, tonight's monsters, launches
  const I = INNS[k], routes = I.routes.concat(I.late && badges.includes(I.late[0]) ? [I.late[1]] : []), txt = n => ({ t: n.t, x: typeof n.x === 'function' ? n.x() : n.x });
  const news = innShuffle(I.news.concat(INN_NEWS).filter(n => innOk(n.w)), 'inn-news:' + k).map(txt), town = innShuffle(I.board.filter(n => innOk(n.w)), 'inn-town:' + k).map(txt);
  const fc = dayPick('inn-fc:' + k, routes), tn = dayPick('inn-tn:' + k, routes);
  let ln = []; if (I.launch && dayRoll('inn-launch:' + k, I.launch) === 0) try { ln = (launchNotice() || []).filter(s => typeof s === 'string' && s.trim()).slice(0, 4); } catch (e) { ln = []; }
  const rm = innRematch(routes.concat(I.gym || [])), c = [ // [priority, place on the board, notice]: the five most important, shown in board order
    [0, 0, I.pin], [0, 2, { t: `FORECAST: ${innLabel(fc)}`, x: innForecast(fc) }], [I.launch === 1 ? 0 : 4, 7, ln.length && { t: 'LAUNCH NEWS', x: ln }], [1, 1, news[0]],
    [2, 5, { t: `OUT TONIGHT: ${innLabel(tn)}`, x: innTonight(tn) }], [2, 3, town[0]], [3, 4, I.moon && innMoon()], [dayRoll('inn-rm:' + k, 2) ? 3 : 7, 6, rm], [5, 8, town[1]], [6, 9, town[2]]];
  return c.filter(e => e[2]).sort((p, q) => p[0] - q[0]).slice(0, 5).sort((p, q) => p[1] - q[1]).map(e => e[2]);
}
function innBoard() { // A on a notice opens it, A at its end moves on to the next; B in a notice backs out to the list, B in the list leaves
  const k = INN_OF[areaName], A = AREA, list = k ? innNotices(k) : A.route && !A.indoor ? [{ t: 'FORECAST', x: innForecast(areaName) }, { t: 'OUT TONIGHT', x: innTonight(areaName) }] : [];
  if (!list.length) { say(['NOTICE BOARD', 'Nothing is posted today.']); return; }
  const d = clockNow(), head = `POSTED ${'SUN MON TUE WED THU FRI SAT'.split(' ')[d.getDay()]} ${'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[d.getMonth()]} ${d.getDate()}`;
  const open = i => openMenu({ x: 4, y: 4, w: 152, i, onBack: () => { menu = null; }, items: [{ label: head, disabled: true }].concat(list.map((n, j) => ({ label: n.t,
    fn: () => { menu = null; say(n.x, () => open(j + 1 < list.length ? j + 2 : 1), () => open(j + 1)); } }))) });
  open(1);
}
// room builder: AREAS.key = buildRoom({ name, rows, out: [area, x, y], npcs, reads, warps, start }) after the AREAS literal.
// rows = equal-length strings with at least one door mat 'm' on the bottom row; walking down off any of those mats returns to `out`.
// Rooms smaller than the 10x9-tile screen are drawn centred (center: true). Throws at load, naming the room, if the rows are malformed.
function buildRoom(o) {
  const { rows, out, ...rest } = o, name = o.name || '(unnamed room)', no = why => { throw new Error(`buildRoom ${name}: ${why}`); };
  if (!Array.isArray(rows) || !rows.length) no('rows must be a non-empty array of strings');
  const W = String(rows[0]).length, H = rows.length;
  rows.forEach((r, y) => { if (typeof r !== 'string' || r.length !== W) no(`row ${y} is ${String(r).length} wide, row 0 is ${W}`); });
  const mats = [...rows[H - 1]].flatMap((c, x) => c === 'm' ? [x] : []);
  if (!mats.length) no("needs a door mat 'm' on the bottom row");
  if (!Array.isArray(out) || out.length !== 3) no('out must be [area, x, y]');
  return Object.assign({ indoor: true, quiet: true, route: null, center: true, start: [mats[(mats.length - 1) >> 1], H - 2], signs: [], buildings: [], npcs: [], reads: [] }, rest,
    { name, MW: W, MH: H, map: rows.map(r => r.split('')), exit(nx, ny) { if (ny >= H && mats.includes(nx)) return out.slice(); } });
}
const AREAS = { town: buildTown(), trail: buildTrail(), gate: buildGate(), center: buildCenter(), center2: buildCenter2(),
  beacon: buildBeacon(), center_b: buildCenter('center2_b', ['beacon', 7, 9]), center2_b: buildCenter2('center_b'), gym1: buildGym1(),
  beach: buildBeach(), grove: buildGrove(), lagoon: buildLagoon(), gym2: buildGym2(), center_g: buildCenter('center2_g', ['grove', 21, 9]), center2_g: buildCenter2('center_g'),
  ridge: buildRidge(), cape: buildCape(), gym3: buildGym3(), beachline: buildBeachline(), launch: buildLaunch(), river: buildRiver(), river_n: buildRiverN(), reef: buildReef(), bone: buildBone(), spirit: buildSpirit(), fort: buildFort(), center_c: buildCenter('center2_c', ['cape', 7, 9]), center2_c: buildCenter2('center_c'),
  center_s: buildCenter('center2_s', ['spirit', 27, 7]), center2_s: buildCenter2('center_s'),
  starlight: buildStarlight(), gym4: buildGym4(), center_sc: buildCenter('center2_sc', ['starlight', 35, 18]), center2_sc: buildCenter2('center_sc') };
const OLD_AREAS = new Set(Object.keys(AREAS)); // the areas every earlier build has (saveGame: a save names one of them for those builds)
// rooms inside existing buildings: one function per region, defined beside that region's builders
roomsSouth(); roomsMid(); roomsNorth(); roomsCity(); roomsCape(); roomsInns();
// NELL the survey-taker works one stop a day: badges decide which stops are open to her, the day picks among them
function nellStop() { const n = badges.length; return dayPick('nell', n >= Object.keys(BADGES).length ? (quests.show_skinklet === 'done' ? ['bone'] : ['bone', 'starlight']) : n >= 3 ? ['beachline', 'starlight'] : n === 2 ? ['ridge', 'cape'] : ['grove', 'ridge']); }
function setArea(name) {
  areaName = name; AREA = AREAS[name];
  ({ MW, MH, map, signs, buildings } = AREA);
  for (const s of signs) map[s.y][s.x] = 'S';
  AREA.under = AREA.under || {};
  for (const k in DATA.pickups) { const [a, xy] = k.split(':'), [x, y] = xy.split(',').map(Number); if (a === name) { if (!(k in AREA.under)) AREA.under[k] = map[y][x]; map[y][x] = picked.includes(k) ? AREA.under[k] : 'P'; } }
  for (const b of buildings) b.img = IMG[b.art];
  treeQ = map.map(r => r.map(() => 0));
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (map[y][x] !== 'T' || treeQ[y][x]) continue;
    const ok = (a, b) => b < MH && a < MW && map[b][a] === 'T' && !treeQ[b][a];
    if (ok(x + 1, y) && ok(x, y + 1) && ok(x + 1, y + 1)) { treeQ[y][x] = 1; treeQ[y][x + 1] = 2; treeQ[y + 1][x] = 3; treeQ[y + 1][x + 1] = 4; }
    else treeQ[y][x] = 5;
  }
  // optional 6th element { when, still, dir }: `when` decides presence on entry (npcHere; window.MC_ALLNPCS = test override, all present); still = never wanders or turns by itself
  npcs = AREA.npcs.filter(n => npcHere(name, n)).map(([spr, x, y, t, act, o]) => { const still = !!(o && o.still);
    return Object.assign(ent(x, y, SPR[spr], (o && o.dir) || 'down'), { home: [x, y], r: act || still ? 0 : 2, text: [t], act, still, wait: act || still ? 1e9 : 1 + Math.random() * 2 }); });
  questPeople(name); // quest people (quests.json), beside questTalk
  for (const [id, t] of Object.entries(DATA.trainers)) if (t.area === name) npcs.push(Object.assign(ent(t.x, t.y, SPR[t.sprite], t.dir), { home: [t.x, t.y], r: 0, trainer: id, text: [t.after], wait: 1e9 }));
  trainerEv = null;
  journalArea(name); // field journal: a place set foot in
}
const SOLID = { K: 1, O: 1, M: 1, T: 1, '~': 1, F: 1, S: 1, P: 1, Y: 1, L: 1, W: 1, C: 1, Q: 1, V: 1, p: 1, t: 1, R: 1, G: 1 };
Object.assign(SOLID, { b: 1, z: 1, h: 1, N: 1, g: 1, w: 1, d: 1 }); // furniture (makeFurniture): r (rug) stays walkable

// ---------- entities ----------
const SPR = { moss: makeMoss() }; // humans are added by initArt()
function ent(x, y, spr, dir = 'down') { return { x, y, px: x * TS, py: y * TS, sx: x, sy: y, dir, spr, moving: false, t: 0, dur: .25, step: 0 }; }
let player, buddy, npcs = [];
function resetWorld(save) {
  picked = ((save && save.picked) || []).map(k => DATA.legacyPickups[k] || k);
  scopePatch = null; // a TRAILSCOPE patch from the session you left (START / CONTINUE from TITLE) is not this save's
  buddy = ent(0, 0, SPR.moss); loadMonsters(save); // the save's badges, quests and flags first: who is about in the area and the journal's note read them
  const at = save && save.room && AREAS[save.room.area] ? save.room : save; // saved in a room earlier builds lack: its real place (saveGame)
  setArea(at && at.area && AREAS[at.area] ? at.area : 'town');
  let px = at ? at.x : 7, py = at ? at.y : 22, bx = at ? at.bx : 7, by = at ? at.by : 21;
  // map changed under an old save (v0.10 trail rebuild): move off any tile that is now solid
  const bad = (x, y) => !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= MW || y >= MH || SOLID[map[y][x]] || inBuilding(x, y) || npcs.some(n => n.x === x && n.y === y); // missing / text coordinates too
  if (save && (bad(px, py) || (save.v < 4 && save.area === 'trail'))) { if (bad(px, py)) [px, py] = AREA.start; bx = px; by = py + 1; }
  if (save && (bad(bx, by) || Math.abs(bx - px) + Math.abs(by - py) !== 1)) { bx = px; by = py; }
  player = ent(px, py, SPR.player, at && DIRS[at.dir] ? at.dir : 'down');
  buddy = ent(bx, by, buddy.spr, player.dir); // art set by loadMonsters -> buddyArt()
}
function warp(name, x, y, dirOverride) {
  const d = dirOverride || player.dir;
  goScene('world', () => {
    setArea(name);
    const [dx, dy] = DIRS[d];
    player = ent(x, y, SPR.player, d);
    const bx = x - dx, by = y - dy, okB = bx >= 0 && by >= 0 && bx < MW && by < MH && !SOLID[map[by][bx]];
    buddy = okB ? ent(bx, by, buddyArt(), d) : ent(x, y, buddyArt(), d); // buddy starts on your tile if behind you is off-map
    if (!AREA.quiet) areaBanner = { text: AREA.name, t0: time };
  });
}
// v0.26.8 (Rob): area name = non-blocking banner (slides in, ~2 s, fades) while you keep walking
let areaBanner = null;
function drawAreaBanner() {
  if (!areaBanner || scene !== 'world') return;
  const k = time - areaBanner.t0; if (k > 2.6) { areaBanner = null; return; }
  const slide = Math.min(1, k / .25), fade = k > 2.2 ? 1 - (k - 2.2) / .4 : 1, w = Math.min(150, areaBanner.text.length * 5 + 20), y = -16 + 20 * slide;
  g.save(); g.globalAlpha = Math.max(0, fade); box(4, Math.round(y), w, 14); g.restore();
  if (fade > .3) text(areaBanner.text, 4 + w / 2, Math.round(y) + 9.5, C.uiB, 5.5, { center: true });
}
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
function inBuilding(x, y) { return buildings.find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); }
function tileAt(x, y) { return (x < 0 || y < 0 || x >= MW || y >= MH) ? 'T' : map[y][x]; }
function npcAt(x, y) { return npcs.find(n => n.x === x && n.y === y); }
function blocked(x, y, self) {
  if (SOLID[tileAt(x, y)] || inBuilding(x, y)) return true;
  const n = npcAt(x, y); if (n && n !== self) return true;
  if (self !== player && player.x === x && player.y === y) return true;
  if (self !== player && self !== buddy && !buddy.spr.none && buddy.x === x && buddy.y === y) return true;
  return false;
}
function startMove(e, d, dur) {
  const [dx, dy] = DIRS[d];
  e.sx = e.x; e.sy = e.y; e.x += dx; e.y += dy; e.dir = d; e.moving = true; e.t = 0; e.dur = dur; e.step++;
}
function dirTo(ax, ay, bx, by) { return bx > ax ? 'right' : bx < ax ? 'left' : by > ay ? 'down' : 'up'; }

// ---------- input ----------
const keys = { up: 0, down: 0, left: 0, right: 0, a: 0, b: 0, start: 0 };
let prev = Object.assign({}, keys);
const jp = k => keys[k] && !prev[k];
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyZ: 'a', Space: 'a', KeyJ: 'a', KeyX: 'b', KeyK: 'b', Escape: 'b', Enter: 'start', KeyQ: 'l', KeyE: 'r', KeyU: 'l', KeyO: 'r' };
addEventListener('keydown', e => { const k = KEYMAP[e.code]; if (k) { keys[k] = 1; e.preventDefault(); audioInit(); } });
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = 0; });
function buzz() { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } }
// d-pad
const dpad = document.getElementById('dpad');
const dpadPtrs = new Map();
function dpadUpdate() {
  keys.up = keys.down = keys.left = keys.right = 0;
  const r = dpad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dir = null;
  for (const [, p] of dpadPtrs) {
    const dx = p.x - cx, dy = p.y - cy;
    if (Math.hypot(dx, dy) < r.width * 0.12) continue;
    dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }
  if (dir) keys[dir] = 1;
  for (const d of ['up', 'down', 'left', 'right']) dpad.classList.toggle('p-' + d, !!keys[d]);
}
dpad.addEventListener('pointerdown', e => { e.preventDefault(); audioInit(); dpad.setPointerCapture(e.pointerId); dpadPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); const was = keys.up + keys.down + keys.left + keys.right; dpadUpdate(); if (!was) buzz(); });
dpad.addEventListener('pointermove', e => { if (dpadPtrs.has(e.pointerId)) { dpadPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); dpadUpdate(); } });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) dpad.addEventListener(ev, e => { dpadPtrs.delete(e.pointerId); dpadUpdate(); });
for (const el of document.querySelectorAll('[data-k]')) {
  const k = el.dataset.k;
  el.addEventListener('pointerdown', e => { e.preventDefault(); audioInit(); el.setPointerCapture(e.pointerId); keys[k] = 1; el._down = performance.now(); el.classList.add('on'); buzz(); });
  // hold quick taps for at least 2 frames so the game always sees the press
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => { el.classList.remove('on'); const t0 = el._down || 0, wait = Math.max(0, 40 - (performance.now() - t0)); setTimeout(() => { if (!el.classList.contains('on')) keys[k] = 0; }, wait); });
}
addEventListener('contextmenu', e => e.preventDefault());

// ---------- audio (tiny synth) ----------
let AC = null, soundOn = localStorage.getItem('mc_sound') !== '0';
// ---------- music: a small sequencer and the score ----------
// musicTick() runs once per frame in every scene. It reads the game state to choose a track (musicWant), schedules
// notes a short way ahead on the audio clock, and resyncs after the page was paused, during a scene fade and when the
// track changes. Music has its own voices and gain nodes (tone() and the sound effects are untouched): one gain per
// playing track ("lane") into one music bus. SOUND or MUSIC off fades the lane out and stops all music work. Nothing
// here runs at load, and none of it runs without an AudioContext (the battle sim's tools load this file with none).
let musicOn = true; try { musicOn = localStorage.getItem('mc_music') !== '0'; } catch (e) { } // storage can refuse (full or unavailable): music stays on
const MUS = { ac: null, bus: null, wave: null, vib: null, live: false, err: null, sim: false, hidden: false, n: 0, nb: 0, cue: null, ak: null, at: null, night: false, nt: 0,
  bg: { key: null, T: null, pos: 0, next: 0, lane: null, dip: false }, jg: { T: null, pos: 0, next: 0, lane: null, end: 0 },
  old: [null, null, null, null, null, null, null, null], oldT: [0, 0, 0, 0, 0, 0, 0, 0], ring: new Array(64).fill(null), ringT: new Float64Array(64), ringL: new Array(64).fill(null), ri: 0 };
const MUS_AHEAD = .2, MUS_LEVEL = .5; // seconds scheduled ahead of the audio clock; music bus level (the sound effects stay on top)
function musicTick() { // background music: called every frame from loop()
  const cue = MUS.cue; MUS.cue = null; // a cue raised this frame is played now or never (not saved up while music is off)
  if (scene === 'simidle') MUS.sim = true; // the battle-sim app shows its own scene from its first frame: it keeps the silence it always had
  if (!AC || MUS.err || MUS.sim) return;
  try { musTick(cue); } catch (e) { MUS.err = e; try { musStop(); } catch (e2) { } } // a music fault must never stop the game loop
}
function musTick(cue) {
  if (!soundOn || !musicOn) { if (MUS.live) musStop(); return; } // off: silence once, then no work
  if (MUS.hidden) return; // page hidden: the bus is muted (musVisible); on return the track carries on from where it was
  if (MUS.ac !== AC) musSetup();
  const now = AC.currentTime, J = MUS.jg, P = MUS.bg;
  if (!MUS.live) { MUS.live = true; MUS.nb = badges.length; } else musCues(now, cue);
  for (let i = 0; i < 8; i++) if (MUS.old[i] && now > MUS.oldT[i]) { MUS.old[i].disconnect(); MUS.old[i] = null; }
  if (J.end) { // a jingle has the floor; the track it interrupted waits and picks up where it was
    if (now < J.end) { if (J.T) musFill(J, now); return; } // checked first: a jingle whose time passed (page paused) is not caught up late
    J.end = 0; J.T = null; musRetire(J.lane, now); J.lane = null;
  }
  const want = musicWant();
  if (want !== P.key) musPlay(P, want, now);
  else if (P.T && !P.lane) musLane(P, now, true); // back after a jingle: fade in from where it stopped
  if (!P.T) return;
  const dip = !!fadeTo; // scene fade: dip with the picture; a new track (if any) starts when the fade ends
  if (dip !== P.dip) { P.dip = dip; P.lane.gain.setTargetAtTime(dip ? .3 : 1, now, .08); }
  musFill(P, now);
}
// page hidden (the app went to the background): mute the music bus at once; shown again, bring it back. Only music:
// the sound effects do not go through this bus.
function musVisible() { MUS.hidden = document.hidden === true; if (MUS.bus) MUS.bus.gain.setTargetAtTime(MUS.hidden ? 0 : MUS_LEVEL, MUS.ac.currentTime, MUS.hidden ? .02 : .1); }
document.addEventListener('visibilitychange', musVisible);
// what should play now: read from the game state, never pushed by battle code
function musicWant() {
  if (scene === 'title') return 'title';
  if (scene === 'battle') {
    if (!B || !B.foe) return null;
    if (B.over && B.pod) return 'victory'; // caught
    if (B.foe.hp <= 0 && B.gone && B.gone.foe && !(B.trainer && musAlive(B.trainer.team))) return 'victory';
    if (B.over || !musAlive(team)) return null; // over and not won (whiteout heals the team at once), or lost: quiet until home
    return B.trainer ? (B.trainer.def && B.trainer.def.leader ? 'leader' : 'trainer') : 'wild';
  }
  if (scene !== 'world' || !AREA || encFlash > 0) return null; // the encounter flash has its own jingle; 'simidle' and the rest: silent
  if (trainerEv) return 'spotted'; // a trainer has seen you (or you spoke to one) and the battle is coming
  if (MUS.ak !== areaName) { MUS.ak = areaName; MUS.nt = 0; // per area, once: the table, then by kind (rooms added later are indoor)
    MUS.at = MUSIC_AREAS[areaName] || (AREA.indoor ? (String(areaName).startsWith('gym') ? 'gym' : String(areaName).startsWith('center') ? 'inn' : 'house') : AREA.route ? 'route' : 'orchard'); }
  const T = MUSIC_TRACKS[MUS.at];
  if (T && T.night) { if (time >= MUS.nt) { MUS.nt = time + 1; MUS.night = isNight(); } if (MUS.night) return T.night; } // clock read once a second
  return MUS.at;
}
function musAlive(list) { if (!list) return false; for (let i = 0; i < list.length; i++) if (list[i] && list[i].hp > 0) return true; return false; }
// moments the game marks with a sound effect and no music: a badge in battle (seen in the badge list), healing at the
// Inn (raised by the heal itself with musicCue, never read from the words on screen)
function musicCue(key) { MUS.cue = key; } // called where the moment happens; harmless with no audio, music off or in the battle sim
function musCues(now, cue) {
  if (badges.length !== MUS.nb) { const up = badges.length > MUS.nb; MUS.nb = badges.length; if (up && scene === 'battle') musJingle('badge', now, .7); } // after sfx.levelUp
  if (cue === 'heal') musJingle('heal', now, .45); // after sfx.save
}
function musJingle(key, now, delay) {
  const T = musTrack(key), J = MUS.jg, P = MUS.bg; if (!T) return;
  if (P.lane) { P.lane.gain.setTargetAtTime(0, now, .06); musRetire(P.lane, now); P.lane = null; } // the track steps aside, keeping its place
  if (J.lane) { J.lane.gain.setTargetAtTime(0, now, .03); musRetire(J.lane, now); }
  J.T = T; J.pos = 0; J.next = now + delay; musLane(J, now, false); J.end = J.next + T._len * T._dt + .25;
}
function musPlay(P, key, now) {
  if (P.lane) { P.lane.gain.setTargetAtTime(0, now, .05); musRetire(P.lane, now); P.lane = null; } // old notes end on their own, silent
  P.key = key; P.T = key ? musTrack(key) : null; P.pos = 0; P.next = now + .06;
  if (P.T) musLane(P, now, false);
}
function musLane(P, now, fadeIn) {
  const g = AC.createGain(); g.gain.setValueAtTime(fadeIn ? 0 : 1, now); if (fadeIn) g.gain.setTargetAtTime(1, now, .15);
  g.connect(MUS.bus); P.lane = g; P.dip = false;
}
function musRetire(lane, now) { // cut a faded lane's long notes short, and disconnect the lane once they are over
  if (!lane) return;
  for (let i = 0; i < 64; i++) if (MUS.ringL[i] === lane) { if (MUS.ringT[i] > now + .4) MUS.ring[i].stop(now + .4); MUS.ring[i] = MUS.ringL[i] = null; }
  let k = 0; for (let i = 1; i < 8; i++) if (!MUS.old[i] || (MUS.old[k] && MUS.oldT[i] < MUS.oldT[k])) k = i;
  if (MUS.old[k]) MUS.old[k].disconnect(); MUS.old[k] = lane; MUS.oldT[k] = now + 4;
}
function musStop() {
  for (const P of [MUS.bg, MUS.jg]) { if (P.lane) { P.lane.gain.setTargetAtTime(0, P.lane.context.currentTime, .03); musRetire(P.lane, P.lane.context.currentTime); } P.lane = null; P.T = null; }
  MUS.bg.key = null; MUS.jg.end = 0; MUS.live = false;
}
// schedule every step that starts before now + MUS_AHEAD
function musFill(P, now) {
  const T = P.T, dt = T._dt, until = now + MUS_AHEAD;
  if (P.next < now) P.next = now + .03; // behind (page paused, a long frame, after a jingle): carry on from here, no burst
  while (P.next < until) {
    musStep(P, T, P.pos, P.next);
    P.next += dt;
    if (++P.pos >= T._len) { if (T.once) { P.T = null; return; } P.pos = T._loop; }
  }
}
function musStep(P, T, p, t) {
  const V = T._v, dt = T._dt, sw = T._sw;
  for (let i = 0; i < V.length; i++) {
    const v = V[i], e = v.at[p % v.L]; if (e < 0) continue;
    const q = p + v.d[e], t0 = t + (p & 1 ? sw : 0), t1 = t + v.d[e] * dt + (q & 1 ? sw : 0);
    if (v.I.drum) musDrum(v.f[e], t0, v.vol, P.lane); else musNote(v.I, v.f[e], t0, t1, v.vol, P.lane);
  }
}
function musNote(I, f, t0, t1, v, lane) {
  const o = AC.createOscillator(), g = AC.createGain(), gg = g.gain; let end;
  o.setPeriodicWave(MUS.wave[I.w]); o.frequency.setValueAtTime(f, t0); gg.setValueAtTime(0, t0);
  if (I.p) { // plucked: fast attack, natural decay, damped when the note ends
    gg.linearRampToValueAtTime(v, t0 + .004); gg.setTargetAtTime(0, t0 + .004, I.p);
    end = Math.min(t1, t0 + I.p * 5); if (end < t0 + I.p * 5) gg.setTargetAtTime(0, end, I.r / 4);
  } else { // held: attack, settle to the sustain level, release at the note's end (slightly detached); long notes get a late, slight vibrato
    gg.linearRampToValueAtTime(v, t0 + I.a); gg.setTargetAtTime(v * I.s, t0 + I.a, I.d); if (I.vib && t1 - t0 > .4) o.detune.setValueCurveAtTime(MUS.vib, t0 + .18, 2);
    end = Math.max(t0 + I.a, t1 - .03); gg.setTargetAtTime(0, end, I.r / 4);
  }
  o.connect(g); g.connect(lane); o.start(t0); musKeep(o, end + I.r * 1.5 + .02, lane);
}
function musKeep(o, stop, lane) { o.stop(stop); const i = MUS.ri = (MUS.ri + 1) & 63; MUS.ring[i] = o; MUS.ringT[i] = stop; MUS.ringL[i] = lane; MUS.n++; } // remembered so a retired lane can cut it short
function musDrum(c, t, v, lane) { // percussion from short tones: a falling sine kick, buzz-wave snare and hats
  const o = AC.createOscillator(), g = AC.createGain(), f = o.frequency; let d;
  if (c === 1) { o.setPeriodicWave(MUS.wave.sine); f.setValueAtTime(190, t); f.exponentialRampToValueAtTime(62, t + .08); d = .13; v *= 2.4; }
  else { o.setPeriodicWave(MUS.wave.buzz); f.setValueAtTime(c === 2 ? 190 : 610, t); f.exponentialRampToValueAtTime(c === 2 ? 150 : 560, t + .05); d = c === 2 ? .1 : c === 3 ? .035 : .12; v *= c === 2 ? 1.1 : .55; }
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(lane); o.start(t); musKeep(o, t + d + .01, lane);
}
function musSetup() { // per AudioContext: the music bus and the instrument waves
  const ac = AC, wave = (fn, n = 32) => { const re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = fn(k); return ac.createPeriodicWave(re, im); };
  let s = 12345; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  MUS.ac = ac; MUS.bus = ac.createGain(); MUS.bus.gain.value = MUS_LEVEL;
  const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 100; hp.Q.value = .7; // a phone speaker cannot play the low end; it only costs headroom
  MUS.bus.connect(hp); hp.connect(ac.destination);
  MUS.wave = {
    pulse: wave(k => Math.sin(Math.PI * k / 4) / k / (1 + (k / 9) ** 2)), // 25% pulse, softened
    square: wave(k => k & 1 ? 1 / k / (1 + (k / 7) ** 2) : 0),
    tri: wave(k => k & 1 ? (k & 2 ? -1 : 1) / (k * k) : k === 2 ? .06 : 0),
    saw: wave(k => 1 / k / (1 + (k / 5) ** 2)),
    bass: wave(k => [0, 1, .5, .3, .15, .08, .04][k] || 0), // strong low harmonics, so a phone speaker still shows the line
    bell: wave(k => [0, 1, .08, .32, .04, .14, 0, .05][k] || 0),
    sine: wave(k => k === 1 ? 1 : 0),
    buzz: wave(k => (rnd() - .5) / Math.sqrt(k), 96), // dense random partials: a noise-like burst from one oscillator
  };
  MUS.vib = new Float32Array(240); for (let i = 0; i < 240; i++) MUS.vib[i] = 11 * Math.min(1, i / 60) * Math.sin(2 * Math.PI * 5.2 * i / 120); // cents over 2 s: fades in, 5.2 Hz
  MUS.bg.lane = MUS.jg.lane = null; MUS.bg.key = null; MUS.jg.end = 0; MUS.live = false;
}
// ---- score format ----
// A track: { bpm, step: steps per beat (2 = eighths), bar: steps per bar, sw: swing (delay of odd steps, in steps),
//   loop: step to loop back to after an intro, once: a jingle, night: the track to play instead at night, g: gain,
//   ch: chords ('G D:4 Em7:4 C/E', default length one bar), v: voices [instrument, volume, notes] }.
// Notes: 'C5:3' = C5 for 3 steps (1 if no length), 'r:2' rest, '-:2' tie, '|' bar line (checked by the test),
//   '(...)*4' repeat. A voice that starts with '@E2' plays a pattern of chord tones from the chord list instead,
//   restarting at each chord: 1 3 5 7 8 9 10 12 are chord degrees (7 = the chord's seventh or sixth, else the octave),
//   ' and , move a degree an octave up or down; roots sit in the octave from the named note up. Drums: k s h o.
const MUS_INS = {
  lead: { w: 'pulse', a: .012, s: .7, d: .2, r: .06, vib: 1 }, reed: { w: 'square', a: .02, s: .65, d: .25, r: .07, vib: 1 },
  flute: { w: 'tri', a: .04, s: .85, d: .4, r: .12, vib: 1 }, bass: { w: 'bass', a: .01, s: .7, d: .3, r: .05 },
  pluck: { w: 'saw', p: .2, r: .06 }, harp: { w: 'tri', p: .45, r: .12 }, mallet: { w: 'tri', p: .16, r: .05 },
  bell: { w: 'bell', p: .45, r: .14 }, pan: { w: 'bell', p: .26, r: .08 }, box: { w: 'bell', p: .7, r: .2 }, drum: { drum: true } };
const MUS_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, MUS_DRUM = { k: 1, s: 2, h: 3, o: 4 };
function musPc(s) { return MUS_PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0); }
function musMidi(s) { const m = /^([A-G][#b]?)(\d)$/.exec(s); return m ? musPc(m[1]) + 12 * (+m[2] + 1) : -1; }
function musChord(s) {
  const m = /^([A-G][#b]?)(m(?!aj)|dim|aug|sus4|sus2)?(maj7|7|6)?(?:\/([A-G][#b]?))?$/.exec(s); if (!m) return null;
  const x = { maj7: 11, 7: 10, 6: 9 }[m[3]];
  return { r: musPc(m[1]), q: { m: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8], sus4: [0, 5, 7], sus2: [0, 2, 7] }[m[2]] || [0, 4, 7], x: x == null ? 12 : x, b: m[4] ? musPc(m[4]) : -1 };
}
function musDeg(c, d) { return { 1: 0, 2: 2, 3: c.q[1], 4: 5, 5: c.q[2], 6: 9, 7: c.x, 8: 12, 9: 14, 10: c.q[1] + 12, 12: c.q[2] + 12 }[d]; }
function musTokens(s) { let p; do { p = s; s = s.replace(/\(([^()]*)\)\*(\d+)/g, (_, a, n) => (' ' + a + ' ').repeat(+n)); } while (s !== p); return s.split(/\s+/).filter(Boolean); }
function musTrack(key) { const T = MUSIC_TRACKS[key]; if (!T) return null; if (!T._v) musParse(T); return T._ok ? T : null; } // a score with any problem is never played
// parse a track once into per-step tables (never throws; problems are listed in T._bad for the test, and such a track stays silent)
function musParse(T) {
  const bad = [], whole = n => Number.isInteger(n) && n > 0, step = T.step == null ? 2 : T.step, bar = T.bar == null ? step * 4 : T.bar, chords = [];
  if (!(T.bpm > 0 && T.bpm < 1000) || !whole(step) || !whole(bar) || !(T.loop == null || Number.isInteger(T.loop) && T.loop >= 0)) // checked before anything is parsed
    return Object.assign(T, { _v: [], _len: 0, _dt: 0, _sw: 0, _loop: 0, _ok: false, _bad: ['track: needs a positive tempo, whole positive step and bar, and a whole loop step from 0'] });
  let L = 0;
  for (const tk of musTokens(T.ch || '')) {
    if (tk === '|') { if (L % bar) bad.push(`chords: bar line at step ${L}`); continue; }
    const [nm, n] = tk.split(':'), len = n ? +n : bar, c = musChord(nm);
    if (!c || !whole(len)) { bad.push(`chords: bad chord ${tk}`); continue; } chords.push({ at: L, len, c }); L += len;
  }
  const V = (T.v || []).map(([ins, vol, src], vi) => {
    const I = MUS_INS[ins], ev = [], toks = musTokens(src || ''), who = `voice ${vi + 1} (${ins})`; let pos = 0;
    if (!I) bad.push(`${who}: unknown instrument`);
    const add = (at, d, f) => { if (ev.length && ev[ev.length - 1].at === at) bad.push(`${who}: two notes at step ${at}`); ev.push({ at, d, f }); };
    if (toks[0] && toks[0][0] === '@') { // chord-pattern voice
      const base = musMidi(toks[0].slice(1)), pat = toks.slice(1).filter(t => t !== '|').map(t => { const m = /^(\d+|r|-)([',]*)(?::(\d+))?$/.exec(t);
        if (!m || (/\d/.test(m[1]) && musDeg({ q: [0, 4, 7], x: 12 }, +m[1]) == null)) { bad.push(`${who}: bad pattern step ${t}`); return { k: 'r', len: 1 }; }
        const len = m[3] ? +m[3] : 1; if (!whole(len)) { bad.push(`${who}: zero-length pattern step ${t}`); return { k: 'r', len: 1 }; }
        return { k: m[1], o: 12 * ((m[2].match(/'/g) || []).length - (m[2].match(/,/g) || []).length), len }; });
      if (base < 0 || !pat.length) bad.push(`${who}: pattern needs @<lowest root> and steps`);
      else if (!chords.length) bad.push(`${who}: pattern voice in a track with no chords`);
      else for (const ch of chords) for (let k = 0, i = 0; k < ch.len; k += pat[i % pat.length].len, i++) {
        const it = pat[i % pat.length], d = Math.min(it.len, ch.len - k);
        if (it.k === '-') { if (ev.length) ev[ev.length - 1].d += d; continue; } if (it.k === 'r') continue;
        const rootPc = +it.k === 1 && ins === 'bass' && ch.c.b >= 0 ? ch.c.b : ch.c.r, root = base + ((rootPc - base) % 12 + 12) % 12;
        add(ch.at + k, d, 440 * Math.pow(2, (root + musDeg(ch.c, +it.k) + it.o - 69) / 12));
      }
      pos = L;
    } else for (const tk of toks) {
      if (tk === '|') { if (pos % bar) bad.push(`${who}: bar line at step ${pos} (bars are ${bar})`); continue; }
      const [s, n] = tk.split(':'), len = n ? +n : 1;
      if (!whole(len)) { bad.push(`${who}: bad length ${tk}`); continue; }
      if (s === '-') { if (ev.length) ev[ev.length - 1].d += len; else bad.push(`${who}: tie with nothing before it`); }
      else if (s !== 'r') { const m = I && I.drum ? -1 : musMidi(s), f = I && I.drum ? MUS_DRUM[s] || 0 : m < 0 ? 0 : 440 * Math.pow(2, (m - 69) / 12);
        if (f) add(pos, len, f); else bad.push(`${who}: bad note ${tk}`); }
      pos += len;
    }
    const at = new Int16Array(Math.max(1, pos)).fill(-1), f = new Float32Array(ev.length), d = new Uint16Array(ev.length);
    ev.forEach((e, i) => { at[e.at] = i; f[i] = e.f; d[i] = e.d; });
    return { I: I || MUS_INS.lead, vol: vol * (T.g || 1), L: Math.max(1, pos), at, f, d };
  });
  if (!L) L = Math.max(1, ...V.map(v => v.L));
  for (const [i, v] of V.entries()) if (L % v.L || (T.loop || 0) % v.L && v.L !== L) bad.push(`voice ${i + 1}: ${v.L} steps does not fit the track's ${L}${T.loop ? ` (loop at ${T.loop})` : ''}`);
  if (L % bar) bad.push(`track: ${L} steps is not whole bars of ${bar}`);
  if ((T.loop || 0) >= L) bad.push(`track: loop at step ${T.loop} is not inside its ${L} steps`);
  Object.assign(T, { _v: V, _len: L, _dt: 60 / T.bpm / step, _sw: (T.sw || 0) * 60 / T.bpm / step, _loop: T.loop || 0, _bad: bad, _ok: !bad.length });
  return T;
}
// ---- which track where ----
// Areas not listed here: rooms (indoor) play 'house', or 'inn' / 'gym' by key; other routes play 'route'; other towns 'orchard'.
const MUSIC_AREAS = { town: 'home', beacon: 'harbor', grove: 'orchard', cape: 'cape', starlight: 'city', spirit: 'spirit', fort: 'fort', launch: 'launch',
  beach: 'coast', lagoon: 'coast', reef: 'coast', trail: 'route', gate: 'route', ridge: 'route', beachline: 'route', river: 'route', river_n: 'route', bone: 'route' };
// ---- the score (original) ----
const MUSIC_TRACKS = {
  // title: G major, open and inviting
  title: { bpm: 108, ch: 'G D Em C:4 D:4 | G D C:4 D:4 G | Em C G D | C D Em:4 C:4 D', v: [
    ['lead', .02, 'B4:2 D5:2 G5:3 F#5 E5:2 D5:2 A4:4 B4:2 C5 D5 E5:2 G5:2 G5:2 E5:2 F#5:2 D5:2 | B4:2 D5:2 G5:3 A5 B5:3 A5 F#5:4 E5:2 G5:2 F#5:2 A5:2 G5:6 r:2 |' +
      ' B5:3 A5 G5:2 E5:2 E5:3 D5 C5:2 E5:2 D5:3 C5 B4:2 G4:2 A4:2 B4 C5 D5:4 | E5:2 E5 F#5 G5:2 E5:2 F#5:2 F#5 G5 A5:2 F#5:2 G5:2 B5:2 A5:2 G5:2 F#5:2 E5:2 D5:2 A4:2'],
    ['bass', .028, '@E2 1:3 1 5:2 8:2'], ['harp', .014, '@G3 1 5 8 10 12 10 8 5'], ['drum', .01, 'k r h r s r h r']] },
  // Palm Haven: F major, lazy swing, offbeat harp
  home: { bpm: 92, sw: .3, ch: 'F Am Bb C | F Dm Gm7:4 C7:4 F | Bb Am Gm7 C7', v: [
    ['lead', .02, 'A4:2 C5 F5:3 E5:2 C5:4 r A4 C5 E5 D5:3 C5 Bb4:2 D5:2 C5:6 r:2 | A4:2 C5 F5:3 A5:2 F5:2 E5 D5 A4:4 Bb4:2 D5:2 E5:2 G5:2 F5:6 r:2 |' +
      ' D5:3 F5 D5:2 Bb4:2 C5:3 E5 C5:2 A4:2 Bb4:2 A4 G4 F4:2 G4:2 C5:4 Bb4:2 G4:2'],
    ['bass', .028, '@F2 1:3 5 8:2 5:2'], ['harp', .016, '@C4 r 3 r 5 r 3 r 8']] },
  // Beacon Inlet: D major in 6/8, a harbour lilt
  harbor: { bpm: 66, step: 3, bar: 6, g: .85, ch: 'D D G A | D Bm Em A | G D G A | Bm G Em:3 A:3 D', v: [
    ['flute', .03, 'A4:2 D5 F#5:2 E5 D5:3 A4:3 B4:2 D5 G5:2 F#5 E5:2 C#5 A4:3 | A4:2 D5 F#5:2 A5 B5:2 A5 F#5:3 G5:2 F#5 E5:2 G5 E5:5 r |' +
      ' D5:2 B4 G4:2 B4 A4:2 D5 F#5:3 G5:2 F#5 E5:2 D5 C#5:3 E5:3 | D5:2 C#5 B4:2 D5 B4:2 A4 G4:3 G4:2 B4 C#5:2 E5 D5:5 r'],
    ['bass', .028, '@D2 1:3 5:3'], ['harp', .016, '@D4 1 3 5 8 5 3']] },
  // Grovepoint: A major, bouncy mallets
  orchard: { bpm: 116, ch: 'A D A E | F#m D Bm:4 E:4 A | D E C#m:4 F#m:4 Bm:4 E:4', v: [
    ['mallet', .03, 'E5 E5 C#5 E5 A5:2 E5:2 F#5 F#5 D5 F#5 A5:2 F#5:2 E5 C#5 B4 A4 C#5:2 E5:2 B4:2 G#4 B4 E5:4 |' +
      ' C#5 C#5 A4 C#5 F#5:2 C#5:2 D5 E5 F#5 A5 F#5:2 D5:2 B4 C#5 D5:2 E5 F#5 G#5:2 A5:4 E5:2 C#5:2 |' +
      ' D5:2 F#5 A5 B5:2 A5:2 G#5:2 E5 B4 E5:2 G#5:2 E5:2 C#5:2 C#5 E5 A5:2 F#5:2 D5:2 B4:2 G#4:2'],
    ['bass', .028, '@E2 1:2 8 1 5:2 8 5'], ['flute', .014, '@E4 3:4 5:4'], ['drum', .008, 'k h r h s h r h']] },
  // Cape Halcyon: Bb with a raised fourth, bright and wondering
  cape: { bpm: 100, ch: 'Bbmaj7 C/Bb Bbmaj7 C/Bb | Gm7 Ebmaj7 Cm7:4 F:4 Bbmaj7 | Ebmaj7 Dm7 Cm7 F', v: [
    ['lead', .02, 'D5:2 F5:2 A5:4 G5:2 E5:2 C5:4 D5:2 F5:2 A5:2 Bb5:2 C6:4 G5:2 E5:2 | F5:2 D5:2 Bb4:2 D5:2 G5:3 F5 D5:2 Bb4:2 C5:2 Eb5:2 F5:2 A5:2 A5:6 r:2 |' +
      ' G5:2 Bb5:2 G5:2 D5:2 F5:2 A5:2 F5:2 C5:2 Eb5:2 G5:2 Bb5:2 G5:2 A5:4 F5:2 C5:2'],
    ['bass', .028, '@C2 1:2 5:2 8:2 5:2'], ['bell', .014, '@F4 1 5 8 5 3 5 8 5']] },
  // Starlight City: Eb, sevenths, a syncopated walk with a beat
  city: { bpm: 116, ch: 'Ebmaj7 Cm7 Fm7 Bb7 | Ebmaj7 Cm7 Abmaj7:4 Bb7:4 Ebmaj7 | Abmaj7 Gm7 Fm7 Bb7 | Gm7:4 C7:4 Fm7 Abmaj7 Bb7', v: [
    ['lead', .019, 'r G5 Bb5 G5:2 F5 Eb5:2 r Eb5 G5 Eb5:2 D5 C5:2 Ab5:2 G5 F5 Eb5:2 C5:2 D5:3 F5 Ab5:4 | r G5 Bb5 G5:2 F5 Eb5:2 r Eb5 G5 Bb5:2 G5 Eb5:2 C6:2 Bb5:2 Ab5:2 F5:2 G5:6 r:2 |' +
      ' Eb5 F5 G5 C6:3 G5:2 Bb5:3 F5 D5:2 Bb4:2 Ab5 G5 F5 C6:3 Ab5:2 Ab5:2 F5:2 D5:2 Bb4:2 | D5:2 F5:2 E5:2 G5:2 Ab5:3 G5 F5:2 Eb5:2 C5:2 Eb5:2 G5:2 C6:2 Bb5:3 Ab5 F5:2 D5:2'],
    ['bass', .028, '@Eb2 1:2 r 1 8 r 5 7'], ['bell', .012, '@G3 r 3 r 7 r:2 5 r'], ['drum', .011, 'k h r k s h r h']] },
  // routes by day: C major, walking pace; at night: 'night'
  route: { bpm: 112, night: 'night', ch: 'C G Am F | C G F C:4 G:4 | F C Bb F | Am Dm F G', v: [
    ['lead', .02, 'G4:2 C5:2 E5:3 D5 D5:4 B4:2 G4:2 A4:2 C5:2 E5:2 A5:2 G5:3 F5 C5:4 | G4:2 C5:2 E5:3 G5 B5:3 A5 G5:2 D5:2 A5:2 G5:2 F5:2 C5:2 E5:4 D5:4 |' +
      ' C5:2 F5:2 A5:3 G5 G5:4 E5:2 C5:2 D5:2 F5:2 Bb5:3 A5 A5:4 F5:2 C5:2 | E5:2 A5:2 G5:2 E5:2 F5:3 E5 D5:2 A4:2 C5:2 D5:2 F5:2 A5:2 G5:4 D5:2 B4:2'],
    ['bass', .028, '@E2 1:2 3:2 5:2 3:2'], ['drum', .008, 'k r h r k r h r']] },
  // routes at night: A dorian, still, a flute over harp, crickets
  night: { bpm: 84, g: .85, ch: 'Am7 D Am7 D | Fmaj7 Em7 Dm7 Em7 | Fmaj7 G Am7 Esus4:4 E:4', v: [
    ['flute', .03, 'E5:4 C5:2 D5:2 F#5:4 E5:2 D5:2 E5:3 G5 A5:4 F#5:6 r:2 | E5:2 F5:2 A5:2 C6:2 B5:4 G5:2 E5:2 F5:3 E5 D5:2 A4:2 B4:6 r:2 |' +
      ' A4:2 C5:2 E5:2 F5:2 D5:2 B4:2 G5:4 C5:4 B4:2 A4:2 A4:4 G#4:4'],
    ['harp', .014, '@A3 1 5 8 10 12 10 8 5'], ['bass', .022, '@E2 1:6 5:2'], ['drum', .006, 'r:8 r:2 h h r:4 r:8 r:5 h h r']] },
  // coast and lagoon by day: E major, swung, steel-pan lead over a tresillo bass; at night: 'glow'
  coast: { bpm: 100, sw: .25, night: 'glow', ch: 'E A B E | C#m A F#m:4 B:4 E | A B G#m:4 C#m:4 F#m:4 B:4', v: [
    ['pan', .026, 'B4 E5 G#5:2 G#5 F#5 E5:2 C#5 E5 A5:2 A5 G#5 F#5:2 D#5 F#5 B5:2 A5 G#5 F#5:2 E5:2 G#5:2 E5:4 |' +
      ' E5 G#5 C#6:2 B5 G#5 E5:2 C#5 E5 A5:2 G#5 F#5 E5:2 F#5 A5 C#6:2 B5 A5 F#5:2 G#5:3 E5 B4:4 |' +
      ' A5:2 C#6:2 B5 A5 E5:2 F#5:2 B5:2 A5 F#5 D#5:2 G#5:2 D#5:2 E5:2 C#5:2 A5:2 F#5:2 D#5:2 B4:2'],
    ['bass', .028, '@E2 1:3 5:3 8:2'], ['flute', .012, '@E4 3:8'], ['drum', .008, 'k h h k h h s h']] },
  // coast and lagoon at night: A major, slow, a flute over rippling harp and glints of bell
  glow: { bpm: 64, step: 4, g: .9, ch: 'Amaj7 C#m7 Dmaj7 Dm6 | Amaj7 F#m7 Bm7 Esus4', v: [
    ['flute', .03, 'E5:6 C#5:2 G#5:8 E5:4 G#5:4 B5:8 A5:6 F#5:2 C#6:8 B5:4 A5:4 F5:8 | E5:6 C#5:2 G#5:8 A5:4 C#6:4 E6:8 D6:6 C#6:2 A5:8 B5:8 A5:4 E5:4'],
    ['harp', .013, '@A3 1 5 7 10 12 10 7 5 1 5 7 10 12 10 7 5'], ['bell', .012, '@A4 r:3 8 r:6 12 r:5'], ['bass', .02, '@E2 1:12 5:4']] },
  // Spirit Camp: D minor waltz, a music box over a falling inner line
  spirit: { bpm: 92, bar: 6, ch: 'Dm Dmmaj7 Dm7 Dm6 | Bbmaj7 Gm6 A7 A7 | Dm Dmmaj7 Dm7 Dm6 | Gm Bbmaj7 Eaug A7', v: [
    ['box', .022, 'A5:2 F5 E5 D5:2 C#5:4 E5:2 C5:2 D5 E5 F5:2 B4:4 r:2 | D5:2 F5 A5 Bb5:2 E5:4 G5:2 C#5:2 E5 G5 Bb5:2 A5:4 r:2 |' +
      ' D6:2 A5 F5 D5:2 C#6:4 A5:2 C6:2 A5 F5 C5:2 B5:4 r:2 | Bb5:2 A5 G5 D5:2 F5:2 D5 Bb4 A4:2 G#4:2 C5:2 E5:2 C#5:2 E5:2 G5:2'],
    ['harp', .016, '@D3 r:2 7:2 5:2'], ['bass', .024, '@D2 1:2 r:4']] },
  // Old Fort: A minor with a Spanish turn, a stately 3/4 over guitar
  fort: { bpm: 84, bar: 6, ch: 'Am G F E | Am G F E | Dm Am F E | Dm C Bb E', v: [
    ['reed', .017, 'E5:3 F5 E5:2 D5:3 E5 D5:2 C5:3 D5 C5:2 B4:4 G#4:2 | A4:2 C5:2 E5:2 G5:3 F5 E5 D5 F5:2 E5 D5 C5:2 D5:2 C5 B4 G#4:2 |' +
      ' A4:2 D5:2 F5:2 E5:3 D5 C5:2 A5:3 G5 F5:2 G#5:4 E5:2 | F5:3 E5 D5:2 E5:3 D5 C5:2 D5:3 C5 Bb4:2 B4:2 G#4:2 E4:2'],
    ['pluck', .014, '@A3 1 5 8 10 8 5'], ['bass', .024, '@E2 1:4 5:2']] },
  // Launch Range: B minor, a steady pulse under long rising notes
  launch: { bpm: 120, step: 4, ch: 'Bm G D A | Bm G Em F#sus4:8 F#:8 | G A Bm D | Em G A F#', v: [
    ['lead', .019, 'F#5:8 D5:4 B4:4 G5:8 D5:4 B4:4 A5:12 F#5:4 E5:16 | F#5:8 B5:8 D6:8 B5:4 G5:4 B5:8 G5:4 E5:4 B5:8 A#5:8 |' +
      ' B5:6 A5:2 G5:8 C#6:6 B5:2 A5:8 D6:8 C#6:4 B5:4 A5:16 | G5:8 B5:8 D6:8 B5:8 C#6:8 A5:8 A#5:16'],
    ['bass', .026, '@E2 1:2 8:2'], ['pluck', .011, '@B3 1 5 8 12 10 8 5 8'], ['drum', .009, 'k:2 h:2 k:2 h:2 k:2 h:2 k:2 h:2']] },
  // rooms: C major, a soft harp tune over a held third
  house: { bpm: 80, sw: .2, ch: 'Cmaj7 Am7 Dm7 G7 | Cmaj7 Fmaj7 Dm7:4 G7:4 C', v: [
    ['harp', .024, 'E5:2 G5:2 B5:3 A5 G5:2 E5:2 C5:4 D5:2 F5:2 A5:3 G5 F5:2 D5:2 B4:4 | E5:2 G5:2 C6:3 B5 A5:2 F5:2 C5:2 E5:2 D5:2 F5:2 G5:2 F5:2 E5:6 r:2'],
    ['flute', .016, '@E4 3:8'], ['bass', .022, '@E2 1:4 5:4']] },
  // Inns: F major, the gentlest piece (the heal jingle resolves into it)
  inn: { bpm: 80, g: .8, ch: 'Fmaj7 Am7 Bbmaj7 C | Fmaj7 Dm7 Gm7 C | Bbmaj7 Am7 Gm7 Csus4:4 C:4', v: [
    ['flute', .026, 'A4:2 C5:2 F5:4 E5:3 D5 C5:4 D5:2 F5:2 A5:4 G5:6 r:2 | A5:2 G5:2 F5:2 C5:2 D5:3 E5 F5:4 G5:3 F5 D5:4 E5:6 r:2 |' +
      ' F5:2 D5:2 Bb4:4 C5:2 E5:2 G5:4 F5:3 E5 D5:4 F5:4 E5:2 G4:2'],
    ['harp', .013, '@F3 1 5 8 10 12 10 8 5'], ['bass', .02, '@E2 1:6 5:2']] },
  // gyms: E minor, a determined march
  gym: { bpm: 126, ch: 'Em C D Em | Em C Am:4 D:4 B7 | C D Bm Em | C D Am:4 C:4 B7', v: [
    ['lead', .019, 'E5 r E5 G5 B5:2 A5 G5 E5 r E5 G5 C6:2 B5 G5 F#5 r F#5 A5 D6:2 C6 A5 B5:4 G5:2 E5:2 | E5 r E5 G5 B5:2 A5 G5 E5 r G5 C6 E6:2 D6 C6 A5:2 C6:2 D6:2 F#5:2 F#5:2 A5:2 B5:4 |' +
      ' G5:3 E5 C5:2 E5:2 A5:3 F#5 D5:2 F#5:2 B5:3 F#5 D5:2 F#5:2 G5:2 F#5:2 E5:4 | E5:2 G5:2 C6:2 B5:2 D6:2 C6:2 A5:2 F#5:2 E5:2 A5:2 G5:2 E5:2 D#5:4 F#5:2 A5:2'],
    ['bass', .028, '@E2 1:2 1 1 8:2 5:2'], ['drum', .011, 'k h s h k h s h']] },
  // wild battles: A minor, quick and bright (two-bar intro)
  wild: { bpm: 152, loop: 16, ch: 'Am E | Am F G Am | Am F Dm:4 E:4 Am | F G Em Am | Dm G F:4 G:4 E', v: [
    ['lead', .02, 'A4 r A4 C5 r C5 E5:2 G#4 r G#4 B4 r B4 E5:2 | A5:3 G5 E5:2 A5:2 F5:3 E5 C5:2 F5:2 G5:2 B5:2 D6:3 C6 C6:2 B5 A5 E5:4 |' +
      ' A5:3 G5 E5:2 A5:2 F5:3 E5 C5:2 A5:2 D5 F5 A5:2 G#5:2 B5:2 A5:4 E5:2 C5:2 | C6:2 A5 F5 C5:2 F5:2 D6:2 B5 G5 D5:2 G5:2 B5:2 G5 E5 B4:2 E5:2 C6:2 A5 E5 C5:2 E5:2 |' +
      ' F5:2 A5:2 D6:2 A5:2 B5:2 D6:2 G5:4 A5:2 F5:2 G5:2 B5:2 B5:2 G#5:2 E5:2 G#5:2'],
    ['bass', .03, '@E2 1 1 8 1 1 1 8 5'], ['drum', .012, 'k h s h k k s h']] },
  // trainer battles: G minor, heroic dotted rhythms (two-bar intro)
  trainer: { bpm: 148, loop: 16, ch: 'Gm D | Gm Eb F D | Gm Eb Cm:4 D:4 Gm | Bb F Eb Bb | Cm F Eb:4 Cm:4 D', v: [
    ['lead', .02, 'G4:2 Bb4:2 D5:2 G5:2 F#5:2 A5:2 D6:3 r | G5:3 D5 G5:2 A5 Bb5 G5:3 Eb5 G5:2 Bb5:2 A5:3 F5 C6:2 A5:2 F#5:4 D5:2 A5:2 |' +
      ' G5:3 D5 G5:2 A5 Bb5 C6:3 Bb5 G5:2 Eb5:2 Eb5:2 G5:2 F#5:2 A5:2 G5:6 r:2 | D6:3 C6 Bb5:2 F5:2 C6:3 Bb5 A5:2 F5:2 Bb5:3 G5 Eb5:2 G5:2 F5:4 D5:2 Bb4:2 |' +
      ' C5:2 Eb5:2 G5:2 C6:2 A5:3 G5 F5:2 C5:2 Bb5:2 G5:2 Eb5:2 G5:2 F#5:4 A5:2 C6:2'],
    ['bass', .03, '@E2 1 1 8 1 r 1 5 8'], ['drum', .012, 'k h s k k h s h']] },
  // gym leader battles: C minor, the biggest (two-bar intro)
  leader: { bpm: 156, loop: 16, ch: 'Cm G | Cm Ab Bb G | Cm Ab Fm:4 G:4 Cm | Ab Eb Bb Cm | Fm Db Ab:4 Fm:4 G', v: [
    ['lead', .02, 'C5:2 G4 C5 Eb5:2 G5:2 B4:2 D5 G5 B5:3 r | C6:3 B5 G5:2 Eb5:2 C6:3 Bb5 Ab5:2 Eb5:2 D6:3 C6 Bb5:2 F5:2 B5:4 D6:2 G5:2 |' +
      ' C6:3 B5 G5:2 Eb5:2 Eb6:3 D6 C6:2 Ab5:2 Ab5:2 C6:2 B5:2 D6:2 C6:4 G5:2 Eb5:2 | Eb5:2 Ab5:2 C6:3 Bb5 G5:2 Bb5:2 Eb6:3 D6 F5:2 Bb5:2 D6:3 C6 Eb6:2 D6 C6 G5:4 |' +
      ' F5:2 Ab5:2 C6:2 Ab5:2 Db6:3 C6 Ab5:2 F5:2 Eb5:2 C6:2 Ab5:2 F5:2 D6:2 B5:2 G5:2 F5:2'],
    ['bass', .03, '@E2 1 1 5 8 1 1 5 8'], ['pluck', .01, '@C4 1 5 8 5 10 5 8 5'], ['drum', .012, 'k h s h k k s s']] },
  // a trainer has spotted you: E minor, a short playful warning (after sfx.alert, until the battle starts)
  spotted: { bpm: 132, ch: 'Em C:4 B:4', v: [
    ['lead', .019, 'E5 r B4 E5 G5:2 F#5 E5 E5 G5 C6:2 B5:2 F#5 D#5'], ['bass', .028, '@E2 1 1 8 1'], ['drum', .01, 'k h s h k h s h']] },
  // after a win, until the battle ends: C major (sits under sfx.save and sfx.levelUp)
  victory: { bpm: 120, loop: 16, ch: 'C G | C Am F G | C Am Dm:4 G:4 C', v: [
    ['lead', .02, 'G4 C5 E5 G5 C6:3 r B5 A5 G5 F5 G5:4 | E5:2 G5 E5 C5:2 G4:2 A4:2 C5 E5 A5:4 F5:2 A5 F5 C5:2 A4:2 B4:2 D5 G5 B5:4 |' +
      ' C6:2 B5 A5 G5:2 E5:2 A5:2 G5 F5 E5:2 C5:2 D5 F5 A5:2 G5:2 B4:2 C5:6 r:2'],
    ['bass', .028, '@E2 1:2 5:2 8:2 5:2'], ['harp', .014, '@C4 r 3 r 5 r 3 r 5'], ['drum', .009, 'k r h r s r h r']] },
  // jingles (play once, then the interrupted track picks up again)
  badge: { bpm: 132, once: true, ch: 'C F:4 G:4 C', v: [
    ['lead', .022, 'E5:2 G5 C6 E6:3 D6 | C6:2 A5:2 B5:2 D6:2 | C6:6 r:2'], ['bass', .03, 'C3:4 G2:4 | F2:4 G2:4 | C3:6 r:2'], ['harp', .015, '@C4 1 3 5 8 10 8 5 3']] },
  heal: { bpm: 144, once: true, ch: 'F:4 Bb:4 C:4 F:4', v: [
    ['bell', .022, 'F5 A5 C6:2 Bb5 A5 F5:2 | G5 E5 C5:2 F5:4'], ['harp', .014, '@F3 1 5 8 10'], ['bass', .024, 'F2:4 Bb2:4 | C3:4 F2:4']] },
};
function audioInit() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (AC && AC.state === 'suspended') AC.resume(); }
function tone(f, d, type = 'square', v = .06, when = 0, f2) {
  if (!AC || !soundOn) return;
  const t = AC.currentTime + when, o = AC.createOscillator(), gn = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  gn.gain.setValueAtTime(v, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(gn); gn.connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
const sfx = {
  move: () => tone(660, .04),
  ok: () => { tone(784, .06); tone(1175, .08, 'square', .06, .06); },
  back: () => tone(392, .07),
  bump: () => tone(110, .09, 'square', .07),
  hop: () => tone(330, .14, 'square', .05, 0, 660),
  alert: () => { tone(988, .06, 'square', .06); tone(1319, .1, 'square', .06, .07); },
  talk: () => tone(1046, .015, 'square', .025),
  levelUp: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, .09, 'square', .06, i * .09)); tone(1319, .25, 'triangle', .08, .36); },
  xp: () => tone(700, .25, 'triangle', .04, 0, 1100),
  happy: () => { tone(880, .07, 'triangle', .1); tone(1319, .1, 'triangle', .1, .08); tone(1760, .12, 'triangle', .08, .16); },
  save: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, .1, 'square', .05, i * .09)); },
  grass: () => tone(2200, .03, 'triangle', .02, 0, 900),
};

// ---------- text queue (drawn at display resolution for crispness) ----------
let texts = [];
function text(str, x, y, col = '#283048', size = 8, opts = {}) { texts.push({ str, x, y, col, size, ...opts }); }
const FONT = '"Courier New", Courier, monospace';
function measure(str, size = 8) { sc.font = `bold ${size * S}px ${FONT}`; return sc.measureText(str).width / S; }
function wrap(str, maxW, size = 8) {
  const words = str.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (measure(t, size) > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
function box(x, y, w, h) {
  g.fillStyle = C.uiB; g.fillRect(x, y, w, h);
  g.fillStyle = C.ui; g.fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle = '#9aa4c0'; g.fillRect(x + 3, y + 3, w - 6, 1);
}

// ---------- dialog ----------
let dialog = null; // {pages:[[lines]], i, shown, done}
function say(msgs, done, cancel) { // cancel (v0.27.2): B at any point closes the dialog and calls cancel instead of done
  const pages = [];
  for (const m of msgs) { const lines = wrap(m, 144); for (let i = 0; i < lines.length; i += 2) pages.push(lines.slice(i, i + 2)); }
  dialog = { pages, i: 0, shown: 0, done, cancel };
}
function updateDialog(dt) {
  if (dialog.cancel && jp('b')) { const c = dialog.cancel; dialog = null; sfx.back(); c(); return; }
  const pg = dialog.pages[dialog.i], total = pg.join('').length;
  if (dialog.shown < total) {
    const before = Math.floor(dialog.shown);
    dialog.shown = Math.min(total, dialog.shown + dt * 45);
    if (Math.floor(dialog.shown) !== before && before % 3 === 0) sfx.talk();
    if (jp('a') || jp('b')) dialog.shown = total;
  } else if (jp('a') || jp('b')) {
    sfx.move();
    if (++dialog.i >= dialog.pages.length) { const d = dialog.done; dialog = null; d && d(); }
    else dialog.shown = 0;
  }
}
let blink = 0;
function drawDialog() {
  box(0, 100, 160, 44);
  const pg = dialog.pages[dialog.i]; let left = Math.floor(dialog.shown);
  pg.forEach((ln, i) => { const s = ln.slice(0, Math.max(0, left)); left -= ln.length; text(s, 9, 116 + i * 14); });
  if (dialog.shown >= pg.join('').length && (blink % 1) < .6) { g.fillStyle = C.uiB; g.fillRect(146, 133, 6, 2); g.fillRect(147, 135, 4, 1); g.fillRect(148, 136, 2, 1); }
}

// ---------- menu ----------
let menu = null; // {items:[{label,fn,disabled}], i, x,y,w, onBack}
function openMenu(m) { menu = Object.assign({ i: 0 }, m); const n = menu.items.length; let k = 0; while (k < n && menu.items[menu.i].disabled) { menu.i = (menu.i + 1) % n; k++; } } // v0.26.5: never loops past the list (all-disabled menus froze the game)
let repeatT = 0;
function navPressed(k, dt) {
  if (jp(k)) { repeatT = .35; return true; }
  if (keys[k]) { repeatT -= dt; if (repeatT <= 0) { repeatT = .12; return true; } }
  return false;
}
function updateMenu(dt) {
  const n = menu.items.length; let d = 0;
  if (navPressed('down', dt)) d = 1; else if (navPressed('up', dt)) d = -1;
  if (d) { let j = menu.i, k = 0; do { j = (j + d + n) % n; k++; } while (menu.items[j].disabled && k < n); if (j !== menu.i && !menu.items[j].disabled) { menu.i = j; sfx.move(); } }
  if (jp('a')) { const it = menu.items[menu.i]; if (it.disabled) { sfx.bump(); if (it.why) it.why(); } else { sfx.ok(); it.fn(); } }
  else if ((jp('b') || (menu.startCloses && jp('start'))) && menu.onBack) { sfx.back(); menu.onBack(); }
}
function drawMenu(m) {
  const vis = Math.min(m.items.length, m.info ? 4 : 8), top = Math.max(0, Math.min(m.i - (m.info ? 1 : 3), m.items.length - vis));
  const h = vis * 13 + 9;
  box(m.x, m.y, m.w, h);
  if (m.info) { const py = m.y + h + 1; box(m.x, py, m.w, VH - py - 1); m.info(m.items[m.i], m.x + 6, py, m.w - 12); if (m.money) text(`$${money}`, m.x + m.w - 7, VH - 6, C.uiB, 5.5, { right: true }); }
  if (m.clock) { box(m.x, m.y + h + 2, m.w, 40); text(clockText(), m.x + m.w / 2, m.y + h + 15, C.uiB, 8, { center: true }); text(isNight() ? 'NIGHT' : 'DAY', m.x + m.w / 2, m.y + h + 26, isNight() ? '#5a4aa0' : '#c07a10', 7, { center: true }); text(`$${money}`, m.x + m.w / 2, m.y + h + 37, C.uiB, 7, { center: true }); }
  if (m.money && !m.info) { box(m.x, m.y + h + 2, m.w, 18); text(`$${money}`, m.x + m.w / 2, m.y + h + 14, C.uiB, 7, { center: true }); }
  m.items.slice(top, top + vis).forEach((it, k) => {
    const i = k + top;
    text(it.label, m.x + 16, m.y + 15 + k * 13, it.disabled ? '#a0a6b8' : C.uiB);
    if (i === m.i) { const cy = m.y + 9 + k * 13; g.fillStyle = C.uiB; for (let r = 0; r < 4; r++) g.fillRect(m.x + 8 + r, cy + r, 1, 8 - r * 2); }
  });
  g.fillStyle = C.uiB;
  if (top > 0) { g.fillRect(m.x + m.w - 9, m.y + 4, 5, 1); g.fillRect(m.x + m.w - 8, m.y + 3, 3, 1); }
  if (top + vis < m.items.length) { g.fillRect(m.x + m.w - 9, m.y + h - 5, 5, 1); g.fillRect(m.x + m.w - 8, m.y + h - 4, 3, 1); }
}

// ---------- scenes ----------
let scene = 'title', fade = 1, fadeTo = null, time = 0;
function goScene(s, fn) { fadeTo = { s, fn, t: 0 }; }
// CONTINUE is offered for any save that parses to an object with a team (or, if the team is empty, monsters in the
// boxes; the first one joins). Loading it either reaches a world
// that has drawn a frame and worked out every monster's stats (all that runs before the player can press anything),
// or throws, and the player is back on the title with CONTINUE greyed out until the next SAVE; the stored text is never
// touched. (Unreadable or broken saves used to freeze the game here.)
let saveBad = false;
function hasSave() { try { const s = JSON.parse(localStorage.getItem('mc_save')); return !saveBad && !!s && Array.isArray(s.team) && (s.team.length > 0 || Array.isArray(s.storage) && s.storage.length > 0); } catch (e) { return false; } }
function playable() { drawWorld(); for (const m of team.concat(storage)) for (const k of STATS) if (!Number.isFinite(maxHp(m) + statOf(m, k))) throw new Error(`no stats for #${m.id}`); }
// A save made in an area that earlier builds lack (a new room) names, in the old position fields, where its door lets out into
// an area they have, so CONTINUE there wakes outside the door; `room` keeps the real place, which this build reads (resetWorld).
function oldPlace(a, seen = new Set([a])) { // [area, x, y] of the first way out that reaches an older area, through other new rooms if need be
  const A = AREAS[a], hops = (A.warps || []).map(w => [w.to, w.tx, w.ty]);
  for (let y = 0; y < A.MH; y++) for (let x = 0; x < A.MW; x++) for (const [dx, dy] of Object.values(DIRS)) { const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= A.MW || ny >= A.MH) { const to = A.exit(nx, ny); if (Array.isArray(to)) hops.unshift(to); } }
  for (const h of hops) if (OLD_AREAS.has(h[0])) return h.slice(0, 3);
  for (const [to] of hops) if (AREAS[to] && !seen.has(to)) { seen.add(to); const p = oldPlace(to, seen); if (p) return p; }
  return null;
}
function saveGame() { const at = { area: areaName, x: player.x, y: player.y, dir: player.dir, bx: buddy.x, by: buddy.y }, [area, x, y] = OLD_AREAS.has(areaName) ? [] : oldPlace(areaName) || ['town', 7, 22];
  localStorage.setItem('mc_save', JSON.stringify(Object.assign({ v: 5 }, area ? { area, x, y, dir: 'down', bx: x, by: y, room: at } : at, monsterSave()))); saveBad = false; }
function titleMenu() {
  openMenu({
    x: 44, y: 88, w: 72, i: hasSave() ? 1 : 0, items: [ // v0.26.11 (Rob): cursor starts on CONTINUE when a save exists
      { label: 'START', fn: () => { menu = null; goScene('world', () => { resetWorld(null); say(['Welcome to PALM HAVEN!', 'Your partner MOSSLING is right behind you.', 'Mom packed 10 SEED PODS and $300 for the ACORN MARKET. Thornwild Trail is north of town!']); }); } },
      { label: 'CONTINUE', disabled: !hasSave(), fn: () => { menu = null; goScene('world', () => { try { resetWorld(JSON.parse(localStorage.getItem('mc_save'))); playable(); } catch (e) { console.error('CONTINUE: save would not load', e); saveBad = true; scene = 'title'; } }); } },
      { label: 'ABOUT', fn: () => { say(['MONSTER CATCHER v0.11 prototype.', 'D-pad: walk. A: talk / check. B: hold to run. START: menu. Day and night follow your real clock.', 'MOSSLING, monsters and places are original. Tile and character art: CC0 by ArMM1998 (see CREDITS).'], () => { }); } },
    ]
  });
}
function pauseMenu() {
  openMenu({
    x: 92, y: 2, w: 64, startCloses: true, clock: true, onBack: () => menu = null, items: [
      { label: 'INDEX', fn: () => { menu = null; openIndex(); } },
      { label: 'TEAM', fn: () => teamMenu() },
      { label: 'BAG', fn: () => bagMenu(false) },
      { label: 'CARD', fn: () => { menu = null; tcView = {}; } },
      { label: 'QUESTS', fn: () => { menu = null; tcView = { quests: true }; } },
      { label: 'SCOPE', fn: () => { menu = null; openScope(); } },
      { label: 'SAVE', fn: () => { menu = null; saveGame(); sfx.save(); say(['Game saved!']); } },
      { label: 'SOUND:' + (soundOn ? 'ON' : 'OFF'), fn: () => { soundOn = !soundOn; localStorage.setItem('mc_sound', soundOn ? '1' : '0'); menu.items[menu.i].label = 'SOUND:' + (soundOn ? 'ON' : 'OFF'); } },
      { label: 'MUSIC:' + (musicOn ? 'ON' : 'OFF'), fn: () => { musicOn = !musicOn; try { localStorage.setItem('mc_music', musicOn ? '1' : '0'); } catch (e) { } menu.items[menu.i].label = 'MUSIC:' + (musicOn ? 'ON' : 'OFF'); } },
      { label: 'TITLE', fn: () => { menu = null; goScene('title', titleMenu); } },
    ]
  });
}
let card = null; // summary screen state {i, page}

// ---------- world update ----------
let turnT = 0, chain = false, bumpT = 0, emote = null;
const BUDDY_LINES = ['MOSSLING wiggles its leaf happily!', 'MOSSLING nuzzles your hand.', 'MOSSLING hums a little tune.', 'MOSSLING spins around in a circle!', 'MOSSLING looks at you and smiles.'];
function noticeBoard() { innBoard(); } // A on any 'N' tile: today's notices for that town (innBoard, beside the Inn builders)
function interact() {
  const [dx, dy] = DIRS[player.dir], fx = player.x + dx, fy = player.y + dy;
  const b = buildings.find(b => b.door[0] === fx && b.door[1] === fy), to = b && b.enter; // a timed door is asked once: the journal, the choice and the warp all use this answer
  journalLook(to); // field journal: who or what answers this press
  if (!buddy.spr.none && buddy.x === fx && buddy.y === fy) {
    buddy.dir = OPP[player.dir]; emote = { t: 1.4 }; sfx.happy();
    say([BUDDY_LINES[Math.floor(Math.random() * BUDDY_LINES.length)].replace('MOSSLING', companionName())]); return;
  }
  const n = npcAt(fx, fy);
  if (n && !n.moving) { n.dir = OPP[player.dir]; if (n.trainer) { trainerTalk(n); return; } if (n.act) { centerAct(n.act); return; } if (!n.still) n.wait = 3; say(typeof n.text[0] === 'function' ? n.text[0]() : n.text[0]); return; } // lines may be a function, called per talk
  const s = signs.find(s => s.x === fx && s.y === fy); if (s) { say(s.text); return; }
  const rd = AREA.reads && AREA.reads.find(r => r.x === fx && r.y === fy); if (rd) { say(typeof rd.text === 'function' ? rd.text() : rd.text); return; } // readable objects: the tile stays as drawn
  if (b) { if (to) { sfx.ok(); warp(...to, 'up'); } else if (b.home) homeRest(); else if (b.healer) healerTalk(); else if (b.shop) shopTalk(b.shop); else say(b.text); return; }
  const t = tileAt(fx, fy);
  if (t === 'C') { const n2 = npcAt(fx + dx, fy + dy); if (n2 && n2.act) { centerAct(n2.act); return; } } // talk across the counter
  if (t === 'Q') { sfx.ok(); pcOpen(); return; }
  if (t === 'G') { sfx.ok(); tcView = { map: true }; return; } // region map on the Inn wall
  if (t === 'V') { sfx.ok(); simOpen(); return; }
  if (t === 'N') { noticeBoard(); return; } // notice board (Inn wall boards, outdoor posts)
  if (t === 'P') pickUp(fx, fy);
  else if (hiddenAt(fx, fy)) findHidden(fx, fy);
  else if (t === '~') say(['The water is clear and cool. Tiny fish dart away.']);
}
function updateWorld(dt) {
  if (encFlash) return;
  if (trainerEv) { updateTrainerEv(dt); for (const e of [player, buddy]) if (e.moving) { e.t += dt; if (e.t >= e.dur) e.moving = false; } return; }
  if (emote) { emote.t -= dt; if (emote.t <= 0) emote = null; }
  bumpT -= dt;
  scopeCool = Math.max(0, scopeCool - dt);
  updateWanderers(dt); if (encFlash) return;
  if (jp('r') && !player.moving) { scopeScan(); return; } // TRAILSCOPE scan (R shoulder button)
  const run = keys.b, dur = run ? .13 : .25;
  // player
  if (player.moving) {
    player.t += dt;
    if (player.t >= player.dur) { player.moving = false; player.px = player.x * TS; player.py = player.y * TS; chain = true; journalStep(); const hop = player.hop; player.hop = false; const wt = AREA.warps && AREA.warps.find(w => w.x === player.x && w.y === player.y); if (wt) { chain = false; sfx.move(); warp(wt.to, wt.tx, wt.ty, wt.dir); return; } if (checkTrainers()) return; if (wanderStep()) return; if (!hop && tileAt(player.x, player.y) === ',') { sfx.grass(); if (scopeStep() || tryEncounter()) return; } }
  }
  if (!player.moving) {
    if (jp('start')) { sfx.ok(); pauseMenu(); return; }
    if (jp('a')) { interact(); return; }
    const d = ['up', 'down', 'left', 'right'].find(k => keys[k]);
    if (!d) { chain = false; turnT = 0; }
    else if (d !== player.dir && !chain) { player.dir = d; turnT = .08; }
    else if (turnT > 0) turnT -= dt;
    else {
      const [dx, dy] = DIRS[d], nx = player.x + dx, ny = player.y + dy;
      player.dir = d;
      const ex = (nx < 0 || ny < 0 || nx >= MW || ny >= MH) && AREA.exit(nx, ny);
      const door = d === 'up' && buildings.find(b => b.door[0] === nx && b.door[1] === ny), to = door && door.enter; // asked once, only for the door walked into
      if (typeof ex === 'string') { chain = false; say([ex]); }
      else if (ex) { chain = false; warp(...ex); }
      else if (to) { chain = false; sfx.ok(); warp(...to, 'up'); } // walk into a doorway
      else if (tileAt(nx, ny) === 'L' && d === 'down' && !blocked(nx, ny + 1, player)) { // hop down a ledge
        const ox = player.x, oy = player.y;
        startMove(player, d, dur * 2); player.y += 1; player.hop = true; sfx.hop();
        buddy.sx = buddy.x; buddy.sy = buddy.y; buddy.x = ox; buddy.y = oy + 1; buddy.dir = 'down'; buddy.moving = true; buddy.t = 0; buddy.dur = dur * 2; buddy.hop = true;
      }
      else if (!blocked(nx, ny, player)) {
        const ox = player.x, oy = player.y;
        startMove(player, d, dur);
        if (!buddy.moving || true) { buddy.hop = false; buddy.sx = buddy.x; buddy.sy = buddy.y; buddy.x = ox; buddy.y = oy; buddy.dir = dirTo(buddy.sx, buddy.sy, ox, oy); if (buddy.sx === ox && buddy.sy === oy) buddy.dir = d; buddy.moving = true; buddy.t = 0; buddy.dur = dur; }
      } else { chain = false; if (bumpT <= 0) { sfx.bump(); bumpT = .3; } }
    }
  }
  // buddy
  if (buddy.moving) { buddy.t += dt; if (buddy.t >= buddy.dur) buddy.moving = false; }
  // npcs
  for (const n of npcs) {
    if (n.moving) { n.t += dt; if (n.t >= n.dur) n.moving = false; continue; }
    if (dialog) continue;
    n.wait -= dt;
    if (n.wait <= 0) {
      n.wait = 1.5 + Math.random() * 2.5;
      const d = ['up', 'down', 'left', 'right'][Math.floor(Math.random() * 4)];
      const [dx, dy] = DIRS[d], nx = n.x + dx, ny = n.y + dy;
      n.dir = d;
      if (!n.trainer && Math.random() < .6 && Math.abs(nx - n.home[0]) + Math.abs(ny - n.home[1]) <= n.r && !blocked(nx, ny, n) && tileAt(nx, ny) !== ',') startMove(n, d, .3);
    }
  }
}
function hopY(e) { return e.hop && e.moving ? Math.round(Math.sin(Math.min(1, e.t / e.dur) * Math.PI) * 6) : 0; }
function lerpPos(e) {
  if (!e.moving) { e.px = e.x * TS; e.py = e.y * TS; return; }
  const k = Math.min(1, e.t / e.dur);
  e.px = Math.round((e.sx + (e.x - e.sx) * k) * TS); e.py = Math.round((e.sy + (e.y - e.sy) * k) * TS);
}
function frameOf(e) {
  if (!e.moving) return 0;
  const k = e.t / e.dur; return k < .5 ? (e.step % 2 ? 1 : 2) : 0;
}

// ---------- world draw ----------
function drawWorld() {
  for (const e of [player, buddy, ...npcs]) lerpPos(e);
  const cx = AREA.center && MW * TS < VW ? (MW * TS - VW) / 2 : Math.max(0, Math.min(MW * TS - VW, player.px + 8 - VW / 2)); // buildRoom rooms smaller than the screen sit centred
  const cy = AREA.center && MH * TS < VH ? (MH * TS - VH) / 2 : Math.max(0, Math.min(MH * TS - VH, player.py + 8 - VH / 2 - 4));
  const ox = Math.round(cx), oy = Math.round(cy);
  const af = Math.floor(time * 2) % 2;
  const x0 = Math.floor(ox / TS), y0 = Math.floor(oy / TS);
  let night = null; // windows: the clock is asked once a frame, at the first window
  for (let y = y0; y <= y0 + 10; y++) for (let x = x0; x <= x0 + 11; x++) {
    const t = tileAt(x, y), dx = x * TS - ox, dy = y * TS - oy;
    if (AREA.indoor) { if (x < 0 || y < 0 || x >= MW || y >= MH) { g.fillStyle = '#000'; g.fillRect(dx, dy, TS, TS); } else { g.drawImage(T.in[t === 'w' && (night === null ? (night = isNight()) : night) ? 'wNight' : t] || T.in['.'], dx, dy); if (t === 'r') rugEdge(x, y, dx, dy); } continue; } // v0.26.3: nothing drawn past an indoor map's edge
    if (AREA.paved && (t === '.' || t === ':')) { g.drawImage(t === ':' ? T.road : T.pave, dx, dy); continue; } // v0.46 city ground
    if (t === '~') g.drawImage(T.water[(af + x + y) & 1], dx, dy);
    else if (t === ':') g.drawImage(IMG.pathA, 16, 16, 16, 16, dx, dy, 16, 16);
    else if (t === 'T') {
      const q = treeQ[y] && treeQ[y][x];
      if (q >= 1 && q <= 4) g.drawImage(IMG.tree, (q - 1) % 2 * 16, (q > 2) * 16, 16, 16, dx, dy, 16, 16); else g.drawImage(T.bush, dx, dy);
    } else if (t === ',') g.drawImage(T.tall, dx, dy);
    else if (t === ';') g.drawImage(T.sand, dx, dy);
    else if (t === 'Y') g.drawImage(T.palm, dx, dy);
    else if (t === 'L') g.drawImage(T.ledge, dx, dy);
    else if (t === 'R') g.drawImage(T.rock, dx, dy);
    else if (t === 'B') g.drawImage(T.board, dx, dy);
    else if (t === 'M') { g.drawImage(T.water[(af + x + y) & 1], dx, dy); g.drawImage(T.mangrove, dx, dy); }
    else if (t === 'O') g.drawImage(T.orange, dx, dy);
    else if (t === 'K') g.drawImage(T.wall, dx, dy);
    else { // grass-based tiles: grass, edge lips, then any overlay (flowers, sign, fence)
      g.drawImage(AREA.paved && t !== '*' ? T.pave : T.grass, dx, dy);
      lipTile(IMG.waterA, IMG.waterI, (a, b) => tileAt(a, b) === '~', x, y, dx, dy);
      lipTile(IMG.pathA, IMG.pathI, (a, b) => tileAt(a, b) === ':', x, y, dx, dy);
      if (t === '*') g.drawImage(T.flower[af], dx, dy);
      else if (t === 'S') g.drawImage(T.sign, dx, dy);
      else if (t === 'P') g.drawImage(IMG.sack, dx, dy);
      else if (t === 'N') g.drawImage(T.notice, dx, dy); // notice board post
      else if (t === 'F') {
        const l = tileAt(x - 1, y) === 'F', r = tileAt(x + 1, y) === 'F';
        g.drawImage(!l && !r ? (tileAt(x, y - 1) === 'F' ? IMG.fenceV2 : IMG.fenceV) : !l ? IMG.fenceL : !r ? IMG.fenceR : IMG.fenceM, dx, dy);
      }
    }
  }
  lastCam = [ox, oy, x0, y0];
  drawScopeRustle(ox, oy);
  drawWanderers(ox, oy);
  for (const b of buildings) g.drawImage(b.img, b.x * TS - ox, b.y * TS - oy);
  const onScreen = e => e.px - ox > -TS && e.px - ox < VW && e.py - oy > -2 * TS && e.py - oy < VH + 2 * TS; // nothing of a sprite this far off screen would show
  const ents = [...(buddy.spr.none ? [] : [buddy]), ...npcs, player].filter(onScreen).sort((a, b) => a.py - b.py);
  for (const e of ents) {
    const f = frameOf(e);
    let bob = 0;
    if (e === buddy) bob = (e.moving ? (e.t / e.dur < .5 ? -1 : 0) : (Math.floor(time * 2.5) % 2 ? 0 : 1)) + (emote ? -Math.abs(Math.round(Math.sin(time * 14) * 2)) : 0);
    if (e.spr.tall) g.drawImage(e.spr[e.dir][f], e.px - ox, e.py - oy - 12 - hopY(e)); // CC0 sheet includes its own shadow
    else { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(e.px - ox + 3, e.py - oy + 14, 10, 2); g.drawImage(e.spr[e.dir][f], e.px - ox, e.py - oy - 2 + bob - hopY(e)); }
    if (tileAt(e.x, e.y) === ',' && (!e.moving || e.t / e.dur > .5)) g.drawImage(T.tallTop, e.x * TS - ox, e.y * TS - oy);
  }
  if (trainerEv && trainerEv.phase === 'alert') { // "!" over a trainer who spotted you
    const n = trainerEv.n, hx = n.px - ox + 4, hy = n.py - oy - 24 + (trainerEv.t < .12 ? 3 : 0);
    g.fillStyle = C.k; g.fillRect(hx - 1, hy - 1, 10, 12); g.fillStyle = '#fff'; g.fillRect(hx, hy, 8, 10); g.fillRect(hx + 3, hy + 10, 2, 2);
    g.fillStyle = '#e8445a'; g.fillRect(hx + 3, hy + 1, 2, 5); g.fillRect(hx + 3, hy + 7, 2, 2);
  }
  if (emote && !buddy.spr.none) { // heart bubble
    const hx = buddy.px - ox + 4, hy = buddy.py - oy - 14;
    g.fillStyle = C.k; g.fillRect(hx - 1, hy - 1, 11, 10); g.fillStyle = '#fff'; g.fillRect(hx, hy, 9, 8); g.fillRect(hx + 3, hy + 8, 2, 2);
    g.fillStyle = '#e8445a'; g.fillRect(hx + 1, hy + 2, 3, 2); g.fillRect(hx + 5, hy + 2, 3, 2); g.fillRect(hx + 2, hy + 4, 5, 1); g.fillRect(hx + 3, hy + 5, 3, 1); g.fillRect(hx + 4, hy + 6, 1, 1); g.fillRect(hx + 1, hy + 1, 2, 1); g.fillRect(hx + 6, hy + 1, 2, 1);
  }
}
function drawTitle() {
  // sky
  const bands = ['#7ec8f0', '#8fd2f4', '#a2dbf6', '#b6e4f8', '#cbeefa'];
  bands.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 14, VW, 14); });
  // clouds
  g.fillStyle = '#ffffff';
  const cl = (x, y) => { x = ((x % 200) + 200) % 200 - 30; g.fillRect(x, y, 24, 5); g.fillRect(x + 4, y - 3, 12, 3); g.fillRect(x + 12, y - 5, 8, 2); };
  cl(time * 6 + 10, 18); cl(time * 4 + 110, 34); cl(time * 5 + 60, 8);
  // hills
  for (let i = 0; i < 7; i++) g.drawImage(IMG.treeT, i * 26 - 10, 46 + (i % 2) * 4);
  for (let y = 72; y < VH; y += 16) for (let x = 0; x < VW; x += 16) g.drawImage(y === 72 ? T.tall : T.grass, x, y);
  for (let i = 0; i < 7; i++) g.drawImage(IMG.treeT, i * 26 + 3, 58 + (i % 2) * 3);
  // logo
  text('MONSTER', 80, 24, '#ffd23f', 17, { center: true, outline: '#283048' });
  text('CATCHER', 80, 44, '#ffffff', 17, { center: true, outline: '#283048' });
  // characters
  const bob = Math.floor(time * 3) % 2;
  g.drawImage(SPR.player.down[0], 0, 0, 16, 32, 22, 28, 32, 64);
  g.drawImage(SPR.moss.down[0], 0, 0, 16, 16, 104, 56 + bob * 2, 32, 32);
  text('v0.47.2', 156, 140, '#2f6e3a', 6, { right: true });
}

// ---------- main loop ----------
let last = performance.now();
function loop() {
  const now = performance.now();
  let dt = Math.max(0, Math.min(.05, (now - last) / 1000 || 0)); last = now; time += dt; blink += dt;
  texts = [];
  // fades
  if (fadeTo) { fadeTo.t += dt; fade = Math.min(1, fadeTo.t / .3); if (fadeTo.t >= .3) { scene = fadeTo.s; dialog = null; menu = null; card = null; indexView = null; scopeView = null; pcView = null; teamView = null; tcView = null; fadeTo.fn && fadeTo.fn(); fadeTo = null; } }
  else if (fade > 0) fade = Math.max(0, fade - dt / .3);
  // update
  if (scene === 'battle' && B) animateBars(dt); // HP bars keep moving during battle messages
  if (!fadeTo) {
    if (dialog) updateDialog(dt);
    else if (card) updateCard(dt);
    else if (indexView) updateIndex(dt);
    else if (scopeView) updateScope(dt);
    else if (tcView) updateTC(dt);
    else if (menu) updateMenu(dt);
    else if (pcView) updatePC(dt);
    else if (teamView) updateTeam(dt);
    else if (scene === 'battle') updateBattle(dt);
    else if (scene === 'world') { updateWorld(dt); updateFlash(dt); }
    else if (scene === 'title' && !menu) titleMenu();
  }
  if (scene === 'world' && !fadeTo && team.length) healTick(); else lastHealAt = Date.now();
  musicTick(); if (scene === 'world' && !fadeTo) launchTick(dt);
  // draw in layers: each layer's pixels, then its crisp text, so upper boxes cover lower text
  sc.clearRect(0, 0, scr.width, scr.height);
  g.clearRect(0, 0, VW, VH);
  if (scene === 'title') { drawTitle(); flushLayer(); if (menu) drawMenu(menu); }
  else {
    if (scene === 'battle') drawBattle(); else { drawWorld(); if (scene === 'world') launchDraw(); if (!AREA.indoor) { drawTint(); drawWeather(curWeather()); if (scene === 'world') launchGlow(); } if (AREA.glow && isNight()) drawLagoonGlow(...lastCam); drawFlash(); drawAreaBanner(); }
    flushLayer();
    if (teamView && !card) { drawTeam(); flushLayer(); }
    if (pcView && !card) { drawPC(); flushLayer(); }
    if (menu) { drawMenu(menu); flushLayer(); }
    if (card) { drawCard(card); flushLayer(); }
    if (indexView) { drawIndex(); flushLayer(); }
    if (scopeView) { drawScope(); flushLayer(); }
    if (tcView) { drawTC(); flushLayer(); }
  }
  if (dialog) drawDialog();
  flushLayer();
  if (fade > 0) { sc.fillStyle = `rgba(0,0,0,${fade})`; sc.fillRect(0, 0, scr.width, scr.height); }
  prev = Object.assign({}, keys);
  requestAnimationFrame(loop);
}

function flushLayer() {
  sc.imageSmoothingEnabled = false;
  sc.drawImage(buf, 0, 0, VW * S, VH * S);
  for (const t of texts) {
    sc.font = `bold ${t.size * S}px ${FONT}`; sc.textBaseline = 'alphabetic';
    sc.textAlign = t.center ? 'center' : t.right ? 'right' : 'left';
    if (t.outline) { sc.lineWidth = S * 1.6; sc.strokeStyle = t.outline; sc.lineJoin = 'round'; sc.strokeText(t.str, t.x * S, t.y * S); }
    sc.fillStyle = t.col; sc.fillText(t.str, t.x * S, t.y * S);
  }
  texts = []; g.clearRect(0, 0, VW, VH);
}

// ---------- layout ----------
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const wrapEl = document.getElementById('screenwrap');
  const r = wrapEl.getBoundingClientRect();
  S = Math.max(1, Math.floor(Math.min(r.width * dpr / VW, r.height * dpr / VH)));
  // allow non-integer scale when integer leaves lots of empty space
  const fit = Math.min(r.width * dpr / VW, r.height * dpr / VH);
  if (fit - S > .5 && fit > 2) S = fit;
  scr.width = Math.round(VW * S); scr.height = Math.round(VH * S);
  scr.style.width = (scr.width / dpr) + 'px'; scr.style.height = (scr.height / dpr) + 'px';
}
addEventListener('resize', resize);
resize();
// Android back button hook (called from native wrapper)
window.gameBack = function () {
  if (scene === 'title' && !dialog) return 'exit';
  keys.b = 1; setTimeout(() => keys.b = 0, 80); return 'ok';
};
// start once every script (monsters.js too) has run
addEventListener('DOMContentLoaded', () => { atlasImg.onload = () => { initArt(); requestAnimationFrame(loop); }; atlasImg.src = ATLAS_SRC; });

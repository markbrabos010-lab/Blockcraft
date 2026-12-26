import * as THREE from './three.module.js';

/* ============================================================
   BlockCraft v2 — عالم بلوكات لا نهائي بنظام Chunks
   توليد إجرائي حتمي بالبذرة + Survival / Creative
   كل الخامات والأصوات مولّدة برمجياً وأصلية.
   ============================================================ */

const CHUNK = 16;          // عرض الـchunk
const WORLD_H = 64;        // ارتفاع العالم
const SEA = 20;            // مستوى الماء
const SAVE_KEY = 'blockcraft_v2';
const SETTINGS_KEY = 'blockcraft_settings_v2';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');

/* ---------------- Blocks ---------------- */
// tiles: [top, side, bottom] في أطلس الخامات
const T = { grassTop:0, grassSide:1, dirt:2, stone:3, cobble:4, logSide:5, logTop:6, leaves:7,
  sand:8, planks:9, glass:10, brick:11, stoneBrick:12, snow:13, snowSide:14, ice:15,
  gold:16, diamond:17, coal:18, iron:19, gravel:20, clay:21, tntSide:22, tntTop:23,
  books:24, glow:25, bedrock:26, sandstone:27, moss:28, pumpkinSide:29, pumpkinTop:30, lava:31 };
const B = { air:0, grass:1, dirt:2, stone:3, cobble:4, log:5, leaves:6, sand:7, planks:8,
  glass:9, brick:10, stoneBrick:11, snow:12, ice:13, gold:14, diamond:15, coal:16, iron:17,
  gravel:18, clay:19, tnt:20, books:21, glow:22, bedrock:23, sandstone:24, moss:25,
  pumpkin:26, water:27, lava:28 };
const BLOCKS = {
  [B.grass]:      { name:'عشب',        tiles:[T.grassTop,T.grassSide,T.dirt], hard:.45, drop:B.dirt, snd:'grass' },
  [B.dirt]:       { name:'تراب',       tiles:[T.dirt,T.dirt,T.dirt], hard:.4, snd:'dirt' },
  [B.stone]:      { name:'حجر',        tiles:[T.stone,T.stone,T.stone], hard:1.5, drop:B.cobble, snd:'stone' },
  [B.cobble]:     { name:'حصى مرصوف',  tiles:[T.cobble,T.cobble,T.cobble], hard:1.6, snd:'stone' },
  [B.log]:        { name:'جذع خشب',    tiles:[T.logTop,T.logSide,T.logTop], hard:1.1, snd:'wood' },
  [B.leaves]:     { name:'أوراق شجر',  tiles:[T.leaves,T.leaves,T.leaves], hard:.18, snd:'leaves', cutout:true },
  [B.sand]:       { name:'رمل',        tiles:[T.sand,T.sand,T.sand], hard:.4, snd:'sand' },
  [B.planks]:     { name:'ألواح خشب',  tiles:[T.planks,T.planks,T.planks], hard:1.0, snd:'wood' },
  [B.glass]:      { name:'زجاج',       tiles:[T.glass,T.glass,T.glass], hard:.3, snd:'glass', glass:true },
  [B.brick]:      { name:'طوب أحمر',   tiles:[T.brick,T.brick,T.brick], hard:1.7, snd:'stone' },
  [B.stoneBrick]: { name:'طوب حجري',   tiles:[T.stoneBrick,T.stoneBrick,T.stoneBrick], hard:1.7, snd:'stone' },
  [B.snow]:       { name:'ثلج',        tiles:[T.snow,T.snowSide,T.dirt], hard:.4, drop:B.dirt, snd:'snow' },
  [B.ice]:        { name:'جليد',       tiles:[T.ice,T.ice,T.ice], hard:.6, snd:'glass', glass:true },
  [B.gold]:       { name:'خام ذهب',    tiles:[T.gold,T.gold,T.gold], hard:2.2, snd:'stone' },
  [B.diamond]:    { name:'خام ألماس',  tiles:[T.diamond,T.diamond,T.diamond], hard:2.6, snd:'stone' },
  [B.coal]:       { name:'خام فحم',    tiles:[T.coal,T.coal,T.coal], hard:1.9, snd:'stone' },
  [B.iron]:       { name:'خام حديد',   tiles:[T.iron,T.iron,T.iron], hard:2.1, snd:'stone' },
  [B.gravel]:     { name:'حصى',        tiles:[T.gravel,T.gravel,T.gravel], hard:.45, snd:'gravel' },
  [B.clay]:       { name:'طين',        tiles:[T.clay,T.clay,T.clay], hard:.5, snd:'dirt' },
  [B.tnt]:        { name:'TNT متفجر',  tiles:[T.tntTop,T.tntSide,T.tntTop], hard:.4, snd:'wood' },
  [B.books]:      { name:'رف كتب',     tiles:[T.planks,T.books,T.planks], hard:1.0, snd:'wood' },
  [B.glow]:       { name:'حجر مضيء',   tiles:[T.glow,T.glow,T.glow], hard:.8, snd:'glass' },
  [B.bedrock]:    { name:'صخر الأساس', tiles:[T.bedrock,T.bedrock,T.bedrock], hard:Infinity, snd:'stone' },
  [B.sandstone]:  { name:'حجر رملي',   tiles:[T.sandstone,T.sandstone,T.sandstone], hard:1.2, snd:'stone' },
  [B.moss]:       { name:'حجر طحلبي',  tiles:[T.moss,T.moss,T.moss], hard:1.6, snd:'stone' },
  [B.pumpkin]:    { name:'يقطين',      tiles:[T.pumpkinTop,T.pumpkinSide,T.pumpkinTop], hard:.7, snd:'wood' },
  [B.water]:      { name:'ماء',        tiles:[0,0,0], hard:Infinity, snd:'water', fluid:true },
  [B.lava]:       { name:'حمم',        tiles:[T.lava,T.lava,T.lava], hard:Infinity, snd:'water', fluid:true },
};
const INVENTORY_BLOCKS = [B.grass,B.dirt,B.stone,B.cobble,B.log,B.leaves,B.sand,B.planks,B.glass,
  B.brick,B.stoneBrick,B.snow,B.ice,B.gold,B.diamond,B.coal,B.iron,B.gravel,B.clay,B.tnt,
  B.books,B.glow,B.sandstone,B.moss,B.pumpkin,B.bedrock];
const isOpaque = id => id !== B.air && !BLOCKS[id].cutout && !BLOCKS[id].glass && !BLOCKS[id].fluid;
const isSolid = id => id !== B.air && !BLOCKS[id].fluid;

/* ---------------- Deterministic RNG / noise ---------------- */
let seed = 1337;
function hash2(x, z, s = 0) {
  let h = (seed ^ Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s | 0, 974634211)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function hash3(x, y, z, s = 0) {
  let h = (seed ^ Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 2246822519) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s | 0, 3266489917)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function valueNoise(x, z, s = 0) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = smooth(xf), v = smooth(zf);
  return lerp(lerp(hash2(xi, zi, s), hash2(xi + 1, zi, s), u),
              lerp(hash2(xi, zi + 1, s), hash2(xi + 1, zi + 1, s), u), v) * 2 - 1;
}
function fbm(x, z, oct, s = 0) {
  let sum = 0, amp = 1, norm = 0, fx = x, fz = z;
  for (let i = 0; i < oct; i++) { sum += valueNoise(fx, fz, s + i * 17) * amp; norm += amp; fx *= 2.03; fz *= 2.01; amp *= .5; }
  return sum / norm;
}
function mulberry(a) { return function() { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- Terrain shape (pure functions of x,z) ---------------- */
function biomeAt(x, z) {
  if (x * x + z * z < 110 * 110) return 'plains'; // منطقة بداية لطيفة دائماً
  const temp = fbm(x / 420, z / 420, 2, 501);
  const moist = fbm(x / 380, z / 380, 2, 777);
  if (temp > .38 && moist < .05) return 'desert';
  if (temp < -.42) return 'snow';
  if (moist > .28) return 'forest';
  return 'plains';
}
function heightAt(x, z) {
  const cont = fbm(x / 190, z / 190, 3, 11);
  const hills = fbm(x / 56, z / 56, 4, 23);
  const detail = fbm(x / 17, z / 17, 2, 37);
  const mMask = clamp((fbm(x / 300, z / 300, 2, 91) - .12) * 2.2, 0, 1);
  const ridge = 1 - Math.abs(fbm(x / 95, z / 95, 3, 53));
  let h = 22.5 + cont * 6.5 + hills * 3.6 + detail * 1.2 + mMask * mMask * ridge * 24;
  // أنهار: قنوات ضيقة تنحدر لمستوى الماء
  const river = Math.abs(fbm(x / 150, z / 150, 2, 131));
  if (river < .045 && h > SEA - 2) {
    const t = smooth(clamp(river / .045, 0, 1));
    h = lerp(SEA - 2.2, h, t);
  }
  const dSpawn = Math.hypot(x - 8, z - 8);
  if (dSpawn < 80) h = lerp(24 + detail * 1.6, h, smooth(clamp((dSpawn - 26) / 54, 0, 1)));
  return clamp(Math.floor(h), 4, WORLD_H - 14);
}

/* ---------------- Procedural 128px textures (original art) ---------------- */
const TILE = 128, ATLAS_COLS = 8, ATLAS_ROWS = 4;
const atlasCanvas = document.createElement('canvas');
atlasCanvas.width = ATLAS_COLS * TILE; atlasCanvas.height = ATLAS_ROWS * TILE;
const tileCanvases = [];
function paintTile(idx, painter) {
  const c = document.createElement('canvas'); c.width = c.height = TILE;
  const g = c.getContext('2d');
  const rnd = mulberry(9000 + idx * 131);
  painter(g, rnd);
  tileCanvases[idx] = c;
  atlasCanvas.getContext('2d').drawImage(c, (idx % ATLAS_COLS) * TILE, Math.floor(idx / ATLAS_COLS) * TILE);
}
// حبيبات 4px بدرجات لونية
function grain(g, rnd, palette, cell = 4) {
  for (let y = 0; y < TILE; y += cell) for (let x = 0; x < TILE; x += cell) {
    g.fillStyle = palette[(rnd() * palette.length) | 0];
    g.fillRect(x, y, cell, cell);
  }
}
function speckles(g, rnd, color, n, size = 4) {
  g.fillStyle = color;
  for (let i = 0; i < n; i++) g.fillRect((rnd() * TILE / size | 0) * size, (rnd() * TILE / size | 0) * size, size, size);
}
function cracks(g, rnd, color, n) {
  g.strokeStyle = color; g.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    let x = rnd() * TILE, y = rnd() * TILE; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 5; s++) { x += (rnd() - .5) * 34; y += (rnd() - .5) * 34; g.lineTo(x, y); }
    g.stroke();
  }
}
const dirtPal = ['#8a5f3c','#7d5535','#96683f','#6f4a2d','#a06c42'];
function paintDirt(g, rnd) { grain(g, rnd, dirtPal); speckles(g, rnd, '#5d3f27', 60); speckles(g, rnd, '#b07f4e', 40); }
function paintStone(g, rnd) { grain(g, rnd, ['#7d7d7d','#747474','#868686','#6b6b6b','#8f8f8f']); cracks(g, rnd, 'rgba(60,60,60,.55)', 7); speckles(g, rnd, '#9a9a9a', 50); }
function oreTile(g, rnd, color, hi) {
  paintStone(g, rnd);
  for (let i = 0; i < 7; i++) {
    const x = 10 + rnd() * 100, y = 10 + rnd() * 100;
    g.fillStyle = color;
    g.fillRect(x, y, 16, 10); g.fillRect(x + 4, y - 6, 10, 22); g.fillRect(x - 5, y + 3, 26, 6);
    g.fillStyle = hi; g.fillRect(x + 3, y + 2, 6, 4); g.fillRect(x + 9, y - 3, 4, 4);
  }
}
function buildTextures() {
  paintTile(T.grassTop, (g, r) => {
    grain(g, r, ['#5fae3f','#55a038','#69ba47','#4c9433','#74c252']);
    g.strokeStyle = 'rgba(46,110,30,.8)'; g.lineWidth = 2;
    for (let i = 0; i < 130; i++) { const x = r() * TILE, y = r() * TILE; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 6, y - 5 - r() * 7); g.stroke(); }
    speckles(g, r, '#8fe06a', 16);
  });
  paintTile(T.grassSide, (g, r) => {
    paintDirt(g, r);
    for (let x = 0; x < TILE; x += 4) {
      const depth = 26 + Math.floor(r() * 22);
      g.fillStyle = ['#5fae3f','#55a038','#69ba47'][(r() * 3) | 0];
      g.fillRect(x, 0, 4, depth);
      g.fillStyle = 'rgba(46,110,30,.85)'; g.fillRect(x, depth, 4, 4);
    }
  });
  paintTile(T.dirt, paintDirt);
  paintTile(T.stone, paintStone);
  paintTile(T.cobble, (g, r) => {
    g.fillStyle = '#4c4c4c'; g.fillRect(0, 0, TILE, TILE);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const x = col * 32 + 3 + (row % 2) * 6 - 3, y = row * 32 + 3, w = 27, h = 27;
      const base = ['#7d7d7d','#747474','#868686','#6f6f6f'][(r() * 4) | 0];
      g.fillStyle = base; g.beginPath(); g.roundRect(x, y, w, h, 9); g.fill();
      g.fillStyle = 'rgba(255,255,255,.20)'; g.beginPath(); g.roundRect(x + 3, y + 3, w - 8, 9, 5); g.fill();
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.roundRect(x + 3, y + h - 10, w - 8, 7, 4); g.fill();
      speckles(g, r, 'rgba(0,0,0,.18)', 4);
    }
  });
  paintTile(T.logSide, (g, r) => {
    grain(g, r, ['#6b4f2a','#5f4525','#75572f','#543d20']);
    for (let x = 0; x < TILE; x += 12) {
      g.fillStyle = 'rgba(40,26,12,.75)'; g.fillRect(x + r() * 5, 0, 4, TILE);
      g.fillStyle = 'rgba(255,220,170,.16)'; g.fillRect(x + 6 + r() * 4, 0, 3, TILE);
    }
    speckles(g, r, '#3f2c16', 40);
  });
  paintTile(T.logTop, (g, r) => {
    grain(g, r, ['#b08d55','#a5824d','#bb975e']);
    g.strokeStyle = '#7a5c33'; g.lineWidth = 5;
    for (let rad = 58; rad > 6; rad -= 13) { g.beginPath(); g.arc(64, 64, rad, 0, 7); g.stroke(); }
    g.strokeStyle = '#5f4525'; g.lineWidth = 10; g.strokeRect(4, 4, TILE - 8, TILE - 8);
  });
  paintTile(T.leaves, (g, r) => {
    g.clearRect(0, 0, TILE, TILE);
    grain(g, r, ['#3d7d28','#357020','#478c2f','#2f611c','#529c38']);
    // ثقوب شفافة صغيرة + عناقيد داكنة/فاتحة
    for (let i = 0; i < 90; i++) g.clearRect((r() * 32 | 0) * 4, (r() * 32 | 0) * 4, 4, 4);
    speckles(g, r, '#224d14', 120); speckles(g, r, '#6fbf4d', 80);
  });
  paintTile(T.sand, (g, r) => { grain(g, r, ['#e3d59b','#dccc8e','#ecdfa9','#d4c282']); speckles(g, r, '#c2af72', 70); speckles(g, r, '#fff3c4', 40); });
  paintTile(T.planks, (g, r) => {
    grain(g, r, ['#a9824f','#9d7847','#b48c57','#93703f']);
    for (let y = 0; y < TILE; y += 32) {
      g.fillStyle = 'rgba(70,48,22,.85)'; g.fillRect(0, y, TILE, 4);
      g.fillStyle = 'rgba(255,230,190,.18)'; g.fillRect(0, y + 4, TILE, 3);
      const seam = ((y / 32) % 2) * 64 + 30;
      g.fillStyle = 'rgba(70,48,22,.7)'; g.fillRect(seam, y, 4, 32);
      g.fillStyle = '#5d4020';
      [[8, y + 9], [TILE - 12, y + 9], [8, y + 22], [TILE - 12, y + 22]].forEach(p => g.fillRect(p[0], p[1], 4, 4));
    }
    g.strokeStyle = 'rgba(120,86,44,.5)'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const y = r() * TILE; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(40, y + (r() - .5) * 8, 90, y + (r() - .5) * 8, TILE, y); g.stroke(); }
  });
  paintTile(T.glass, (g, r) => {
    g.clearRect(0, 0, TILE, TILE);
    g.fillStyle = 'rgba(205,238,250,.16)'; g.fillRect(0, 0, TILE, TILE);
    g.strokeStyle = 'rgba(235,250,255,.95)'; g.lineWidth = 7; g.strokeRect(4, 4, TILE - 8, TILE - 8);
    g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(22, 104); g.lineTo(66, 30); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(56, 110); g.lineTo(88, 56); g.stroke();
  });
  paintTile(T.brick, (g, r) => {
    g.fillStyle = '#b8a89a'; g.fillRect(0, 0, TILE, TILE);
    for (let row = 0; row < 4; row++) {
      const off = (row % 2) * 32;
      for (let col = -1; col < 3; col++) {
        const x = col * 64 + off + 3, y = row * 32 + 3;
        g.fillStyle = ['#9c4a38','#8f4232','#a85440','#96452f'][(r() * 4) | 0];
        g.fillRect(x, y, 58, 26);
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y, 58, 5);
        g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, y + 21, 58, 5);
      }
    }
    speckles(g, r, 'rgba(0,0,0,.2)', 50);
  });
  paintTile(T.stoneBrick, (g, r) => {
    g.fillStyle = '#565656'; g.fillRect(0, 0, TILE, TILE);
    for (let row = 0; row < 4; row++) {
      const off = (row % 2) * 32;
      for (let col = -1; col < 3; col++) {
        const x = col * 64 + off + 3, y = row * 32 + 3;
        g.fillStyle = ['#7d7d7d','#747474','#868686'][(r() * 3) | 0];
        g.fillRect(x, y, 58, 26);
        g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y, 58, 5);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + 21, 58, 5);
      }
    }
    cracks(g, r, 'rgba(50,50,50,.6)', 6);
  });
  paintTile(T.snow, (g, r) => { grain(g, r, ['#f4fbfb','#eef6f8','#ffffff','#e8f2f5'], 8); speckles(g, r, '#ffffff', 22); speckles(g, r, '#dbeaf0', 14); });
  paintTile(T.snowSide, (g, r) => {
    paintDirt(g, r);
    for (let x = 0; x < TILE; x += 4) { const d = 30 + Math.floor(r() * 20); g.fillStyle = '#f2f9fa'; g.fillRect(x, 0, 4, d); g.fillStyle = '#d7e7ee'; g.fillRect(x, d, 4, 4); }
  });
  paintTile(T.ice, (g, r) => {
    grain(g, r, ['#a8d8f0','#9ccfec','#b5e0f5','#8fc6e8']);
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3;
    for (let i = 0; i < 9; i++) { let x = r() * TILE, y = r() * TILE; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (r() - .5) * 60; y += (r() - .5) * 60; g.lineTo(x, y); } g.stroke(); }
    speckles(g, r, 'rgba(255,255,255,.8)', 40);
  });
  paintTile(T.gold, (g, r) => oreTile(g, r, '#f5c542', '#ffe89a'));
  paintTile(T.diamond, (g, r) => oreTile(g, r, '#4fe3d8', '#c8fff9'));
  paintTile(T.coal, (g, r) => oreTile(g, r, '#232323', '#5a5a5a'));
  paintTile(T.iron, (g, r) => oreTile(g, r, '#d8a583', '#f2cdb2'));
  paintTile(T.gravel, (g, r) => {
    grain(g, r, ['#8a817c','#7a716c','#978c86','#6b625d','#a39890']);
    for (let i = 0; i < 46; i++) { g.fillStyle = ['#5d554f','#b0a49b','#84776d'][(r() * 3) | 0]; g.beginPath(); g.ellipse(r() * TILE, r() * TILE, 5 + r() * 8, 4 + r() * 6, r() * 3, 0, 7); g.fill(); }
  });
  paintTile(T.clay, (g, r) => { grain(g, r, ['#9aa3b5','#8f99ad','#a5aec0','#8791a3']); speckles(g, r, '#79839a', 44); });
  paintTile(T.tntSide, (g, r) => {
    grain(g, r, ['#c93a24','#b93320','#d6452c']);
    g.fillStyle = '#f2e3c8'; g.fillRect(0, 44, TILE, 42);
    g.fillStyle = '#26221e'; g.font = '900 34px Arial'; g.textAlign = 'center'; g.fillText('TNT', 64, 78);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 0, TILE, 10); g.fillRect(0, TILE - 10, TILE, 10);
  });
  paintTile(T.tntTop, (g, r) => {
    grain(g, r, ['#c93a24','#b93320','#d6452c']);
    g.fillStyle = '#3a3a3a'; g.beginPath(); g.arc(64, 64, 17, 0, 7); g.fill();
    g.fillStyle = '#f5c542'; g.beginPath(); g.arc(64, 64, 8, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 6; g.strokeRect(5, 5, TILE - 10, TILE - 10);
  });
  paintTile(T.books, (g, r) => {
    g.fillStyle = '#7a5a34'; g.fillRect(0, 0, TILE, TILE);
    const cols = ['#b03a30','#2e6da8','#3f8a3a','#c9a227','#7a3a8a','#c96a2e','#2e8a8a'];
    for (let shelf = 0; shelf < 2; shelf++) {
      const y0 = shelf * 64;
      let x = 7;
      while (x < TILE - 14) {
        const w = 9 + r() * 8;
        g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(x, y0 + 9, w, 44);
        g.fillStyle = 'rgba(255,235,180,.85)'; g.fillRect(x + 2, y0 + 15, w - 4, 4); g.fillRect(x + 2, y0 + 42, w - 4, 4);
        x += w + 3;
      }
      g.fillStyle = '#93703f'; g.fillRect(0, y0 + 56, TILE, 8);
    }
  });
  paintTile(T.glow, (g, r) => {
    grain(g, r, ['#e8b64c','#dcab3e','#f2c65e','#d29f33']);
    for (let i = 0; i < 26; i++) { const x = r() * TILE, y = r() * TILE, rad = 6 + r() * 13; const gr = g.createRadialGradient(x, y, 1, x, y, rad); gr.addColorStop(0, 'rgba(255,246,190,.95)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
    cracks(g, r, 'rgba(140,95,25,.65)', 8);
  });
  paintTile(T.bedrock, (g, r) => {
    grain(g, r, ['#3a3a3a','#2e2e2e','#484848','#242424'], 8);
    for (let i = 0; i < 30; i++) { g.fillStyle = ['#161616','#5a5a5a'][(r() * 2) | 0]; g.beginPath(); g.ellipse(r() * TILE, r() * TILE, 8 + r() * 16, 6 + r() * 11, r() * 3, 0, 7); g.fill(); }
  });
  paintTile(T.sandstone, (g, r) => {
    grain(g, r, ['#ddd29e','#d3c68e','#e6dcae']);
    g.fillStyle = 'rgba(160,145,95,.8)'; g.fillRect(0, 0, TILE, 14); g.fillRect(0, TILE - 14, TILE, 14);
    g.strokeStyle = 'rgba(150,135,88,.75)'; g.lineWidth = 4; g.strokeRect(16, 24, TILE - 32, TILE - 48);
    speckles(g, r, '#c2b27c', 46);
  });
  paintTile(T.moss, (g, r) => {
    g.fillStyle = '#4c4c4c'; g.fillRect(0, 0, TILE, TILE);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const x = col * 32 + 3, y = row * 32 + 3;
      g.fillStyle = ['#777','#6f6f6f','#808080'][(r() * 3) | 0];
      g.beginPath(); g.roundRect(x, y, 27, 27, 9); g.fill();
    }
    for (let i = 0; i < 70; i++) { g.fillStyle = ['rgba(74,140,52,.85)','rgba(95,170,63,.8)','rgba(53,112,32,.85)'][(r() * 3) | 0]; g.beginPath(); g.ellipse(r() * TILE, r() * TILE, 5 + r() * 11, 4 + r() * 8, r() * 3, 0, 7); g.fill(); }
  });
  paintTile(T.pumpkinSide, (g, r) => {
    grain(g, r, ['#d9821e','#cc7618','#e58e28']);
    for (let x = 8; x < TILE; x += 21) { g.fillStyle = 'rgba(150,80,10,.75)'; g.fillRect(x, 0, 5, TILE); g.fillStyle = 'rgba(255,200,120,.35)'; g.fillRect(x + 7, 0, 4, TILE); }
    speckles(g, r, '#b96a12', 36);
  });
  paintTile(T.pumpkinTop, (g, r) => {
    grain(g, r, ['#d9821e','#cc7618','#e58e28']);
    g.strokeStyle = 'rgba(150,80,10,.7)'; g.lineWidth = 5;
    for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a * .785) * 70, 64 + Math.sin(a * .785) * 70); g.stroke(); }
    g.fillStyle = '#5d7a2e'; g.fillRect(56, 54, 16, 20);
  });
  paintTile(T.lava, (g, r) => {
    grain(g, r, ['#e85d10','#f07318','#d94f08','#f58a20']);
    for (let i = 0; i < 34; i++) { const x = r() * TILE, y = r() * TILE, rad = 5 + r() * 15; const gr = g.createRadialGradient(x, y, 1, x, y, rad); gr.addColorStop(0, 'rgba(255,230,140,.95)'); gr.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
    speckles(g, r, '#8a2c05', 44, 6);
  });
}
buildTextures();
const atlasTex = new THREE.CanvasTexture(atlasCanvas);
atlasTex.magFilter = THREE.NearestFilter;
atlasTex.minFilter = THREE.NearestMipmapLinearFilter;
atlasTex.colorSpace = THREE.SRGBColorSpace;
atlasTex.generateMipmaps = true;
function tileUV(tile) {
  const col = tile % ATLAS_COLS, row = Math.floor(tile / ATLAS_COLS);
  const eps = .6 / (ATLAS_COLS * TILE), epsY = .6 / (ATLAS_ROWS * TILE);
  const u0 = col / ATLAS_COLS + eps, u1 = (col + 1) / ATLAS_COLS - eps;
  const v1 = 1 - row / ATLAS_ROWS - epsY, v0 = 1 - (row + 1) / ATLAS_ROWS + epsY;
  return [u0, v0, u1, v1];
}
// أيقونات للهوتبـار والمخزون واليد (رسم 3D بسيط من وجهين)
const iconCache = {};
function blockIcon(id) {
  if (iconCache[id]) return iconCache[id];
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d');
  const def = BLOCKS[id];
  const top = tileCanvases[def.tiles[0]], side = tileCanvases[def.tiles[1]];
  // وجه جانبي أيسر/أيمن + علوي بمنظور أيزومتري
  g.save(); g.transform(1, .5, 0, 1, 4, 6); g.drawImage(side, 0, 0, 42, 52); g.restore();
  g.save(); g.transform(1, -.5, 0, 1, 46, 27); g.filter = 'brightness(.72)'; g.drawImage(side, 0, 0, 42, 52); g.restore();
  g.save(); g.transform(1, .5, -1, .5, 48, 2); g.filter = 'brightness(1.12)'; g.drawImage(top, 0, 0, 42, 42); g.restore();
  iconCache[id] = c;
  return c;
}
// خامة ماء متحركة منفصلة
const waterCanvas = document.createElement('canvas'); waterCanvas.width = waterCanvas.height = 128;
{
  const g = waterCanvas.getContext('2d'), r = mulberry(4242);
  grain(g, r, ['#2e6fd8','#2a66c8','#3578e2','#2860bc']);
  g.strokeStyle = 'rgba(190,225,255,.55)'; g.lineWidth = 3;
  for (let i = 0; i < 26; i++) { const y = r() * 128, x = r() * 90; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 16, y - 5, x + 34, y); g.stroke(); }
}
const waterTex = new THREE.CanvasTexture(waterCanvas);
waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
waterTex.magFilter = THREE.NearestFilter;
waterTex.colorSpace = THREE.SRGBColorSpace;
// تشققات الكسر
const crackTexs = [];
for (let stage = 0; stage < 6; stage++) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = mulberry(700 + stage);
  g.strokeStyle = 'rgba(20,14,8,.9)'; g.lineWidth = 3;
  const lines = 3 + stage * 3;
  for (let i = 0; i < lines; i++) {
    let x = 64 + (r() - .5) * 30, y = 64 + (r() - .5) * 30;
    g.beginPath(); g.moveTo(x, y);
    const ang = r() * Math.PI * 2, len = 22 + stage * 9 + r() * 18;
    for (let s = 1; s <= 4; s++) g.lineTo(x + Math.cos(ang) * len * s / 4 + (r() - .5) * 12, y + Math.sin(ang) * len * s / 4 + (r() - .5) * 12);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c); crackTexs.push(tex);
}

/* ---------------- Settings & save ---------------- */
const settings = Object.assign({
  view: isTouch ? 3 : 4, quality: 'med', shadows: true, sens: 1, vol: .8, sound: true, map: true
}, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
function saveSettings() { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }

let edits = {};           // { "cx,cz": { index: blockId } } — التعديلات فقط
let saveData = null;
try { saveData = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { saveData = null; }
if (saveData && typeof saveData.seed === 'number') { seed = saveData.seed; edits = saveData.edits || {}; }
else seed = (Math.random() * 1e9) | 0;

const state = {
  mode: 'survival', playing: false, paused: false, dead: false,
  time: .32, // 0..1 (0.25=ظهر تقريباً)
  health: 20, hunger: 20, apples: 0,
  inventory: {}, hotbar: [B.grass, B.dirt, B.stone, B.planks, B.log, B.sand, B.glass, B.tnt, B.glow],
  sel: 0, flying: false, achievements: {}, kills: 0, mined: 0, placed: 0,
};
function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      seed, edits, mode: state.mode, time: state.time,
      pos: [player.pos.x, player.pos.y, player.pos.z], yaw: player.yaw, pitch: player.pitch,
      health: state.health, hunger: state.hunger, apples: state.apples,
      inventory: state.inventory, hotbar: state.hotbar, sel: state.sel,
      achievements: state.achievements, kills: state.kills, mined: state.mined, placed: state.placed,
      savedAt: Date.now()
    }));
  } catch (e) { /* امتلاء التخزين */ }
}
let persistTimer = 0;
function persistSoon() { clearTimeout(persistTimer); persistTimer = setTimeout(persist, 900); }

/* ---------------- Renderer / scene ---------------- */
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9fc8f0, 40, 120);
const camera = new THREE.PerspectiveCamera(74, 1, .08, 600);
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6a7a52, .95);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d8, 1.9);
sun.castShadow = settings.shadows;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -70; sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 320;
sun.shadow.bias = -0.0006; sun.shadow.normalBias = .6;
scene.add(sun); scene.add(sun.target);
const ambient = new THREE.AmbientLight(0xffffff, .18); scene.add(ambient);

function applyQuality() {
  const dpr = window.devicePixelRatio || 1;
  const cap = settings.quality === 'low' ? 1 : settings.quality === 'high' ? 2 : 1.5;
  renderer.setPixelRatio(Math.min(dpr, cap));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.shadowMap.enabled = settings.shadows;
  sun.castShadow = settings.shadows;
  const mapSize = settings.quality === 'high' ? 2048 : settings.quality === 'med' ? 1536 : 1024;
  if (sun.shadow.mapSize.x !== mapSize) {
    sun.shadow.mapSize.set(mapSize, mapSize);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
}
addEventListener('resize', applyQuality);

// قبة سماء بتدرج + شمس/قمر/نجوم/غيوم
const skyUniforms = {
  topColor: { value: new THREE.Color(0x3d7bd6) },
  horizonColor: { value: new THREE.Color(0xbfe0f5) },
  sunDir: { value: new THREE.Vector3(0, 1, 0) },
  sunColor: { value: new THREE.Color(0xfff3c8) },
};
const sky = new THREE.Mesh(new THREE.SphereGeometry(230, 24, 14), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUniforms,
  vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec3 vDir; uniform vec3 topColor; uniform vec3 horizonColor; uniform vec3 sunDir; uniform vec3 sunColor;
    void main(){
      float h = clamp(vDir.y, -0.12, 1.0);
      vec3 col = mix(horizonColor, topColor, pow(max(h,0.0), 0.62));
      float s = max(dot(vDir, sunDir), 0.0);
      col += sunColor * (pow(s, 700.0) * 1.6 + pow(s, 24.0) * 0.28);
      gl_FragColor = vec4(col, 1.0);
    }`
}));
scene.add(sky);
const starGeo = new THREE.BufferGeometry();
{
  const pts = [], r = mulberry(99);
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2, e = Math.asin(r() * .98), rad = 218;
    pts.push(Math.cos(a) * Math.cos(e) * rad, Math.sin(e) * rad, Math.sin(a) * Math.cos(e) * rad);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
}
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
const stars = new THREE.Points(starGeo, starMat); scene.add(stars);
const moon = new THREE.Mesh(new THREE.CircleGeometry(17, 24),
  new THREE.MeshBasicMaterial({ color: 0xe8eef7, fog: false, transparent: true, opacity: 0 }));
scene.add(moon);
// غيوم مكعبة
const CLOUD_N = 90;
const cloudMesh = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .82 }),
  CLOUD_N);
cloudMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
cloudMesh.frustumCulled = false;
scene.add(cloudMesh);
const clouds = [];
{
  const r = mulberry(1234);
  for (let i = 0; i < CLOUD_N; i++) clouds.push({ x: (r() - .5) * 360, z: (r() - .5) * 360, w: 9 + r() * 20, d: 6 + r() * 12, s: .7 + r() * .8 });
}

/* ---------------- Chunk store ---------------- */
const chunks = new Map();       // "cx,cz" -> chunk
const chunkKey = (cx, cz) => cx + ',' + cz;
const idx3 = (x, y, z) => (y * CHUNK + z) * CHUNK + x;
const stats = { generated: 0, meshed: 0, unloaded: 0 };
let buildQueue = [];            // {cx,cz,dist,meshOnly}
const queued = new Set();

function getChunk(cx, cz) { return chunks.get(chunkKey(cx, cz)); }
function getBlock(x, y, z) {
  if (y < 0) return B.bedrock;
  if (y >= WORLD_H) return B.air;
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  const ch = chunks.get(chunkKey(cx, cz));
  if (!ch) return B.air;
  return ch.data[idx3(x - cx * CHUNK, y, z - cz * CHUNK)];
}
function getBlockForMesh(x, y, z) {
  if (y < 0) return B.bedrock;
  if (y >= WORLD_H) return B.air;
  return getBlock(x, y, z);
}
function setBlock(x, y, z, id, record = true) {
  if (y < 1 || y >= WORLD_H) return false;
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  const ch = chunks.get(chunkKey(cx, cz));
  if (!ch) return false;
  const lx = x - cx * CHUNK, lz = z - cz * CHUNK;
  const i = idx3(lx, y, lz);
  if (ch.data[i] === id) return false;
  ch.data[i] = id;
  if (record) {
    const k = chunkKey(cx, cz);
    (edits[k] = edits[k] || {})[i] = id;
    persistSoon();
  }
  markDirty(cx, cz);
  if (lx === 0) markDirty(cx - 1, cz);
  if (lx === CHUNK - 1) markDirty(cx + 1, cz);
  if (lz === 0) markDirty(cx, cz - 1);
  if (lz === CHUNK - 1) markDirty(cx, cz + 1);
  return true;
}
function markDirty(cx, cz) {
  const ch = getChunk(cx, cz);
  if (ch) ch.dirty = true;
}
function surfaceY(x, z) {
  for (let y = WORLD_H - 1; y > 0; y--) if (isSolid(getBlock(x, y, z))) return y;
  return heightAt(x, z);
}

/* ---------------- Chunk generation (deterministic) ---------------- */
function generateChunk(cx, cz) {
  const data = new Uint8Array(CHUNK * CHUNK * WORLD_H);
  const ox = cx * CHUNK, oz = cz * CHUNK;
  const heights = new Int16Array(CHUNK * CHUNK);
  for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const x = ox + lx, z = oz + lz;
    const h = heightAt(x, z);
    heights[lz * CHUNK + lx] = h;
    const biome = biomeAt(x, z);
    const beach = h <= SEA + 1;
    for (let y = 0; y <= h; y++) {
      let id;
      if (y === 0 || (y === 1 && hash3(x, y, z, 5) < .5)) id = B.bedrock;
      else if (y === h) {
        if (h < SEA - 1) id = hash2(x, z, 61) < .3 ? B.clay : hash2(x, z, 62) < .25 ? B.gravel : B.sand;
        else if (beach || biome === 'desert') id = B.sand;
        else if (biome === 'snow' || h >= 40) id = B.snow;
        else id = B.grass;
      } else if (y > h - 4) {
        id = (beach || biome === 'desert') ? (y > h - 3 ? B.sand : B.sandstone) : B.dirt;
        if (biome === 'snow' && y === h - 1) id = B.dirt;
      } else {
        id = B.stone;
        const r = hash3(x, y, z, 71);
        if (y < 14 && r < .004) id = B.diamond;
        else if (y < 20 && r < .010) id = B.gold;
        else if (y < 30 && r < .022) id = B.iron;
        else if (r < .040) id = B.coal;
        else if (r > .985) id = B.gravel;
        // كهوف
        if (y > 4 && y < h - 4) {
          const n = Math.sin(x * .17 + Math.sin(z * .11) * 2.1)
                  + Math.sin(z * .15 + Math.sin(y * .23) * 2.1)
                  + Math.sin(y * .30 + Math.sin(x * .09) * 2.1);
          if (n > 2.62) id = y < 7 ? B.lava : B.air;
        }
      }
      data[idx3(lx, y, lz)] = id;
    }
    for (let y = h + 1; y <= SEA; y++) data[idx3(lx, y, lz)] = B.water;
    // جليد على الماء في المناطق الباردة
    if (biome === 'snow' && h < SEA && hash2(x, z, 63) < .8) data[idx3(lx, SEA, lz)] = B.ice;
  }
  const rng = mulberry((seed ^ Math.imul(cx, 7349) ^ Math.imul(cz, 911)) >>> 0);
  const setLocal = (lx, y, lz, id, onlyAir = false) => {
    if (lx < 0 || lx >= CHUNK || lz < 0 || lz >= CHUNK || y < 1 || y >= WORLD_H) return;
    const i = idx3(lx, y, lz);
    if (onlyAir && data[i] !== B.air) return;
    data[i] = id;
  };
  // أشجار ونباتات صخرية
  const treeDensity = { forest: .055, plains: .016, snow: .012, desert: 0 };
  for (let lz = 2; lz < CHUNK - 2; lz++) for (let lx = 2; lx < CHUNK - 2; lx++) {
    const x = ox + lx, z = oz + lz, h = heights[lz * CHUNK + lx];
    const biome = biomeAt(x, z);
    const surf = data[idx3(lx, h, lz)];
    if (surf === B.grass && hash2(x, z, 201) < (treeDensity[biome] || 0)) {
      const trunk = 4 + ((hash2(x, z, 202) * 3) | 0);
      for (let dy = trunk - 2; dy <= trunk + 1; dy++) {
        const rad = dy >= trunk ? 1 : 2;
        for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
          if (dx === 0 && dz === 0 && dy <= trunk) continue;
          if (Math.abs(dx) === rad && Math.abs(dz) === rad && hash3(x + dx, h + dy, z + dz, 203) < .6) continue;
          setLocal(lx + dx, h + dy, lz + dz, B.leaves, true);
        }
      }
      for (let dy = 1; dy <= trunk; dy++) setLocal(lx, h + dy, lz, B.log);
    } else if (surf === B.sand && biome === 'desert' && hash2(x, z, 211) < .008) {
      // صبّار بسيط من جذوع خضراء (أوراق مكدسة)
      const n = 2 + ((hash2(x, z, 212) * 2) | 0);
      for (let dy = 1; dy <= n; dy++) setLocal(lx, h + dy, lz, B.leaves);
    } else if ((surf === B.grass || surf === B.snow) && hash2(x, z, 221) < .004) {
      setLocal(lx, h + 1, lz, B.pumpkin);
    } else if (surf === B.grass && hash2(x, z, 231) < .006) {
      setLocal(lx, h + 1, lz, hash2(x, z, 232) < .5 ? B.cobble : B.moss);
      if (hash2(x, z, 233) < .5) setLocal(lx + 1, h + 1, lz, B.cobble, true);
    }
  }
  // أكواخ نادرة + كوخ البداية
  const hutRoll = hash2(cx, cz, 301);
  const isSpawnHut = cx === 1 && cz === 0;
  if (isSpawnHut || hutRoll < .014) buildHut(data, heights, setLocal, rng);
  // تطبيق تعديلات اللاعب المحفوظة
  const saved = edits[chunkKey(cx, cz)];
  if (saved) for (const i in saved) data[i] = saved[i];
  stats.generated++;
  return { cx, cz, data, meshes: [], dirty: true, heights };
}
function buildHut(data, heights, setLocal, rng) {
  const x0 = 4, z0 = 5, w = 8, d = 7;
  let base = 0;
  for (let lz = z0; lz < z0 + d; lz++) for (let lx = x0; lx < x0 + w; lx++) base = Math.max(base, heights[lz * CHUNK + lx]);
  base = clamp(base, SEA + 1, WORLD_H - 12);
  // تسوية الأرض تحت الكوخ
  for (let lz = z0 - 1; lz < z0 + d + 1; lz++) for (let lx = x0 - 1; lx < x0 + w + 1; lx++) {
    if (lx < 0 || lx >= CHUNK || lz < 0 || lz >= CHUNK) continue;
    for (let y = 1; y < base; y++) if (data[idx3(lx, y, lz)] === B.air || data[idx3(lx, y, lz)] === B.water) setLocal(lx, y, lz, B.dirt);
    for (let y = base + 1; y < base + 8; y++) setLocal(lx, y, lz, B.air);
    setLocal(lx, base, lz, B.grass);
  }
  for (let lz = z0; lz < z0 + d; lz++) for (let lx = x0; lx < x0 + w; lx++) setLocal(lx, base, lz, B.planks);
  for (let dy = 1; dy <= 3; dy++) {
    for (let lx = x0; lx < x0 + w; lx++) {
      setLocal(lx, base + dy, z0, (lx === x0 || lx === x0 + w - 1) ? B.log : (dy === 2 && lx % 2 === 0 ? B.glass : B.planks));
      setLocal(lx, base + dy, z0 + d - 1, (lx === x0 || lx === x0 + w - 1) ? B.log : (dy === 2 && lx % 2 === 1 ? B.glass : B.planks));
    }
    for (let lz = z0; lz < z0 + d; lz++) {
      setLocal(x0, base + dy, lz, (lz === z0 || lz === z0 + d - 1) ? B.log : (dy === 2 && lz % 2 === 0 ? B.glass : B.planks));
      setLocal(x0 + w - 1, base + dy, lz, (lz === z0 || lz === z0 + d - 1) ? B.log : (dy === 2 && lz % 2 === 1 ? B.glass : B.planks));
    }
  }
  // باب
  setLocal(x0 + 3, base + 1, z0, B.air); setLocal(x0 + 3, base + 2, z0, B.air);
  // سقف متدرج
  for (let layer = 0; layer < 3; layer++) {
    const y = base + 4 + layer;
    for (let lz = z0 - 1 + layer; lz < z0 + d + 1 - layer; lz++)
      for (let lx = x0 - 1 + layer; lx < x0 + w + 1 - layer; lx++)
        if (layer === 2 || lx === x0 - 1 + layer || lx === x0 + w - layer || lz === z0 - 1 + layer || lz === z0 + d - layer)
          setLocal(lx, y, lz, layer === 2 ? B.log : B.planks);
  }
  setLocal(x0 + 1, base + 1, z0 + 1, B.books);
  setLocal(x0 + w - 2, base + 1, z0 + d - 2, B.glow);
  setLocal(x0 + w - 2, base + 1, z0 + 1, B.tnt);
  setLocal(x0 + 1, base + 1, z0 + d - 2, B.pumpkin);
}

/* ---------------- Chunk meshing (visible faces + AO) ---------------- */
const matOpaque = new THREE.MeshLambertMaterial({ map: atlasTex, vertexColors: true });
const matCutout = new THREE.MeshLambertMaterial({ map: atlasTex, vertexColors: true, alphaTest: .45, side: THREE.DoubleSide });
const matGlass = new THREE.MeshLambertMaterial({ map: atlasTex, vertexColors: true, transparent: true, opacity: .92, depthWrite: false, side: THREE.DoubleSide });
const matWater = new THREE.MeshLambertMaterial({ map: waterTex, transparent: true, opacity: .72, depthWrite: false, side: THREE.DoubleSide });
const matLava = new THREE.MeshBasicMaterial({ map: atlasTex, vertexColors: true });
// [normal, shade, corners(x,y,z,u,v)]
const FACES = [
  { n:[1,0,0],  shade:.78, tile:1, c:[[1,0,1,0,0],[1,0,0,1,0],[1,1,0,1,1],[1,1,1,0,1]] },
  { n:[-1,0,0], shade:.78, tile:1, c:[[0,0,0,0,0],[0,0,1,1,0],[0,1,1,1,1],[0,1,0,0,1]] },
  { n:[0,1,0],  shade:1,   tile:0, c:[[0,1,1,0,0],[1,1,1,1,0],[1,1,0,1,1],[0,1,0,0,1]] },
  { n:[0,-1,0], shade:.55, tile:2, c:[[0,0,0,0,1],[1,0,0,1,1],[1,0,1,1,0],[0,0,1,0,0]] },
  { n:[0,0,1],  shade:.88, tile:1, c:[[0,0,1,0,0],[1,0,1,1,0],[1,1,1,1,1],[0,1,1,0,1]] },
  { n:[0,0,-1], shade:.88, tile:1, c:[[1,0,0,0,0],[0,0,0,1,0],[0,1,0,1,1],[1,1,0,0,1]] },
];
function faceVisible(id, nid) {
  if (nid === B.air) return true;
  if (id === B.water || id === B.lava) return nid !== id && !isOpaque(nid);
  if (isOpaque(nid)) return false;
  if (nid === id) return false;               // زجاج/جليد/أوراق متجاورة
  return true;
}
// حجم مبطّن 18x66x18 من الـchunk وجيرانه لبحث سريع أثناء الـmeshing
function paddedVolume(ch) {
  const W = CHUNK + 2, H = WORLD_H + 2;
  const vol = new Uint8Array(W * W * H);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const n = getChunk(ch.cx + dx, ch.cz + dz);
    if (!n) continue;
    for (let y = 0; y < WORLD_H; y++) for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
      const vx = dx * CHUNK + lx + 1, vz = dz * CHUNK + lz + 1;
      if (vx < 0 || vx >= W || vz < 0 || vz >= W) continue;
      vol[((y + 1) * W + vz) * W + vx] = n.data[idx3(lx, y, lz)];
    }
  }
  for (let vz = 0; vz < W; vz++) for (let vx = 0; vx < W; vx++) vol[vz * W + vx] = B.bedrock;
  return vol;
}
const VOL_W = CHUNK + 2;
function volAt(vol, lx, y, lz) { // lx/lz من -1..16 ، y من -1..64
  return vol[((y + 1) * VOL_W + (lz + 1)) * VOL_W + (lx + 1)];
}
function aoLevel(vol, lx, y, lz, face, corner) {
  const n = face.n;
  const axis = n[0] !== 0 ? 0 : n[1] !== 0 ? 1 : 2;
  const t1 = (axis + 1) % 3, t2 = (axis + 2) % 3;
  const base = [lx + n[0], y + n[1], lz + n[2]];
  const s1 = corner[t1] ? 1 : -1, s2 = corner[t2] ? 1 : -1;
  const p1 = base.slice(); p1[t1] += s1;
  const p2 = base.slice(); p2[t2] += s2;
  const pc = base.slice(); pc[t1] += s1; pc[t2] += s2;
  const o1 = isOpaque(volAt(vol, p1[0], p1[1], p1[2])) ? 1 : 0;
  const o2 = isOpaque(volAt(vol, p2[0], p2[1], p2[2])) ? 1 : 0;
  const oc = isOpaque(volAt(vol, pc[0], pc[1], pc[2])) ? 1 : 0;
  if (o1 && o2) return 0;
  return 3 - (o1 + o2 + oc);
}
const AO_CURVE = [.52, .68, .84, 1];
function buildChunkMesh(ch) {
  for (const m of ch.meshes) { scene.remove(m); m.geometry.dispose(); }
  ch.meshes = [];
  const vol = paddedVolume(ch);
  const buckets = { opaque: [], cutout: [], glass: [], water: [], lava: [] };
  const ox = ch.cx * CHUNK, oz = ch.cz * CHUNK;
  for (let y = 0; y < WORLD_H; y++) for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
    const id = ch.data[idx3(lx, y, lz)];
    if (id === B.air) continue;
    const x = ox + lx, z = oz + lz;
    const def = BLOCKS[id];
    const bucket = id === B.water ? buckets.water : id === B.lava ? buckets.lava
      : def.cutout ? buckets.cutout : def.glass ? buckets.glass : buckets.opaque;
    for (const face of FACES) {
      const nid = volAt(vol, lx + face.n[0], y + face.n[1], lz + face.n[2]);
      if (!faceVisible(id, nid)) continue;
      if (id === B.water && face.n[1] === -1) continue;
      const [u0, v0, u1, v1] = tileUV(def.tiles[face.tile]);
      const verts = [];
      for (const c of face.c) {
        let vy = y + c[1];
        if ((id === B.water || id === B.lava) && c[1] === 1 && volAt(vol, lx, y + 1, lz) !== id) vy = y + .86;
        const ao = (id === B.water || id === B.lava || def.glass) ? 1 : AO_CURVE[aoLevel(vol, lx, y, lz, face, c)];
        const glowBoost = id === B.glow || id === B.lava ? 1.35 : 1;
        const shade = Math.min(1.4, face.shade * ao * glowBoost);
        verts.push(x + c[0], vy, z + c[2], face.n[0], face.n[1], face.n[2],
          id === B.water ? (x + c[0]) * .5 : (c[3] ? u1 : u0),
          id === B.water ? (z + c[2]) * .5 : (c[4] ? v1 : v0), shade);
      }
      const flip = (verts[8] + verts[26]) > (verts[17] + verts[35]);
      const order = flip ? [0, 1, 3, 1, 2, 3] : [0, 1, 2, 0, 2, 3];
      for (const oi of order) for (let k = 0; k < 9; k++) bucket.push(verts[oi * 9 + k]);
    }
  }
  const mats = { opaque: matOpaque, cutout: matCutout, glass: matGlass, water: matWater, lava: matLava };
  for (const name in buckets) {
    const arr = buckets[name];
    if (!arr.length) continue;
    const n = arr.length / 9;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3),
          uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos.set([arr[i * 9], arr[i * 9 + 1], arr[i * 9 + 2]], i * 3);
      nor.set([arr[i * 9 + 3], arr[i * 9 + 4], arr[i * 9 + 5]], i * 3);
      uv.set([arr[i * 9 + 6], arr[i * 9 + 7]], i * 2);
      const s = arr[i * 9 + 8];
      col.set([s, s, s], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mats[name]);
    mesh.castShadow = name === 'opaque' || name === 'cutout';
    mesh.receiveShadow = name === 'opaque';
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    ch.meshes.push(mesh);
  }
  ch.dirty = false;
  stats.meshed++;
}

/* ---------------- Streaming: load / unload around player ---------------- */
let lastPlayerChunk = null;
function updateStreaming(force = false) {
  const pcx = Math.floor(player.pos.x / CHUNK), pcz = Math.floor(player.pos.z / CHUNK);
  const key = pcx + ',' + pcz;
  if (!force && key === lastPlayerChunk) return;
  lastPlayerChunk = key;
  const R = settings.view;
  const wanted = [];
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
    if (dx * dx + dz * dz > (R + .4) * (R + .4)) continue;
    const cx = pcx + dx, cz = pcz + dz, k = chunkKey(cx, cz);
    if (!chunks.has(k) && !queued.has(k)) wanted.push({ cx, cz, dist: dx * dx + dz * dz });
  }
  wanted.sort((a, b) => a.dist - b.dist);
  for (const w of wanted) { buildQueue.push(w); queued.add(chunkKey(w.cx, w.cz)); }
  buildQueue.sort((a, b) => a.dist - b.dist);
  // تفريغ البعيد
  for (const [k, ch] of chunks) {
    const dx = ch.cx - pcx, dz = ch.cz - pcz;
    if (dx * dx + dz * dz > (R + 1.6) * (R + 1.6)) {
      for (const m of ch.meshes) { scene.remove(m); m.geometry.dispose(); }
      chunks.delete(k);
      stats.unloaded++;
    }
  }
  // إلغاء طلبات بعيدة من الطابور
  buildQueue = buildQueue.filter(q => {
    const dx = q.cx - pcx, dz = q.cz - pcz;
    const keep = dx * dx + dz * dz <= (R + 1.6) * (R + 1.6);
    if (!keep) queued.delete(chunkKey(q.cx, q.cz));
    return keep;
  });
}
function processBuildQueue(budgetMs = 8) {
  const t0 = performance.now();
  let built = 0;
  while (buildQueue.length && performance.now() - t0 < budgetMs && built < 4) {
    const q = buildQueue.shift();
    queued.delete(chunkKey(q.cx, q.cz));
    if (chunks.has(chunkKey(q.cx, q.cz))) continue;
    const ch = generateChunk(q.cx, q.cz);
    chunks.set(chunkKey(q.cx, q.cz), ch);
    buildChunkMesh(ch);
    built++;
    markDirty(q.cx + 1, q.cz); markDirty(q.cx - 1, q.cz);
    markDirty(q.cx, q.cz + 1); markDirty(q.cx, q.cz - 1);
  }
  for (const ch of chunks.values()) {
    if (!ch.dirty) continue;
    if (performance.now() - t0 > budgetMs || built >= 6) break;
    buildChunkMesh(ch); built++;
  }
  return built;
}
function chunksReadyAround(radius) {
  const pcx = Math.floor(player.pos.x / CHUNK), pcz = Math.floor(player.pos.z / CHUNK);
  let ready = 0, total = 0;
  for (let dz = -radius; dz <= radius; dz++) for (let dx = -radius; dx <= radius; dx++) {
    total++;
    if (chunks.has(chunkKey(pcx + dx, pcz + dz))) ready++;
  }
  return { ready, total };
}

/* ---------------- Original synthesized sounds (WebAudio) ---------------- */
let audioCtx = null, masterGain = null, noiseBuffer = null;
function initAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = settings.sound ? settings.vol : 0;
    masterGain.connect(audioCtx.destination);
    noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + .04 * w) / 1.04; d[i] = (last * 3 + w * .35) * .8; }
  } catch (e) { audioCtx = null; }
}
function noiseHit({ dur = .12, freq = 800, q = 1, gain = .5, type = 'bandpass', sweep = 0 }) {
  if (!audioCtx || !settings.sound) return;
  const t = audioCtx.currentTime;
  const src = audioCtx.createBufferSource(); src.buffer = noiseBuffer;
  src.playbackRate.value = .8 + Math.random() * .45;
  const f = audioCtx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + sweep), t + dur);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(.001, t + dur);
  src.connect(f).connect(g).connect(masterGain);
  src.start(t, Math.random() * .6); src.stop(t + dur + .02);
}
function tone({ freq = 440, dur = .15, gain = .25, type = 'sine', slide = 0, delay = 0 }) {
  if (!audioCtx || !settings.sound) return;
  const t = audioCtx.currentTime + delay;
  const o = audioCtx.createOscillator(); o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + .012);
  g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(masterGain);
  o.start(t); o.stop(t + dur + .02);
}
const SND = {
  step(kind) {
    const map = { grass:[520,.09,.16], dirt:[380,.09,.18], stone:[950,.06,.13], wood:[640,.07,.16],
      sand:[1500,.11,.10], leaves:[2400,.09,.09], snow:[1100,.1,.1], gravel:[800,.1,.17], glass:[1900,.05,.1], water:[700,.14,.12] };
    const m = map[kind] || map.dirt;
    noiseHit({ freq: m[0] * (0.9 + Math.random() * .25), dur: m[1], gain: m[2], q: .8 });
  },
  dig(kind) { this.step(kind); noiseHit({ freq: 300, dur: .07, gain: .12, type: 'lowpass' }); },
  breakBlock(kind) {
    const f = { stone: 700, wood: 500, glass: 2600, leaves: 1800, sand: 1300 }[kind] || 600;
    noiseHit({ freq: f, dur: .22, gain: .5, q: .7, sweep: -f * .5 });
    noiseHit({ freq: 220, dur: .16, gain: .35, type: 'lowpass' });
    if (kind === 'glass') { tone({ freq: 2900, dur: .18, gain: .12, type: 'triangle' }); tone({ freq: 3600, dur: .13, gain: .09, type: 'triangle', delay: .04 }); }
  },
  place(kind) { noiseHit({ freq: kind === 'stone' ? 850 : 520, dur: .09, gain: .34, q: 1.1 }); tone({ freq: 150, dur: .07, gain: .14, type: 'sine', slide: -50 }); },
  jump() { noiseHit({ freq: 600, dur: .1, gain: .07, sweep: 500 }); },
  land(hard) { noiseHit({ freq: 240, dur: .14, gain: hard ? .5 : .22, type: 'lowpass' }); },
  hurt() { tone({ freq: 300, dur: .16, gain: .3, type: 'square', slide: -160 }); noiseHit({ freq: 500, dur: .1, gain: .2 }); },
  eat() { for (let i = 0; i < 3; i++) noiseHit({ freq: 900 + i * 160, dur: .09, gain: .3, q: 2 }); },
  pickup() { tone({ freq: 720, dur: .09, gain: .16, type: 'triangle' }); tone({ freq: 1080, dur: .12, gain: .16, type: 'triangle', delay: .07 }); },
  craft() { noiseHit({ freq: 700, dur: .08, gain: .3 }); tone({ freq: 520, dur: .12, gain: .18, type: 'triangle', delay: .05 }); tone({ freq: 780, dur: .16, gain: .18, type: 'triangle', delay: .13 }); },
  explosion() {
    noiseHit({ freq: 900, dur: 1.1, gain: .95, type: 'lowpass', sweep: -820 });
    noiseHit({ freq: 160, dur: 1.3, gain: .9, type: 'lowpass', sweep: -110 });
    tone({ freq: 72, dur: 1.0, gain: .55, type: 'sine', slide: -38 });
  },
  fuse() { noiseHit({ freq: 4200, dur: .5, gain: .16, q: .6, sweep: 1600 }); },
  mobGroan() { tone({ freq: 105 + Math.random() * 35, dur: .55, gain: .2, type: 'sawtooth', slide: -34 }); noiseHit({ freq: 320, dur: .4, gain: .1, type: 'lowpass' }); },
  mobHit() { noiseHit({ freq: 650, dur: .12, gain: .4, sweep: -320 }); tone({ freq: 190, dur: .14, gain: .2, type: 'square', slide: -70 }); },
  mobDie() { tone({ freq: 240, dur: .5, gain: .24, type: 'sawtooth', slide: -180 }); },
  splash() { noiseHit({ freq: 1100, dur: .34, gain: .34, q: .6, sweep: -650 }); },
  swim() { noiseHit({ freq: 850, dur: .18, gain: .1, q: .7, sweep: -300 }); },
  ui() { tone({ freq: 660, dur: .06, gain: .1, type: 'triangle' }); },
  levelup() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: .22, gain: .16, type: 'triangle', delay: i * .09 })); },
  bird() { const f = 2400 + Math.random() * 900; tone({ freq: f, dur: .11, gain: .045, type: 'sine', slide: 650 }); tone({ freq: f + 300, dur: .09, gain: .04, type: 'sine', slide: -500, delay: .15 }); },
  cricket() { for (let i = 0; i < 4; i++) tone({ freq: 4300, dur: .045, gain: .028, type: 'sine', delay: i * .09 }); },
  thunder() { noiseHit({ freq: 500, dur: 1.6, gain: .5, type: 'lowpass', sweep: -420 }); },
};

/* ---------------- Player ---------------- */
const SPAWN = { x: 8.5, z: 8.5 };
const player = {
  pos: new THREE.Vector3(SPAWN.x, 40, SPAWN.z),
  vel: new THREE.Vector3(), yaw: Math.PI * .8, pitch: -.08,
  onGround: false, inWater: false, headInWater: false, fallStart: null, stepAcc: 0, bobPhase: 0,
};
const P_HALF = .32, P_HEIGHT = 1.8, EYE = 1.62;
function findSpawnY(x, z) {
  // ابحث عن سطح صلب فوق الماء قرب نقطة البداية
  for (let r = 0; r < 40; r++) {
    for (let a = 0; a < Math.max(1, r * 4); a++) {
      const px = Math.floor(x + Math.cos(a) * r), pz = Math.floor(z + Math.sin(a) * r);
      const h = heightAt(px, pz);
      if (h > SEA) return { x: px + .5, y: h + 1.01, z: pz + .5 };
    }
  }
  return { x, y: heightAt(Math.floor(x), Math.floor(z)) + 1.01, z };
}
function blockSolidAt(x, y, z) {
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  if (!chunks.has(chunkKey(cx, cz))) return y < WORLD_H - 2; // جدار مؤقت حتى يتحمل الـchunk
  return isSolid(getBlock(x, y, z));
}
function collides(pos) {
  const x0 = Math.floor(pos.x - P_HALF), x1 = Math.floor(pos.x + P_HALF);
  const y0 = Math.floor(pos.y), y1 = Math.floor(pos.y + P_HEIGHT - .001);
  const z0 = Math.floor(pos.z - P_HALF), z1 = Math.floor(pos.z + P_HALF);
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++)
    if (blockSolidAt(x, y, z)) return true;
  return false;
}
const keys = {};
let joyVec = { x: 0, y: 0 };
const input = { breakHeld: false, placeHeld: false, jumpHeld: false, downHeld: false };
function movePlayer(dt) {
  const speedBase = state.flying ? 13 : player.inWater ? 3.4 : (keys.ShiftLeft && state.mode === 'creative' ? 5.6 : keys.ShiftLeft ? 7.4 : 5.0);
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  let ix = 0, iz = 0;
  if (keys.KeyW || keys.ArrowUp) iz += 1;
  if (keys.KeyS || keys.ArrowDown) iz -= 1;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1;
  if (keys.KeyD || keys.ArrowRight) ix += 1;
  ix += joyVec.x; iz -= joyVec.y;
  const len = Math.hypot(ix, iz);
  if (len > 1) { ix /= len; iz /= len; }
  // اتجاه النظر الأفقي: الأمام = (-sin, -cos) عند yaw=0 نحو -Z
  const wishX = (-sin * iz + cos * ix) * speedBase;
  const wishZ = (-cos * iz - sin * ix) * speedBase;
  const accel = player.onGround || state.flying ? 14 : 4.5;
  player.vel.x += clamp(wishX - player.vel.x, -accel * dt * speedBase, accel * dt * speedBase);
  player.vel.z += clamp(wishZ - player.vel.z, -accel * dt * speedBase, accel * dt * speedBase);
  const feetBlock = getBlock(Math.floor(player.pos.x), Math.floor(player.pos.y + .3), Math.floor(player.pos.z));
  const eyeBlock = getBlock(Math.floor(player.pos.x), Math.floor(player.pos.y + EYE), Math.floor(player.pos.z));
  const wasInWater = player.inWater;
  player.inWater = feetBlock === B.water || feetBlock === B.lava;
  player.headInWater = eyeBlock === B.water;
  if (player.inWater && !wasInWater && player.vel.y < -4) SND.splash();
  if (state.flying) {
    let vy = 0;
    if (input.jumpHeld || keys.Space) vy += 10;
    if (input.downHeld || keys.ShiftLeft) vy -= 10;
    player.vel.y += clamp(vy - player.vel.y, -60 * dt, 60 * dt);
  } else if (player.inWater) {
    player.vel.y -= 9 * dt;
    player.vel.y *= Math.pow(.12, dt);
    if (input.jumpHeld || keys.Space) player.vel.y = Math.min(player.vel.y + 26 * dt, 3.6);
    if (feetBlock === B.lava) damage(4, 'حمم');
  } else {
    player.vel.y -= 27 * dt;
    if (player.vel.y < -48) player.vel.y = -48;
    if ((input.jumpHeld || keys.Space) && player.onGround) {
      player.vel.y = 9.2; player.onGround = false; SND.jump();
    }
  }
  if (!player.onGround && player.vel.y < -2 && player.fallStart === null) player.fallStart = player.pos.y;
  const prevVy = player.vel.y;
  // حركة محوراً بمحور مع تصادم
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(player.vel.x), Math.abs(player.vel.y), Math.abs(player.vel.z)) * dt / .4));
  const sdt = dt / steps;
  let landed = false;
  for (let s = 0; s < steps; s++) {
    for (const axis of ['x', 'z', 'y']) {
      if (player.vel[axis] === 0) continue;
      const old = player.pos[axis];
      player.pos[axis] += player.vel[axis] * sdt;
      if (collides(player.pos)) {
        player.pos[axis] = old;
        // محاولة صعود درجة واحدة (سلالم طبيعية) عند الحركة الأفقية على الأرض
        if (axis !== 'y' && player.onGround && !state.flying) {
          const savedY = player.pos.y;
          player.pos.y += 1.01; player.pos[axis] += player.vel[axis] * sdt;
          if (collides(player.pos)) { player.pos.y = savedY; player.pos[axis] = old; player.vel[axis] = 0; }
          else { player.pos.y = savedY + 1.01; }
        } else {
          if (axis === 'y' && player.vel.y < 0) landed = true;
          player.vel[axis] = 0;
        }
      }
    }
  }
  const wasGround = player.onGround;
  const below = player.pos.clone(); below.y -= .08;
  player.onGround = collides(below);
  if (landed || (player.onGround && !wasGround && prevVy < -3)) {
    const fall = player.fallStart !== null ? player.fallStart - player.pos.y : 0;
    SND.land(fall > 6);
    if (state.mode === 'survival' && !state.flying && !player.inWater && fall > 4.2)
      damage(Math.floor(fall - 3.2), 'سقوط');
    player.fallStart = null;
  }
  if (player.onGround) player.fallStart = null;
  // خطوات واهتزاز مشي
  const hSpeed = Math.hypot(player.vel.x, player.vel.z);
  if (player.onGround && hSpeed > 1.2) {
    player.bobPhase += dt * hSpeed * 1.55;
    player.stepAcc += hSpeed * dt;
    if (player.stepAcc > 2.3) {
      player.stepAcc = 0;
      const under = getBlock(Math.floor(player.pos.x), Math.floor(player.pos.y - .4), Math.floor(player.pos.z));
      SND.step(BLOCKS[under] ? BLOCKS[under].snd : 'dirt');
      if (state.mode === 'survival') addHunger(-.012);
    }
  }
  if (player.pos.y < -12) { // أمان
    const s = findSpawnY(player.pos.x, player.pos.z);
    player.pos.set(s.x, s.y + 2, s.z); player.vel.set(0, 0, 0);
  }
}
function damage(amount, cause) {
  if (state.mode !== 'survival' || state.dead || amount <= 0) return;
  state.health -= amount;
  SND.hurt();
  const f = $('hurtFlash'); f.style.opacity = 1;
  setTimeout(() => f.style.opacity = 0, 160);
  updateVitals();
  if (state.health <= 0) {
    state.dead = true; state.health = 0;
    $('deathInfo').textContent = 'سبب الموت: ' + cause + ' — وحوش قتلتها: ' + state.kills + '، بلوكات كسرتها: ' + state.mined;
    $('death').classList.remove('hidden');
    document.exitPointerLock && document.exitPointerLock();
    persist();
  }
}
function addHunger(d) {
  if (state.mode !== 'survival') return;
  state.hunger = clamp(state.hunger + d, 0, 20);
  updateVitals();
}

/* ---------------- Raycast & block actions ---------------- */
function raycast(maxDist = 7) {
  const dir = new THREE.Vector3(
    -Math.sin(player.yaw) * Math.cos(player.pitch),
    Math.sin(player.pitch),
    -Math.cos(player.yaw) * Math.cos(player.pitch));
  const origin = new THREE.Vector3(player.pos.x, player.pos.y + EYE, player.pos.z);
  let x = Math.floor(origin.x), y = Math.floor(origin.y), z = Math.floor(origin.z);
  const stepX = dir.x > 0 ? 1 : -1, stepY = dir.y > 0 ? 1 : -1, stepZ = dir.z > 0 ? 1 : -1;
  const tdx = Math.abs(1 / (dir.x || 1e-9)), tdy = Math.abs(1 / (dir.y || 1e-9)), tdz = Math.abs(1 / (dir.z || 1e-9));
  let tmx = ((dir.x > 0 ? x + 1 - origin.x : origin.x - x)) * tdx;
  let tmy = ((dir.y > 0 ? y + 1 - origin.y : origin.y - y)) * tdy;
  let tmz = ((dir.z > 0 ? z + 1 - origin.z : origin.z - z)) * tdz;
  let nx = 0, ny = 0, nz = 0, t = 0;
  for (let i = 0; i < 128; i++) {
    const id = getBlock(x, y, z);
    if (id !== B.air && !BLOCKS[id].fluid && t > 0) return { x, y, z, id, nx, ny, nz, dist: t };
    if (tmx < tmy && tmx < tmz) { x += stepX; t = tmx; tmx += tdx; nx = -stepX; ny = 0; nz = 0; }
    else if (tmy < tmz) { y += stepY; t = tmy; tmy += tdy; nx = 0; ny = -stepY; nz = 0; }
    else { z += stepZ; t = tmz; tmz += tdz; nx = 0; ny = 0; nz = -stepZ; }
    if (t > maxDist) return null;
  }
  return null;
}
let breakTarget = null, breakProgress = 0, digTick = 0, placeCooldown = 0, swingT = 0;
function selectedBlock() { return state.hotbar[state.sel]; }
function giveItem(id, n = 1) {
  if (state.mode === 'creative') return;
  state.inventory[id] = (state.inventory[id] || 0) + n;
  updateHotbar();
}
function breakBlockAt(hit) {
  const def = BLOCKS[hit.id];
  setBlock(hit.x, hit.y, hit.z, B.air);
  spawnParticles(hit.x + .5, hit.y + .5, hit.z + .5, hit.id, 26);
  SND.breakBlock(def.snd);
  swingT = 1;
  state.mined++;
  if (state.mode === 'survival') {
    giveItem(def.drop || hit.id, 1);
    if (hit.id === B.leaves && Math.random() < .14) { state.apples++; toast('🍎 حصلت على تفاحة!'); SND.pickup(); }
    if (hit.id === B.gold) unlock('gold', '🏆 إنجاز: أول ذهب!');
    if (hit.id === B.diamond) unlock('diamond', '💎 إنجاز: ألماس! أنت غني');
    if (state.mined === 1) unlock('firstMine', '⛏️ إنجاز: أول بلوك تكسره');
    addHunger(-.02);
  }
  if (hit.id === B.tnt) igniteTNT(hit.x, hit.y, hit.z);
  persistSoon();
}
function placeBlockAt(hit) {
  const id = selectedBlock();
  if (state.mode === 'survival' && (state.inventory[id] || 0) <= 0) {
    toast('ما عندك ' + BLOCKS[id].name + ' — اكسر بلوكات لتجميعها');
    return;
  }
  const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
  const cur = getBlock(x, y, z);
  if (cur !== B.air && !BLOCKS[cur].fluid) return;
  // لا تضع بلوكاً داخل جسمك
  const px0 = Math.floor(player.pos.x - P_HALF), px1 = Math.floor(player.pos.x + P_HALF);
  const pz0 = Math.floor(player.pos.z - P_HALF), pz1 = Math.floor(player.pos.z + P_HALF);
  if (isSolid(id) && x >= px0 && x <= px1 && z >= pz0 && z <= pz1 &&
      y >= Math.floor(player.pos.y) && y <= Math.floor(player.pos.y + P_HEIGHT - .001)) return;
  if (setBlock(x, y, z, id)) {
    SND.place(BLOCKS[id].snd);
    swingT = 1;
    state.placed++;
    if (state.mode === 'survival') {
      state.inventory[id]--;
      if (state.placed === 1) unlock('firstPlace', '🧱 إنجاز: أول بلوك تبنيه');
      updateHotbar();
    }
    persistSoon();
  }
}
const tntFuses = [];
function igniteTNT(x, y, z) {
  SND.fuse();
  tntFuses.push({ x, y, z, t: 1.1 });
}
function explode(x, y, z) {
  SND.explosion();
  spawnParticles(x + .5, y + .5, z + .5, B.tnt, 90, 7);
  spawnParticles(x + .5, y + .5, z + .5, B.stone, 50, 5);
  const R = 3.6;
  for (let dy = -4; dy <= 4; dy++) for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
    const d = Math.hypot(dx, dy, dz);
    if (d > R) continue;
    const bx = x + dx, by = y + dy, bz = z + dz;
    const id = getBlock(bx, by, bz);
    if (id === B.air || id === B.bedrock || BLOCKS[id].fluid) continue;
    if (id === B.tnt && !(dx === 0 && dy === 0 && dz === 0)) { setBlock(bx, by, bz, B.air); igniteTNT(bx, by, bz); continue; }
    setBlock(bx, by, bz, B.air);
  }
  const pd = player.pos.distanceTo(new THREE.Vector3(x + .5, y + .5, z + .5));
  if (pd < 7) {
    const dir = player.pos.clone().sub(new THREE.Vector3(x + .5, y, z + .5)).normalize();
    player.vel.add(dir.multiplyScalar(13 * (1 - pd / 7)));
    player.vel.y += 6 * (1 - pd / 7);
    damage(Math.round(14 * (1 - pd / 7)), 'انفجار TNT');
  }
  for (const m of mobs) {
    const md = m.pos.distanceTo(new THREE.Vector3(x + .5, y + .5, z + .5));
    if (md < 7) hurtMob(m, Math.round(24 * (1 - md / 7)), null);
  }
  persistSoon();
}
function updateActions(dt) {
  placeCooldown -= dt;
  const hit = raycast(7);
  // ضرب الوحوش بالكسر
  if (input.breakHeld) {
    const mob = mobInCrosshair();
    if (mob && mob.hitCd <= 0) {
      hurtMob(mob, state.mode === 'creative' ? 100 : 5, player);
      mob.hitCd = .38; swingT = 1;
      breakTarget = null; breakProgress = 0;
      return;
    }
  }
  if (input.breakHeld && hit) {
    const key = hit.x + ',' + hit.y + ',' + hit.z;
    if (breakTarget !== key) { breakTarget = key; breakProgress = 0; }
    const hard = BLOCKS[hit.id].hard;
    if (hard === Infinity) { breakProgress = 0; }
    else if (state.mode === 'creative') { breakBlockAt(hit); breakTarget = null; breakProgress = 0; }
    else {
      breakProgress += dt / hard;
      digTick -= dt;
      if (digTick <= 0) { digTick = .24; SND.dig(BLOCKS[hit.id].snd); swingT = Math.max(swingT, .55); spawnParticles(hit.x + .5, hit.y + .5, hit.z + .5, hit.id, 3, 1.6); }
      if (breakProgress >= 1) { breakBlockAt(hit); breakTarget = null; breakProgress = 0; }
    }
  } else { breakTarget = null; breakProgress = 0; }
  if (input.placeHeld && hit && placeCooldown <= 0) {
    placeBlockAt(hit);
    placeCooldown = .22;
  }
  // مؤشر الكسر والتشققات
  const bar = $('breakbar');
  if (breakProgress > 0 && hit) {
    bar.classList.remove('hidden');
    $('breakfill').style.width = (breakProgress * 100) + '%';
    crackMesh.visible = true;
    crackMesh.position.set(hit.x + .5, hit.y + .5, hit.z + .5);
    crackMesh.material.map = crackTexs[clamp(Math.floor(breakProgress * 6), 0, 5)];
    crackMesh.material.needsUpdate = true;
  } else {
    bar.classList.add('hidden');
    crackMesh.visible = false;
  }
  if (hit) {
    highlight.visible = true;
    highlight.position.set(hit.x + .5, hit.y + .5, hit.z + .5);
  } else highlight.visible = false;
}
const highlight = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.002, 1.002, 1.002)),
  new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: .65 }));
highlight.visible = false; scene.add(highlight);
const crackMesh = new THREE.Mesh(new THREE.BoxGeometry(1.004, 1.004, 1.004),
  new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
crackMesh.visible = false; scene.add(crackMesh);

/* ---------------- Particles ---------------- */
const P_MAX = 900;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(P_MAX * 3), pCol = new Float32Array(P_MAX * 3);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .14, vertexColors: true, transparent: true, opacity: .95 }));
particles.frustumCulled = false;
scene.add(particles);
const pData = Array.from({ length: P_MAX }, () => ({ life: 0, vx: 0, vy: 0, vz: 0 }));
let pCursor = 0;
const BLOCK_COLORS = { [B.grass]:0x5fae3f,[B.dirt]:0x8a5f3c,[B.stone]:0x7d7d7d,[B.cobble]:0x747474,[B.log]:0x6b4f2a,
  [B.leaves]:0x3d7d28,[B.sand]:0xe3d59b,[B.planks]:0xa9824f,[B.glass]:0xcdeef7,[B.brick]:0x9c4a38,
  [B.stoneBrick]:0x7d7d7d,[B.snow]:0xf4fbfb,[B.ice]:0xa8d8f0,[B.gold]:0xf5c542,[B.diamond]:0x4fe3d8,
  [B.coal]:0x333333,[B.iron]:0xd8a583,[B.gravel]:0x8a817c,[B.clay]:0x9aa3b5,[B.tnt]:0xc93a24,
  [B.books]:0x7a5a34,[B.glow]:0xe8b64c,[B.bedrock]:0x3a3a3a,[B.sandstone]:0xddd29e,[B.moss]:0x5a7a4a,[B.pumpkin]:0xd9821e };
function spawnParticles(x, y, z, blockId, n = 20, power = 3) {
  const col = new THREE.Color(BLOCK_COLORS[blockId] || 0xaaaaaa);
  for (let i = 0; i < n; i++) {
    const idx = pCursor; pCursor = (pCursor + 1) % P_MAX;
    const p = pData[idx];
    p.life = .45 + Math.random() * .55;
    p.vx = (Math.random() - .5) * power; p.vy = Math.random() * power * .9; p.vz = (Math.random() - .5) * power;
    pPos.set([x + (Math.random() - .5) * .7, y + (Math.random() - .5) * .7, z + (Math.random() - .5) * .7], idx * 3);
    const v = .75 + Math.random() * .45;
    pCol.set([col.r * v, col.g * v, col.b * v], idx * 3);
  }
  pGeo.attributes.color.needsUpdate = true;
}
function updateParticles(dt) {
  for (let i = 0; i < P_MAX; i++) {
    const p = pData[i];
    if (p.life <= 0) { pPos[i * 3 + 1] = -100; continue; }
    p.life -= dt;
    p.vy -= 15 * dt;
    pPos[i * 3] += p.vx * dt; pPos[i * 3 + 1] += p.vy * dt; pPos[i * 3 + 2] += p.vz * dt;
  }
  pGeo.attributes.position.needsUpdate = true;
}

/* ---------------- Hand viewmodel ---------------- */
const handGroup = new THREE.Group();
const handMat = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(tileCanvases[T.grassSide]) });
const handCube = new THREE.Mesh(new THREE.BoxGeometry(.22, .22, .22), handMat);
handCube.position.set(.52, -.48, -.88);
handCube.rotation.set(.4, -.6, .1);
handGroup.add(handCube);
// ذراع بسيطة
const arm = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .55),
  new THREE.MeshLambertMaterial({ color: 0xd9a066 }));
arm.position.set(.62, -.68, -.62); arm.rotation.set(.5, -.35, 0);
handGroup.add(arm);
camera.add(handGroup);
scene.add(camera);
function refreshHand() {
  const tex = new THREE.CanvasTexture(tileCanvases[BLOCKS[selectedBlock()].tiles[1]]);
  tex.magFilter = THREE.NearestFilter;
  handMat.map = tex; handMat.needsUpdate = true;
}

/* ---------------- Mobs ---------------- */
const mobs = [];
function makeMobMesh() {
  const g = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: 0x4a7a3a });
  const dark = new THREE.MeshLambertMaterial({ color: 0x33542a });
  const body = new THREE.Mesh(new THREE.BoxGeometry(.62, .78, .36), dark); body.position.y = 1.12;
  const head = new THREE.Mesh(new THREE.BoxGeometry(.52, .52, .52), skin); head.position.y = 1.78;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a1e });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(.09, .09, .03), eyeMat);
    eye.position.set(sx * .13, 1.84, .27); g.add(eye);
    const armM = new THREE.Mesh(new THREE.BoxGeometry(.2, .72, .2), skin);
    armM.position.set(sx * .42, 1.2, .22); armM.rotation.x = -1.25; g.add(armM);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(.24, .74, .24), new THREE.MeshLambertMaterial({ color: 0x2e3a5a }));
    leg.position.set(sx * .16, .37, 0); leg.name = 'leg' + sx; g.add(leg);
  }
  body.castShadow = head.castShadow = true;
  g.add(body, head);
  return g;
}
function spawnMob() {
  const ang = Math.random() * Math.PI * 2, dist = 16 + Math.random() * 14;
  const x = Math.floor(player.pos.x + Math.cos(ang) * dist);
  const z = Math.floor(player.pos.z + Math.sin(ang) * dist);
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
  if (!chunks.has(chunkKey(cx, cz))) return;
  const y = surfaceY(x, z);
  if (y <= SEA) return;
  const mesh = makeMobMesh();
  const mob = { pos: new THREE.Vector3(x + .5, y + 1.01, z + .5), vel: new THREE.Vector3(),
    hp: 20, mesh, attackCd: 0, hitCd: 0, groanCd: 2 + Math.random() * 6, walkPhase: Math.random() * 9, burnT: 0 };
  mesh.position.copy(mob.pos);
  scene.add(mesh);
  mobs.push(mob);
}
function mobInCrosshair() {
  const dir = new THREE.Vector3(-Math.sin(player.yaw) * Math.cos(player.pitch), Math.sin(player.pitch), -Math.cos(player.yaw) * Math.cos(player.pitch));
  const origin = new THREE.Vector3(player.pos.x, player.pos.y + EYE, player.pos.z);
  let best = null, bestT = 4.2;
  for (const m of mobs) {
    const center = m.pos.clone(); center.y += 1.1;
    const to = center.sub(origin);
    const t = to.dot(dir);
    if (t < 0 || t > bestT) continue;
    const closest = origin.clone().add(dir.clone().multiplyScalar(t));
    if (closest.distanceTo(m.pos.clone().setY(m.pos.y + 1.1)) < .85) { best = m; bestT = t; }
  }
  return best;
}
function hurtMob(m, dmg, from) {
  m.hp -= dmg;
  SND.mobHit();
  spawnParticles(m.pos.x, m.pos.y + 1.2, m.pos.z, B.leaves, 12, 2.4);
  if (from) {
    const dir = m.pos.clone().sub(from.pos).setY(0).normalize();
    m.vel.add(dir.multiplyScalar(7)); m.vel.y = 4.5;
  }
  if (m.hp <= 0 && !m.dead) {
    m.dead = true;
    SND.mobDie();
    spawnParticles(m.pos.x, m.pos.y + 1, m.pos.z, B.leaves, 34, 3.6);
    state.kills++;
    if (state.mode === 'survival' && Math.random() < .6) { state.apples++; toast('🍎 الوحش أسقط تفاحة'); updateVitals(); }
    if (state.kills === 1) unlock('firstKill', '⚔️ إنجاز: أول وحش تهزمه');
    scene.remove(m.mesh);
    persistSoon();
  }
}
let mobSpawnTimer = 4;
function updateMobs(dt, isNight) {
  mobSpawnTimer -= dt;
  if (isNight && state.mode === 'survival' && mobSpawnTimer <= 0) {
    mobSpawnTimer = 5;
    if (mobs.filter(m => !m.dead).length < 7) spawnMob();
  }
  for (let i = mobs.length - 1; i >= 0; i--) {
    const m = mobs[i];
    if (m.dead) { mobs.splice(i, 1); continue; }
    m.attackCd -= dt; m.hitCd -= dt; m.groanCd -= dt;
    const toPlayer = player.pos.clone().sub(m.pos);
    const dist = Math.hypot(toPlayer.x, toPlayer.z);
    if (dist > 64) { scene.remove(m.mesh); mobs.splice(i, 1); continue; }
    if (!isNight) { // يحترق عند الفجر
      m.burnT += dt;
      if (Math.random() < .35) spawnParticles(m.pos.x, m.pos.y + 1.4, m.pos.z, B.tnt, 3, 1.4);
      if (m.burnT > 2.4) { hurtMob(m, 100, null); continue; }
    }
    if (m.groanCd <= 0 && dist < 22) { m.groanCd = 5 + Math.random() * 8; SND.mobGroan(); }
    const dir = toPlayer.setY(0).normalize();
    const speed = 2.5;
    m.vel.x += clamp(dir.x * speed - m.vel.x, -22 * dt, 22 * dt);
    m.vel.z += clamp(dir.z * speed - m.vel.z, -22 * dt, 22 * dt);
    m.vel.y -= 27 * dt;
    // تصادم بسيط بمحاور (نفس صندوق اللاعب تقريباً)
    const saved = { pos: player.pos, vel: player.vel };
    // نستخدم فحصاً خفيفاً خاصاً بالوحش
    for (const axis of ['x', 'z', 'y']) {
      const old = m.pos[axis];
      m.pos[axis] += m.vel[axis] * dt;
      if (mobCollides(m.pos)) {
        m.pos[axis] = old;
        if (axis !== 'y') {
          const oy = m.pos.y; m.pos.y += 1.01; m.pos[axis] += m.vel[axis] * dt;
          if (mobCollides(m.pos)) { m.pos.y = oy; m.pos[axis] = old; m.vel[axis] = 0; if (m.vel.y <= 0) m.vel.y = 8.6; }
        } else m.vel.y = 0;
      }
    }
    void saved;
    m.walkPhase += dt * Math.hypot(m.vel.x, m.vel.z) * 2.2;
    m.mesh.position.copy(m.pos);
    m.mesh.rotation.y = Math.atan2(dir.x, dir.z);
    const l1 = m.mesh.getObjectByName('leg-1'), l2 = m.mesh.getObjectByName('leg1');
    if (l1) l1.rotation.x = Math.sin(m.walkPhase) * .65;
    if (l2) l2.rotation.x = -Math.sin(m.walkPhase) * .65;
    if (dist < 1.35 && Math.abs(player.pos.y - m.pos.y) < 2 && m.attackCd <= 0 && state.mode === 'survival') {
      m.attackCd = 1.05;
      damage(3, 'وحش الليل');
      const kb = player.pos.clone().sub(m.pos).setY(0).normalize();
      player.vel.add(kb.multiplyScalar(7)); player.vel.y = 4.2;
    }
  }
}
function mobCollides(pos) {
  const x0 = Math.floor(pos.x - .32), x1 = Math.floor(pos.x + .32);
  const y0 = Math.floor(pos.y), y1 = Math.floor(pos.y + 1.95);
  const z0 = Math.floor(pos.z - .32), z1 = Math.floor(pos.z + .32);
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++)
    if (isSolid(getBlock(x, y, z))) return true;
  return false;
}

/* ---------------- UI ---------------- */
let toastTimer = 0;
function toast(msg, ms = 2600) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
function unlock(key, msg) {
  if (state.achievements[key]) return;
  state.achievements[key] = true;
  toast(msg, 3600);
  SND.levelup();
  persistSoon();
}
function updateVitals() {
  const hearts = $('hearts');
  let html = '';
  for (let i = 0; i < 10; i++) {
    const v = state.health - i * 2;
    html += `<span class="${v >= 2 ? 'full' : v === 1 ? 'half' : 'empty'}">♥</span>`;
  }
  hearts.innerHTML = html;
  let food = '';
  for (let i = 0; i < 10; i++) food += `<span class="${state.hunger >= (i + 1) * 2 ? '' : 'off'}">🍗</span>`;
  $('hunger').innerHTML = food;
  $('appleCount').textContent = state.apples;
  const creative = state.mode === 'creative';
  $('vitals').style.display = creative ? 'none' : 'flex';
}
function updateHotbar() {
  const bar = $('hotbar');
  bar.innerHTML = '';
  state.hotbar.forEach((id, i) => {
    const slot = document.createElement('div');
    const count = state.inventory[id] || 0;
    slot.className = 'slot' + (i === state.sel ? ' sel' : '') + (state.mode === 'survival' && count <= 0 ? ' empty' : '');
    const icon = blockIcon(id);
    const c = document.createElement('canvas'); c.width = c.height = 96;
    c.getContext('2d').drawImage(icon, 0, 0);
    slot.appendChild(c);
    const key = document.createElement('div'); key.className = 'key'; key.textContent = i + 1; slot.appendChild(key);
    if (state.mode === 'survival') {
      const ct = document.createElement('div'); ct.className = 'count'; ct.textContent = count > 0 ? count : '';
      slot.appendChild(ct);
    }
    slot.title = BLOCKS[id].name;
    slot.addEventListener('pointerdown', e => { e.preventDefault(); selectSlot(i); });
    bar.appendChild(slot);
  });
  $('selectedName').textContent = BLOCKS[selectedBlock()].name +
    (state.mode === 'survival' ? ' × ' + (state.inventory[selectedBlock()] || 0) : '');
  refreshHand();
}
function selectSlot(i) {
  state.sel = ((i % 9) + 9) % 9;
  SND.ui();
  updateHotbar();
}
const RECIPES = [
  { label: 'جذع ← 4 ألواح', cost: { [B.log]: 1 }, gain: { [B.planks]: 4 } },
  { label: 'رمل ← زجاج', cost: { [B.sand]: 1 }, gain: { [B.glass]: 1 } },
  { label: 'حصى مرصوف ← طوب حجري', cost: { [B.cobble]: 2 }, gain: { [B.stoneBrick]: 2 } },
  { label: 'تراب ← طين', cost: { [B.dirt]: 2 }, gain: { [B.clay]: 1 } },
  { label: 'حجر + فحم ← حجر مضيء', cost: { [B.stone]: 1, [B.coal]: 1 }, gain: { [B.glow]: 1 } },
  { label: 'ألواح + رمل ← TNT', cost: { [B.planks]: 2, [B.sand]: 2 }, gain: { [B.tnt]: 1 } },
];
function canCraft(r) {
  if (state.mode === 'creative') return true;
  return Object.entries(r.cost).every(([id, n]) => (state.inventory[id] || 0) >= n);
}
function refreshInventory() {
  $('invTitle').textContent = state.mode === 'creative' ? '🎒 كل البلوكات (Creative)' : '🎒 المخزون';
  const grid = $('invGrid');
  grid.innerHTML = '';
  for (const id of INVENTORY_BLOCKS) {
    const count = state.inventory[id] || 0;
    const btn = document.createElement('button');
    btn.className = 'invItem' + (state.mode === 'survival' && count <= 0 ? ' zero' : '');
    const c = document.createElement('canvas'); c.width = c.height = 96;
    c.getContext('2d').drawImage(blockIcon(id), 0, 0);
    btn.appendChild(c);
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = BLOCKS[id].name; btn.appendChild(nm);
    const ct = document.createElement('span'); ct.className = 'ct';
    ct.textContent = state.mode === 'creative' ? '∞' : '× ' + count;
    btn.appendChild(ct);
    btn.addEventListener('click', () => {
      state.hotbar[state.sel] = id;
      SND.ui(); updateHotbar(); refreshInventory();
      toast('اخترت: ' + BLOCKS[id].name, 1400);
    });
    grid.appendChild(btn);
  }
  const row = $('craftRow');
  row.innerHTML = '';
  for (const r of RECIPES) {
    const btn = document.createElement('button');
    btn.className = 'btn craftBtn';
    btn.textContent = '🔨 ' + r.label;
    btn.disabled = !canCraft(r);
    btn.style.opacity = canCraft(r) ? 1 : .45;
    btn.addEventListener('click', () => {
      if (!canCraft(r)) return;
      if (state.mode === 'survival') for (const [id, n] of Object.entries(r.cost)) state.inventory[id] -= n;
      for (const [id, n] of Object.entries(r.gain)) giveItem(+id, n);
      SND.craft();
      updateHotbar(); refreshInventory(); persistSoon();
    });
    row.appendChild(btn);
  }
  $('appleCount').textContent = state.apples;
}
function openInventory() {
  refreshInventory();
  $('inventory').classList.remove('hidden');
  document.exitPointerLock && document.exitPointerLock();
}
function closeInventory() {
  $('inventory').classList.add('hidden');
  if (state.playing && !isTouch) canvas.requestPointerLock && canvas.requestPointerLock();
}
function openPause() {
  if (!state.playing || state.dead) return;
  state.paused = true;
  $('pauseInfo').textContent = (state.mode === 'survival' ? 'Survival' : 'Creative') +
    ' • كسرت ' + state.mined + ' بلوك • بنيت ' + state.placed + ' • وحوش ' + state.kills +
    ' • chunks محملة ' + chunks.size;
  $('pause').classList.remove('hidden');
  document.exitPointerLock && document.exitPointerLock();
  persist();
}
function closePause() {
  state.paused = false;
  $('pause').classList.add('hidden');
  if (state.playing && !isTouch) canvas.requestPointerLock && canvas.requestPointerLock();
}
function syncSettingsUI() {
  $('viewSel').value = String(settings.view);
  $('qualitySel').value = settings.quality;
  $('shadowChk').checked = settings.shadows;
  $('sensRange').value = Math.round(settings.sens * 100);
  $('volRange').value = Math.round(settings.vol * 100);
  $('soundChk').checked = settings.sound;
  $('mapChk').checked = settings.map;
}
function bindSettings() {
  $('viewSel').addEventListener('change', e => {
    settings.view = +e.target.value; saveSettings();
    lastPlayerChunk = null; updateStreaming(true);
    toast('مسافة الرؤية: ' + settings.view + ' chunks');
  });
  $('qualitySel').addEventListener('change', e => { settings.quality = e.target.value; saveSettings(); applyQuality(); });
  $('shadowChk').addEventListener('change', e => { settings.shadows = e.target.checked; saveSettings(); applyQuality(); });
  $('sensRange').addEventListener('input', e => { settings.sens = +e.target.value / 100; saveSettings(); });
  $('volRange').addEventListener('input', e => {
    settings.vol = +e.target.value / 100; saveSettings();
    if (masterGain) masterGain.gain.value = settings.sound ? settings.vol : 0;
  });
  $('soundChk').addEventListener('change', e => {
    settings.sound = e.target.checked; saveSettings();
    if (masterGain) masterGain.gain.value = settings.sound ? settings.vol : 0;
  });
  $('mapChk').addEventListener('change', e => {
    settings.map = e.target.checked; saveSettings();
    $('minimap').style.display = settings.map ? 'block' : 'none';
    $('compass').style.display = settings.map ? 'block' : 'none';
  });
  $('settingsBtn').addEventListener('click', () => { initAudio(); SND.ui(); syncSettingsUI(); $('settings').classList.remove('hidden'); });
  $('pauseSettingsBtn').addEventListener('click', () => { SND.ui(); syncSettingsUI(); $('settings').classList.remove('hidden'); });
  $('closeSettings').addEventListener('click', () => { SND.ui(); $('settings').classList.add('hidden'); });
}

/* ---------------- Input ---------------- */
function bindInput() {
  addEventListener('keydown', e => {
    keys[e.code] = true;
    if (!state.playing) return;
    if (e.code.startsWith('Digit')) selectSlot(+e.code.slice(5) - 1);
    if (e.code === 'KeyE') { $('inventory').classList.contains('hidden') ? openInventory() : closeInventory(); }
    if (e.code === 'KeyF' && state.mode === 'creative') toggleFly();
    if (e.code === 'Escape') {
      if (!$('inventory').classList.contains('hidden')) closeInventory();
      else if (!$('settings').classList.contains('hidden')) $('settings').classList.add('hidden');
      else state.paused ? closePause() : openPause();
    }
    if (e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', e => keys[e.code] = false);
  canvas.addEventListener('click', () => {
    initAudio();
    if (state.playing && !state.paused && !isTouch && document.pointerLockElement !== canvas)
      canvas.requestPointerLock && canvas.requestPointerLock();
  });
  document.addEventListener('mousemove', e => {
    if (document.pointerLockElement !== canvas || !state.playing || state.paused) return;
    player.yaw -= e.movementX * .0023 * settings.sens;
    player.pitch = clamp(player.pitch - e.movementY * .0023 * settings.sens, -1.55, 1.55);
  });
  canvas.addEventListener('mousedown', e => {
    if (!state.playing || state.paused || state.dead) return;
    initAudio();
    if (e.button === 0) input.breakHeld = true;
    if (e.button === 2) input.placeHeld = true;
  });
  addEventListener('mouseup', e => {
    if (e.button === 0) input.breakHeld = false;
    if (e.button === 2) input.placeHeld = false;
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('wheel', e => {
    if (!state.playing || state.paused) return;
    selectSlot(state.sel + (e.deltaY > 0 ? 1 : -1));
  }, { passive: true });

  // لمس: عصا + نظر بالسحب + أزرار
  const joyBase = $('joyBase'), joyKnob = $('joyKnob');
  let joyId = null, lookId = null, lookLast = null;
  joyBase.addEventListener('touchstart', e => { e.preventDefault(); initAudio(); joyId = e.changedTouches[0].identifier; }, { passive: false });
  addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        const r = joyBase.getBoundingClientRect();
        let dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2);
        const max = r.width / 2 - 8, len = Math.hypot(dx, dy);
        if (len > max) { dx *= max / len; dy *= max / len; }
        joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        joyVec.x = dx / max; joyVec.y = dy / max;
        if (Math.hypot(joyVec.x, joyVec.y) < .14) { joyVec.x = 0; joyVec.y = 0; }
      } else if (t.identifier === lookId && lookLast) {
        player.yaw -= (t.clientX - lookLast.x) * .0052 * settings.sens;
        player.pitch = clamp(player.pitch - (t.clientY - lookLast.y) * .0052 * settings.sens, -1.55, 1.55);
        lookLast = { x: t.clientX, y: t.clientY };
      }
    }
    if (state.playing) e.preventDefault();
  }, { passive: false });
  const endTouch = e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) { joyId = null; joyVec.x = 0; joyVec.y = 0; joyKnob.style.transform = 'translate(-50%,-50%)'; }
      if (t.identifier === lookId) { lookId = null; lookLast = null; }
    }
  };
  addEventListener('touchend', endTouch);
  addEventListener('touchcancel', endTouch);
  canvas.addEventListener('touchstart', e => {
    initAudio();
    for (const t of e.changedTouches) {
      if (lookId === null && t.clientX > innerWidth * .32) { lookId = t.identifier; lookLast = { x: t.clientX, y: t.clientY }; }
    }
  }, { passive: true });
  const hold = (id, prop) => {
    const el = $(id);
    const on = e => { e.preventDefault(); initAudio(); input[prop] = true; el.classList.add('held'); };
    const off = e => { e.preventDefault(); input[prop] = false; el.classList.remove('held'); };
    el.addEventListener('touchstart', on, { passive: false });
    el.addEventListener('touchend', off, { passive: false });
    el.addEventListener('touchcancel', off, { passive: false });
    el.addEventListener('mousedown', on);
    el.addEventListener('mouseup', off);
    el.addEventListener('mouseleave', off);
  };
  hold('btnBreak', 'breakHeld');
  hold('btnPlace', 'placeHeld');
  hold('btnJump', 'jumpHeld');
  hold('btnDown', 'downHeld');
  $('btnInv').addEventListener('click', () => { initAudio(); SND.ui(); openInventory(); });
  $('btnPause').addEventListener('click', () => { initAudio(); SND.ui(); openPause(); });
  $('btnFly').addEventListener('click', () => toggleFly());
}
function toggleFly() {
  if (state.mode !== 'creative') return;
  state.flying = !state.flying;
  player.vel.y = 0;
  $('btnDown').classList.toggle('hidden', !state.flying);
  toast(state.flying ? '🕊️ الطيران مفعّل' : '🚶 الطيران مطفأ', 1500);
  SND.ui();
}

/* ---------------- Day cycle / sky / minimap ---------------- */
const DAY_LENGTH = 480; // ثانية للدورة الكاملة
function sunAngle() { return (state.time - .25) * Math.PI * 2; } // .25 ظهر
function daylight() { return clamp(Math.sin(sunAngle()) * 1.6 + .25, 0, 1); }
const C = {
  dayTop: new THREE.Color(0x3d7bd6), dayHor: new THREE.Color(0xc4e2f5),
  nightTop: new THREE.Color(0x060b24), nightHor: new THREE.Color(0x14203c),
  duskHor: new THREE.Color(0xf59a52), fogDay: new THREE.Color(0xa8cdf0), fogNight: new THREE.Color(0x0d1730),
};
const tmpC1 = new THREE.Color(), tmpC2 = new THREE.Color();
function updateSky(dt) {
  if (state.playing && !state.paused) state.time = (state.time + dt / DAY_LENGTH) % 1;
  const ang = sunAngle();
  const sunDir = new THREE.Vector3(Math.cos(ang) * .55, Math.sin(ang), .38).normalize();
  const day = daylight();
  const dusk = clamp(1 - Math.abs(Math.sin(ang)) * 3.2, 0, 1) * (Math.sin(ang) > -.25 ? 1 : 0);
  skyUniforms.topColor.value.copy(C.nightTop).lerp(C.dayTop, day);
  tmpC1.copy(C.nightHor).lerp(C.dayHor, day).lerp(C.duskHor, dusk * .75);
  skyUniforms.horizonColor.value.copy(tmpC1);
  skyUniforms.sunDir.value.copy(sunDir);
  skyUniforms.sunColor.value.setHex(0xfff3c8).lerp(new THREE.Color(0xff8c3a), dusk);
  sky.position.copy(camera.position);
  stars.position.copy(camera.position);
  starMat.opacity = clamp(1 - day * 1.7, 0, .95);
  moon.position.copy(camera.position).addScaledVector(sunDir, -205);
  moon.lookAt(camera.position);
  moon.material.opacity = clamp(1 - day * 1.8, 0, .95);
  sun.position.copy(player.pos).addScaledVector(sunDir, 150);
  sun.target.position.copy(player.pos);
  sun.intensity = .12 + day * 1.85;
  sun.color.setHex(0xfff2d8).lerp(new THREE.Color(0xff9a4d), dusk * .8);
  hemi.intensity = .34 + day * .68;
  ambient.intensity = .1 + day * .1;
  tmpC2.copy(C.fogNight).lerp(C.fogDay, day).lerp(C.duskHor, dusk * .35);
  scene.fog.color.copy(tmpC2);
  const viewDist = (settings.view + .6) * CHUNK;
  scene.fog.near = viewDist * .58;
  scene.fog.far = viewDist * 1.08;
  camera.far = Math.max(520, viewDist * 2.4);
  camera.updateProjectionMatrix();
  waterTex.offset.x = (performance.now() * .000016) % 1;
  waterTex.offset.y = (performance.now() * .000011) % 1;
  // غيوم
  const dummy = new THREE.Object3D();
  const cloudY = 72;
  for (let i = 0; i < CLOUD_N; i++) {
    const cl = clouds[i];
    cl.x += dt * cl.s * 1.1;
    let rx = cl.x - player.pos.x, rz = cl.z - player.pos.z;
    rx = ((rx + 200) % 400 + 400) % 400 - 200;
    rz = ((rz + 200) % 400 + 400) % 400 - 200;
    dummy.position.set(player.pos.x + rx, cloudY, player.pos.z + rz);
    dummy.scale.set(cl.w, 1.15, cl.d);
    dummy.rotation.y = 0;
    dummy.updateMatrix();
    cloudMesh.setMatrixAt(i, dummy.matrix);
  }
  cloudMesh.instanceMatrix.needsUpdate = true;
  cloudMesh.material.opacity = .12 + day * .42;
  cloudMesh.material.color.setScalar(.32 + day * .68);
  return day;
}
let minimapTimer = 0;
function updateMinimap(dt) {
  if (!settings.map) return;
  minimapTimer -= dt;
  if (minimapTimer > 0) return;
  minimapTimer = .45;
  const c = $('minimap'), g = c.getContext('2d');
  const S = 56; // بلوك حول اللاعب
  const img = g.createImageData(S, S);
  const px = Math.floor(player.pos.x), pz = Math.floor(player.pos.z);
  const colors = { grass:[95,174,63], sand:[227,213,155], water:[46,111,216], snow:[244,251,251],
    stone:[125,125,125], leaves:[61,125,40], log:[107,79,42], dirt:[138,95,60], planks:[169,130,79] };
  for (let dz = 0; dz < S; dz++) for (let dx = 0; dx < S; dx++) {
    const x = px + dx - S / 2, z = pz + dz - S / 2;
    const h = heightAt(x, z);
    const biome = biomeAt(x, z);
    let col;
    if (h < SEA) col = colors.water;
    else if (h <= SEA + 1 || biome === 'desert') col = colors.sand;
    else if (biome === 'snow' || h >= 40) col = colors.snow;
    else if (h >= 34) col = colors.stone;
    else col = biome === 'forest' ? colors.leaves : colors.grass;
    const shade = clamp(.75 + (h - 22) * .018, .55, 1.25);
    const i = (dz * S + dx) * 4;
    img.data[i] = col[0] * shade; img.data[i + 1] = col[1] * shade; img.data[i + 2] = col[2] * shade; img.data[i + 3] = 235;
  }
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = S;
  tmp.getContext('2d').putImageData(img, 0, 0);
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, c.width, c.height);
  g.drawImage(tmp, 0, 0, c.width, c.height);
  // اللاعب + اتجاهه
  const cx = c.width / 2, cy = c.height / 2;
  g.save(); g.translate(cx, cy); g.rotate(-player.yaw);
  g.fillStyle = '#fff'; g.strokeStyle = '#123'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(-6, 7); g.closePath(); g.fill(); g.stroke();
  g.restore();
  const dirs = ['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'];
  const heading = ((Math.atan2(-Math.sin(player.yaw), Math.cos(player.yaw)) / Math.PI * 4) % 8 + 8) % 8;
  $('compass').textContent = '🧭 ' + dirs[Math.round(heading) % 8];
}

/* ---------------- Game flow ---------------- */
function setMode(mode) {
  state.mode = mode;
  if (mode === 'creative') { state.health = 20; state.hunger = 20; }
  else { state.flying = false; $('btnDown').classList.add('hidden'); }
  $('modeBadge').textContent = mode === 'survival' ? '❤️ Survival' : '🕊️ Creative';
  $('btnFly').classList.toggle('hidden', mode !== 'creative');
  updateVitals(); updateHotbar();
}
function restoreSave() {
  if (!saveData) return false;
  state.mode = saveData.mode || 'survival';
  state.time = saveData.time ?? .32;
  if (saveData.pos) player.pos.set(saveData.pos[0], saveData.pos[1], saveData.pos[2]);
  player.yaw = saveData.yaw ?? player.yaw;
  player.pitch = saveData.pitch ?? player.pitch;
  state.health = saveData.health ?? 20;
  state.hunger = saveData.hunger ?? 20;
  state.apples = saveData.apples || 0;
  state.inventory = saveData.inventory || {};
  if (saveData.hotbar) state.hotbar = saveData.hotbar;
  state.sel = saveData.sel || 0;
  state.achievements = saveData.achievements || {};
  state.kills = saveData.kills || 0;
  state.mined = saveData.mined || 0;
  state.placed = saveData.placed || 0;
  return true;
}
async function ensureChunksAround(radius, onProgress) {
  updateStreaming(true);
  let guard = 0;
  while (guard++ < 600) {
    processBuildQueue(26);
    const { ready, total } = chunksReadyAround(radius);
    if (onProgress) onProgress(ready / total);
    if (ready >= total && buildQueue.length === 0) break;
    if (ready >= total && radius < settings.view) {
      // يكفي القريب للبدء، الباقي يتدفق أثناء اللعب
      if (ready >= total) break;
    }
    await new Promise(r => requestAnimationFrame(r));
  }
}
async function startGame(mode, fresh = false) {
  initAudio();
  if (fresh) {
    seed = (Math.random() * 1e9) | 0;
    edits = {}; saveData = null;
    localStorage.removeItem(SAVE_KEY);
    for (const ch of chunks.values()) for (const m of ch.meshes) { scene.remove(m); m.geometry.dispose(); }
    chunks.clear(); buildQueue = []; queued.clear(); lastPlayerChunk = null;
    Object.assign(state, { health: 20, hunger: 20, apples: 0, inventory: {}, achievements: {}, kills: 0, mined: 0, placed: 0, time: .32 });
    const s = findSpawnY(SPAWN.x, SPAWN.z);
    player.pos.set(s.x, s.y, s.z); player.vel.set(0, 0, 0);
    player.yaw = Math.PI * .8; player.pitch = -.06;
  }
  setMode(mode);
  $('menu').classList.add('hidden');
  $('loading').style.display = 'flex';
  $('loadText').textContent = '⏳ جارٍ توليد العالم حولك…';
  await ensureChunksAround(Math.min(2, settings.view), p => {
    $('loadFill').style.width = Math.round(p * 100) + '%';
  });
  // تأكد أن اللاعب لا يعلق داخل بلوك
  if (collides(player.pos)) {
    const s = findSpawnY(player.pos.x, player.pos.z);
    player.pos.set(s.x, Math.max(player.pos.y, s.y), s.z);
  }
  $('loading').style.display = 'none';
  $('hud').classList.remove('hidden');
  state.playing = true; state.paused = false; state.dead = false;
  updateVitals(); updateHotbar();
  $('seedLine').textContent = 'Seed: ' + seed;
  if (!isTouch) canvas.requestPointerLock && canvas.requestPointerLock();
  toast(mode === 'survival' ? '❤️ Survival — اكسر بلوكاً لتبدأ!' : '🕊️ Creative — اضغط F للطيران', 3200);
  persist();
}
function bindMenu() {
  $('playSurvival').addEventListener('click', () => startGame('survival', !saveData));
  $('playCreative').addEventListener('click', () => startGame('creative', !saveData));
  $('continueBtn').addEventListener('click', () => startGame(state.mode, false));
  $('newWorldBtn').addEventListener('click', () => {
    if (saveData && !confirm('عالم جديد سيمسح عالمك المحفوظ الحالي. متأكد؟')) return;
    startGame(state.mode, true);
  });
  $('closeInv').addEventListener('click', closeInventory);
  $('eatBtn').addEventListener('click', () => {
    if (state.apples <= 0) { toast('ما عندك تفاح — اكسر أوراق شجر'); return; }
    if (state.hunger >= 20 && state.health >= 20) { toast('شبعان وصحتك كاملة'); return; }
    state.apples--;
    addHunger(6);
    state.health = clamp(state.health + 2, 0, 20);
    SND.eat(); updateVitals(); refreshInventory(); persistSoon();
  });
  $('resumeBtn').addEventListener('click', closePause);
  $('switchModeBtn').addEventListener('click', () => {
    setMode(state.mode === 'survival' ? 'creative' : 'survival');
    toast('الوضع الآن: ' + (state.mode === 'survival' ? 'Survival ❤️' : 'Creative 🕊️'));
    closePause(); persistSoon();
  });
  $('saveBtn').addEventListener('click', () => { persist(); toast('💾 حُفظ العالم'); SND.ui(); });
  $('sleepBtn').addEventListener('click', () => {
    if (daylight() > .25) { toast('النوم ليلاً فقط 🌙'); return; }
    state.time = .30;
    state.health = clamp(state.health + 6, 0, 20);
    addHunger(-2);
    for (const m of mobs) scene.remove(m.mesh);
    mobs.length = 0;
    unlock('slept', '🌙 إنجاز: نجوت من ليلة');
    toast('☀️ صباح الخير! نمت وارتحت');
    updateVitals(); closePause(); persistSoon();
  });
  $('respawnBtn').addEventListener('click', async () => {
    const s = findSpawnY(SPAWN.x, SPAWN.z);
    player.pos.set(s.x, s.y + 1, s.z); player.vel.set(0, 0, 0);
    lastPlayerChunk = null; updateStreaming(true);
    closePause();
    toast('🏠 عدت لنقطة البداية');
  });
  $('quitBtn').addEventListener('click', () => {
    persist();
    state.playing = false; state.paused = false;
    $('pause').classList.add('hidden');
    $('hud').classList.add('hidden');
    $('menu').classList.remove('hidden');
    if (saveData || true) $('continueBtn').classList.remove('hidden');
    document.exitPointerLock && document.exitPointerLock();
  });
  $('reviveBtn').addEventListener('click', () => {
    state.dead = false; state.health = 20; state.hunger = 16;
    const s = findSpawnY(SPAWN.x, SPAWN.z);
    player.pos.set(s.x, s.y + 1, s.z); player.vel.set(0, 0, 0);
    lastPlayerChunk = null; updateStreaming(true);
    $('death').classList.add('hidden');
    updateVitals(); persistSoon();
    if (!isTouch) canvas.requestPointerLock && canvas.requestPointerLock();
  });
}

/* ---------------- Main loop ---------------- */
let lastT = performance.now(), fpsAcc = 0, fpsN = 0, fpsShown = 0, ambientTimer = 6, hungerTimer = 0, autosaveTimer = 20;
let menuOrbit = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - lastT) / 1000, 0, .05);
  lastT = now;
  fpsAcc += dt; fpsN++;
  if (fpsAcc >= .5) { fpsShown = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
  const day = updateSky(state.paused ? 0 : dt);
  const isNight = day < .22;
  if (!state.playing) {
    // كاميرا سينمائية خلف القائمة
    menuOrbit += dt * .07;
    const cx = player.pos.x + Math.cos(menuOrbit) * 26;
    const cz = player.pos.z + Math.sin(menuOrbit) * 26;
    camera.position.set(cx, player.pos.y + 13, cz);
    camera.lookAt(player.pos.x, player.pos.y + 2, player.pos.z);
    handGroup.visible = false;
    processBuildQueue(10);
  } else {
    handGroup.visible = true;
    if (!state.paused && !state.dead) {
      movePlayer(dt);
      updateActions(dt);
      updateMobs(dt, isNight);
      // TNT
      for (let i = tntFuses.length - 1; i >= 0; i--) {
        tntFuses[i].t -= dt;
        if (Math.random() < .6) spawnParticles(tntFuses[i].x + .5, tntFuses[i].y + 1.1, tntFuses[i].z + .5, B.glow, 2, 1);
        if (tntFuses[i].t <= 0) { const f = tntFuses.splice(i, 1)[0]; explode(f.x, f.y, f.z); }
      }
      // جوع وتجدد
      if (state.mode === 'survival') {
        hungerTimer += dt;
        if (hungerTimer > 14) {
          hungerTimer = 0;
          addHunger(-.5);
          if (state.hunger >= 16 && state.health < 20) { state.health = clamp(state.health + 1, 0, 20); updateVitals(); }
          if (state.hunger <= 0) damage(1, 'جوع');
        }
      }
      autosaveTimer -= dt;
      if (autosaveTimer <= 0) { autosaveTimer = 20; persist(); }
      ambientTimer -= dt;
      if (ambientTimer <= 0) {
        ambientTimer = 5 + Math.random() * 9;
        if (day > .5) SND.bird(); else if (isNight) SND.cricket();
      }
    }
    updateStreaming();
    processBuildQueue(7);
    updateParticles(dt);
    // كاميرا + اهتزاز مشي + يد
    const bobY = Math.sin(player.bobPhase * 2) * .045 * (player.onGround ? 1 : 0);
    const bobX = Math.cos(player.bobPhase) * .03 * (player.onGround ? 1 : 0);
    camera.position.set(
      player.pos.x + Math.cos(player.yaw) * bobX,
      player.pos.y + EYE + bobY,
      player.pos.z - Math.sin(player.yaw) * bobX);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    camera.rotation.z = Math.sin(player.bobPhase) * .004;
    swingT = Math.max(0, swingT - dt * 5.2);
    const sw = Math.sin(swingT * Math.PI);
    handCube.position.set(.52 - sw * .1, -.48 + sw * .09, -.88 - sw * .2);
    handCube.rotation.set(.4 - sw * 1.15, -.6, .1);
    arm.rotation.x = .5 - sw * .9;
    $('waterTint').classList.toggle('hidden', !player.headInWater);
    // HUD نصي
    const hour = Math.floor(((state.time + .25) % 1) * 24);
    $('clock').textContent = (isNight ? '🌙 ليل' : day < .55 ? '🌅 ' + (state.time < .5 ? 'شروق' : 'غروب') : '☀️ نهار') +
      ' ' + String(hour).padStart(2, '0') + ':00';
    $('pos').textContent = `X ${Math.floor(player.pos.x)}  Y ${Math.floor(player.pos.y)}  Z ${Math.floor(player.pos.z)}  •  ${fpsShown} FPS  •  ⛏ ${chunks.size}`;
    updateMinimap(dt);
  }
  renderer.render(scene, camera);
}

/* ---------------- Init ---------------- */
async function init() {
  applyQuality();
  bindSettings(); bindInput(); bindMenu(); syncSettingsUI();
  $('minimap').style.display = settings.map ? 'block' : 'none';
  $('compass').style.display = settings.map ? 'block' : 'none';
  const hadSave = restoreSave();
  if (!hadSave) {
    const s = findSpawnY(SPAWN.x, SPAWN.z);
    player.pos.set(s.x, s.y, s.z);
  }
  setMode(state.mode);
  $('seedLine').textContent = 'Seed: ' + seed;
  if (hadSave) $('continueBtn').classList.remove('hidden');
  updateStreaming(true);
  await ensureChunksAround(Math.min(2, settings.view), p => {
    $('loadFill').style.width = Math.round(p * 100) + '%';
  });
  if (collides(player.pos)) {
    const s = findSpawnY(player.pos.x, player.pos.z);
    player.pos.y = Math.max(player.pos.y, s.y);
  }
  $('loading').style.display = 'none';
  requestAnimationFrame(frame);
  // خطافات اختبار
  window.__BC = {
    state, player, chunks, stats, settings, getBlock, setBlock, heightAt, biomeAt,
    startGame, raycast, explode, spawnMob, mobs, persist, input,
    teleport(x, y, z) { player.pos.set(x, y, z); player.vel.set(0, 0, 0); lastPlayerChunk = null; updateStreaming(true); },
    get seed() { return seed; },
    queueLength: () => buildQueue.length,
    get breakProgress() { return breakProgress; },
  };
  const params = new URLSearchParams(location.search);
  if (params.has('autostart')) startGame(params.get('autostart') === 'creative' ? 'creative' : 'survival', params.has('fresh'));
}
init();

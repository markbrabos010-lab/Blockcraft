import * as THREE from './three.module.js';

/* ============================================================
   BlockCraft — لعبة بلوكات ثلاثية الأبعاد في المتصفح
   عالم فوكسل مولّد إجرائياً + Survival / Creative
   ============================================================ */

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------------- البلوكات والخامات ---------------- */
// tiles: [top, bottom, side]
const T = { GRASS_TOP:0, GRASS_SIDE:1, DIRT:2, STONE:3, LOG_SIDE:4, LOG_TOP:5, LEAVES:6,
  SAND:7, PLANKS:8, GLASS:9, BRICK:10, SNOW:11, GOLD:12, DIAMOND:13, BEDROCK:14,
  COBBLE:15, WATER:16, GLOW:17, STONEBRICK:18, GRAVEL:19, CLAY:20, TNT:21, BOOK:22, ICE:23 };
const ATLAS_COLS = 8, ATLAS_ROWS = 4, TILE_PX = 32;

const BLOCKS = {
  1:  { name:'عشب',        tiles:[T.GRASS_TOP,T.DIRT,T.GRASS_SIDE], hard:0.45, drop:2 },
  2:  { name:'تراب',       tiles:[T.DIRT,T.DIRT,T.DIRT],            hard:0.4 },
  3:  { name:'حجر',        tiles:[T.STONE,T.STONE,T.STONE],         hard:1.4, drop:15 },
  4:  { name:'جذع خشب',    tiles:[T.LOG_TOP,T.LOG_TOP,T.LOG_SIDE],  hard:0.9 },
  5:  { name:'أوراق شجر',  tiles:[T.LEAVES,T.LEAVES,T.LEAVES],      hard:0.15, cutout:true },
  6:  { name:'رمل',        tiles:[T.SAND,T.SAND,T.SAND],            hard:0.4 },
  7:  { name:'ألواح خشب',  tiles:[T.PLANKS,T.PLANKS,T.PLANKS],      hard:0.8 },
  8:  { name:'زجاج',       tiles:[T.GLASS,T.GLASS,T.GLASS],         hard:0.25, glass:true, drop:0 },
  9:  { name:'طوب أحمر',   tiles:[T.BRICK,T.BRICK,T.BRICK],         hard:1.2 },
  10: { name:'ثلج',        tiles:[T.SNOW,T.SNOW,T.SNOW],            hard:0.3 },
  11: { name:'خام ذهب',    tiles:[T.GOLD,T.GOLD,T.GOLD],            hard:2.2 },
  12: { name:'خام ألماس',  tiles:[T.DIAMOND,T.DIAMOND,T.DIAMOND],   hard:2.6 },
  13: { name:'صخر الأساس', tiles:[T.BEDROCK,T.BEDROCK,T.BEDROCK],   hard:Infinity },
  14: { name:'ماء',        tiles:[T.WATER,T.WATER,T.WATER],         hard:Infinity, water:true },
  15: { name:'حصى مرصوف',  tiles:[T.COBBLE,T.COBBLE,T.COBBLE],      hard:1.3 },
  16: { name:'حجر مضيء',   tiles:[T.GLOW,T.GLOW,T.GLOW],            hard:0.7 },
  17: { name:'طوب حجري',   tiles:[T.STONEBRICK,T.STONEBRICK,T.STONEBRICK], hard:1.4 },
  18: { name:'حصى',        tiles:[T.GRAVEL,T.GRAVEL,T.GRAVEL],      hard:0.45 },
  19: { name:'طين أزرق',   tiles:[T.CLAY,T.CLAY,T.CLAY],            hard:0.6 },
  20: { name:'تي إن تي',   tiles:[T.TNT,T.TNT,T.TNT],               hard:0.4 },
  21: { name:'رف كتب',     tiles:[T.PLANKS,T.PLANKS,T.BOOK],        hard:0.9 },
  22: { name:'جليد',       tiles:[T.ICE,T.ICE,T.ICE],               hard:0.5, glass:true },
};
const PICKABLE = [1,2,3,15,17,7,4,5,6,8,9,10,22,16,11,12,18,19,20,21];
const isOpaque = t => t !== 0 && !BLOCKS[t].glass && !BLOCKS[t].cutout && !BLOCKS[t].water;
const isSolid  = t => t !== 0 && !BLOCKS[t].water;

/* خامات مولّدة برمجياً على Canvas (بدون أي أصول خارجية) */
function mulberry(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

function makeAtlas(){
  const c = document.createElement('canvas');
  c.width = ATLAS_COLS*TILE_PX; c.height = ATLAS_ROWS*TILE_PX;
  const g = c.getContext('2d');
  const px = (tile,x,y,col)=>{ const ox=(tile%ATLAS_COLS)*TILE_PX, oy=Math.floor(tile/ATLAS_COLS)*TILE_PX;
    g.fillStyle=col; g.fillRect(ox+x*2, oy+y*2, 2, 2); };
  const fillNoise = (tile, colors, seed)=>{
    const rnd = mulberry(seed);
    for(let y=0;y<16;y++) for(let x=0;x<16;x++)
      px(tile,x,y,colors[Math.floor(rnd()*colors.length)]);
  };
  fillNoise(T.GRASS_TOP, ['#5fae3f','#67bb47','#55a038','#6fc453','#4f9834'], 11);
  fillNoise(T.DIRT, ['#8a5f3c','#7d5533','#96683f','#75502e','#a06b42'], 22);
  // جانب العشب: تراب مع شريط عشب متعرج فوق
  fillNoise(T.GRASS_SIDE, ['#8a5f3c','#7d5533','#96683f','#75502e'], 33);
  { const rnd=mulberry(34);
    for(let x=0;x<16;x++){ const d=3+Math.floor(rnd()*3);
      for(let y=0;y<d;y++) px(T.GRASS_SIDE,x,y,['#5fae3f','#67bb47','#55a038'][Math.floor(rnd()*3)]); } }
  fillNoise(T.STONE, ['#7d7d7d','#747474','#868686','#6e6e6e','#7a7a7a'], 44);
  fillNoise(T.SAND, ['#e3d9a3','#ddd096','#eae0ae','#d6c88c'], 55);
  fillNoise(T.SNOW, ['#f4fbfb','#eaf4f4','#ffffff','#e2eeee'], 66);
  fillNoise(T.GRAVEL, ['#8d8580','#6f6864','#a39a94','#7c746f','#5d5753'], 77);
  fillNoise(T.CLAY, ['#7d8fa8','#71839c','#8a9cb5','#687a92'], 88);
  fillNoise(T.BEDROCK, ['#3a3a3a','#2b2b2b','#4a4a4a','#222','#555'], 99);
  // جذع: خطوط عمودية
  { const rnd=mulberry(111);
    for(let x=0;x<16;x++){ const base=['#6b4f2a','#5d4423','#77572f'][x%3];
      for(let y=0;y<16;y++) px(T.LOG_SIDE,x,y, rnd()<0.18?'#4c3719':base); } }
  // مقطع الجذع: حلقات
  for(let y=0;y<16;y++) for(let x=0;x<16;x++){
    const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));
    px(T.LOG_TOP,x,y, Math.floor(d)%2? '#b08d4f':'#8a6a38'); }
  // أوراق: أخضر غامق مع ثقوب شفافة
  { const rnd=mulberry(122);
    for(let y=0;y<16;y++) for(let x=0;x<16;x++){
      if(rnd()<0.14) continue;
      px(T.LEAVES,x,y,['#2f6b1e','#387a24','#285c1a','#418c2b'][Math.floor(rnd()*4)]); } }
  // ألواح
  { const rnd=mulberry(133);
    for(let y=0;y<16;y++) for(let x=0;x<16;x++){
      let col=['#b08d4f','#a98347','#bb9757'][Math.floor(rnd()*3)];
      if(y%4===3) col='#7d5f30';
      if((x===((Math.floor(y/4)*5)%16)) && y%4!==3) col='#7d5f30';
      px(T.PLANKS,x,y,col); } }
  // زجاج: إطار + لمعة
  { const ox=(T.GLASS%ATLAS_COLS)*TILE_PX, oy=Math.floor(T.GLASS/ATLAS_COLS)*TILE_PX;
    g.clearRect(ox,oy,TILE_PX,TILE_PX);
    g.fillStyle='rgba(210,240,250,0.16)'; g.fillRect(ox,oy,TILE_PX,TILE_PX);
    for(let i=0;i<16;i++){ px(T.GLASS,i,0,'#dff4fa'); px(T.GLASS,i,15,'#dff4fa');
      px(T.GLASS,0,i,'#dff4fa'); px(T.GLASS,15,i,'#dff4fa'); }
    for(let i=0;i<5;i++){ px(T.GLASS,3+i,10-i,'rgba(255,255,255,0.85)'); px(T.GLASS,8+i,12-i,'rgba(255,255,255,0.6)'); } }
  // طوب أحمر
  { const rnd=mulberry(144);
    for(let y=0;y<16;y++) for(let x=0;x<16;x++){
      const row=Math.floor(y/4), off=(row%2)*4;
      let col=['#9c4a38','#a85440','#8f4232'][Math.floor(rnd()*3)];
      if(y%4===3 || (x+off)%8===7) col='#c9bcb4';
      px(T.BRICK,x,y,col); } }
  // طوب حجري
  { const rnd=mulberry(155);
    for(let y=0;y<16;y++) for(let x=0;x<16;x++){
      const row=Math.floor(y/4), off=(row%2)*4;
      let col=['#7d7d7d','#747474','#868686'][Math.floor(rnd()*3)];
      if(y%4===3 || (x+off)%8===7) col='#565656';
      px(T.STONEBRICK,x,y,col); } }
  // حصى مرصوف: خلايا
  { const rnd=mulberry(166);
    for(let y=0;y<16;y++) for(let x=0;x<16;x++){
      const cell=(Math.floor(x/4)+Math.floor(y/4)*7)%5;
      let col=['#7a7a7a','#6e6e6e','#858585','#747474','#8c8c8c'][cell];
      if(x%4===0||y%4===0) col='#4f4f4f';
      if(rnd()<0.1) col='#999';
      px(T.COBBLE,x,y,col); } }
  // خامات معدنية على حجر
  const ore=(tile,cols,seed)=>{ fillNoise(tile,['#7d7d7d','#747474','#868686','#6e6e6e'],seed);
    const rnd=mulberry(seed+1);
    for(let i=0;i<7;i++){ const x=1+Math.floor(rnd()*13), y=1+Math.floor(rnd()*13);
      px(tile,x,y,cols[0]); px(tile,x+1,y,cols[1]); px(tile,x,y+1,cols[1]); px(tile,x+1,y+1,cols[0]); } };
  ore(T.GOLD,['#f7d038','#e8b820'],177);
  ore(T.DIAMOND,['#5ff2e0','#2fd8c4'],188);
  // حجر مضيء
  { const rnd=mulberry(199);
    for(let y=0;y<16;y++) for(let x=0;x<16;x++)
      px(T.GLOW,x,y, rnd()<0.4? ['#f7c948','#ffd970','#e8a820'][Math.floor(rnd()*3)] : '#8a6a30'); }
  // ماء
  { const rnd=mulberry(210);
    for(let y=0;y<16;y++) for(let x=0;x<16;x++)
      px(T.WATER,x,y, (y%5===0&&rnd()<0.6)? '#4d8fe8' : ['#2f6fd0','#3578da','#2a66c4'][Math.floor(rnd()*3)]); }
  // TNT
  { for(let y=0;y<16;y++) for(let x=0;x<16;x++){
      let col = (y>=6&&y<=9)? '#e8e0d0' : '#c83c28';
      if(y===5||y===10) col='#8f2415';
      px(T.TNT,x,y,col); }
    const letters=[[2,7],[3,7],[2,8],[6,7],[7,7],[6,8],[7,8],[11,7],[12,7],[11,8]];
    letters.forEach(([x,y])=>px(T.TNT,x,y,'#222')); }
  // رف كتب
  { const rnd=mulberry(221); const bookCols=['#a83c2e','#2e5da8','#3c8a3c','#c8a028','#7a3ca8','#c86a28'];
    for(let y=0;y<16;y++) for(let x=0;x<16;x++){
      let col;
      if(y<2||y>13||y===7||y===8) col='#8a6a38';
      else col=bookCols[Math.floor(x/2)%bookCols.length];
      if(rnd()<0.08) col='#5d4423';
      px(T.BOOK,x,y,col); } }
  // جليد
  { const rnd=mulberry(232);
    for(let y=0;y<16;y++) for(let x=0;x<16;x++)
      px(T.ICE,x,y, rnd()<0.12? '#ffffff' : ['#a8d8f0','#9fd0ea','#b5e0f5'][Math.floor(rnd()*3)]); }

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return { canvas:c, tex };
}

/* ---------------- العالم ---------------- */
const SIZE = 64, MAXY = 40, SEA = 10, CHUNK = 16;
let seed = 12345;
let world = new Map();       // "x,y,z" -> type
let edits = {};              // تعديلات اللاعب للحفظ
const key = (x,y,z)=> x+','+y+','+z;
const getBlock = (x,y,z)=> world.get(key(x,y,z)) || 0;
function setBlockRaw(x,y,z,t){ if(t) world.set(key(x,y,z),t); else world.delete(key(x,y,z)); }

function hash2(x,z,s){ let h = Math.sin(x*127.1 + z*311.7 + s*74.7)*43758.5453; return h - Math.floor(h); }
function smoothNoise(x,z,s){
  const xi=Math.floor(x), zi=Math.floor(z), xf=x-xi, zf=z-zi;
  const u=xf*xf*(3-2*xf), v=zf*zf*(3-2*zf);
  return lerp( lerp(hash2(xi,zi,s),hash2(xi+1,zi,s),u),
               lerp(hash2(xi,zi+1,s),hash2(xi+1,zi+1,s),u), v );
}
function terrainHeight(x,z){
  let h = 11
    + smoothNoise(x/18, z/18, seed)*7
    + smoothNoise(x/7,  z/7,  seed+9)*3
    + smoothNoise(x/3,  z/3,  seed+21)*1.2;
  // جبل في زاوية
  const dx=x-10, dz=z-12, d=Math.sqrt(dx*dx+dz*dz);
  if(d<16) h += (16-d)*0.55;
  // بحيرة في زاوية أخرى
  const lx=x-50, lz=z-48, ld=Math.sqrt(lx*lx+lz*lz);
  if(ld<13) h -= (13-ld)*0.5;
  return Math.max(3, Math.min(30, Math.floor(h)));
}

function generateWorld(newSeed){
  seed = newSeed;
  world = new Map();
  const rnd = mulberry(seed*7+3);
  for(let x=0;x<SIZE;x++) for(let z=0;z<SIZE;z++){
    const h = terrainHeight(x,z);
    const beach = h <= SEA+1;
    const snowy = h >= 24;
    for(let y=0;y<=h;y++){
      let t;
      if(y===0) t=13;                                   // صخر الأساس
      else if(y < h-3){
        t=3;                                            // حجر
        const r = hash2(x*3+y*7, z*5-y*3, seed+55);
        if(y<7 && r>0.986) t=12;                        // ألماس عميق
        else if(y<12 && r>0.972) t=11;                  // ذهب
        else if(r>0.94) t=18;                           // حصى
      }
      else if(y < h) t = beach? 6 : 2;                  // رمل/تراب تحت السطح
      else t = beach? 6 : (snowy? 10 : 1);              // السطح
      setBlockRaw(x,y,z,t);
    }
    for(let y=h+1;y<=SEA;y++) setBlockRaw(x,y,z,14);    // ماء
    if(beach && h===SEA && rnd()<0.12) setBlockRaw(x,h+1,z,19); // طين على الشاطئ
  }
  // أشجار
  for(let i=0;i<58;i++){
    const x=2+Math.floor(rnd()*(SIZE-4)), z=2+Math.floor(rnd()*(SIZE-4));
    const h=terrainHeight(x,z);
    if(h<=SEA+1 || h>=23) continue;
    if(Math.abs(x-SIZE/2)<4 && Math.abs(z-SIZE/2)<4) continue; // بعيد عن البداية
    if(x>34&&x<48&&z>34&&z<47) continue; // بعيد عن الكوخ
    if(getBlock(x,h,z)!==1) continue;
    const trunkH = 4+Math.floor(rnd()*2);
    for(let y=h+1;y<=h+trunkH;y++) setBlockRaw(x,y,z,4);
    for(let dy=trunkH-1;dy<=trunkH+1;dy++){
      const r = dy===trunkH+1? 1 : 2;
      for(let dx=-r;dx<=r;dx++) for(let dz=-r;dz<=r;dz++){
        if(dx===0&&dz===0&&dy<=trunkH) continue;
        if(Math.abs(dx)===r&&Math.abs(dz)===r&&rnd()<0.6) continue;
        const bx=x+dx, by=h+dy, bz=z+dz;
        if(bx>=0&&bx<SIZE&&bz>=0&&bz<SIZE&&!getBlock(bx,by,bz)) setBlockRaw(bx,by,bz,5);
      }
    }
    setBlockRaw(x,h+trunkH+2,z,5);
  }
  buildHut();
  // تطبيق تعديلات محفوظة
  for(const k in edits){
    const [x,y,z]=k.split(',').map(Number);
    setBlockRaw(x,y,z,edits[k]);
  }
}
function buildHut(){
  // كوخ جاهز قرب نقطة البداية
  const hx=38, hz=38, base=terrainHeight(hx+3,hz+2);
  for(let x=hx-1;x<hx+8;x++) for(let z=hz-1;z<hz+7;z++){
    for(let y=base+1;y<base+8;y++) setBlockRaw(x,y,z,0);
    setBlockRaw(x,base,z,7); // أرضية ألواح
    if(getBlock(x,base-1,z)===14||!getBlock(x,base-1,z)) setBlockRaw(x,base-1,z,2);
  }
  for(let x=hx;x<hx+7;x++) for(let z=hz;z<hz+6;z++){
    const edge = x===hx||x===hx+6||z===hz||z===hz+5;
    if(!edge) continue;
    const corner=(x===hx||x===hx+6)&&(z===hz||z===hz+5);
    for(let y=base+1;y<=base+3;y++){
      let t=corner?4:7;
      if(y===base+2 && !corner && (x===hx+3||z===hz+2)) t=8; // نوافذ زجاج
      setBlockRaw(x,y,z,t);
    }
  }
  // باب
  setBlockRaw(hx+3,base+1,hz,0); setBlockRaw(hx+3,base+2,hz,0);
  setBlockRaw(hx+3,base+2,hz,0);
  // سقف متدرج
  for(let x=hx-1;x<hx+8;x++) for(let z=hz-1;z<hz+7;z++) setBlockRaw(x,base+4,z,4);
  for(let x=hx;x<hx+7;x++) for(let z=hz;z<hz+6;z++) setBlockRaw(x,base+5,z,7);
  for(let x=hx+1;x<hx+6;x++) for(let z=hz+1;z<hz+5;z++) setBlockRaw(x,base+6,z,4);
  // داخل الكوخ: حجر مضيء + رف كتب + طاولة ألواح
  setBlockRaw(hx+3,base+3,hz+2,16);
  setBlockRaw(hx+1,base+1,hz+4,21); setBlockRaw(hx+1,base+2,hz+4,21);
  setBlockRaw(hx+5,base+1,hz+4,7);
  setBlockRaw(hx+5,base+1,hz+1,16);
}

function groundY(x,z){
  for(let y=MAXY;y>=0;y--){ const t=getBlock(Math.floor(x),y,Math.floor(z)); if(isSolid(t)) return y+1; }
  return SEA+2;
}

/* ---------------- بناء شبكة الوجوه الظاهرة فقط (Chunks) ---------------- */
const FACES = [
  { dir:[ 1,0,0], shade:0.78, corners:[[1,1,1],[1,1,0],[1,0,1],[1,0,0]] },
  { dir:[-1,0,0], shade:0.78, corners:[[0,1,0],[0,1,1],[0,0,0],[0,0,1]] },
  { dir:[0, 1,0], shade:1.0,  corners:[[0,1,0],[1,1,0],[0,1,1],[1,1,1]], tile:0 },
  { dir:[0,-1,0], shade:0.55, corners:[[0,0,1],[1,0,1],[0,0,0],[1,0,0]], tile:1 },
  { dir:[0,0, 1], shade:0.88, corners:[[0,1,1],[1,1,1],[0,0,1],[1,0,1]] },
  { dir:[0,0,-1], shade:0.66, corners:[[1,1,0],[0,1,0],[1,0,0],[0,0,0]] },
];
function faceVisible(t, n){
  if(n===0) return true;
  if(isOpaque(n)) return false;
  if(BLOCKS[t].water) return !BLOCKS[n].water;
  if(BLOCKS[t].glass) return n!==t;
  if(BLOCKS[t].cutout) return n!==t;
  return true;
}
let scene, atlas, mats;
const chunkMeshes = new Map();
function buildChunk(cx,cz){
  const ck = cx+','+cz;
  const old = chunkMeshes.get(ck);
  if(old){ old.forEach(m=>{ scene.remove(m); m.geometry.dispose(); }); }
  const buckets = { opaque:[], cutout:[], trans:[] };
  const pushFace = (arr,x,y,z,face,tile)=>{
    const col=tile%ATLAS_COLS, row=Math.floor(tile/ATLAS_COLS);
    const u0=col/ATLAS_COLS, v1=1-row/ATLAS_ROWS;
    const du=1/ATLAS_COLS, dv=1/ATLAS_ROWS, ins=0.02;
    const uvs=[[u0+ins*du,v1-ins*dv],[u0+(1-ins)*du,v1-ins*dv],[u0+ins*du,v1-(1-ins)*dv],[u0+(1-ins)*du,v1-(1-ins)*dv]];
    const base=arr.pos.length/3;
    face.corners.forEach((c,i)=>{
      arr.pos.push(x+c[0],y+c[1],z+c[2]);
      arr.norm.push(...face.dir);
      arr.uv.push(uvs[i][0],uvs[i][1]);
      arr.col.push(face.shade,face.shade,face.shade);
    });
    arr.idx.push(base,base+2,base+1, base+1,base+2,base+3);
  };
  for(const name in buckets) buckets[name]={pos:[],norm:[],uv:[],col:[],idx:[]};
  for(let x=cx*CHUNK;x<(cx+1)*CHUNK;x++)
  for(let z=cz*CHUNK;z<(cz+1)*CHUNK;z++)
  for(let y=0;y<MAXY;y++){
    const t=getBlock(x,y,z); if(!t) continue;
    const def=BLOCKS[t];
    const bucket = def.water||def.glass? buckets.trans : def.cutout? buckets.cutout : buckets.opaque;
    for(const face of FACES){
      const n=getBlock(x+face.dir[0],y+face.dir[1],z+face.dir[2]);
      if(!faceVisible(t,n)) continue;
      const tile = def.tiles[face.tile!==undefined? face.tile : 2];
      pushFace(bucket,x,y,z,face,tile);
    }
  }
  const meshes=[];
  const defs=[['opaque',mats.opaque],['cutout',mats.cutout],['trans',mats.trans]];
  for(const [name,mat] of defs){
    const b=buckets[name]; if(!b.idx.length) continue;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(b.norm,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(b.col,3));
    geo.setIndex(b.idx);
    const mesh=new THREE.Mesh(geo,mat);
    mesh.matrixAutoUpdate=false;
    scene.add(mesh); meshes.push(mesh);
  }
  chunkMeshes.set(ck,meshes);
}
function buildAllChunks(){
  for(let cx=0;cx<SIZE/CHUNK;cx++) for(let cz=0;cz<SIZE/CHUNK;cz++) buildChunk(cx,cz);
}
function rebuildAround(x,z){
  const cx=Math.floor(x/CHUNK), cz=Math.floor(z/CHUNK);
  buildChunk(cx,cz);
  if(x%CHUNK===0 && cx>0) buildChunk(cx-1,cz);
  if(x%CHUNK===CHUNK-1 && cx<SIZE/CHUNK-1) buildChunk(cx+1,cz);
  if(z%CHUNK===0 && cz>0) buildChunk(cx,cz-1);
  if(z%CHUNK===CHUNK-1 && cz<SIZE/CHUNK-1) buildChunk(cx,cz+1);
}
function editBlock(x,y,z,t){
  if(x<0||x>=SIZE||z<0||z>=SIZE||y<0||y>=MAXY) return false;
  setBlockRaw(x,y,z,t);
  edits[key(x,y,z)]=t;
  rebuildAround(x,z);
  scheduleSave();
  return true;
}

/* ---------------- اللاعب والفيزياء ---------------- */
const player = {
  pos:new THREE.Vector3(SIZE/2+0.5, 24, SIZE/2+0.5),
  vel:new THREE.Vector3(),
  yaw:Math.PI*0.75, pitch:-0.15,
  onGround:false, flying:false, inWater:false,
  health:20, hunger:20, apples:2,
};
let mode = 'survival';           // 'survival' | 'creative'
let inventory = {};              // type -> count
let hotbar = [1,2,3,7,4,8,9,6,10];
let selSlot = 0;
let dayTime = 0.32;              // 0..1 (0.25=ظهر تقريباً)
const DAY_LENGTH = 480;          // ثانية ليوم كامل

const PW=0.32, PH=1.8, EYE=1.62; // نصف العرض، الطول، ارتفاع العين
function collidesAt(px,py,pz){
  const x0=Math.floor(px-PW), x1=Math.floor(px+PW);
  const y0=Math.floor(py),    y1=Math.floor(py+PH-0.001);
  const z0=Math.floor(pz-PW), z1=Math.floor(pz+PW);
  for(let x=x0;x<=x1;x++) for(let y=y0;y<=y1;y++) for(let z=z0;z<=z1;z++)
    if(isSolid(getBlock(x,y,z))) return true;
  return false;
}
function moveAxis(axis, amount){
  if(!amount) return false;
  player.pos[axis]+=amount;
  if(collidesAt(player.pos.x,player.pos.y,player.pos.z)){
    // ارجع لحد البلوك
    if(axis==='x') player.pos.x = amount>0? Math.floor(player.pos.x+PW)-PW-0.001 : Math.floor(player.pos.x-PW)+1+PW+0.001;
    if(axis==='z') player.pos.z = amount>0? Math.floor(player.pos.z+PW)-PW-0.001 : Math.floor(player.pos.z-PW)+1+PW+0.001;
    if(axis==='y') player.pos.y = amount>0? Math.floor(player.pos.y+PH)-PH-0.001 : Math.floor(player.pos.y)+1;
    if(collidesAt(player.pos.x,player.pos.y,player.pos.z)) player.pos[axis]-=amount; // احتياط
    return true;
  }
  return false;
}
let fallStartY=null, hurtCooldown=0;
function damage(amount, why){
  if(mode==='creative' || hurtCooldown>0 || amount<=0) return;
  player.health-=amount; hurtCooldown=0.6;
  playSound('hurt'); flashDamage();
  if(player.health<=0){ respawn(true); toast('💀 متّ! رجعت لنقطة البداية'); }
  else if(why) toast(why);
  updateVitals();
}
function respawn(died){
  const sx=SIZE/2+0.5, sz=SIZE/2+0.5;
  player.pos.set(sx, groundY(sx,sz)+0.1, sz);
  player.vel.set(0,0,0);
  if(died){ player.health=20; player.hunger=Math.max(player.hunger,14); }
  updateVitals();
}

/* شعاع اختيار البلوك (Voxel DDA) */
function raycastBlock(maxDist=6){
  const origin=new THREE.Vector3(player.pos.x,player.pos.y+EYE,player.pos.z);
  const dir=new THREE.Vector3(
    -Math.sin(player.yaw)*Math.cos(player.pitch),
     Math.sin(player.pitch),
    -Math.cos(player.yaw)*Math.cos(player.pitch)).normalize();
  let x=Math.floor(origin.x), y=Math.floor(origin.y), z=Math.floor(origin.z);
  const stepX=dir.x>0?1:-1, stepY=dir.y>0?1:-1, stepZ=dir.z>0?1:-1;
  const tdx=Math.abs(1/(dir.x||1e-9)), tdy=Math.abs(1/(dir.y||1e-9)), tdz=Math.abs(1/(dir.z||1e-9));
  let tmx=((dir.x>0? x+1-origin.x : origin.x-x))*tdx;
  let tmy=((dir.y>0? y+1-origin.y : origin.y-y))*tdy;
  let tmz=((dir.z>0? z+1-origin.z : origin.z-z))*tdz;
  let nx=0,ny=0,nz=0,t=0;
  for(let i=0;i<128;i++){
    const bt=getBlock(x,y,z);
    if(bt && !BLOCKS[bt].water && t>0)
      return {x,y,z,type:bt,nx,ny,nz,dist:t};
    if(tmx<tmy && tmx<tmz){ x+=stepX; t=tmx; tmx+=tdx; nx=-stepX; ny=0; nz=0; }
    else if(tmy<tmz){ y+=stepY; t=tmy; tmy+=tdy; nx=0; ny=-stepY; nz=0; }
    else { z+=stepZ; t=tmz; tmz+=tdz; nx=0; ny=0; nz=-stepZ; }
    if(t>maxDist) return null;
  }
  return null;
}

/* ---------------- الوحوش (ليلاً) ---------------- */
const mobs=[];
let mobGroup;
function makeMob(x,y,z){
  const g=new THREE.Group();
  const bodyMat=new THREE.MeshLambertMaterial({color:0x3f7a2e});
  const darkMat=new THREE.MeshLambertMaterial({color:0x2c5a20});
  const body=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.9,0.45),bodyMat); body.position.y=1.05;
  const head=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.55,0.55),darkMat); head.position.y=1.8;
  const legL=new THREE.Mesh(new THREE.BoxGeometry(0.28,0.65,0.32),darkMat); legL.position.set(-0.18,0.33,0);
  const legR=legL.clone(); legR.position.x=0.18;
  const armL=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.8,0.28),bodyMat); armL.position.set(-0.48,1.05,0.25); armL.rotation.x=-1.3;
  const armR=armL.clone(); armR.position.x=0.48;
  const eyeMat=new THREE.MeshBasicMaterial({color:0xff2222});
  const eyeL=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.09,0.02),eyeMat); eyeL.position.set(-0.13,1.88,0.29);
  const eyeR=eyeL.clone(); eyeR.position.x=0.13;
  g.add(body,head,legL,legR,armL,armR,eyeL,eyeR);
  g.position.set(x,y,z);
  mobGroup.add(g);
  return {group:g,pos:new THREE.Vector3(x,y,z),vel:new THREE.Vector3(),hp:10,attackCd:0,legL,legR,walkPhase:Math.random()*6};
}
function updateMobs(dt, isNight){
  // توليد ليلاً في Survival فقط
  if(isNight && mode==='survival' && mobs.length<5 && Math.random()<dt*0.25){
    const ang=Math.random()*Math.PI*2, dist=14+Math.random()*10;
    const x=clamp(player.pos.x+Math.cos(ang)*dist,2,SIZE-3);
    const z=clamp(player.pos.z+Math.sin(ang)*dist,2,SIZE-3);
    const y=groundY(x,z);
    if(y>SEA) mobs.push(makeMob(x,y,z));
  }
  for(let i=mobs.length-1;i>=0;i--){
    const m=mobs[i];
    if(!isNight){ // يحترق عند الفجر
      mobGroup.remove(m.group); mobs.splice(i,1);
      toast('☀️ احترقت الوحوش مع شروق الشمس'); continue;
    }
    const dx=player.pos.x-m.pos.x, dz=player.pos.z-m.pos.z;
    const dist=Math.hypot(dx,dz);
    m.vel.y-=22*dt;
    if(dist<18 && dist>0.9){
      const sp=2.1;
      m.vel.x=dx/dist*sp; m.vel.z=dz/dist*sp;
      m.group.rotation.y=Math.atan2(dx,dz);
      m.walkPhase+=dt*7;
      m.legL.rotation.x=Math.sin(m.walkPhase)*0.7;
      m.legR.rotation.x=-Math.sin(m.walkPhase)*0.7;
      // اقفز إذا في بلوك قدامك
      const ahead=getBlock(Math.floor(m.pos.x+dx/dist*0.8),Math.floor(m.pos.y),Math.floor(m.pos.z+dz/dist*0.8));
      const aheadUp=getBlock(Math.floor(m.pos.x+dx/dist*0.8),Math.floor(m.pos.y)+1,Math.floor(m.pos.z+dz/dist*0.8));
      if(isSolid(ahead)&&!isSolid(aheadUp)&&Math.abs(m.vel.y)<0.5) m.vel.y=7.5;
    } else { m.vel.x*=0.8; m.vel.z*=0.8; }
    // حركة مع تصادم بسيط
    const tryMove=(axis,amt)=>{
      m.pos[axis]+=amt;
      const x0=Math.floor(m.pos.x-0.35),x1=Math.floor(m.pos.x+0.35);
      const y0=Math.floor(m.pos.y),y1=Math.floor(m.pos.y+1.9);
      const z0=Math.floor(m.pos.z-0.35),z1=Math.floor(m.pos.z+0.35);
      for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)
        if(isSolid(getBlock(x,y,z))){ m.pos[axis]-=amt; return true; }
      return false;
    };
    tryMove('x',m.vel.x*dt); tryMove('z',m.vel.z*dt);
    if(tryMove('y',m.vel.y*dt)) m.vel.y=0;
    m.pos.x=clamp(m.pos.x,1,SIZE-1); m.pos.z=clamp(m.pos.z,1,SIZE-1);
    if(m.pos.y<1) m.pos.y=groundY(m.pos.x,m.pos.z);
    m.group.position.copy(m.pos);
    m.attackCd-=dt;
    if(dist<1.4 && Math.abs(player.pos.y-m.pos.y)<2 && m.attackCd<=0){
      m.attackCd=1.0; damage(2,'🧟 وحش ضربك! اضربه بزر الكسر');
    }
  }
}
function attackMob(){
  const dir=new THREE.Vector3(-Math.sin(player.yaw)*Math.cos(player.pitch),
    Math.sin(player.pitch),-Math.cos(player.yaw)*Math.cos(player.pitch));
  const eye=new THREE.Vector3(player.pos.x,player.pos.y+EYE,player.pos.z);
  for(let i=mobs.length-1;i>=0;i--){
    const m=mobs[i];
    const to=new THREE.Vector3(m.pos.x-eye.x,(m.pos.y+1)-eye.y,m.pos.z-eye.z);
    if(to.length()<3.6 && to.normalize().dot(dir)>0.75){
      m.hp-=4; playSound('hit');
      m.pos.x+=dir.x*0.7; m.pos.z+=dir.z*0.7; m.vel.y=4;
      if(m.hp<=0){
        mobGroup.remove(m.group); mobs.splice(i,1);
        player.apples+=1; toast('⚔️ قتلت وحشاً! +1 🍎'); playSound('pop'); updateVitals();
      }
      return true;
    }
  }
  return false;
}

/* ---------------- الصوت (WebAudio، بدون ملفات) ---------------- */
let audioCtx=null, soundOn=true;
function playSound(kind){
  if(!soundOn) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext||window.webkitAudioContext)();
    const t=audioCtx.currentTime;
    const osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    const conf={ break:[140,60,0.12,'triangle'], place:[320,240,0.07,'square'],
      pop:[520,880,0.1,'sine'], hurt:[200,90,0.18,'sawtooth'],
      hit:[180,120,0.08,'square'], eat:[300,500,0.15,'sine'],
      click:[600,600,0.04,'sine'] }[kind]||[440,440,0.08,'sine'];
    osc.type=conf[3];
    osc.frequency.setValueAtTime(conf[0]*(0.92+Math.random()*0.16),t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30,conf[1]),t+conf[2]);
    gain.gain.setValueAtTime(0.12,t);
    gain.gain.exponentialRampToValueAtTime(0.001,t+conf[2]);
    osc.start(t); osc.stop(t+conf[2]+0.02);
  }catch(e){/* الصوت اختياري */}
}

/* ---------------- الواجهة ---------------- */
let toastTimer=null;
function toast(msg){
  const el=$('toast'); el.textContent=msg; el.style.opacity=1;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.style.opacity=0,2600);
}
function flashDamage(){
  const el=document.createElement('div');
  el.style.cssText='position:fixed;inset:0;background:rgba(255,0,0,.28);z-index:6;pointer-events:none;transition:opacity .45s';
  document.body.appendChild(el);
  requestAnimationFrame(()=>el.style.opacity=0);
  setTimeout(()=>el.remove(),500);
}
function iconCanvas(type,size=44){
  const c=document.createElement('canvas'); c.width=c.height=size;
  const g=c.getContext('2d'); g.imageSmoothingEnabled=false;
  const tile=BLOCKS[type].tiles[2];
  g.drawImage(atlas.canvas,(tile%ATLAS_COLS)*TILE_PX,Math.floor(tile/ATLAS_COLS)*TILE_PX,TILE_PX,TILE_PX,0,0,size,size);
  return c;
}
function renderHotbar(){
  const bar=$('hotbar'); bar.innerHTML='';
  hotbar.forEach((type,i)=>{
    const d=document.createElement('div');
    d.className='slot'+(i===selSlot?' sel':'');
    const count=inventory[type]||0;
    if(mode==='survival'&&count<=0) d.classList.add('empty');
    d.appendChild(iconCanvas(type,52));
    const c=document.createElement('span'); c.className='count';
    c.textContent = mode==='creative'? '∞' : (count>0? count : '');
    d.appendChild(c);
    d.title=BLOCKS[type].name;
    d.addEventListener('pointerdown',e=>{ e.stopPropagation(); selectSlot(i); });
    bar.appendChild(d);
  });
  updateHand();
  $('selectedName').textContent=BLOCKS[hotbar[selSlot]].name+
    (mode==='survival'? ' × '+(inventory[hotbar[selSlot]]||0) : '');
}
function updateHand(){
  if(!handMesh) return;
  const c=iconCanvas(hotbar[selSlot],64);
  const tex=new THREE.CanvasTexture(c);
  tex.magFilter=THREE.NearestFilter; tex.colorSpace=THREE.SRGBColorSpace;
  if(handMesh.material.map) handMesh.material.map.dispose();
  handMesh.material.map=tex; handMesh.material.needsUpdate=true;
}
function swing(){ swingT=1; }
function selectSlot(i){ selSlot=(i+9)%9; renderHotbar(); playSound('click'); }
function updateVitals(){
  const hearts=$('hearts'), hunger=$('hunger');
  $('vitals').style.display = mode==='creative'? 'none':'flex';
  if(mode==='creative'){ hearts.textContent=''; hunger.textContent=''; }
  else{
    let h=''; for(let i=0;i<10;i++) h+= player.health>= (i+1)*2? '❤️' : player.health===i*2+1? '💔' : '🖤';
    let f=''; for(let i=0;i<10;i++) f+= player.hunger>= (i+1)*2? '🍗' : player.hunger===i*2+1? '🍖' : '🦴';
    hearts.textContent=h; hunger.textContent=f;
  }
  $('appleCount').textContent=player.apples;
}
function renderInventory(){
  $('invTitle').textContent = mode==='creative'? '🎒 اختر أي بلوك (لا نهائي)' : '🎒 مخزونك — اضغط بلوكاً لوضعه في الهوتبـار';
  const grid=$('invGrid'); grid.innerHTML='';
  PICKABLE.forEach(type=>{
    const b=document.createElement('button'); b.className='invItem';
    b.appendChild(iconCanvas(type,44));
    const nm=document.createElement('span'); nm.className='nm'; nm.textContent=BLOCKS[type].name;
    const ct=document.createElement('span'); ct.className='ct';
    ct.textContent = mode==='creative'? '∞' : '× '+(inventory[type]||0);
    b.append(nm,ct);
    b.onclick=()=>{
      hotbar[selSlot]=type; renderHotbar(); playSound('click');
      toast('اخترت: '+BLOCKS[type].name);
      closeInventory();
    };
    grid.appendChild(b);
  });
  renderCrafting();
  updateVitals();
}
const RECIPES=[
  {from:4, fromN:1, to:7, toN:4, label:'جذع ← 4 ألواح'},
  {from:6, fromN:2, to:8, toN:2, label:'2 رمل ← 2 زجاج'},
  {from:15, fromN:4, to:17, toN:4, label:'4 حصى مرصوف ← 4 طوب حجري'},
  {from:2, fromN:4, to:19, toN:2, label:'4 تراب ← 2 طين أزرق'},
];
function renderCrafting(){
  const row=$('craftRow'); row.innerHTML='';
  RECIPES.forEach(r=>{
    const b=document.createElement('button'); b.className='btn craftBtn';
    const can = mode==='creative' || (inventory[r.from]||0)>=r.fromN;
    b.textContent=r.label+(mode==='survival'? ` (عندك ${inventory[r.from]||0})`:'');
    b.disabled=!can; b.style.opacity=can?1:0.45;
    b.onclick=()=>{
      if(mode==='survival'){
        if((inventory[r.from]||0)<r.fromN) return;
        inventory[r.from]-=r.fromN;
      }
      inventory[r.to]=(inventory[r.to]||0)+r.toN;
      playSound('pop'); renderHotbar(); renderInventory(); scheduleSave();
      toast('🔨 صنعت: '+BLOCKS[r.to].name+' × '+r.toN);
    };
    row.appendChild(b);
  });
}

/* ---------------- الحفظ ---------------- */
const SAVE_KEY='blockcraft-save-v1';
let saveTimer=null;
function scheduleSave(){ clearTimeout(saveTimer); saveTimer=setTimeout(saveGame,800); }
function saveGame(){
  try{
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      seed, edits, mode, inventory, hotbar, selSlot, dayTime,
      health:player.health, hunger:player.hunger, apples:player.apples,
      pos:[player.pos.x,player.pos.y,player.pos.z], yaw:player.yaw, pitch:player.pitch,
    }));
  }catch(e){/* التخزين ممتلئ/محظور */}
}
function loadSave(){
  try{ const s=localStorage.getItem(SAVE_KEY); return s? JSON.parse(s):null; }
  catch(e){ return null; }
}
function applySave(s){
  seed=s.seed; edits=s.edits||{}; mode=s.mode||'survival';
  inventory=s.inventory||{}; hotbar=s.hotbar||hotbar; selSlot=s.selSlot||0;
  dayTime=s.dayTime??0.32;
  player.health=s.health??20; player.hunger=s.hunger??20; player.apples=s.apples??2;
  if(s.pos) player.pos.set(...s.pos);
  player.yaw=s.yaw??player.yaw; player.pitch=s.pitch??player.pitch;
}

/* ---------------- كسر ووضع البلوكات ---------------- */
let breakTarget=null, breakProgress=0, placeCooldown=0, breakCooldown=0;
function tryBreak(dt){
  const hit=raycastBlock();
  if(!hit){ breakTarget=null; breakProgress=0; $('breakbar').classList.add('hidden'); return; }
  const t=hit.type;
  if(t===13){ toast('صخر الأساس لا ينكسر!'); breakTarget=null; return; }
  const k=key(hit.x,hit.y,hit.z);
  if(breakTarget!==k){ breakTarget=k; breakProgress=0; }
  if(mode==='creative'){
    if(breakCooldown<=0){ doBreak(hit); breakCooldown=0.22; }
    return;
  }
  breakProgress+=dt/BLOCKS[t].hard;
  $('breakbar').classList.remove('hidden');
  $('breakfill').style.width=Math.min(100,breakProgress*100)+'%';
  if(breakProgress>=1){ doBreak(hit); breakTarget=null; breakProgress=0;
    $('breakbar').classList.add('hidden'); }
}
function doBreak(hit){
  swing();
  const t=hit.type;
  editBlock(hit.x,hit.y,hit.z,0);
  playSound('break');
  spawnParticles(hit.x+0.5,hit.y+0.5,hit.z+0.5,t);
  if(mode==='survival'){
    const drop=BLOCKS[t].drop!==undefined? BLOCKS[t].drop : t;
    achieve('first-break','أول بلوك تكسره!');
      if(t===12) achieve('diamond','وجدت الألماس! 💎');
      if(t===11) achieve('gold','وجدت الذهب!');
      if(drop){ inventory[drop]=(inventory[drop]||0)+1;
      toast('+1 '+BLOCKS[drop].name); }
    if(t===5 && Math.random()<0.22){ player.apples++; toast('🍎 وجدت تفاحة في الأوراق!'); playSound('pop'); }
    if(t===20){ // TNT ينفجر!
      setTimeout(()=>explode(hit.x,hit.y,hit.z),60);
    }
    renderHotbar(); updateVitals();
  } else if(t===20){
    setTimeout(()=>explode(hit.x,hit.y,hit.z),60);
  }
}
function explode(cx,cy,cz){
  playSound('hurt'); toast('💥 بووم!');
  for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)for(let dz=-2;dz<=2;dz++){
    if(dx*dx+dy*dy+dz*dz>6) continue;
    const x=cx+dx,y=cy+dy,z=cz+dz,t=getBlock(x,y,z);
    if(t&&t!==13&&!BLOCKS[t].water) editBlock(x,y,z,0);
  }
  spawnParticles(cx+0.5,cy+0.5,cz+0.5,20,60);
  const d=player.pos.distanceTo(new THREE.Vector3(cx,cy,cz));
  if(d<5) damage(Math.round((5-d)*3),'💥 أذاك الانفجار!');
}
function tryPlace(){
  if(placeCooldown>0) return;
  const hit=raycastBlock(); if(!hit) return;
  const type=hotbar[selSlot];
  if(mode==='survival' && (inventory[type]||0)<=0){
    toast('ما عندك '+BLOCKS[type].name+'! اكسر بلوكات أولاً ⛏'); return;
  }
  const x=hit.x+hit.nx, y=hit.y+hit.ny, z=hit.z+hit.nz;
  const existing=getBlock(x,y,z);
  if(existing && !BLOCKS[existing].water) return;
  // لا تضع بلوكاً داخل جسمك
  if(isSolid(type)){
    const overlap = x+1>player.pos.x-PW && x<player.pos.x+PW &&
                    z+1>player.pos.z-PW && z<player.pos.z+PW &&
                    y+1>player.pos.y && y<player.pos.y+PH;
    if(overlap) return;
  }
  if(editBlock(x,y,z,type)){ achieve('first-place','أول بلوك تبنيه!');
    placeCooldown=0.22; playSound('place'); swing();
    if(mode==='survival'){ inventory[type]--; renderHotbar(); }
  }
}

/* جسيمات الكسر */
const particles=[];
let particleGroup;
function spawnParticles(x,y,z,type,count=22){
  const colors={1:0x5fae3f,2:0x8a5f3c,3:0x7d7d7d,4:0x6b4f2a,5:0x2f6b1e,6:0xe3d9a3,
    7:0xb08d4f,8:0xdff4fa,9:0x9c4a38,10:0xf4fbfb,20:0xc83c28};
  const mat=new THREE.MeshBasicMaterial({color:colors[type]||0x999999});
  for(let i=0;i<count;i++){
    const m=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.09,0.09),mat);
    m.position.set(x,y,z);
    particleGroup.add(m);
    particles.push({m,vel:new THREE.Vector3((Math.random()-0.5)*4,Math.random()*4.5,(Math.random()-0.5)*4),life:0.7});
  }
}
function updateParticles(dt){
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i]; p.life-=dt;
    p.vel.y-=14*dt; p.m.position.addScaledVector(p.vel,dt);
    p.m.rotation.x+=dt*6; p.m.rotation.y+=dt*5;
    if(p.life<=0){ particleGroup.remove(p.m); p.m.geometry.dispose(); particles.splice(i,1); }
  }
}

/* ---------------- الإدخال: كمبيوتر + لمس ---------------- */
const keys={};
let playing=false, paused=false, invOpen=false;
let mouseBreak=false, mousePlace=false;
let sensitivity=1;
const joy={active:false,id:null,x:0,y:0};
let touchBreak=false, touchPlace=false, touchJump=false, touchDown=false;
let lookTouch={id:null,lx:0,ly:0};

function isTouchDevice(){ return matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; }

function setupInput(canvas){
  addEventListener('keydown',e=>{
    keys[e.code]=true;
    if(!playing) return;
    if(e.code.startsWith('Digit')){ const n=+e.code.slice(5); if(n>=1&&n<=9) selectSlot(n-1); }
    if(e.code==='KeyE'){ invOpen? closeInventory() : openInventory(); }
    if(e.code==='KeyF' && mode==='creative') toggleFly();
    if(e.code==='Space') e.preventDefault();
  });
  addEventListener('keyup',e=>keys[e.code]=false);
  addEventListener('wheel',e=>{ if(playing&&!paused) selectSlot(selSlot+(e.deltaY>0?1:-1)); },{passive:true});
  addEventListener('contextmenu',e=>e.preventDefault());

  canvas.addEventListener('mousedown',e=>{
    if(!playing||paused||invOpen) return;
    if(!isTouchDevice() && document.pointerLockElement!==canvas){
      canvas.requestPointerLock(); return;
    }
    if(e.button===0){ if(!attackMob()) mouseBreak=true; }
    if(e.button===2) mousePlace=true;
  });
  addEventListener('mouseup',e=>{
    if(e.button===0){ mouseBreak=false; breakProgress=0; breakTarget=null; $('breakbar').classList.add('hidden'); }
    if(e.button===2) mousePlace=false;
  });
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement!==canvas||!playing||paused) return;
    player.yaw   -= e.movementX*0.0022*sensitivity;
    player.pitch -= e.movementY*0.0022*sensitivity;
    player.pitch = clamp(player.pitch,-1.55,1.55);
  });
  document.addEventListener('pointerlockchange',()=>{
    if(playing && !paused && !invOpen && !isTouchDevice() &&
       document.pointerLockElement!==canvas && startedOnce){
      openPause();
    }
  });

  /* لمس: عصا تحكم + سحب للنظر + أزرار */
  const joyBase=$('joyBase'), joyKnob=$('joyKnob');
  const joyCenter=()=>{ const r=joyBase.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2,r:r.width/2}; };
  joyBase.addEventListener('pointerdown',e=>{
    joy.active=true; joy.id=e.pointerId; joyBase.setPointerCapture(e.pointerId);
    moveJoy(e); e.preventDefault();
  });
  joyBase.addEventListener('pointermove',e=>{ if(joy.active&&e.pointerId===joy.id) moveJoy(e); });
  const endJoy=e=>{ if(e.pointerId===joy.id){ joy.active=false; joy.x=joy.y=0;
    joyKnob.style.transform='translate(-50%,-50%)'; } };
  joyBase.addEventListener('pointerup',endJoy);
  joyBase.addEventListener('pointercancel',endJoy);
  function moveJoy(e){
    const c=joyCenter();
    let dx=(e.clientX-c.x)/c.r, dy=(e.clientY-c.y)/c.r;
    const len=Math.hypot(dx,dy); if(len>1){ dx/=len; dy/=len; }
    joy.x=dx; joy.y=dy;
    joyKnob.style.transform=`translate(calc(-50% + ${dx*36}px), calc(-50% + ${dy*36}px))`;
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch' && playing && !paused && !invOpen){
      lookTouch={id:e.pointerId,lx:e.clientX,ly:e.clientY};
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==lookTouch.id||!playing||paused) return;
    const dx=e.clientX-lookTouch.lx, dy=e.clientY-lookTouch.ly;
    lookTouch.lx=e.clientX; lookTouch.ly=e.clientY;
    player.yaw   -= dx*0.0045*sensitivity;
    player.pitch -= dy*0.0045*sensitivity;
    player.pitch = clamp(player.pitch,-1.55,1.55);
  });
  const endLook=e=>{ if(e.pointerId===lookTouch.id) lookTouch.id=null; };
  canvas.addEventListener('pointerup',endLook);
  canvas.addEventListener('pointercancel',endLook);

  const bindBtn=(id,set)=>{
    const el=$(id);
    el.addEventListener('pointerdown',e=>{ e.preventDefault(); set(true); });
    ['pointerup','pointerleave','pointercancel'].forEach(ev=>
      el.addEventListener(ev,()=>set(false)));
  };
  bindBtn('btnJump',v=>touchJump=v);
  bindBtn('btnDown',v=>touchDown=v);
  bindBtn('btnBreak',v=>{ if(v&&!attackMob()) touchBreak=true; if(!v){ touchBreak=false;
    breakProgress=0; breakTarget=null; $('breakbar').classList.add('hidden'); } });
  bindBtn('btnPlace',v=>touchPlace=v);
  $('btnInv').addEventListener('click',()=>openInventory());
  $('btnPause').addEventListener('click',()=>openPause());
}
function toggleFly(){
  player.flying=!player.flying; player.vel.y=0;
  $('btnDown').classList.toggle('hidden',!player.flying);
  toast(player.flying? '🕊️ الطيران مفعّل' : '🚶 الطيران مطفأ');
}

/* ---------------- القوائم ---------------- */
let startedOnce=false;
function startGame(chosenMode, fresh){
  if(fresh){
    edits={}; inventory={}; player.health=20; player.hunger=20; player.apples=2;
    dayTime=0.32;
    generateWorld(Math.floor(Math.random()*100000)+1);
    buildAllChunks();
    respawn(false);
  }
  mode=chosenMode;
  player.flying = mode==='creative';
  $('btnDown').classList.toggle('hidden',!player.flying);
  $('menu').classList.add('hidden');
  $('hud').classList.remove('hidden');
  playing=true; paused=false; startedOnce=true;
  $('modeBadge').textContent = mode==='creative'? '🕊️ Creative' : '❤️ Survival';
  renderHotbar(); updateVitals(); saveGame();
  toast(mode==='creative'? '🕊️ وضع الإبداع: طِر وابنِ بلا حدود!' : '❤️ وضع البقاء: اجمع البلوكات واحذر الليل!');
  if(!isTouchDevice()) $('game').requestPointerLock?.();
}
function openInventory(){
  if(!playing) return;
  invOpen=true; renderInventory();
  $('inventory').classList.remove('hidden');
  document.exitPointerLock?.();
}
function closeInventory(){
  invOpen=false; $('inventory').classList.add('hidden');
  if(playing&&!paused&&!isTouchDevice()) $('game').requestPointerLock?.();
}
function openPause(){
  if(!playing) return;
  paused=true; saveGame();
  $('pauseInfo').textContent=(mode==='creative'?'🕊️ Creative':'❤️ Survival')+
    ' — البلوكات المعدّلة: '+Object.keys(edits).length;
  $('pause').classList.remove('hidden');
  document.exitPointerLock?.();
}
function closePause(){
  paused=false; $('pause').classList.add('hidden');
  if(!isTouchDevice()) $('game').requestPointerLock?.();
}
function setupMenus(){
  const save=loadSave();
  if(save) $('continueBtn').classList.remove('hidden');
  $('playSurvival').onclick=()=>{ playSound('click');
    const s=loadSave();
    if(s && s.mode==='survival'){ applySave(s); generateWorld(seed); buildAllChunks(); startGame('survival',false); }
    else startGame('survival',true); };
  $('playCreative').onclick=()=>{ playSound('click');
    const s=loadSave();
    if(s && s.mode==='creative'){ applySave(s); generateWorld(seed); buildAllChunks(); startGame('creative',false); }
    else startGame('creative',true); };
  $('continueBtn').onclick=()=>{
    const s=loadSave(); if(!s) return;
    applySave(s); generateWorld(seed); buildAllChunks();
    startGame(mode,false);
  };
  $('newWorldBtn').onclick=()=>{
    if(confirm('عالم جديد؟ سيُحذف العالم المحفوظ الحالي نهائياً.')){
      localStorage.removeItem(SAVE_KEY);
      toast('🌍 اختر وضعاً لبدء عالم جديد');
      $('continueBtn').classList.add('hidden');
    }
  };
  $('sensRange').oninput=e=>sensitivity=e.target.value/100;
  $('viewSel').onchange=e=>applyViewDistance(+e.target.value);
  $('soundChk').onchange=e=>soundOn=e.target.checked;
  $('closeInv').onclick=closeInventory;
  $('eatBtn').onclick=()=>{
    if(player.apples<=0){ toast('ما عندك تفاح! اكسر أوراق الشجر 🍃'); return; }
    if(player.hunger>=20&&player.health>=20){ toast('أنت شبعان وبصحة كاملة 😋'); return; }
    player.apples--; player.hunger=clamp(player.hunger+6,0,20);
    player.health=clamp(player.health+2,0,20);
    playSound('eat'); updateVitals(); scheduleSave();
    toast('🍎 لذيذ! +جوع +صحة');
  };
  $('resumeBtn').onclick=closePause;
  $('switchModeBtn').onclick=()=>{
    mode = mode==='creative'? 'survival':'creative';
    player.flying = mode==='creative';
    $('btnDown').classList.toggle('hidden',!player.flying);
    $('modeBadge').textContent = mode==='creative'? '🕊️ Creative' : '❤️ Survival';
    renderHotbar(); updateVitals(); saveGame(); closePause();
    toast(mode==='creative'? '🕊️ صرت في Creative' : '❤️ صرت في Survival');
  };
  $('saveBtn').onclick=()=>{ saveGame(); toast('💾 حُفظ العالم'); };
  $('respawnBtn').onclick=()=>{ respawn(false); closePause(); };
  $('sleepBtn').onclick=()=>{
    const sunH=Math.cos((dayTime-0.25)*Math.PI*2);
    if(sunH>=-0.08){ toast('☀️ ما تقدر تنام والدنيا نهار'); return; }
    dayTime=0.30; player.health=clamp(player.health+4,0,20);
    mobs.forEach(m=>mobGroup.remove(m.group)); mobs.length=0;
    updateVitals(); saveGame(); closePause();
    toast('🌅 صباح الخير! نمت وارتحت');
  };
  $('quitBtn').onclick=()=>{
    saveGame(); playing=false; paused=false;
    $('pause').classList.add('hidden');
    $('hud').classList.add('hidden');
    $('menu').classList.remove('hidden');
    $('continueBtn').classList.remove('hidden');
  };
}

/* ---------------- المشهد: سماء، شمس، غيوم، نجوم ---------------- */
let renderer,camera,sunLight,ambLight,sunMesh,moonMesh,stars,clouds,highlight,cloudMat,handMesh,swingT=0;
function applyViewDistance(d){
  if(!scene) return;
  scene.fog.near=d*0.55; scene.fog.far=d;
  if(camera){ camera.far=d+120; camera.updateProjectionMatrix(); }
}
function initScene(){
  const canvas=$('game');
  renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x87b5e8);
  scene.fog=new THREE.Fog(0x87b5e8,38,70);
  camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,0.1,220);
  atlas=makeAtlas();
  mats={
    opaque:new THREE.MeshLambertMaterial({map:atlas.tex,vertexColors:true}),
    cutout:new THREE.MeshLambertMaterial({map:atlas.tex,vertexColors:true,alphaTest:0.5,side:THREE.DoubleSide}),
    trans:new THREE.MeshLambertMaterial({map:atlas.tex,vertexColors:true,transparent:true,opacity:0.78,depthWrite:false,side:THREE.DoubleSide}),
  };
  ambLight=new THREE.AmbientLight(0xffffff,0.75); scene.add(ambLight);
  sunLight=new THREE.DirectionalLight(0xfff2d8,1.1); scene.add(sunLight);
  sunMesh=new THREE.Mesh(new THREE.BoxGeometry(6,6,0.5),
    new THREE.MeshBasicMaterial({color:0xffdf5e,fog:false}));
  moonMesh=new THREE.Mesh(new THREE.BoxGeometry(4,4,0.5),
    new THREE.MeshBasicMaterial({color:0xe8ecf5,fog:false}));
  scene.add(sunMesh,moonMesh);
  // نجوم
  const starGeo=new THREE.BufferGeometry();
  const sp=[]; const rnd=mulberry(42);
  for(let i=0;i<600;i++){
    const a=rnd()*Math.PI*2, e=Math.asin(rnd()*0.95);
    sp.push(Math.cos(a)*Math.cos(e)*160,Math.sin(e)*160,Math.sin(a)*Math.cos(e)*160);
  }
  starGeo.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:0}));
  scene.add(stars);
  // غيوم مكعبة
  clouds=new THREE.Group();
  cloudMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.6});
  const crnd=mulberry(77);
  for(let i=0;i<26;i++){
    const w=5+crnd()*10, d=4+crnd()*7;
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,1.1,d),cloudMat);
    m.position.set(crnd()*(SIZE+50)-25, 42+crnd()*3, crnd()*(SIZE+50)-25);
    clouds.add(m);
  }
  scene.add(clouds);
  mobGroup=new THREE.Group(); scene.add(mobGroup);
  particleGroup=new THREE.Group(); scene.add(particleGroup);
  highlight=new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.002,1.002,1.002)),
    new THREE.LineBasicMaterial({color:0x111111}));
  highlight.visible=false; scene.add(highlight);
  scene.add(camera);
  handMesh=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.34,0.34),
    new THREE.MeshLambertMaterial({color:0xffffff}));
  handMesh.position.set(0.62,-0.58,-0.95);
  handMesh.rotation.set(0.4,0.7,0);
  handMesh.visible=false;
  camera.add(handMesh);
  addEventListener('resize',()=>{
    camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);
  });
}
const SKY_DAY=new THREE.Color(0x87b5e8), SKY_NIGHT=new THREE.Color(0x0b1026),
      SKY_DUSK=new THREE.Color(0xf2a65e);
function updateSky(dt){
  dayTime=(dayTime+dt/DAY_LENGTH)%1;
  const ang=(dayTime-0.25)*Math.PI*2;         // 0.25 ظهر
  const sunH=Math.cos(ang);                    // 1 ظهر، -1 منتصف الليل
  const dayF=clamp((sunH+0.12)/0.45,0,1);
  const duskF=clamp(1-Math.abs(sunH)/0.28,0,1)*(sunH>-0.25?1:0);
  const sky=SKY_NIGHT.clone().lerp(SKY_DAY,dayF).lerp(SKY_DUSK,duskF*0.55);
  scene.background.copy(sky); scene.fog.color.copy(sky);
  ambLight.intensity=0.22+dayF*0.55;
  sunLight.intensity=dayF*1.05;
  const cx=player.pos.x, cz=player.pos.z;
  sunLight.position.set(cx+Math.sin(ang)*60,Math.max(8,sunH*70),cz+25);
  sunLight.target.position.set(cx,0,cz); sunLight.target.updateMatrixWorld();
  sunMesh.position.set(cx+Math.sin(ang)*150,sunH*140+4,cz-60);
  sunMesh.lookAt(camera.position);
  moonMesh.position.set(cx-Math.sin(ang)*150,-sunH*140+4,cz-60);
  moonMesh.lookAt(camera.position);
  stars.position.set(cx,0,cz);
  stars.material.opacity=clamp((-sunH-0.05)*2.2,0,1);
  cloudMat.color.setScalar(0.16+dayF*0.84);
  clouds.children.forEach(c=>{ c.position.x+=dt*0.7;
    if(c.position.x>SIZE+30) c.position.x=-30; });
  const isNight=sunH<-0.08;
  if(wasNight&&!isNight&&mode==='survival'&&playing) achieve('survive-night','نجوت من ليلة كاملة! 🌅');
  wasNight=isNight;
  $('clock').textContent = isNight? '🌙 ليل — احذر الوحوش!' :
    duskF>0.45? (Math.sin(ang)>0? '🌇 غروب' : '🌅 شروق') : '☀️ نهار';
  return isNight;
}

const MAP_COLORS={1:'#5fae3f',2:'#8a5f3c',3:'#7d7d7d',4:'#6b4f2a',5:'#2f6b1e',6:'#e3d9a3',
  7:'#b08d4f',8:'#dff4fa',9:'#9c4a38',10:'#f4fbfb',11:'#f7d038',12:'#5ff2e0',14:'#2f6fd0',
  15:'#747474',16:'#f7c948',17:'#7d7d7d',18:'#8d8580',19:'#7d8fa8',20:'#c83c28',21:'#a83c2e',22:'#a8d8f0'};
function drawMinimap(){
  const c=$('minimap'); if(!c) return;
  const g=c.getContext('2d'); const scale=c.width/SIZE;
  for(let x=0;x<SIZE;x++) for(let z=0;z<SIZE;z++){
    let t=0; for(let y=MAXY-1;y>=0;y--){ t=getBlock(x,y,z); if(t) break; }
    g.fillStyle=MAP_COLORS[t]||'#5fae3f';
    g.fillRect(x*scale,z*scale,scale+0.5,scale+0.5);
  }
  // الكوخ
  g.fillStyle='#ffd54d'; g.fillRect(38*scale,38*scale,7*scale,6*scale);
  // اللاعب سهم
  const px=player.pos.x*scale, pz=player.pos.z*scale;
  g.save(); g.translate(px,pz); g.rotate(-player.yaw+Math.PI);
  g.fillStyle='#fff'; g.strokeStyle='#000';
  g.beginPath(); g.moveTo(0,-6); g.lineTo(4,5); g.lineTo(-4,5); g.closePath();
  g.fill(); g.stroke(); g.restore();
}

/* ---------------- حلقة اللعب ---------------- */
let hungerTimer=0, regenTimer=0, saveAutoTimer=0, bobPhase=0;
const achievements=new Set();
function achieve(id,msg){ if(achievements.has(id)) return; achievements.add(id);
  setTimeout(()=>toast('🏆 إنجاز: '+msg),600); playSound('pop'); }
function updatePlayer(dt){
  const feetBlock=getBlock(Math.floor(player.pos.x),Math.floor(player.pos.y+0.4),Math.floor(player.pos.z));
  player.inWater = feetBlock===14;
  // اتجاه الحركة
  let fwd=0, strafe=0;
  if(keys.KeyW||keys.ArrowUp) fwd+=1;
  if(keys.KeyS||keys.ArrowDown) fwd-=1;
  if(keys.KeyA||keys.ArrowLeft) strafe-=1;
  if(keys.KeyD||keys.ArrowRight) strafe+=1;
  if(joy.active){ fwd+=-joy.y; strafe+=joy.x; }
  const len=Math.hypot(fwd,strafe);
  if(len>1){ fwd/=len; strafe/=len; }
  const sprint = keys.ShiftLeft&&mode==='survival'&&!player.flying;
  let speed = player.flying? 13 : sprint? 7.4 : 5.2;
  if(player.inWater&&!player.flying) speed*=0.55;
  const sin=Math.sin(player.yaw), cos=Math.cos(player.yaw);
  const vx=(-sin*fwd + cos*strafe)*speed;
  const vz=(-cos*fwd - sin*strafe)*speed;
  const accel = player.onGround||player.flying? 14 : 5;
  player.vel.x=lerp(player.vel.x,vx,Math.min(1,accel*dt));
  player.vel.z=lerp(player.vel.z,vz,Math.min(1,accel*dt));

  const jump = keys.Space||touchJump;
  const down = keys.ShiftLeft||keys.ShiftRight||touchDown;
  if(player.flying){
    const vy=(jump?9:0)+(down?-9:0);
    player.vel.y=lerp(player.vel.y,vy,Math.min(1,10*dt));
  } else if(player.inWater){
    player.vel.y-=7*dt;
    if(jump) player.vel.y=Math.min(player.vel.y+32*dt,3.6);
    player.vel.y=clamp(player.vel.y,-3.5,3.6);
    fallStartY=null;
  } else {
    player.vel.y-=25*dt;
    player.vel.y=Math.max(player.vel.y,-42);
    if(jump&&player.onGround){ player.vel.y=8.6; player.onGround=false; }
  }

  const prevVy=player.vel.y;
  moveAxis('x',player.vel.x*dt);
  moveAxis('z',player.vel.z*dt);
  const wasGround=player.onGround;
  const hitY=moveAxis('y',player.vel.y*dt);
  player.onGround = hitY && prevVy<=0;
  if(hitY){
    if(prevVy<0){
      // ضرر السقوط
      if(!wasGround && fallStartY!==null && mode==='survival' && !player.inWater){
        const fall=fallStartY-player.pos.y;
        if(fall>4.2) damage(Math.floor(fall-3.2),'🦶 آخ! سقطت من عالٍ');
      }
      fallStartY=null;
    }
    player.vel.y=0;
  }
  if(!player.onGround && !player.flying && player.vel.y<0 && fallStartY===null)
    fallStartY=player.pos.y;
  if(player.onGround) fallStartY=null;

  // حدود العالم
  player.pos.x=clamp(player.pos.x,0.5,SIZE-0.5);
  player.pos.z=clamp(player.pos.z,0.5,SIZE-0.5);
  if(player.pos.y<1){ player.pos.y=groundY(player.pos.x,player.pos.z); player.vel.y=0; }
  if(player.pos.y>MAXY+14) player.pos.y=MAXY+14;

  hurtCooldown=Math.max(0,hurtCooldown-dt);
  placeCooldown=Math.max(0,placeCooldown-dt);
  breakCooldown=Math.max(0,breakCooldown-dt);

  if(mouseBreak||touchBreak) tryBreak(dt);
  if(mousePlace||touchPlace) tryPlace();

  // الجوع والصحة في Survival
  if(mode==='survival'){
    hungerTimer+=dt*(sprint&&len>0.1? 2.2 : 1);
    if(hungerTimer>26){ hungerTimer=0;
      if(player.hunger>0){ player.hunger--; updateVitals(); } }
    regenTimer+=dt;
    if(regenTimer>4){ regenTimer=0;
      if(player.hunger>=16&&player.health<20){ player.health++; updateVitals(); }
      else if(player.hunger<=0&&player.health>2){ damage(1,'🍗 أنت جوعان! كُل تفاحة'); } }
  }
  saveAutoTimer+=dt;
  if(saveAutoTimer>12){ saveAutoTimer=0; saveGame(); }
}

let lastT=performance.now(), menuOrbit=0, wasNight=false, minimapTimer=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(0.12,(now-lastT)/1000); lastT=now;
  if(playing&&!paused&&!invOpen){
    const steps=Math.max(1,Math.ceil(dt/0.033));
    for(let i=0;i<steps;i++) updatePlayer(dt/steps);
    const isNight=updateSky(dt);
    updateMobs(dt,isNight);
    updateParticles(dt);
    const hSpeed=Math.hypot(player.vel.x,player.vel.z);
    if(player.onGround&&hSpeed>0.6) bobPhase+=dt*hSpeed*1.7;
    const bobY=player.onGround? Math.abs(Math.sin(bobPhase))*0.055 : 0;
    camera.position.set(player.pos.x,player.pos.y+EYE+bobY,player.pos.z);
    const eyeBlock=getBlock(Math.floor(player.pos.x),Math.floor(player.pos.y+EYE),Math.floor(player.pos.z));
    document.body.style.boxShadow = eyeBlock===14? 'inset 0 0 0 9999px rgba(30,90,200,0.35)' : '';
    camera.rotation.order='YXZ';
    camera.rotation.set(player.pitch,player.yaw,0);
    handMesh.visible=true;
    swingT=Math.max(0,swingT-dt*5);
    const sw=Math.sin(swingT*Math.PI);
    handMesh.position.set(0.62,-0.58-sw*0.18,-0.95+sw*0.12);
    handMesh.rotation.set(0.4-sw*0.9,0.7,0);
    const hit=raycastBlock();
    if(hit){ highlight.visible=true;
      highlight.position.set(hit.x+0.5,hit.y+0.5,hit.z+0.5);
      const s=1+Math.sin(now*0.012)*0.006*(breakProgress>0?3:1);
      highlight.scale.set(s,s,s);
    } else highlight.visible=false;
    $('pos').textContent=`X ${player.pos.x.toFixed(0)}  Y ${player.pos.y.toFixed(0)}  Z ${player.pos.z.toFixed(0)}`;
    minimapTimer-=dt; if(minimapTimer<=0){ minimapTimer=0.6; drawMinimap(); }
  } else if(!playing){
    // كاميرا دوّارة خلف القائمة
    menuOrbit+=dt*0.07;
    updateSky(0);
    camera.position.set(SIZE/2+Math.cos(menuOrbit)*30,30,SIZE/2+Math.sin(menuOrbit)*30);
    camera.lookAt(SIZE/2,13,SIZE/2);
    highlight.visible=false;
    if(handMesh) handMesh.visible=false;
  }
  renderer.render(scene,camera);
}

/* ---------------- البداية ---------------- */
function init(){
  if(isTouchDevice()) document.body.classList.add('touch');
  initScene();
  const save=loadSave();
  if(save){ applySave(save); generateWorld(seed); }
  else { seed=20261226; edits={}; generateWorld(seed); respawn(false); }
  buildAllChunks();
  applyViewDistance(70);
  setupInput($('game'));
  setupMenus();
  renderHotbar(); updateVitals();
  $('loading').remove();
  requestAnimationFrame(loop);
  // واجهة اختبار/تصحيح
  window.__blockcraft={getBlock,editBlock,raycastBlock,player,
    get mode(){return mode;}, get worldSize(){return world.size;},
    startGame, generateWorld, buildAllChunks, groundY, BLOCKS, SIZE, SEA,
    setTime:v=>{dayTime=v;}, doBreakAt:(x,y,z)=>doBreak({x,y,z,type:getBlock(x,y,z)}), tryPlace, get mobCount(){return mobs.length;},
    get triangles(){return renderer.info.render.triangles;},
    get drawCalls(){return renderer.info.render.calls;}};
}
init();

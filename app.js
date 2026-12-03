/* ============================================================
   NovaKonyha 3D konyhatervező – demó alkalmazás logika.
   ============================================================ */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import * as D from './data.js';
import * as E from './engine.js';
import {icon, refreshIcons} from './icons.js';

/* ===================== KONSTANSOK ===================== */
const STORAGE_KEY='homelux_kitchen_plans_v1';
const mm=E.mm;
const uid=()=>'i'+Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);

const SHAPES = {
  rect:   {n:'Téglalap', dim:'4200 × 3600 mm', corners:()=>[{x:0,y:0},{x:4200,y:0},{x:4200,y:3600},{x:0,y:3600}]},
  l:      {n:'L alakú', dim:'4200 × 3600 mm', corners:()=>[{x:0,y:0},{x:4200,y:0},{x:4200,y:1500},{x:1800,y:1500},{x:1800,y:3600},{x:0,y:3600}]},
  u:      {n:'U alakú', dim:'4800 × 3600 mm', corners:()=>[{x:0,y:0},{x:4800,y:0},{x:4800,y:3600},{x:3000,y:3600},{x:3000,y:1500},{x:1800,y:1500},{x:1800,y:3600},{x:0,y:3600}]},
  angled: {n:'Ferde fallal', dim:'4200 × 3600 mm', corners:()=>[{x:0,y:0},{x:4200,y:0},{x:4200,y:2400},{x:3000,y:3600},{x:0,y:3600}]},
  custom: {n:'Egyedi rajz', dim:'', corners:()=>[]}
};

function newRoom(shapeKey){
  const sh=SHAPES[shapeKey]||SHAPES.rect;
  return {
    shape:shapeKey, corners:sh.corners(), wallThickness:120, ceilingHeight:2700,
    openings:[], obstacles:[], utilities:[],
    wallColor:'Krém', floorMaterial:'Tölgy natúr'
  };
}
function newPlan(name){
  return {
    id:uid(), name:name||'Új konyhaterv', savedAt:null,
    room:newRoom('rect'),
    items:[],
    props: {...D.DEFAULT_PROPS},
    toggles:{dims:true, details:false, cabinetsOpen:false, hideCovering:true, metricUnits:false},
    machinesOn:true
  };
}

/* ===================== ÁLLAPOT ===================== */
const STATE = {
  plan: null,
  step: 1,
  tab1:'plan', tab2:'catalog', tab3:'summary',
  view:'2d', cam3d:'oblique',
  selection:null, // {type,id} | {type:'wall',index} | {type:'corner',index} | {type:'opening',id} | {type:'obstacle',id} | {type:'utility',id}
  mode:'select', // select | drawCustom | placing
  placingPreset:null,
  wallViewIndex:0,
  catFilter:'all', catQuery:'', catForcedParent:null,
  history:[], future:[],
  drag:null,
  helpOpen:false
};

/* ===================== LOCALSTORAGE ===================== */
function loadAllPlans(){
  try{ return JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]'); }catch(e){ return []; }
}
function saveAllPlans(list){ localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }
function persistCurrentPlan(){
  if(!STATE.plan) return;
  STATE.plan.savedAt=Date.now();
  const list=loadAllPlans();
  const i=list.findIndex(p=>p.id===STATE.plan.id);
  const snap=JSON.parse(JSON.stringify(STATE.plan));
  if(i>=0) list[i]=snap; else list.unshift(snap);
  saveAllPlans(list);
  updateSaveLabel();
}
function deletePlan(id){ saveAllPlans(loadAllPlans().filter(p=>p.id!==id)); }

/* ===================== HISTORY (undo/redo) ===================== */
let historyTimer=null;
function pushHistory(){
  clearTimeout(historyTimer);
  historyTimer=setTimeout(()=>{
    STATE.history.push(JSON.stringify(STATE.plan));
    if(STATE.history.length>60) STATE.history.shift();
    STATE.future=[];
    markDirty();
  },180);
}
function undo(){
  if(!STATE.history.length) return;
  STATE.future.push(JSON.stringify(STATE.plan));
  STATE.plan=JSON.parse(STATE.history.pop());
  fullRebuild(); renderAll();
}
function redo(){
  if(!STATE.future.length) return;
  STATE.history.push(JSON.stringify(STATE.plan));
  STATE.plan=JSON.parse(STATE.future.pop());
  fullRebuild(); renderAll();
}
let dirty=false;
function markDirty(){ dirty=true; updateSaveLabel(); }
function updateSaveLabel(){
  const btn=$('btnSaveState');
  if(!btn) return;
  if(STATE.plan.savedAt && !dirty){
    const d=new Date(STATE.plan.savedAt);
    btn.innerHTML=`${icon('save',14)} Mentve ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  } else btn.innerHTML=`${icon('save',14)} Még nincs mentve`;
  refreshIcons();
}
function saveNow(){ dirty=false; persistCurrentPlan(); showToast('Terv elmentve. A Kezdőoldalon a „Mentett tervek ezen az eszközön” alatt találja.'); }

/* ===================== ÁR / BOM SZÁMÍTÁS ===================== */
function presetByCode(code){ return D.PRESETS.find(p=>p.c===code); }
function handleCount(layout, doors){
  switch(layout){
    case 'door1': return doors||1;
    case 'drawer1': return 1;
    case 'd1f1': return 2;
    case 'f3': return 3;
    case 'f4': return 4;
    case 'pull': return 1;
    case 'flip': return 1;
    case 'tall2': return 2;
    case 'oven': return 2;
    case 'ovenmic': return 2;
    case 'fridge': return 2;
    case 'dishw': return 1;
    default: return 0;
  }
}
function stockOf(sku){
  let h=0; for(let i=0;i<sku.length;i++) h=(h*31+sku.charCodeAt(i))>>>0;
  const r=h%100;
  if(r<4) return 'out'; if(r<14) return 'order'; return 'ok';
}
function stockLabel(s){ return s==='out'?'Elfogyott':s==='order'?'Rendelésre':'Raktáron'; }

function cabinetBOM(item, preset){
  const props=STATE.plan.props;
  const F=D.FAMILY[preset.f];
  const W=preset.w, H=preset.h||F.h, D_=preset.d||F.d;
  const plinthH=F.plinth?E.mm:0;
  const carH=H-(F.plinth?150:0);
  const lines=[];
  const corpusBase=D.PRICING.corpusRatePerMM[preset.f]*W;
  const corpusPrice=Math.round(corpusBase*(D.PRICING.carcassDecorMult[props.carcass]||1)/10)*10;
  lines.push({n:`Royal corpus ${F.n.toLowerCase()} ${W} ${(D.CARCASS_SKU[props.carcass]||'STD')}`,
    sku:`C${preset.f.toUpperCase()}${W}${D.CARCASS_SKU[props.carcass]||'STD'}`, price:corpusPrice, qty:1, cat:preset.f==='base'?'Alsószekrény':preset.f==='wall'?'Felsőszekrény':'Kamra', stock:'ok'});
  const frontAreaM2=(W/1000)*(carH/1000);
  const frontPrice=Math.round(frontAreaM2*(D.PRICING.frontRatePerM2[props.front]||28000)/10)*10;
  if(preset.s!=='dishw'){
    lines.push({n:`${D.LAYOUT_NAME[preset.s]||'Front'} front, ${props.front}`,
      sku:`F${W}FR${props.front.slice(0,3).toUpperCase()}`, price:frontPrice, qty:1, stock:'ok'});
  }
  const hc=handleCount(preset.s, preset.dr);
  if(hc>0){
    const hp=(D.PRICING.handleUnitPrice[props.handle]||900)*hc;
    const hn=D.HANDLES.find(h=>h[0]===props.handle);
    lines.push({n:`Fogantyú, ${hn?hn[1]:'Szögletes'}`, sku:`META${props.handle.toUpperCase()}`, price:hp, qty:hc, stock:'ok'});
  }
  if(F.top){
    const topAreaM2=(W/1000)*(E_topD()/1000);
    const topPrice=Math.round(topAreaM2*(D.PRICING.topRatePerM2[props.top]||37500)/10)*10;
    lines.push({n:`Royal konyhai munkalap ${(W/10).toFixed(0)}x60x3.9 cm ${props.top}`,
      sku:`TOP${W}${props.top}`, price:topPrice, qty:1, auto:1, stock:'ok'});
  }
  if(F.plinth){
    const plPrice=Math.round((W/1000)*D.PRICING.plinthRatePerM/10)*10;
    lines.push({n:`Royal konyha lábazat ${(W/10).toFixed(0)} cm ${props.carcass}`,
      sku:`PL${W}`, price:plPrice, qty:1, auto:1, stock:'ok'});
  }
  return lines;
}
function E_topD(){ return D.K.topD; }

function itemBOM(item){
  const lines=[];
  let apTotal=0;
  if(item.origin==='preset'){
    const preset=presetByCode(item.code);
    lines.push(...cabinetBOM(item, preset));
    if(preset.cap){
      if(preset.cap.oven) lines.push(bomFromAppliance('oven'));
      if(preset.cap.micro) lines.push(bomFromAppliance('micro'));
      if(preset.cap.dishw) lines.push(bomFromAppliance(preset.w>=550?'dw60':'dw45'));
    }
    if(item.sinkType && item.sinkType!=='none') lines.push(bomFromAppliance(item.sinkType));
    if(item.faucet){
      const f=D.FAUCETS.find(x=>x.key===item.faucet);
      if(f) lines.push({n:f.n, sku:f.key.toUpperCase(), price:f.price, qty:1, machine:1, stock:'ok'});
    }
    if(item.hobType && item.hobType!=='none') lines.push(bomFromAppliance(item.hobType));
    if(item.hoodType && item.hoodType!=='none') lines.push(bomFromAppliance(item.hoodType));
    if(item.fridgeIn) lines.push(bomFromAppliance('fridge'));
  } else {
    const ex=D.EXTRA_CATALOG.find(e=>e.id===item.code);
    if(ex) lines.push({n:ex.n, sku:ex.sku, price:ex.price||0, qty:1, designOnly:ex.designOnly, stock:ex.stock==='out'?'out':ex.stock==='rendel'?'order':'ok'});
  }
  return lines;
}
function bomFromAppliance(key){
  const a=D.APPLIANCES[key];
  return {n:a.n, sku:a.sku, price:a.price, qty:1, machine:1, stock:a.outOfStock?'out':stockOf(a.sku)};
}
function isMachineLine(l){ return !!l.machine; }

function sideCoverRuns(){
  const room=STATE.plan.room;
  const groups={};
  STATE.plan.items.forEach(it=>{
    if(it.wallIndex==null || it.origin!=='preset') return;
    const fam=itemFamily(it);
    if(!fam) return;
    const grp = fam==='wall' ? 'wall' : 'floor';
    const key=it.wallIndex+'|'+grp;
    (groups[key]=groups[key]||[]).push(it);
  });
  let bottom=0, top=0;
  const segs=wallsOf(room);
  Object.entries(groups).forEach(([key,list])=>{
    const [wIdxStr,grp]=key.split('|'); const wIdx=parseInt(wIdxStr,10);
    const seg=segs[wIdx]; if(!seg) return;
    const withT=list.map(it=>{
      const near=nearestWall(room,{x:it.x,y:it.y});
      const fp=itemFootprint(it);
      return {t:(near?near.t*seg.len:0), half:fp.w/2};
    }).sort((a,b)=>a.t-b.t);
    let runs=[], cur=null;
    withT.forEach(e=>{
      if(cur && (e.t-e.half)-cur.endT < 60){ cur.endT=Math.max(cur.endT,e.t+e.half); }
      else { cur={startT:e.t-e.half, endT:e.t+e.half}; runs.push(cur); }
    });
    runs.forEach(r=>{
      [r.startT, r.endT].forEach(t=>{
        const nearCorner = t<80 || (seg.len-t)<80;
        if(!nearCorner){ if(grp==='wall') top++; else bottom++; }
      });
    });
  });
  return {bottom, top};
}
function extraAggregateLines(){
  const sc=sideCoverRuns();
  const lines=[];
  if(sc.bottom>0) lines.push({n:'Alsó oldaltakarás', sku:'SIDE-BOT', price:D.PRICING.sideCoverBottom, qty:sc.bottom, auto:1, stock:'ok'});
  if(sc.top>0) lines.push({n:'Felső oldaltakarás', sku:'SIDE-TOP', price:D.PRICING.sideCoverTop, qty:sc.top, auto:1, stock:'ok'});
  return lines;
}
function computeTotals(){
  let grand=0, grandWithMachines=0;
  STATE.plan.items.forEach(it=>{
    itemBOM(it).forEach(l=>{
      if(l.designOnly) return;
      const v=l.price*l.qty;
      grandWithMachines+=v;
      if(!isMachineLine(l) || STATE.plan.machinesOn) grand+=v;
    });
  });
  extraAggregateLines().forEach(l=>{ const v=l.price*l.qty; grand+=v; grandWithMachines+=v; });
  return {grand, grandWithMachines};
}
const fmtFt = n => Math.round(n).toLocaleString('hu-HU')+' Ft';

/* ===================== HELIYSÉG-GEOMETRIA SEGÉDEK ===================== */
function roomCenterMM(){ return E.roomCenter(STATE.plan.room); }
function toWorld(x,y){ const c=roomCenterMM(); return {x:mm(x-c.x), z:mm(y-c.y)}; }
function toRoom(wx,wz){ const c=roomCenterMM(); return {x:wx*1000+c.x, y:wz*1000+c.y}; }

function wallsOf(room){ return E.wallSegs(room); }
function wallAngle(seg){ return Math.atan2(seg.b.y-seg.a.y, seg.b.x-seg.a.x); }
function nearestWall(room, pt){
  const segs=wallsOf(room); let best=null;
  segs.forEach(seg=>{
    const dx=seg.b.x-seg.a.x, dy=seg.b.y-seg.a.y, len2=dx*dx+dy*dy||1;
    let t=((pt.x-seg.a.x)*dx+(pt.y-seg.a.y)*dy)/len2; t=Math.max(0,Math.min(1,t));
    const px=seg.a.x+dx*t, py=seg.a.y+dy*t;
    const dist=Math.hypot(pt.x-px,pt.y-py);
    if(!best||dist<best.dist) best={idx:seg.idx,t,dist,px,py,ang:wallAngle(seg),len:seg.len};
  });
  return best;
}
function rayToWalls(room, pt, dirDeg){
  const rad=dirDeg*Math.PI/180, dx=Math.cos(rad), dy=Math.sin(rad);
  const segs=wallsOf(room); let best=Infinity;
  segs.forEach(seg=>{
    const x1=seg.a.x,y1=seg.a.y,x2=seg.b.x,y2=seg.b.y;
    const denom=(dx*(y2-y1)-dy*(x2-x1));
    if(Math.abs(denom)<1e-9) return;
    const t=((x1-pt.x)*(y2-y1)-(y1-pt.y)*(x2-x1))/denom;
    const u=((x1-pt.x)*dy-(y1-pt.y)*dx)/denom;
    if(t>0.1 && u>=-0.02 && u<=1.02) best=Math.min(best,t);
  });
  return best===Infinity?null:best;
}
function cardinalDistances(pt){
  return {
    left: rayToWalls(STATE.plan.room, pt, 180),
    right: rayToWalls(STATE.plan.room, pt, 0),
    top: rayToWalls(STATE.plan.room, pt, -90),
    bottom: rayToWalls(STATE.plan.room, pt, 90)
  };
}
function itemFootprint(item){
  let w,d;
  if(item.origin==='preset'){ const p=presetByCode(item.code); w=p.w; d=p.d||D.FAMILY[p.f].d; }
  else { const ex=D.EXTRA_CATALOG.find(e=>e.id===item.code); w=ex.w; d=ex.d; }
  return {w,d};
}
const WALL_MOUNT_CATS = {hoodFree:1, wallStorage:1};
function itemFamily(item){
  if(item.origin!=='preset'){
    const ex=D.EXTRA_CATALOG.find(e=>e.id===item.code);
    return (ex && WALL_MOUNT_CATS[ex.cat]) ? 'ex_'+ex.cat : null;
  }
  return presetByCode(item.code).f;
}
function itemFloorOffset(item){
  if(item.origin==='preset'){ const f=itemFamily(item); return f==='wall'?D.K.wallMount:0; }
  const ex=D.EXTRA_CATALOG.find(e=>e.id===item.code);
  return ex&&ex.mountH?ex.mountH:0;
}

/* ===================== THREE.JS SETUP ===================== */
const canvas=document.getElementById('three');
const renderer=new THREE.WebGLRenderer({canvas, antialias:true});
renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;

const scene=new THREE.Scene(); scene.background=new THREE.Color(0xe8eaed);
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new RoomEnvironment(),0.04).texture;

const hemi=new THREE.HemisphereLight(0xdfe7f2,0x3a3d42,0.75); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,1.5); sun.position.set(4,6,3); sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const persp=new THREE.PerspectiveCamera(45,1,0.05,100); persp.position.set(5,4,6);
const ortho=new THREE.OrthographicCamera(-4,4,4,-4,0.01,100);
let camera=persp;
const controls=new OrbitControls(persp, renderer.domElement);
controls.target.set(0,1,0); controls.maxPolarAngle=Math.PI*0.49; controls.minDistance=1.2; controls.maxDistance=18;
controls.enabled=true;

const roomGroupHolder=new THREE.Group(); scene.add(roomGroupHolder);
const itemsHolder=new THREE.Group(); scene.add(itemsHolder);
const itemMeshes=new Map(); // id -> {group,movers,openT,box}

function resize(){
  const w=canvas.clientWidth||1, h=canvas.clientHeight||1;
  renderer.setSize(w,h,false);
  persp.aspect=w/h; persp.updateProjectionMatrix();
  const asp=w/h;
  applyOrthoFrame(asp);
}
window.addEventListener('resize', resize);

let orthoHalfH=4, orthoCenter={x:0,z:0};
function applyOrthoFrame(asp){
  ortho.left=-orthoHalfH*asp; ortho.right=orthoHalfH*asp; ortho.top=orthoHalfH; ortho.bottom=-orthoHalfH;
  ortho.updateProjectionMatrix();
}

/* ===================== ÚJRAÉPÍTÉS ===================== */
function rebuildRoom(){
  roomGroupHolder.clear();
  const room=STATE.plan.room;
  const wallDef=D.WALLS.find(w=>w[0]===room.wallColor)||D.WALLS[2];
  const floorDef0=D.FLOORS.find(f=>f[0]===room.floorMaterial)||D.FLOORS[0];
  const g=E.buildRoomGroup(room, {wallColor:wallDef[1], floorDef:{hex:floorDef0[1], wood:floorDef0[2], stone: floorDef0[2]?0:1 }});
  roomGroupHolder.add(g);
  // akadályok (radiátor, oszlop)
  (room.obstacles||[]).forEach(o=>{
    const mat=E.genericMat(o.type==='radiator'?0xb9c4c9:0xcfcac0);
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(mm(o.w),mm(o.h),mm(o.d)), mat);
    const w=toWorld(o.x,o.y);
    mesh.position.set(w.x, mm(o.floorOffset+o.h/2), w.z);
    mesh.userData={obstacleId:o.id};
    mesh.castShadow=true;
    roomGroupHolder.add(mesh);
  });
  // közműjelölések – korábban egy apró (80mm átmérő, 14mm vastag), mindig a világ
  // Z tengelye felé néző korong volt: az ezzel nem párhuzamos falaknál (pl. L/U alakú
  // szoba oldalfalai) élével fordult a szemlélő felé, gyakorlatilag láthatatlanul.
  // Most jóval nagyobb, mindkét oldalról látható (DoubleSide), és a legközelebbi fal
  // felé fordítva (mint egy fali kapcsoló/konnektor-lap) – alacsony (pl. lefolyó)
  // jelölésnél pedig inkább padlóra fektetve, felülnézetből jól láthatóan.
  (room.utilities||[]).forEach(u=>{
    const colMap={outlet:0xe4322b,switch:0xe0a53a,water:0x3f8fb2,drain:0x6a7179,vent:0x8fb8a8};
    const mat=E.genericMat(colMap[u.type]||0xffffff); mat.side=THREE.DoubleSide;
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(mm(90),mm(90),mm(22),24), mat);
    const floorMounted = u.height<150;
    if(floorMounted){
      // padlóra szerelt jelölés (pl. lefolyó) – vízszintesen fekszik, felülről látszik
    } else {
      const near=nearestWall(room,{x:u.x,y:u.y});
      mesh.rotation.x=Math.PI/2;
      if(near) mesh.rotation.y=-near.ang;
    }
    const w=toWorld(u.x,u.y);
    mesh.position.set(w.x, mm(u.height), w.z);
    mesh.userData={utilityId:u.id};
    roomGroupHolder.add(mesh);
  });
}

function buildItemGroup(item){
  if(item.origin==='preset'){
    const preset=presetByCode(item.code);
    const cfg=E.makeCfg(preset, item, STATE.plan.props);
    return E.buildCabinet(cfg);
  } else {
    const ex=D.EXTRA_CATALOG.find(e=>e.id===item.code);
    return E.buildGeneric(ex);
  }
}
function rebuildItem(item){
  const old=itemMeshes.get(item.id);
  if(old) itemsHolder.remove(old.group);
  const built=buildItemGroup(item);
  const w=toWorld(item.x,item.y);
  built.group.position.set(w.x, mm(itemFloorOffset(item)), w.z);
  built.group.rotation.y=-(item.rot||0)*Math.PI/180;
  built.group.userData={itemId:item.id};
  itemsHolder.add(built.group);
  itemMeshes.set(item.id, {group:built.group, movers:built.movers, openT: STATE.plan.toggles.cabinetsOpen?1:0});
  applySelectionHighlight();
}
function repositionItem(item){
  // csak a pozíciót/forgatást frissíti, geometria-újraépítés nélkül – ez teszi lehetővé,
  // hogy húzás közben élőben, gördülékenyen kövesse a fal-/szomszéd-illesztést
  const m=itemMeshes.get(item.id);
  if(!m) return;
  const w=toWorld(item.x,item.y);
  m.group.position.set(w.x, mm(itemFloorOffset(item)), w.z);
  m.group.rotation.y=-(item.rot||0)*Math.PI/180;
}
function rebuildAllItems(){
  itemsHolder.clear(); itemMeshes.clear();
  STATE.plan.items.forEach(rebuildItem);
}
function fullRebuild(){ rebuildRoom(); rebuildAllItems(); frameCameraToRoom(); }

/* kiemelés kiválasztott bútoron */
function applySelectionHighlight(){
  itemMeshes.forEach((m,id)=>{
    const sel = STATE.selection && STATE.selection.type==='item' && STATE.selection.id===id;
    m.group.traverse(o=>{ if(o.isMesh){ o.userData._outlined=sel; } });
  });
}

/* ===================== KAMERA ===================== */
function roomBoundsMM(){
  const cs=STATE.plan.room.corners;
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  cs.forEach(c=>{minX=Math.min(minX,c.x);maxX=Math.max(maxX,c.x);minY=Math.min(minY,c.y);maxY=Math.max(maxY,c.y);});
  if(!cs.length) return {w:4,d:4};
  return {w:(maxX-minX)/1000, d:(maxY-minY)/1000};
}
function frameCameraToRoom(){
  const b=roomBoundsMM();
  const r=Math.max(b.w,b.d,2.5);
  if(STATE.view==='3d'){
    setCam3dSub(STATE.cam3d, r);
  } else if(STATE.view==='2d'){
    orthoHalfH=r*0.68; orthoCenter={x:0,z:0};
    ortho.position.set(0, 8, 0.0001); ortho.up.set(0,0,-1); ortho.lookAt(0,0,0);
    resize();
  } else if(STATE.view==='wall'){
    setWallViewCamera();
  }
}
function setCam3dSub(sub, r){
  const b=roomBoundsMM();
  const hx=b.w/2, hz=b.d/2;
  r=r||Math.max(b.w,b.d,2.5);
  const h=STATE.plan.room.ceilingHeight/1000;
  controls.target.set(0,h*0.4,0);
  if(sub==='front'){ persp.position.set(0, h*0.52, hz*0.92); }
  else if(sub==='top'){ persp.position.set(0.001, r*1.7, 0.001); }
  // "ferde" (alapértelmezett induló) nézet: elég messziről induljon, hogy az
  // egész helyiség beleférjen — korábban hx/hz (fél szélesség/mélység) alapján
  // számolt, túl közeli pozícióból indult (szinte az egyik sarokba lógott be a
  // kamera induláskor), ezért most a teljes r (szoba legnagyobb mérete) alapján,
  // nagyobb távolságra helyezzük.
  else { persp.position.set(r*0.95, Math.max(h, r*0.6), r*0.95); }
  controls.update();
}
function setWallViewCamera(){
  const segs=wallsOf(STATE.plan.room);
  if(!segs.length) return;
  STATE.wallViewIndex=Math.max(0,Math.min(segs.length-1,STATE.wallViewIndex));
  const seg=segs[STATE.wallViewIndex];
  const c=roomCenterMM();
  const midx=(seg.a.x+seg.b.x)/2-c.x, midy=(seg.a.y+seg.b.y)/2-c.y;
  const ang=wallAngle(seg);
  const nx=Math.sin(ang), ny=-Math.cos(ang); // befelé néző normál
  const dist=4;
  orthoHalfH=Math.max(seg.len/1000,STATE.plan.room.ceilingHeight/1000)*0.62;
  ortho.position.set(mm(midx)+nx*dist, STATE.plan.room.ceilingHeight/2000, mm(midy)+ny*dist);
  ortho.up.set(0,1,0);
  ortho.lookAt(mm(midx), STATE.plan.room.ceilingHeight/2000, mm(midy));
  resize();
}

/* ===================== FAL-ÁTLÁTSZÓSÁG (takaró falak levágása) ===================== */
function updateWallCutaway(){
  if(!STATE.plan) return;
  const walls=[];
  roomGroupHolder.traverse(o=>{ if(o.userData && o.userData.wallIndex!=null && o.userData.outwardNormal) walls.push(o); });
  if(!walls.length) return;
  const on = STATE.plan.toggles.hideCovering && (STATE.view==='3d'||STATE.view==='wall');
  if(!on){ walls.forEach(w=>w.visible=true); return; }
  const camPos=camera.position;
  const scored=walls.map(w=>{
    const n=w.userData.outwardNormal;
    const dot=(camPos.x-w.position.x)*n.x+(camPos.z-w.position.z)*n.z;
    return {w,dot};
  });
  scored.sort((a,b)=>a.dot-b.dot); // legnegatívabb = kamerától legtávolabbi fal elöl
  const showCount=Math.max(2, Math.ceil(scored.length/2));
  scored.forEach((s,i)=>{ s.w.visible = i<showCount; });
}

/* ===================== RENDER LOOP ===================== */
function animate(){
  requestAnimationFrame(animate);
  itemMeshes.forEach(m=>{
    const target = STATE.plan && STATE.plan.toggles.cabinetsOpen ? 1:0;
    if(m.openT!==target){ m.openT += (target-m.openT)*0.12; if(Math.abs(m.openT-target)<0.01) m.openT=target; }
    if(m.movers && m.movers.length) E.applyOpen(m.movers, m.openT);
  });
  if(STATE.view==='3d') controls.update();
  updateWallCutaway();
  renderer.render(scene, camera);
  updateDimLayer();
}

export function bootstrap(){
  resize(); animate();
}
window.__HOMELUX_STATE__=STATE;
window.__HOMELUX_PLAN__=()=>STATE.plan;

/* innen folytatódik a UI-réteg (ui.js importálja ezeket) */
export {
  STATE, D, E, uid, newPlan, newRoom, SHAPES,
  loadAllPlans, saveAllPlans, persistCurrentPlan, deletePlan,
  pushHistory, undo, redo, markDirty, saveNow, updateSaveLabel,
  computeTotals, itemBOM, extraAggregateLines, presetByCode, stockOf, stockLabel, fmtFt, handleCount, bomFromAppliance, isMachineLine,
  roomCenterMM, toWorld, toRoom, wallsOf, wallAngle, nearestWall, rayToWalls, cardinalDistances,
  itemFootprint, itemFamily, itemFloorOffset,
  renderer, scene, persp, ortho, controls,
  rebuildRoom, rebuildItem, rebuildAllItems, repositionItem, fullRebuild, applySelectionHighlight,
  roomBoundsMM, frameCameraToRoom, setCam3dSub, setWallViewCamera, resize,
  itemMeshes, roomGroupHolder, itemsHolder
};
export function getCamera(){ return camera; }
export function setCamera(c){ camera=c; }
function $(id){ return document.getElementById(id); }
function showToast(msg, undoCb){
  const t=$('toast'); $('toastMsg').textContent=msg;
  const ub=$('toastUndo');
  if(undoCb){ ub.style.display='inline'; ub.onclick=()=>{ undoCb(); t.classList.remove('show'); }; }
  else ub.style.display='none';
  t.classList.add('show');
  clearTimeout(t._tm); t._tm=setTimeout(()=>t.classList.remove('show'), 3200);
}
export {showToast, $};
function updateDimLayer(){ if(window.__HOMELUX_UI__ && window.__HOMELUX_UI__.updateDimLayer) window.__HOMELUX_UI__.updateDimLayer(); }

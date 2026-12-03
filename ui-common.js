/* ============================================================
   Közös UI segédfüggvények: modal, toast már app.js-ben, kamera/
   nézet váltók, pointer interakció (húzás, rajzolás, kiválasztás),
   méretvonal-réteg.
   ============================================================ */
import * as THREE from 'three';
import * as A from './app.js';
import {icon, refreshIcons} from './icons.js';
const STATE=A.STATE, D=A.D, E=A.E;
const $=A.$, showToast=A.showToast;
const mm=A.E.mm;

export const esc = s => String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const SNAP_WALL_DIST = 260;
export const SNAP_GRID = 50;

/* ===================== MODAL ===================== */
export function openModal(html, wide){
  const bg=$('modalGeneric'), box=$('modalGenericBox');
  box.className='modalBox'+(wide?' wide':'');
  box.innerHTML=`<button class="modalClose" id="mgClose">${icon('x',16)}</button>`+html;
  refreshIcons();
  bg.classList.add('on');
  $('mgClose').onclick=closeModal;
  bg.onclick=(e)=>{ if(e.target===bg) closeModal(); };
}
export function closeModal(){ $('modalGeneric').classList.remove('on'); }

/* ===================== NÉZET / KAMERA UI ===================== */
export function renderCanvasTop(){
  const el=$('canvasTop');
  const btn=(label,active,on)=>`<button data-v="${label}" class="${active?'on':''}">${label}</button>`;
  el.innerHTML = `
    <button data-view="2d" class="${STATE.view==='2d'?'on':''}">2D</button>
    <button data-view="3d" class="${STATE.view==='3d'?'on':''}">3D</button>
    <button data-view="wall" class="${STATE.view==='wall'?'on':''}">Falnézet</button>
    ${STATE.view==='wall' ? `<div class="sep"></div>
      <button data-wallnav="-1">‹</button>
      <span style="padding:7px 4px;font-size:11.5px;color:var(--dim);align-self:center">Fal ${STATE.wallViewIndex+1}/${A.wallsOf(STATE.plan.room).length}</span>
      <button data-wallnav="1">›</button>` : ''}
  `;
  el.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
    STATE.view=b.dataset.view;
    A.setCamera(STATE.view==='3d'?A.persp:A.ortho);
    A.controls.enabled = STATE.view==='3d';
    A.frameCameraToRoom();
    renderAllUI();
  });
  el.querySelectorAll('[data-wallnav]').forEach(b=>b.onclick=()=>{
    const n=A.wallsOf(STATE.plan.room).length;
    STATE.wallViewIndex=(STATE.wallViewIndex+parseInt(b.dataset.wallnav)+n)%n;
    A.setWallViewCamera(); renderAllUI();
  });
}
export function renderCamIcons(){
  const el=$('camIcons');
  if(STATE.view!=='3d'){ el.innerHTML=''; return; }
  const items=[['oblique','Ferde'],['front','Elöl'],['top','Felül']];
  el.innerHTML=items.map(([k,n])=>`<button class="railBtn" data-cam="${k}" style="min-width:auto;padding:8px 12px;font-size:11px;${STATE.cam3d===k?'color:#fff;border-color:var(--acc);background:var(--acc)':''}">${n}</button>`).join('');
  el.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>{ STATE.cam3d=b.dataset.cam; A.setCam3dSub(STATE.cam3d); renderCamIcons(); });
}
export function renderLeftRail(){
  const el=$('leftRail');
  const t=STATE.plan.toggles;
  const railBtn=(key,iconName,label,title,on)=>`<button class="railBtn ${on?'on':''}" data-rail="${key}" title="${title}">${icon(iconName,18)}<span>${label}</span></button>`;
  let html = railBtn('home','home','Kezdőoldal','Kezdőoldal (a terv megmarad)',false)
    + railBtn('dims','ruler','Méretek','Méretek be/ki',t.dims)
    + railBtn('details','info','Részletek','Részletek be/ki',t.details);
  if(STATE.view==='3d') html += railBtn('open','door-open','Nyitás','Szekrény nyitása',t.cabinetsOpen);
  if(STATE.view==='3d'||STATE.view==='wall') html += railBtn('hideCovering','scan','Falak','Takaró falak levágása',t.hideCovering);
  html += railBtn('save','save','Mentés','Mentés (Ctrl+S)',false);
  html += railBtn('share','share-2','Megosztás','Megosztás',false);
  html += railBtn('ai','sparkles','AI terv','AI terv / Elmentem későbbre',false);
  el.innerHTML = `<button class="btn sm" id="btnSaveState" style="white-space:nowrap">${icon('save',14)} Még nincs mentve</button>` + html;
  A.updateSaveLabel();
  el.querySelectorAll('[data-rail]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.rail;
    if(k==='home'){ window.__HOMELUX_START__ && window.__HOMELUX_START__.open(); return; }
    if(k==='dims'){ t.dims=!t.dims; }
    else if(k==='details'){ t.details=!t.details; }
    else if(k==='open'){ t.cabinetsOpen=!t.cabinetsOpen; }
    else if(k==='hideCovering'){ t.hideCovering=!t.hideCovering; }
    else if(k==='save'){ A.saveNow(); }
    else if(k==='share'){ openShareModal(); }
    else if(k==='ai'){ openAiLaterModal(); }
    A.markDirty(); renderLeftRail();
  });
  $('btnSaveState').onclick=A.saveNow;
}

/* ===================== KIJELÖLÉS / POINTER ===================== */
let dragState=null;
let downPt=null, moved=false;

function canvasPoint(e){
  const r=A.renderer.domElement.getBoundingClientRect();
  return { x:e.clientX-r.left, y:e.clientY-r.top, w:r.width, h:r.height };
}
function ndc(e){
  const p=canvasPoint(e);
  return new THREE.Vector2((p.x/p.w)*2-1, -(p.y/p.h)*2+1);
}
const raycaster=new THREE.Raycaster();
const dragPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function groundHit(e, planeYMeters){
  dragPlane.constant = -(planeYMeters||0);
  raycaster.setFromCamera(ndc(e), A.getCamera());
  const pt=new THREE.Vector3();
  if(!raycaster.ray.intersectPlane(dragPlane, pt)) return null;
  return A.toRoom(pt.x, pt.z);
}
export function projectToScreen(xmm, ymm, ymHeight){
  const w=A.toWorld(xmm,ymm);
  const v=new THREE.Vector3(w.x, ymHeight!=null?mm(ymHeight):0, w.z);
  v.project(A.getCamera());
  const r=A.renderer.domElement.getBoundingClientRect();
  return { x:(v.x*0.5+0.5)*r.width, y:(-v.y*0.5+0.5)*r.height, visible: v.z<1 };
}

function snapGrid(pt){ return {x:Math.round(pt.x/SNAP_GRID)*SNAP_GRID, y:Math.round(pt.y/SNAP_GRID)*SNAP_GRID}; }

function hitCorner(e){
  if(STATE.step!==1) return null;
  const p=canvasPoint(e);
  let best=null;
  STATE.plan.room.corners.forEach((c,i)=>{
    const s=projectToScreen(c.x,c.y);
    const d=Math.hypot(s.x-p.x,s.y-p.y);
    if(d<16 && (!best||d<best.d)) best={i,d};
  });
  return best?best.i:null;
}
function hitOpening(e){
  if(STATE.step!==1) return null;
  const p=canvasPoint(e); let best=null;
  const segs=A.wallsOf(STATE.plan.room);
  (STATE.plan.room.openings||[]).forEach(o=>{
    const seg=segs[o.wallIndex]; if(!seg) return;
    const t=(o.offset+o.width/2)/seg.len;
    const x=seg.a.x+(seg.b.x-seg.a.x)*t, y=seg.a.y+(seg.b.y-seg.a.y)*t;
    const s=projectToScreen(x,y, (o.parapet||0)+o.height/2);
    const d=Math.hypot(s.x-p.x,s.y-p.y);
    if(d<18 && (!best||d<best.d)) best={id:o.id,d};
  });
  return best?best.id:null;
}
function hitObstacle(e){
  if(STATE.step!==1) return null;
  const p=canvasPoint(e); let best=null;
  (STATE.plan.room.obstacles||[]).forEach(o=>{
    const s=projectToScreen(o.x,o.y, o.floorOffset+o.h/2);
    const d=Math.hypot(s.x-p.x,s.y-p.y);
    if(d<22 && (!best||d<best.d)) best={id:o.id,d};
  });
  return best?best.id:null;
}
function hitUtility(e){
  if(STATE.step!==1) return null;
  const p=canvasPoint(e); let best=null;
  (STATE.plan.room.utilities||[]).forEach(u=>{
    const s=projectToScreen(u.x,u.y, u.height);
    const d=Math.hypot(s.x-p.x,s.y-p.y);
    if(d<22 && (!best||d<best.d)) best={id:u.id,d};
  });
  return best?best.id:null;
}
function hitWall(e){
  if(STATE.step!==1) return null;
  const p=canvasPoint(e); let best=null;
  A.wallsOf(STATE.plan.room).forEach(seg=>{
    const sa=projectToScreen(seg.a.x,seg.a.y), sb=projectToScreen(seg.b.x,seg.b.y);
    const d=distToSeg(p,sa,sb);
    if(d<12 && (!best||d<best.d)) best={idx:seg.idx,d};
  });
  return best?best.idx:null;
}
function distToSeg(p,a,b){
  const dx=b.x-a.x,dy=b.y-a.y, len2=dx*dx+dy*dy||1;
  let t=((p.x-a.x)*dx+(p.y-a.y)*dy)/len2; t=Math.max(0,Math.min(1,t));
  const x=a.x+dx*t,y=a.y+dy*t;
  return Math.hypot(p.x-x,p.y-y);
}
function hitItem(e){
  if(STATE.step!==2) return null;
  if(STATE.view==='3d' || STATE.view==='wall'){
    raycaster.setFromCamera(ndc(e), A.getCamera());
    const hits=raycaster.intersectObjects(A.itemsHolder.children, true);
    for(const h of hits){
      let o=h.object;
      while(o && !o.userData.itemId) o=o.parent;
      if(o) return o.userData.itemId;
    }
    return null;
  }
  const p=canvasPoint(e); let best=null;
  STATE.plan.items.forEach(it=>{
    const fp=A.itemFootprint(it);
    const corners=rectCorners(it.x,it.y,fp.w,fp.d,it.rot||0);
    const sc=corners.map(c=>projectToScreen(c.x,c.y));
    if(pointInPoly(p,sc)){
      const area=fp.w*fp.d;
      if(!best||area<best.area) best={id:it.id,area};
    }
  });
  return best?best.id:null;
}
function rectCorners(cx,cy,w,d,rotDeg){
  const rad=rotDeg*Math.PI/180;
  const hw=w/2, hd=d/2;
  const pts=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]];
  return pts.map(([lx,ly])=>({
    x:cx+lx*Math.cos(rad)-ly*Math.sin(rad),
    y:cy+lx*Math.sin(rad)+ly*Math.cos(rad)
  }));
}
function pointInPoly(p,poly){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const xi=poly[i].x,yi=poly[i].y,xj=poly[j].x,yj=poly[j].y;
    if(((yi>p.y)!==(yj>p.y)) && (p.x < (xj-xi)*(p.y-yi)/(yj-yi)+xi)) inside=!inside;
  }
  return inside;
}

export function wallInward(seg){
  const ang=A.wallAngle(seg)*180/Math.PI;
  return ang+90;
}
const ITEM_GAP = 0; // mm – szomszédos elemek között (0 = pont egymáshoz érnek)
function resolveWallOverlap(item, seg, tMM, halfWidth){
  const fam=A.itemFamily(item);
  let lo=tMM-halfWidth, hi=tMM+halfWidth;
  const minT=0, maxT=seg.len;
  STATE.plan.items.forEach(o=>{
    if(o.id===item.id || o.wallIndex!==item.wallIndex) return;
    if(A.itemFamily(o)!==fam) return;
    const oFp=A.itemFootprint(o);
    const oT=projectOntoSeg(seg, o.x, o.y)*seg.len, oHalf=oFp.w/2;
    const oLo=oT-oHalf-ITEM_GAP, oHi=oT+oHalf+ITEM_GAP;
    if(lo<oHi && hi>oLo){
      const center=(lo+hi)/2;
      const pushLeftCenter=oLo-halfWidth, pushRightCenter=oHi+halfWidth;
      const distLeft=Math.abs(center-pushLeftCenter), distRight=Math.abs(center-pushRightCenter);
      const newCenter = distLeft<=distRight ? pushLeftCenter : pushRightCenter;
      lo=newCenter-halfWidth; hi=newCenter+halfWidth;
    }
  });
  return Math.max(minT, Math.min(maxT, (lo+hi)/2));
}
function resolveOpeningOverlap(opening, seg, offset){
  let lo=offset, hi=offset+opening.width;
  const maxT=seg.len;
  STATE.plan.room.openings.forEach(o=>{
    if(o.id===opening.id || o.wallIndex!==opening.wallIndex) return;
    const oLo=o.offset, oHi=o.offset+o.width;
    if(lo<oHi && hi>oLo){
      const center=(lo+hi)/2;
      const leftLo=oLo-opening.width, leftHi=oLo;
      const rightLo=oHi, rightHi=oHi+opening.width;
      // csak akkor választható egy irány, ha a nyílászáró ténylegesen elfér ott a
      // fal határain belül – enélkül egy "túl szűk" push (pl. a fal végéhez közel)
      // kieshetne a falból, amit a végső clamp visszarángatna az ütköző helyre.
      const leftOk=leftLo>=0, rightOk=rightHi<=maxT;
      if(leftOk && rightOk){
        const distLeft=Math.abs(center-(leftLo+opening.width/2));
        const distRight=Math.abs(center-(rightLo+opening.width/2));
        if(distLeft<=distRight){ lo=leftLo; hi=leftHi; } else { lo=rightLo; hi=rightHi; }
      } else if(leftOk){ lo=leftLo; hi=leftHi; }
      else if(rightOk){ lo=rightLo; hi=rightHi; }
      // ha egyik irányba sem fér el (túl rövid a fal), marad az ütköző pozíción –
      // ennél jobb hely nincs ezen a falon.
    }
  });
  return Math.max(0, Math.min(maxT-opening.width, lo));
}
export function applyLiveItemSnap(item, rawX, rawY){
  // tisztán a "nyers" kurzor-pozícióból (rawX,rawY) számol – ez teszi lehetővé, hogy
  // húzás KÖZBEN, élőben kövesse a fal- és szomszéd-illesztést (forgatás is élőben vált),
  // nem csak elengedéskor.
  const near=A.nearestWall(STATE.plan.room,{x:rawX,y:rawY});
  const fp=A.itemFootprint(item);
  // a küszöböt a bútor mélységével is meg kell növelni: egy már a falhoz illesztett elem
  // közepe a fal vonalától d/2+falvastagság/2 távolságra van, ez önmagában meghaladhatja
  // az alap küszöböt (pl. 610 mm mély alsószekrénynél) – enélkül egy puszta kattintás
  // (ami újra meghívja ezt a függvényt) véletlenül "leválasztaná" a falról.
  if(near && near.dist < SNAP_WALL_DIST+fp.d/2){
    const segs=A.wallsOf(STATE.plan.room); const seg=segs[near.idx];
    const normDeg=wallInward(seg);
    const rad=normDeg*Math.PI/180;
    // a fal mentén ne lógjon bele a sarkon lévő merőleges falba: a fél szélesség + kis hézag
    const edgeClear=(fp.w/2+CORNER_CLEARANCE)/seg.len;
    let tClamped = seg.len>fp.w ? Math.max(edgeClear, Math.min(1-edgeClear, near.t)) : 0.5;
    item.wallIndex = near.idx; // a szomszéd-ütközés vizsgálathoz kell, hogy már a jó falon legyen
    const tMM = resolveWallOverlap(item, seg, tClamped*seg.len, fp.w/2);
    tClamped = Math.max(edgeClear, Math.min(1-edgeClear, tMM/seg.len));
    const px=seg.a.x+(seg.b.x-seg.a.x)*tClamped;
    const py=seg.a.y+(seg.b.y-seg.a.y)*tClamped;
    const inset=fp.d/2+STATE.plan.room.wallThickness/2;
    item.x = px+Math.cos(rad)*inset;
    item.y = py+Math.sin(rad)*inset;
    item.rot = ((A.wallAngle(seg)*180/Math.PI)%360+360)%360;
  } else {
    item.x = rawX; item.y = rawY; item.wallIndex=null;
  }
}
export function snapItemToWalls(item){ applyLiveItemSnap(item, item.x, item.y); }

const CORNER_CLEARANCE = 10; // mm – kis hézag a sarkoknál, hogy ne lógjon bele a derékszögű falba
function projectOntoSeg(seg, x, y){
  const dx=seg.b.x-seg.a.x, dy=seg.b.y-seg.a.y, len2=(dx*dx+dy*dy)||1;
  return ((x-seg.a.x)*dx+(y-seg.a.y)*dy)/len2; // 0..1 (a szakaszon kívül is lehet)
}
function findFreeSpotOnWall(family, widthMM){
  const room=STATE.plan.room;
  const segs=A.wallsOf(room);
  const inset = room.wallThickness/2 + CORNER_CLEARANCE;
  for(const seg of segs){
    if(seg.len < widthMM + inset*2) continue; // ez a fal túl rövid ehhez az elemhez
    const sameWall = STATE.plan.items.filter(it=>it.wallIndex===seg.idx && A.itemFamily(it)===family);
    let maxEndT=inset;
    sameWall.forEach(it=>{
      const t=projectOntoSeg(seg, it.x, it.y);
      const fp=A.itemFootprint(it);
      const tEnd = t*seg.len + fp.w/2;
      if(tEnd>maxEndT) maxEndT=tEnd;
    });
    const startT=maxEndT, endT=startT+widthMM;
    if(endT<=seg.len-inset){
      const centerT=startT+widthMM/2;
      const px=seg.a.x+(seg.b.x-seg.a.x)*(centerT/seg.len);
      const py=seg.a.y+(seg.b.y-seg.a.y)*(centerT/seg.len);
      return {x:px,y:py};
    }
  }
  const c=A.roomCenterMM();
  return {x:c.x,y:c.y};
}
export function placeCatalogItem(code, origin){
  const w = origin==='preset' ? A.presetByCode(code).w : D.EXTRA_CATALOG.find(e=>e.id===code).w;
  const item = {id:A.uid(), code, origin, x:0, y:0, rot:0, wallIndex:null,
    sinkType:'none', hobType:'none', hoodType:'none', fridgeIn:false, faucet:null};
  const family = A.itemFamily(item);
  const guess = family ? findFreeSpotOnWall(family,w) : A.roomCenterMM();
  item.x=guess.x; item.y=guess.y;
  if(family) snapItemToWalls(item);
  STATE.plan.items.push(item);
  A.rebuildItem(item);
  STATE.selection={type:'item', id:item.id};
  A.pushHistory();
  showToast('Elem elhelyezve', ()=>{ removeItem(item.id); });
  return item;
}
export function removeItem(id){
  const idx=STATE.plan.items.findIndex(i=>i.id===id);
  if(idx<0) return;
  STATE.plan.items.splice(idx,1);
  const m=A.itemMeshes.get(id); if(m) A.itemsHolder.remove(m.group);
  A.itemMeshes.delete(id);
  if(STATE.selection && STATE.selection.type==='item' && STATE.selection.id===id) STATE.selection=null;
  A.pushHistory();
}

/* ===================== POINTER EVENTS ===================== */
export function initInteraction(){
  const el=A.renderer.domElement;
  el.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  el.addEventListener('wheel', onWheel, {passive:false});
}
function onWheel(e){
  if(STATE.view==='3d') return;
  e.preventDefault();
  const f=Math.exp(e.deltaY*0.001);
  const orthoAny=A.ortho;
  orthoAny._halfH = (orthoAny._halfH|| (orthoAny.top));
  changeOrthoZoom(f);
}
function changeOrthoZoom(f){
  const newHalf=Math.max(0.8,Math.min(20, A.ortho.top*f));
  const asp=(A.ortho.right-A.ortho.left)/(A.ortho.top-A.ortho.bottom);
  A.ortho.top=newHalf; A.ortho.bottom=-newHalf; A.ortho.left=-newHalf*asp; A.ortho.right=newHalf*asp;
  A.ortho.updateProjectionMatrix();
}

function startDrag(d, is3D){
  dragState=d;
  if(is3D) A.controls.enabled=false;
}
function onDown(e){
  downPt=canvasPoint(e); moved=false;

  if(STATE.mode==='drawCustom'){
    const pt=snapGrid(groundHit(e));
    if(!pt) return;
    const pts=STATE.drawPoints;
    if(pts.length>=3){
      const first=pts[0];
      if(Math.hypot(pt.x-first.x,pt.y-first.y)<120){ finishCustomDraw(); return; }
    }
    pts.push(pt);
    renderDrawGhost();
    renderAllUI();
    return;
  }

  const is2D = STATE.view==='2d';
  const is3D = STATE.view==='3d';
  // elem (nyílászáró/akadály/közmű/bútor) mozgatása 2D-ben ÉS 3D-ben is működik; a
  // szobaforma (sarok/fal) szerkesztése csak 2D-ben, Falnézetben csak kijelölés van.
  if(STATE.step===1){
    if(is2D){
      const ci=hitCorner(e);
      if(ci!=null){ startDrag({kind:'corner', index:ci}, false); STATE.selection={type:'corner', index:ci}; renderAllUI(); return; }
      const wi=hitWall(e);
      if(wi!=null){
        const oi=hitOpening(e); if(oi){ startDrag({kind:'opening', id:oi, start:groundHit(e)}, false); STATE.selection={type:'opening', id:oi}; renderAllUI(); return; }
        const obI=hitObstacle(e); if(obI){ startDrag({kind:'obstacle', id:obI}, false); STATE.selection={type:'obstacle', id:obI}; renderAllUI(); return; }
        const uI=hitUtility(e); if(uI){ startDrag({kind:'utility', id:uI}, false); STATE.selection={type:'utility', id:uI}; renderAllUI(); return; }
        startDrag({kind:'wall', index:wi, last:groundHit(e)}, false);
        STATE.selection={type:'wall', index:wi}; renderAllUI(); return;
      }
    }
    const oi=hitOpening(e);
    if(oi!=null){
      STATE.selection={type:'opening', id:oi};
      if(is2D||is3D){ const o=STATE.plan.room.openings.find(x=>x.id===oi); startDrag({kind:'opening', id:oi, planeY:mm((o.parapet||0)+o.height/2)}, is3D); }
      renderAllUI(); return;
    }
    const obI=hitObstacle(e);
    if(obI!=null){
      STATE.selection={type:'obstacle', id:obI};
      if(is2D||is3D){ const o=STATE.plan.room.obstacles.find(x=>x.id===obI); startDrag({kind:'obstacle', id:obI, planeY:mm(o.floorOffset+o.h/2)}, is3D); }
      renderAllUI(); return;
    }
    const uI=hitUtility(e);
    if(uI!=null){
      STATE.selection={type:'utility', id:uI};
      if(is2D||is3D){ const u=STATE.plan.room.utilities.find(x=>x.id===uI); startDrag({kind:'utility', id:uI, planeY:mm(u.height)}, is3D); }
      renderAllUI(); return;
    }
    dragState=null;
    if(is2D){ STATE.selection=null; renderAllUI(); }
    // 3D/Falnézet üres területre kattintva: a kijelölés törlését csak mozdulatlan
    // kattintáskor (onUp) döntjük el, nehogy egy kamera-forgatás törölje a kijelölést.
  } else if(STATE.step===2){
    const ii=hitItem(e);
    if(ii!=null){
      STATE.selection={type:'item', id:ii};
      A.applySelectionHighlight();
      if(is2D||is3D){
        const it=STATE.plan.items.find(x=>x.id===ii);
        const fh = it.origin==='preset' ? (A.presetByCode(it.code).h||D.FAMILY[A.presetByCode(it.code).f].h) : (D.EXTRA_CATALOG.find(x=>x.id===it.code)||{}).h||800;
        startDrag({kind:'item', id:ii, planeY:mm(A.itemFloorOffset(it)+fh*0.4)}, is3D);
      }
      renderAllUI();
      return;
    }
    dragState=null;
    if(is2D){ STATE.selection=null; A.applySelectionHighlight(); renderAllUI(); }
  } else {
    dragState=null;
  }
}
function onMove(e){
  if(downPt){
    const p=canvasPoint(e);
    if(Math.hypot(p.x-downPt.x,p.y-downPt.y)>4) moved=true;
  }
  if(!dragState) return;
  const pt=groundHit(e, dragState.planeY); if(!pt) return;
  if(dragState.kind==='corner'){
    const s=snapGrid(pt);
    STATE.plan.room.corners[dragState.index]=s;
    A.rebuildRoom();
  } else if(dragState.kind==='wall'){
    const room=STATE.plan.room;
    const segsBefore=A.wallsOf(room);
    const seg=segsBefore[dragState.index];
    const ang=A.wallAngle(seg);
    const nx=Math.sin(ang), ny=-Math.cos(ang);
    const dx=pt.x-dragState.last.x, dy=pt.y-dragState.last.y;
    const delta=dx*nx+dy*ny;
    const ia=dragState.index, ib=(dragState.index+1)%room.corners.length;
    room.corners[ia]={x:room.corners[ia].x+nx*delta, y:room.corners[ia].y+ny*delta};
    room.corners[ib]={x:room.corners[ib].x+nx*delta, y:room.corners[ib].y+ny*delta};
    dragState.last=pt;
    A.rebuildRoom();
  } else if(dragState.kind==='obstacle'){
    const o=STATE.plan.room.obstacles.find(x=>x.id===dragState.id);
    const s=snapGrid(pt); o.x=s.x; o.y=s.y;
    A.rebuildRoom();
  } else if(dragState.kind==='utility'){
    const u=STATE.plan.room.utilities.find(x=>x.id===dragState.id);
    const s=snapGrid(pt); u.x=s.x; u.y=s.y;
    A.rebuildRoom();
  } else if(dragState.kind==='opening'){
    const o=STATE.plan.room.openings.find(x=>x.id===dragState.id);
    // ha a kurzor egy MÁSIK falhoz közel van, és az elfér ott, átvált a nyílászáró
    // fala – korábban az offset mindig az eredeti o.wallIndex falán maradt, így
    // nem lehetett másik falra áthúzni.
    const near=A.nearestWall(STATE.plan.room, pt);
    if(near && near.idx!==o.wallIndex && near.dist<SNAP_WALL_DIST && near.len>=o.width){
      o.wallIndex=near.idx;
    }
    const seg=A.wallsOf(STATE.plan.room)[o.wallIndex];
    const dx=seg.b.x-seg.a.x, dy=seg.b.y-seg.a.y, len2=dx*dx+dy*dy||1;
    const t=((pt.x-seg.a.x)*dx+(pt.y-seg.a.y)*dy)/len2;
    let offset=t*seg.len - o.width/2;
    offset=Math.max(0, Math.min(seg.len-o.width, offset));
    // nem lehet másik, ugyanazon a falon lévő nyílászáróra ráhúzni – ha átfedne,
    // a legközelebbi szabad helyre csúsztatjuk.
    offset=resolveOpeningOverlap(o, seg, offset);
    o.offset=Math.round(offset/10)*10;
    A.rebuildRoom();
  } else if(dragState.kind==='item'){
    const it=STATE.plan.items.find(x=>x.id===dragState.id);
    // élőben illeszkedik a falhoz/szomszédhoz már húzás közben is (nem csak elengedéskor) –
    // a forgatás is azonnal vált, amint másik falhoz kerül a kurzor.
    applyLiveItemSnap(it, pt.x, pt.y);
    A.repositionItem(it);
  }
}
function onUp(e){
  if(dragState){
    // csak akkor véglegesítjük (előzmény), ha ténylegesen történt húzás; a pozíció/forgatás
    // már élőben, minden mozdulatnál frissült, itt nincs több teendő rajta.
    // egy puszta kattintás (kijelölés) ne mozdítsa/illessze újra az elemet.
    if(moved){
      A.pushHistory();
    }
    if(STATE.view==='3d') A.controls.enabled=true;
    dragState=null;
    renderAllUI();
  } else if(downPt && !moved && STATE.view!=='2d'){
    // 3D/Falnézet: üres területre (vagy forgatás nélküli) kattintáskor itt dől el
    // a kijelölés — így egy kamera-forgatás indítása nem törli véletlenül.
    if(STATE.step===2){
      const ii=hitItem(e);
      STATE.selection = ii!=null ? {type:'item', id:ii} : null;
      A.applySelectionHighlight();
    } else if(STATE.step===1){
      const oi=hitOpening(e), obI=hitObstacle(e), uI=hitUtility(e);
      STATE.selection = oi!=null?{type:'opening', id:oi} : obI!=null ? {type:'obstacle', id:obI} : uI!=null ? {type:'utility', id:uI} : null;
    }
    renderAllUI();
  }
  downPt=null;
}

/* ===================== EGYEDI RAJZOLÁS ===================== */
let ghostLine=null;
export function startCustomDraw(){
  STATE.mode='drawCustom';
  STATE.drawPoints=[];
  STATE.selection=null;
  A.roomGroupHolder.visible=false;
  A.itemsHolder.visible=false;
  if(STATE.view!=='2d'){ STATE.view='2d'; A.setCamera(A.ortho); A.controls.enabled=false; A.frameCameraToRoom(); }
  renderAllUI();
}
export function cancelCustomDraw(){
  STATE.mode='select'; STATE.drawPoints=[];
  clearGhost();
  A.roomGroupHolder.visible=true;
  A.itemsHolder.visible=true;
  renderAllUI();
}
function clearGhost(){ if(ghostLine){ A.roomGroupHolder.parent && A.scene.remove(ghostLine); ghostLine=null; } }
function renderDrawGhost(){
  if(ghostLine){ A.scene.remove(ghostLine); ghostLine=null; }
  const pts=STATE.drawPoints;
  if(pts.length<1) return;
  const geo=new THREE.BufferGeometry().setFromPoints(pts.map(p=>{ const w=A.toWorld(p.x,p.y); return new THREE.Vector3(w.x,0.01,w.z); }));
  ghostLine=new THREE.Line(geo, new THREE.LineBasicMaterial({color:0xe4322b}));
  A.scene.add(ghostLine);
}
export function finishCustomDraw(){
  const pts=STATE.drawPoints;
  if(pts.length<3) return;
  STATE.plan.room.corners=pts.map(p=>({x:p.x,y:p.y}));
  STATE.plan.room.shape='custom';
  STATE.plan.room.openings=[]; STATE.plan.room.obstacles=STATE.plan.room.obstacles||[];
  STATE.mode='select'; STATE.drawPoints=[];
  clearGhost();
  A.roomGroupHolder.visible=true;
  A.itemsHolder.visible=true;
  A.fullRebuild();
  A.pushHistory();
  renderAllUI();
}
export function undoLastDrawPoint(){
  if(STATE.drawPoints.length) STATE.drawPoints.pop();
  renderDrawGhost(); renderAllUI();
}

/* ===================== MOZGATÓ FOGÓ (kijelölt, húzható elem) ===================== */
function selectionHandleInfo(){
  const s=STATE.selection;
  if(!s) return null;
  if(s.type==='item'){
    const it=STATE.plan.items.find(x=>x.id===s.id); if(!it) return null;
    const fh = it.origin==='preset' ? (A.presetByCode(it.code).h||D.FAMILY[A.presetByCode(it.code).f].h) : (D.EXTRA_CATALOG.find(x=>x.id===it.code)||{}).h||800;
    const heightMM = A.itemFloorOffset(it)+fh*0.4;
    return {x:it.x, y:it.y, heightMM, drag:{kind:'item', id:it.id, planeY:mm(heightMM)}};
  }
  if(s.type==='opening'){
    const o=STATE.plan.room.openings.find(x=>x.id===s.id); if(!o) return null;
    const seg=A.wallsOf(STATE.plan.room)[o.wallIndex]; if(!seg) return null;
    const t=(o.offset+o.width/2)/seg.len;
    const x=seg.a.x+(seg.b.x-seg.a.x)*t, y=seg.a.y+(seg.b.y-seg.a.y)*t;
    const heightMM=(o.parapet||0)+o.height/2;
    return {x, y, heightMM, drag:{kind:'opening', id:o.id, planeY:mm(heightMM)}};
  }
  if(s.type==='obstacle'){
    const o=STATE.plan.room.obstacles.find(x=>x.id===s.id); if(!o) return null;
    const heightMM=o.floorOffset+o.h/2;
    return {x:o.x, y:o.y, heightMM, drag:{kind:'obstacle', id:o.id, planeY:mm(heightMM)}};
  }
  if(s.type==='utility'){
    const u=STATE.plan.room.utilities.find(x=>x.id===s.id); if(!u) return null;
    return {x:u.x, y:u.y, heightMM:u.height, drag:{kind:'utility', id:u.id, planeY:mm(u.height)}};
  }
  return null;
}
let moveHandleWired=false;
export function updateMoveHandle(){
  const el=$('moveHandle');
  const info = (STATE.plan && STATE.view!=='wall') ? selectionHandleInfo() : null;
  if(!info){ el.style.display='none'; return; }
  if(!moveHandleWired){
    el.innerHTML = icon('move', 17);
    el.addEventListener('pointerdown', onMoveHandleDown);
    moveHandleWired=true;
    refreshIcons();
  }
  const s=projectToScreen(info.x, info.y, info.heightMM);
  if(!s.visible){ el.style.display='none'; return; }
  el.style.left=s.x+'px'; el.style.top=s.y+'px'; el.style.display='grid';
}
function onMoveHandleDown(e){
  const info=selectionHandleInfo();
  if(!info) return;
  e.preventDefault();
  downPt=canvasPoint(e); moved=false;
  startDrag(info.drag, STATE.view==='3d');
}

/* ===================== MÉRETVONAL RÉTEG ===================== */
export function updateDimLayer(){
  const layer=$('dimLayer');
  if(!STATE.plan) return;
  let html='';
  const t=STATE.plan.toggles;
  if(t.dims && (STATE.view==='2d'||STATE.view==='wall') && STATE.step===1){
    if(STATE.view==='2d'){
      A.wallsOf(STATE.plan.room).forEach(seg=>{
        const mx=(seg.a.x+seg.b.x)/2, my=(seg.a.y+seg.b.y)/2;
        const s=projectToScreen(mx,my);
        if(s.visible) html+=`<div class="dimlbl" style="left:${s.x}px;top:${s.y}px">${(seg.len/10).toFixed(0)} cm</div>`;
      });
      const area=E.polyArea(STATE.plan.room.corners)/1e6;
      const c=A.roomCenterMM(); const sc=projectToScreen(c.x,c.y);
      if(sc.visible) html+=`<div class="dimlbl" style="left:${sc.x}px;top:${sc.y}px;background:#0d0e10;opacity:.9">${area.toFixed(2)} m²</div>`;
    }
  }
  if(t.details && STATE.step===2){
    STATE.plan.items.forEach(it=>{
      const fp=A.itemFootprint(it);
      const h = it.origin==='preset' ? (A.presetByCode(it.code).h||D.FAMILY[A.presetByCode(it.code).f].h) : (D.EXTRA_CATALOG.find(x=>x.id===it.code)||{}).h||800;
      const s=projectToScreen(it.x,it.y, A.itemFloorOffset(it)+h+60);
      if(s.visible){
        const nm = it.origin==='preset'? A.presetByCode(it.code).c : (D.EXTRA_CATALOG.find(x=>x.id===it.code)||{}).sku;
        html+=`<div class="itemlbl" style="left:${s.x}px;top:${s.y}px"><b>${esc(nm)}</b><span>${fp.w}×${fp.d} mm</span></div>`;
      }
    });
  }
  layer.innerHTML=html;
  if(window.__HOMELUX_POSITION_MINICARD__) window.__HOMELUX_POSITION_MINICARD__();
  updateMoveHandle();
}

/* ===================== MEGOSZTÁS / AI (demó) ===================== */
export function openShareModal(){
  A.persistCurrentPlan();
  const data=btoa(encodeURIComponent(JSON.stringify(STATE.plan))).replace(/=+$/,'');
  const url=location.origin+location.pathname+'#c='+data;
  openModal(`
    <h3>Terv megosztása</h3>
    <div class="msub">A legutóbbi módosításokat elmentettük; a link ezt a változatot tartalmazza.</div>
    <label class="fld"><div class="lbl"><span>Link</span></div><input type="text" readonly value="${esc(url)}" id="shareUrl"></label>
    <button class="btn primary block" id="copyLinkBtn" style="margin-bottom:14px">Link másolása</button>
    <div class="btnrow">
      <a class="btn block" style="text-decoration:none;text-align:center" target="_blank"
         href="mailto:?subject=${encodeURIComponent('NovaKonyha terv')}&body=${encodeURIComponent('Nézd meg a konyhatervemet: '+url)}">E-mail</a>
      <a class="btn block" style="text-decoration:none;text-align:center" target="_blank"
         href="https://wa.me/?text=${encodeURIComponent('NovaKonyha terv: '+url)}">WhatsApp</a>
      <a class="btn block" style="text-decoration:none;text-align:center" target="_blank"
         href="sms:?body=${encodeURIComponent('NovaKonyha terv: '+url)}">SMS</a>
    </div>
    <p class="note" style="margin-top:12px">Demó: a link a teljes konfigurációt kódolva tartalmazza, ezért valódi szerver nélkül is megnyitható bárhol ugyanebből a fájlból.</p>
  `, true);
  $('copyLinkBtn').onclick=()=>{ navigator.clipboard.writeText(url).then(()=>showToast('Link vágólapra másolva.')); };
}
export function openAiLaterModal(){
  A.persistCurrentPlan();
  openModal(`
    <h3>AI látványterv &amp; Elmentem későbbre</h3>
    <div class="msub">Készítsen konyhai környezet látványtervet mesterséges intelligenciával, vagy küldje el magának a tervet.</div>
    <div class="warnNote">Demó megjegyzés: az AI látványterv-generálás ebben a bemutató verzióban nincs összekötve képgeneráló szolgáltatással – ez csak a felületet mutatja be.</div>
    <div class="sec"><h4>1. Saját fotó feltöltése</h4>
      <input type="file" accept="image/*" style="width:100%;color:var(--dim);font-size:12px">
    </div>
    <div class="sec"><h4>2. Stílus kiválasztása</h4>
      <div class="tiles">${['Modern','Skandináv','Klasszikus','Prémium','Vidéki'].map(s=>`<button class="tile small" data-style="${s}">${s}</button>`).join('')}</div>
    </div>
    <div class="sec"><h4>3. Egyedi prompt megadása</h4>
      <textarea placeholder="Írja le a kívánt konyhai környezetet…" style="width:100%;min-height:60px;background:var(--card2);border:1px solid var(--line2);color:var(--txt);border-radius:8px;padding:9px" maxlength="1000"></textarea>
    </div>
    <div class="sec" style="border-top:1px solid var(--line);padding-top:16px">
      <h4>Kapcsolati űrlap</h4>
      <p class="lead">Küldje el e-mailben a konfigurációt ajánlatkéréshez vagy mentéshez.</p>
      <label class="fld"><div class="lbl"><span>Teljes név *</span></div><input type="text" id="afName"></label>
      <label class="fld"><div class="lbl"><span>E-mail *</span></div><input type="text" id="afEmail"></label>
      <label class="fld"><div class="lbl"><span>Telefonszám *</span></div><input type="text" id="afPhone"></label>
      <div class="btnrow">
        <button class="btn primary block" id="afSend">Küldés e-mailben</button>
        <button class="btn block" id="afCart">Kosárba helyezés</button>
      </div>
    </div>
  `, true);
  $('afSend').onclick=()=>{
    const url=location.origin+location.pathname;
    const body=`Konyhatervem adatai:\nNév: ${$('afName').value}\nTelefon: ${$('afPhone').value}\n\n(Demó – ez csak megnyitja a saját levelezőprogramját, nem küld el semmit szerverre.)`;
    location.href=`mailto:${encodeURIComponent($('afEmail').value||'')}?subject=${encodeURIComponent('NovaKonyha terv ajánlatkérés')}&body=${encodeURIComponent(body)}`;
  };
  $('afCart').onclick=()=>showToast('Demó: ez a verzió nincs összekapcsolva valódi webshop-kosárral.');
}

export let renderAllUI = ()=>{};
export function setRenderAllUI(fn){ renderAllUI=fn; }

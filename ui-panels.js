/* ============================================================
   Panel-tartalmak: 1-2-3. lépés fülei, kiválasztás-szerkesztők,
   katalógus, tulajdonságok, összeállítások, árajánlat-összesítő.
   ============================================================ */
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import * as A from './app.js';
import * as U from './ui-common.js';
import {icon, refreshIcons} from './icons.js';

const STATE=A.STATE, D=A.D, E=A.E, $=A.$, showToast=A.showToast, esc=U.esc;

/* ===================== MINIATŰR RENDERER (katalógus kártyák) ===================== */
const TH=240;
const thumbCanvas=document.createElement('canvas');
const thumbR=new THREE.WebGLRenderer({canvas:thumbCanvas, antialias:true, alpha:false, preserveDrawingBuffer:true});
thumbR.setPixelRatio(1.4); thumbR.setSize(TH,TH,false);
thumbR.outputColorSpace=THREE.SRGBColorSpace;
thumbR.toneMapping=THREE.ACESFilmicToneMapping; thumbR.toneMappingExposure=1.05;
const tpmrem=new THREE.PMREMGenerator(thumbR);
const tENV=tpmrem.fromScene(new RoomEnvironment(),0.04).texture;
const thumbScene=new THREE.Scene(); thumbScene.background=new THREE.Color(0xeef0f2); thumbScene.environment=tENV;
thumbScene.add(new THREE.HemisphereLight(0xdfe7f2,0x3a3d42,0.65));
const tKey=new THREE.DirectionalLight(0xffffff,1.5); tKey.position.set(2.4,3.6,2.6); thumbScene.add(tKey);
const thumbCam=new THREE.PerspectiveCamera(32,1,0.05,60);
function fitThumbCam(obj){
  const b=new THREE.Box3().setFromObject(obj);
  const c=b.getCenter(new THREE.Vector3()), s=b.getSize(new THREE.Vector3());
  const r=Math.max(s.x,s.y,s.z,0.1), dist=r*2.0+0.35;
  const dir=new THREE.Vector3(0.78,0.5,1).normalize();
  thumbCam.position.copy(c).addScaledVector(dir,dist);
  thumbCam.lookAt(c);
}
const thumbCache={};
function getThumb(key, buildFn){
  if(thumbCache[key]) return thumbCache[key];
  const built=buildFn();
  thumbScene.add(built.group);
  fitThumbCam(built.group);
  thumbR.render(thumbScene, thumbCam);
  const url=thumbR.domElement.toDataURL('image/jpeg',0.85);
  thumbScene.remove(built.group);
  built.group.traverse(o=>{ if(o.isMesh) o.geometry.dispose(); });
  thumbCache[key]=url;
  return url;
}
function cabinetThumb(preset){
  const props=STATE.plan.props;
  const key='c|'+preset.c+'|'+props.front+'|'+props.carcass+'|'+props.top+'|'+props.handle;
  return getThumb(key, ()=>E.buildCabinet(E.makeCfg(preset, {sinkType:'none',hobType:'none',hoodType:'none',fridgeIn:false,faucet:null}, props)));
}
function genericThumb(ex){
  return getThumb('g|'+ex.id, ()=>E.buildGeneric(ex));
}

/* ===================== STEP BAR / TABS ===================== */
const STEP_NAMES=['Helyiség','Berendezés','Összegzés'];
export function renderStepBar(){
  const el=$('stepBar');
  el.innerHTML = [1,2,3].map(n=>`
    <button class="stepBtn ${STATE.step===n?'on':''} ${STATE.step>n?'done':''}" data-step="${n}">
      <span class="num">${STATE.step>n?icon('check',11):n}</span> ${n}&nbsp;·&nbsp;${STEP_NAMES[n-1]}
    </button>`).join('');
  el.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>goToStep(parseInt(b.dataset.step)));
}
export function goToStep(n){
  if(n<1||n>3) return;
  STATE.selection=null;
  const prev=STATE.step;
  STATE.step=n;
  if(n===2 && prev!==2){ STATE.view='3d'; A.setCamera(A.persp); A.controls.enabled=true; }
  A.frameCameraToRoom();
  A.applySelectionHighlight();
  renderAllUI();
}
const TABS1=[['plan','ruler','Alaprajz'],['openings','door-open','Nyílászárók'],['furniture','sofa','Berendezés'],['utilities','plug-zap','Közművek'],['surfaces','palette','Felületek']];
const TABS2=[['catalog','layout-grid','Katalógus'],['properties','sliders-horizontal','Tulajdonságok'],['compositions','puzzle','Összeállítások']];
export function renderTabRow(){
  const el=$('tabRow');
  if(STATE.step===3){ el.innerHTML=''; return; }
  const tabs = STATE.step===1?TABS1:TABS2;
  const active = STATE.step===1?STATE.tab1:STATE.tab2;
  el.innerHTML = tabs.map(([k,ic,n])=>`<button class="tabChip ${active===k?'on':''}" data-tab="${k}">${icon(ic,14)} ${n}</button>`).join('');
  refreshIcons();
  el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{
    STATE.selection=null;
    if(STATE.step===1){ STATE.tab1=b.dataset.tab; if(STATE.tab1==='surfaces'){ STATE.view='3d'; A.setCamera(A.persp); A.controls.enabled=true; A.frameCameraToRoom(); } }
    else { STATE.tab2=b.dataset.tab; }
    renderAllUI();
  });
}

/* ===================== PANEL BODY DISPATCH ===================== */
export function renderPanelBody(){
  const el=$('panelBody');
  if(STATE.step===1){
    if(STATE.selection){ el.innerHTML=renderSelectionPanel1(); bindSelectionPanel1(); }
    else if(STATE.mode==='drawCustom'){ el.innerHTML=renderDrawPanel(); bindDrawPanel(); }
    else {
      const map={plan:renderTabPlan, openings:renderTabOpenings, furniture:renderTabFurniture, utilities:renderTabUtilities, surfaces:renderTabSurfaces};
      el.innerHTML=(map[STATE.tab1]||renderTabPlan)();
      bindTab1();
    }
  } else if(STATE.step===2){
    const sidebarShowsItem = STATE.selection && STATE.selection.type==='item' && STATE.view!=='3d';
    if(sidebarShowsItem){ el.innerHTML=renderItemPanel(STATE.selection.id); bindItemPanel(STATE.selection.id); }
    else {
      const map={catalog:renderTabCatalog, properties:renderTabProperties, compositions:renderTabCompositions};
      el.innerHTML=(map[STATE.tab2]||renderTabCatalog)();
      bindTab2();
    }
  } else {
    el.innerHTML=renderSummary();
    bindSummary();
  }
  updateMiniCard();
}

/* ===================== 1. LÉPÉS – ALAPRAJZ ===================== */
function roomStats(){
  const room=STATE.plan.room;
  const area=E.polyArea(room.corners)/1e6;
  const perim=A.wallsOf(room).reduce((a,s)=>a+s.len,0);
  return {area, perim, walls:room.corners.length};
}
function renderTabPlan(){
  const room=STATE.plan.room;
  const st=roomStats();
  const segs=A.wallsOf(room);
  return `
    <div class="sec">
      <div class="hdrRow"><span class="bigNum">${st.area.toFixed(2)} m²</span>
        <span class="subNote">Kerület ${Math.round(st.perim)} mm · ${st.walls} fal</span></div>
    </div>
    <div class="sec">
      <h4>Falhosszak <button class="btn sm ghost" id="howToMeasure">Hogyan mérjem fel? ${icon('pencil',13)}</button></h4>
      <div id="howToBox" style="display:none" class="infoNote">
        <div>1. Mérjen saroktól sarokig, kb. 900 mm magasan (pultmagasságban) — a lábazat és a csempe torzíthat.<br>
        2. Minden falat külön mérjen: a régi lakások ritkán pontosan derékszögűek.<br>
        3. Ajtónál, ablaknál a sarokponttól a nyílás széléig mérjen — ezeket a Nyílászárók fülön adja meg.</div>
      </div>
      <div class="row2">
      ${segs.map((s,i)=>`<label class="fld"><div class="lbl"><span>F${i+1}</span><span>mm</span></div>
        <input type="number" step="10" data-wall-len="${i}" value="${Math.round(s.len)}"></label>`).join('')}
      </div>
    </div>
    <div class="infoNote">${icon('pencil-line',15)} <div><b>Szerkesztés a tervrajzon:</b> sarok vagy fal húzása · + jel: új sarokpont a fal közepén (a fal panelján) · kattintás: pontos méret.</div></div>
    <div class="sec">
      <h4>Belmagasság</h4>
      <label class="fld"><input type="number" step="10" id="ceilingH" value="${room.ceilingHeight}"></label>
      <div class="note">Ferde mennyezet ebben a verzióban nem támogatott.</div>
    </div>
    <div class="sec">
      <h4>Falvastagság (minden fal)</h4>
      <label class="fld"><input type="number" step="5" id="wallThk" value="${room.wallThickness}"></label>
    </div>
    <div class="sec">
      <h4>Alaprajzforma cseréje</h4>
      <div class="tiles">
        ${Object.entries(A.SHAPES).map(([k,s])=>`<button class="tile ${room.shape===k?'on':''}" data-shape="${k}">${s.n}</button>`).join('')}
      </div>
    </div>
  `;
}
function bindTab1(){
  const map={plan:bindPlan, openings:bindOpenings, furniture:bindFurniture, utilities:bindUtilities, surfaces:bindSurfaces};
  (map[STATE.tab1]||bindPlan)();
}
function bindPlan(){
  const h=$('howToMeasure'); if(h) h.onclick=()=>{ const b=$('howToBox'); b.style.display=b.style.display==='none'?'block':'none'; };
  // oninput (nem csak onchange): a fal/mennyezet/vastagság érték ÉLŐBEN, minden
  // beírt számjegynél frissítse a 3D/2D nézetet, ne csak akkor, ha a mező elveszti
  // a fókuszt (korábban csak "onchange" volt, ami blur-ig várt – ez tűnt úgy, mintha
  // a méretváltoztatás csak "töltés után" (újratöltéskor/fókuszvesztéskor) élne).
  document.querySelectorAll('[data-wall-len]').forEach(inp=>inp.oninput=()=>{
    const i=parseInt(inp.dataset.wallLen);
    const room=STATE.plan.room, segs=A.wallsOf(room);
    const seg=segs[i]; const newLen=Math.max(300,parseFloat(inp.value)||seg.len);
    const ang=A.wallAngle(seg);
    const ib=(i+1)%room.corners.length;
    room.corners[ib]={x:room.corners[i].x+Math.cos(ang)*newLen, y:room.corners[i].y+Math.sin(ang)*newLen};
    A.fullRebuild();
  });
  document.querySelectorAll('[data-wall-len]').forEach(inp=>inp.onchange=()=>{ A.pushHistory(); renderAllUI(); });
  const ch=$('ceilingH'); if(ch){
    ch.oninput=()=>{ STATE.plan.room.ceilingHeight=Math.max(2000,parseFloat(ch.value)||2700); A.fullRebuild(); };
    ch.onchange=()=>{ A.pushHistory(); };
  }
  const wt=$('wallThk'); if(wt){
    wt.oninput=()=>{ STATE.plan.room.wallThickness=Math.max(60,parseFloat(wt.value)||120); A.fullRebuild(); };
    wt.onchange=()=>{ A.pushHistory(); };
  }
  document.querySelectorAll('[data-shape]').forEach(b=>b.onclick=()=>{
    if(b.dataset.shape==='custom'){ U.startCustomDraw(); return; }
    STATE.plan.room=A.newRoom(b.dataset.shape);
    A.fullRebuild(); A.pushHistory(); renderAllUI();
  });
}
function renderDrawPanel(){
  return `<div class="sec"><h4>Egyedi alaprajz · ${STATE.drawPoints.length} sarokpont</h4>
    <p class="lead">Koppintson legalább 3 sarokpontra a vásznon. A pontok 50 mm-es rácsra igazodnak; a pontos hosszakat utána adhatja meg. Zárja le az első pontra kattintva.</p>
    <div class="btnrow">
      <button class="btn" id="dwUndo">Utolsó pont</button>
      <button class="btn" id="dwCancel">Mégse</button>
      <button class="btn primary" id="dwClose" ${STATE.drawPoints.length<3?'disabled':''}>Lezárás ${icon('check',14)}</button>
    </div></div>`;
}
function bindDrawPanel(){
  $('dwUndo').onclick=U.undoLastDrawPoint;
  $('dwCancel').onclick=U.cancelCustomDraw;
  $('dwClose').onclick=U.finishCustomDraw;
}

/* ===================== 1. LÉPÉS – NYÍLÁSZÁRÓK ===================== */
function renderTabOpenings(){
  const room=STATE.plan.room;
  const list=room.openings||[];
  const nm={door:'Ajtó',window:'Ablak',break:'Faláttörés'};
  return `
    <div class="sec"><h4>Nyílászáró hozzáadása · a falba kerül</h4>
      <div class="btnrow">
        <button class="btn" data-add-open="door">${icon('door-closed',15)} Ajtó</button>
        <button class="btn" data-add-open="window">${icon('app-window',15)} Ablak</button>
        <button class="btn" data-add-open="break">${icon('scissors',15)} Faláttörés</button>
      </div>
    </div>
    ${list.length? `<div class="sec"><h4>A tervben</h4>${list.map(o=>{
      const seg=A.wallsOf(room)[o.wallIndex];
      return `<div class="startcard" data-sel-open="${o.id}" style="cursor:pointer;margin-bottom:8px">
        <div class="ic2">${icon(o.type==='door'?'door-closed':o.type==='window'?'app-window':'scissors',20)}</div>
        <div><div class="t">${nm[o.type]} — Fal ${o.wallIndex+1}</div><div class="d">${o.width} × ${o.height} mm${o.type==='window'?' · parapet '+o.parapet+' mm':''}</div></div>
      </div>`;
    }).join('')}</div>` : `<p class="lead">Még nincs ajtó vagy ablak. Hozzáadás után húzza a megfelelő falra, majd állítsa be a méreteket.</p>`}
  `;
}
function bindOpenings(){
  document.querySelectorAll('[data-add-open]').forEach(b=>b.onclick=()=>{
    const type=b.dataset.addOpen;
    const seg=A.wallsOf(STATE.plan.room)[0];
    const defs={door:{width:900,height:2100}, window:{width:1200,height:1200,parapet:1145}, break:{width:1000,height:2100}};
    const d=defs[type];
    const o={id:A.uid(), type, wallIndex:0, offset:Math.max(0,(seg.len-d.width)/2), width:d.width, height:d.height,
      parapet:d.parapet||0, swing:'left-in'};
    STATE.plan.room.openings.push(o);
    A.rebuildRoom(); A.pushHistory();
    STATE.selection={type:'opening', id:o.id};
    renderAllUI();
  });
  document.querySelectorAll('[data-sel-open]').forEach(b=>b.onclick=()=>{ STATE.selection={type:'opening', id:b.dataset.selOpen}; renderAllUI(); });
}

/* ===================== 1. LÉPÉS – BERENDEZÉS (akadályok) ===================== */
function renderTabFurniture(){
  const list=STATE.plan.room.obstacles||[];
  return `
    <div class="sec"><h4>Berendezés hozzáadása · a padlón</h4>
      <div class="btnrow">
        <button class="btn" data-add-obs="radiator">${icon('grid-2x2',15)} Radiátor</button>
        <button class="btn" data-add-obs="column">${icon('rectangle-vertical',15)} Oszlop</button>
      </div>
    </div>
    ${list.length? `<div class="sec"><h4>A tervben</h4>${list.map(o=>`
      <div class="startcard" data-sel-obs="${o.id}" style="cursor:pointer;margin-bottom:8px">
        <div class="ic2">${icon(o.type==='radiator'?'grid-2x2':'rectangle-vertical',20)}</div>
        <div><div class="t">${o.type==='radiator'?'Radiátor':'Oszlop'}</div><div class="d">${o.w} × ${o.d} × ${o.h} mm</div></div>
      </div>`).join('')}</div>` : `<p class="lead">Még nincs berendezés hozzáadva. Válasszon fent egy elemet.</p>`}
  `;
}
function bindFurniture(){
  document.querySelectorAll('[data-add-obs]').forEach(b=>b.onclick=()=>{
    const type=b.dataset.addObs;
    const c=A.roomCenterMM();
    const def = type==='radiator' ? {w:800,h:600,d:120} : {w:300,h:2700,d:300};
    const o={id:A.uid(), type, x:c.x, y:c.y, w:def.w, d:def.d, h:def.h, floorOffset: type==='radiator'?200:0};
    STATE.plan.room.obstacles.push(o);
    A.rebuildRoom(); A.pushHistory();
    STATE.selection={type:'obstacle', id:o.id};
    renderAllUI();
  });
  document.querySelectorAll('[data-sel-obs]').forEach(b=>b.onclick=()=>{ STATE.selection={type:'obstacle', id:b.dataset.selObs}; renderAllUI(); });
}

/* ===================== 1. LÉPÉS – KÖZMŰVEK ===================== */
const UTIL_NAMES={outlet:'Konnektor', switch:'Kapcsoló', water:'Vízcsatlakozás', drain:'Lefolyó', vent:'Szellőzés'};
const UTIL_ICON={outlet:'zap', switch:'toggle-left', water:'droplet', drain:'circle-dot', vent:'wind'};
function renderTabUtilities(){
  const list=STATE.plan.room.utilities||[];
  return `
    <p class="lead">Jelölje a csatlakozási pontokat. Ezek kör alakú jelölések — nem termékek és nem akadályok.</p>
    <div class="sec">
      <div class="tiles">${Object.entries(UTIL_NAMES).map(([k,n])=>`<button class="tile small" data-add-util="${k}">${icon(UTIL_ICON[k],13)} ${n}</button>`).join('')}</div>
    </div>
    ${list.length? `<div class="sec"><h4>A tervben</h4>${list.map(u=>`
      <div class="startcard" data-sel-util="${u.id}" style="cursor:pointer;margin-bottom:8px">
        <div class="ic2">${icon(UTIL_ICON[u.type],20)}</div>
        <div><div class="t">${UTIL_NAMES[u.type]}</div><div class="d">${u.height} mm magasan</div></div>
      </div>`).join('')}</div>` : ''}
    <div class="note">Fontos: ezek a jelölések nem kerülnek az árajánlatba.</div>
  `;
}
function bindUtilities(){
  document.querySelectorAll('[data-add-util]').forEach(b=>b.onclick=()=>{
    const type=b.dataset.addUtil;
    const c=A.roomCenterMM();
    const u={id:A.uid(), type, x:c.x, y:c.y, height: type==='outlet'?300:type==='switch'?1100:type==='water'?550:type==='drain'?100:2300};
    STATE.plan.room.utilities.push(u);
    A.rebuildRoom(); A.pushHistory();
    STATE.selection={type:'utility', id:u.id};
    renderAllUI();
  });
  document.querySelectorAll('[data-sel-util]').forEach(b=>b.onclick=()=>{ STATE.selection={type:'utility', id:b.dataset.selUtil}; renderAllUI(); });
}

/* ===================== 1. LÉPÉS – FELÜLETEK ===================== */
function renderTabSurfaces(){
  const room=STATE.plan.room;
  return `
    <div class="sec"><h4>Falszín</h4>
      <div class="swgrid">${D.WALLS.map(([n,hex])=>`
        <div class="sw2 ${room.wallColor===n?'on':''}" data-wallcolor="${esc(n)}">
          <div class="pv" style="background:${hex}"></div><div class="lb">${esc(n)}</div>
        </div>`).join('')}</div>
    </div>
    <div class="sec"><h4>Padló</h4>
      <div class="swgrid">${D.FLOORS.map(([n,hex,wood])=>`
        <div class="sw2 ${room.floorMaterial===n?'on':''}" data-floormat="${esc(n)}">
          <div class="pv" style="background:${hex}${wood?';background-image:repeating-linear-gradient(120deg,rgba(0,0,0,.12),rgba(0,0,0,.12) 3px,transparent 3px,transparent 7px)':''}"></div><div class="lb">${esc(n)}</div>
        </div>`).join('')}</div>
    </div>
    <div class="note">Helyiségszintű beállítás, nem falanként. Nem része az árajánlatnak — prezentációs elem.</div>
  `;
}
function bindSurfaces(){
  document.querySelectorAll('[data-wallcolor]').forEach(b=>b.onclick=()=>{ STATE.plan.room.wallColor=b.dataset.wallcolor; A.rebuildRoom(); A.pushHistory(); renderAllUI(); });
  document.querySelectorAll('[data-floormat]').forEach(b=>b.onclick=()=>{ STATE.plan.room.floorMaterial=b.dataset.floormat; A.rebuildRoom(); A.pushHistory(); renderAllUI(); });
}

/* ===================== 1. LÉPÉS – KIVÁLASZTÁS-SZERKESZTŐK ===================== */
function closeSelBtn(){ return `<button class="btn sm ghost" id="selClose" style="float:right">${icon('x',14)} Bezár</button>`; }
function renderSelectionPanel1(){
  const s=STATE.selection;
  if(s.type==='corner') return renderCornerPanel(s.index);
  if(s.type==='wall') return renderWallPanel(s.index);
  if(s.type==='opening') return renderOpeningPanel(s.id);
  if(s.type==='obstacle') return renderObstaclePanel(s.id);
  if(s.type==='utility') return renderUtilityPanel(s.id);
  return '';
}
function bindSelectionPanel1(){
  const s=STATE.selection;
  const cb=$('selClose'); if(cb) cb.onclick=()=>{ STATE.selection=null; renderAllUI(); };
  if(s.type==='corner') bindCornerPanel(s.index);
  if(s.type==='wall') bindWallPanel(s.index);
  if(s.type==='opening') bindOpeningPanel(s.id);
  if(s.type==='obstacle') bindObstaclePanel(s.id);
  if(s.type==='utility') bindUtilityPanel(s.id);
}

function cornerAngleDeg(index){
  const cs=STATE.plan.room.corners, n=cs.length;
  const A_=cs[index], P=cs[(index-1+n)%n], B=cs[(index+1)%n];
  const a1=Math.atan2(P.y-A_.y,P.x-A_.x), a2=Math.atan2(B.y-A_.y,B.x-A_.x);
  let d=(a1-a2)*180/Math.PI; d=((d%360)+360)%360;
  return Math.round(d);
}
function renderCornerPanel(index){
  const c=STATE.plan.room.corners[index];
  return `${closeSelBtn()}
    <div class="selhdr">SAROKPONT</div><div class="selname">${index+1}. sarok</div>
    <div class="selsub">Belső szög: ${cornerAngleDeg(index)}°</div>
    <div class="row2">
      <label class="fld"><div class="lbl"><span>Pozíció balról (X)</span><span>mm</span></div><input type="number" step="10" id="cX" value="${Math.round(c.x)}"></label>
      <label class="fld"><div class="lbl"><span>Pozíció fentről (Y)</span><span>mm</span></div><input type="number" step="10" id="cY" value="${Math.round(c.y)}"></label>
    </div>
    <button class="btn danger block" id="cDel" ${STATE.plan.room.corners.length<=3?'disabled':''}>Sarok törlése</button>
  `;
}
function bindCornerPanel(index){
  const apply=()=>{
    STATE.plan.room.corners[index]={x:parseFloat($('cX').value)||0, y:parseFloat($('cY').value)||0};
    A.fullRebuild(); A.pushHistory();
  };
  $('cX').onchange=apply; $('cY').onchange=apply;
  $('cDel').onclick=()=>{
    if(STATE.plan.room.corners.length<=3) return;
    STATE.plan.room.corners.splice(index,1);
    STATE.selection=null;
    A.fullRebuild(); A.pushHistory(); renderAllUI();
  };
}
function renderWallPanel(index){
  const segs=A.wallsOf(STATE.plan.room);
  const seg=segs[index];
  const room=STATE.plan.room;
  return `${closeSelBtn()}
    <div class="selhdr">FAL</div><div class="selname">Fal ${index+1}</div>
    <div class="selsub">${Math.round(seg.len)} mm · ${room.wallThickness} mm vastag · ${room.ceilingHeight} mm magas</div>
    <div class="btnrow" style="margin-bottom:14px">
      <button class="btn sm" id="wAddCorner">Sarokpont (+)</button>
      <button class="btn sm" id="wWallView">Falnézet</button>
      <button class="btn sm" id="w3d">3D nézet</button>
    </div>
    <label class="fld"><div class="lbl"><span>Fal hossza</span><span>mm</span></div><input type="number" step="10" id="wLen" value="${Math.round(seg.len)}"></label>
    <div class="note" style="margin-bottom:12px">Derékszögű falnál a szemközti fal is igazodik. A berendezés a helyén marad.</div>
  `;
}
function bindWallPanel(index){
  $('wAddCorner').onclick=()=>{
    const room=STATE.plan.room, segs=A.wallsOf(room), seg=segs[index];
    const mid={x:(seg.a.x+seg.b.x)/2, y:(seg.a.y+seg.b.y)/2};
    room.corners.splice(index+1,0,mid);
    A.fullRebuild(); A.pushHistory();
    STATE.selection={type:'corner', index:index+1};
    renderAllUI();
  };
  $('wWallView').onclick=()=>{ STATE.wallViewIndex=index; STATE.view='wall'; A.setCamera(A.ortho); A.controls.enabled=false; A.setWallViewCamera(); renderAllUI(); };
  $('w3d').onclick=()=>{ STATE.view='3d'; A.setCamera(A.persp); A.controls.enabled=true; A.frameCameraToRoom(); renderAllUI(); };
  $('wLen').onchange=()=>{
    const room=STATE.plan.room, segs=A.wallsOf(room), seg=segs[index];
    const newLen=Math.max(300,parseFloat($('wLen').value)||seg.len);
    const ang=A.wallAngle(seg);
    const ib=(index+1)%room.corners.length;
    room.corners[ib]={x:room.corners[index].x+Math.cos(ang)*newLen, y:room.corners[index].y+Math.sin(ang)*newLen};
    A.fullRebuild(); A.pushHistory(); renderAllUI();
  };
}
const DOOR_SIZES=[[750,210],[900,210],[1000,210]];
const WIN_SIZES=[[900,900],[1200,1200],[1500,1200]];
function renderOpeningPanel(id){
  const o=STATE.plan.room.openings.find(x=>x.id===id);
  const segs=A.wallsOf(STATE.plan.room);
  const typeName={door:'AJTÓ',window:'ABLAK',break:'FALÁTTÖRÉS'}[o.type];
  return `${closeSelBtn()}
    <div class="selhdr">NYÍLÁSZÁRÓ</div><div class="selname">${typeName}</div>
    <div class="selsub">Fal ${o.wallIndex+1} · ${o.width} × ${o.height} mm</div>
    <div class="btnrow" style="margin-bottom:14px">
      <button class="btn sm" id="oWallView">Falnézet</button>
      <button class="btn sm danger" id="oDel">Törlés</button>
    </div>
    <div class="note" style="margin-bottom:12px">Az elem mozgatásához fogja meg, és húzza a kívánt helyre (2D nézetben).</div>
    ${o.type!=='break'?`<div class="sec"><h4>Gyakori méretek</h4><div class="tiles">
      ${(o.type==='door'?DOOR_SIZES:WIN_SIZES).map(([w,h])=>`<button class="tile small" data-size="${w},${h}">${(w/10).toFixed(0)}×${(h/10).toFixed(0)} cm</button>`).join('')}
    </div></div>`:''}
    <div class="row2">
      <label class="fld"><div class="lbl"><span>Szélesség</span><span>mm</span></div><input type="number" step="10" id="oW" value="${o.width}"></label>
      <label class="fld"><div class="lbl"><span>Magasság</span><span>mm</span></div><input type="number" step="10" id="oH" value="${o.height}"></label>
    </div>
    <label class="fld"><div class="lbl"><span>Távolság a fal elejétől</span><span>mm</span></div><input type="number" step="10" id="oOff" value="${Math.round(o.offset)}"></label>
    <div class="note" style="margin:-7px 0 12px">A Fal ${o.wallIndex+1} kezdősarkától mérve.</div>
    ${o.type==='window'?`<label class="fld"><div class="lbl"><span>Parapetmagasság (padlótól)</span><span>mm</span></div><input type="number" step="10" id="oPar" value="${o.parapet}"></label>`:''}
    ${o.type==='door'?`<div class="sec"><h4>Nyitásirány</h4><div class="tiles">
      ${[['left-in','Balos, befelé'],['right-in','Jobbos, befelé'],['left-out','Balos, kifelé'],['right-out','Jobbos, kifelé']]
        .map(([k,n])=>`<button class="tile small ${o.swing===k?'on':''}" data-swing="${k}">${n}</button>`).join('')}
    </div></div>`:''}
  `;
}
function bindOpeningPanel(id){
  const o=STATE.plan.room.openings.find(x=>x.id===id);
  const apply=()=>{ A.rebuildRoom(); A.pushHistory(); };
  $('oWallView').onclick=()=>{ STATE.wallViewIndex=o.wallIndex; STATE.view='wall'; A.setCamera(A.ortho); A.controls.enabled=false; A.setWallViewCamera(); renderAllUI(); };
  $('oDel').onclick=()=>{
    STATE.plan.room.openings=STATE.plan.room.openings.filter(x=>x.id!==id);
    STATE.selection=null; A.rebuildRoom(); A.pushHistory(); renderAllUI();
  };
  document.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{
    const [w,h]=b.dataset.size.split(',').map(Number); o.width=w; o.height=h; apply(); renderAllUI();
  });
  $('oW').onchange=()=>{ o.width=Math.max(200,parseFloat($('oW').value)||o.width); apply(); };
  $('oH').onchange=()=>{ o.height=Math.max(200,parseFloat($('oH').value)||o.height); apply(); };
  $('oOff').onchange=()=>{ o.offset=Math.max(0,parseFloat($('oOff').value)||0); apply(); };
  const par=$('oPar'); if(par) par.onchange=()=>{ o.parapet=Math.max(0,parseFloat(par.value)||0); apply(); };
  document.querySelectorAll('[data-swing]').forEach(b=>b.onclick=()=>{ o.swing=b.dataset.swing; A.pushHistory(); renderAllUI(); });
}
function renderObstaclePanel(id){
  const o=STATE.plan.room.obstacles.find(x=>x.id===id);
  const dist=A.cardinalDistances({x:o.x,y:o.y});
  return `${closeSelBtn()}
    <div class="selhdr">AKADÁLY / MEGLÉVŐ ELEM</div><div class="selname">${o.type==='radiator'?'Radiátor':'Oszlop'}</div>
    <div class="distgrid">
      <div class="distbox"><div class="dl">Bal fal</div><div class="dv">${fmtDist(dist.left)}</div></div>
      <div class="distbox"><div class="dl">Jobb fal</div><div class="dv">${fmtDist(dist.right)}</div></div>
      <div class="distbox"><div class="dl">Felső fal</div><div class="dv">${fmtDist(dist.top)}</div></div>
      <div class="distbox"><div class="dl">Alsó fal</div><div class="dv">${fmtDist(dist.bottom)}</div></div>
    </div>
    <details class="adv" open><summary>Pontos beállítás</summary><div class="advbody">
      <div class="row2">
        <label class="fld"><div class="lbl"><span>Szélesség</span><span>mm</span></div><input type="number" step="10" id="obW" value="${o.w}"></label>
        <label class="fld"><div class="lbl"><span>Mélység</span><span>mm</span></div><input type="number" step="10" id="obD" value="${o.d}"></label>
      </div>
      <div class="row2">
        <label class="fld"><div class="lbl"><span>Magasság</span><span>mm</span></div><input type="number" step="10" id="obH" value="${o.h}"></label>
        <label class="fld"><div class="lbl"><span>Magasság a padlótól</span><span>mm</span></div><input type="number" step="10" id="obFO" value="${o.floorOffset}"></label>
      </div>
      <div class="row2">
        <label class="fld"><div class="lbl"><span>Pozíció balról (X)</span><span>mm</span></div><input type="number" step="10" id="obX" value="${Math.round(o.x)}"></label>
        <label class="fld"><div class="lbl"><span>Pozíció fentről (Y)</span><span>mm</span></div><input type="number" step="10" id="obY" value="${Math.round(o.y)}"></label>
      </div>
    </div></details>
    <button class="btn danger block" id="obDel">Törlés</button>
  `;
}
function fmtDist(mmv){ return mmv==null?'—':(mmv/10).toFixed(0)+' cm'; }
function bindObstaclePanel(id){
  const o=STATE.plan.room.obstacles.find(x=>x.id===id);
  const apply=()=>{ A.rebuildRoom(); A.pushHistory(); renderAllUI(); };
  ['obW','obD','obH','obFO','obX','obY'].forEach(k=>$(k).onchange=()=>{
    const v=parseFloat($(k).value)||0;
    if(k==='obW')o.w=Math.max(40,v); if(k==='obD')o.d=Math.max(40,v); if(k==='obH')o.h=Math.max(40,v);
    if(k==='obFO')o.floorOffset=Math.max(0,v); if(k==='obX')o.x=v; if(k==='obY')o.y=v;
    apply();
  });
  $('obDel').onclick=()=>{
    STATE.plan.room.obstacles=STATE.plan.room.obstacles.filter(x=>x.id!==id);
    STATE.selection=null; A.rebuildRoom(); A.pushHistory(); renderAllUI();
  };
}
function renderUtilityPanel(id){
  const u=STATE.plan.room.utilities.find(x=>x.id===id);
  return `${closeSelBtn()}
    <div class="selhdr">KÖZMŰJELÖLÉS</div><div class="selname">${UTIL_NAMES[u.type]}</div>
    <div class="selsub">${u.height} mm magasan</div>
    <label class="fld"><div class="lbl"><span>Magasság a padlótól</span><span>mm</span></div><input type="number" step="10" id="uH" value="${u.height}"></label>
    <details class="adv"><summary>Pontos beállítás</summary><div class="advbody">
      <div class="row2">
        <label class="fld"><div class="lbl"><span>Pozíció balról (X)</span><span>mm</span></div><input type="number" step="10" id="uX" value="${Math.round(u.x)}"></label>
        <label class="fld"><div class="lbl"><span>Pozíció fentről (Y)</span><span>mm</span></div><input type="number" step="10" id="uY" value="${Math.round(u.y)}"></label>
      </div>
    </div></details>
    <div class="sec"><h4>Jelölés típusa</h4><div class="tiles">
      ${Object.entries(UTIL_NAMES).map(([k,n])=>`<button class="tile small ${u.type===k?'on':''}" data-utype="${k}">${icon(UTIL_ICON[k],13)} ${n}</button>`).join('')}
    </div></div>
    <button class="btn danger block" id="uDel">Törlés</button>
  `;
}
function bindUtilityPanel(id){
  const u=STATE.plan.room.utilities.find(x=>x.id===id);
  const apply=()=>{ A.rebuildRoom(); A.pushHistory(); };
  $('uH').onchange=()=>{ u.height=Math.max(0,parseFloat($('uH').value)||0); apply(); };
  $('uX').onchange=()=>{ u.x=parseFloat($('uX').value)||0; apply(); };
  $('uY').onchange=()=>{ u.y=parseFloat($('uY').value)||0; apply(); };
  document.querySelectorAll('[data-utype]').forEach(b=>b.onclick=()=>{ u.type=b.dataset.utype; apply(); renderAllUI(); });
  $('uDel').onclick=()=>{
    STATE.plan.room.utilities=STATE.plan.room.utilities.filter(x=>x.id!==id);
    STATE.selection=null; A.rebuildRoom(); A.pushHistory(); renderAllUI();
  };
}

/* ===================== 2. LÉPÉS – KATALÓGUS ===================== */
function forcedCategoryFor(item){
  if(!item || item.origin!=='preset') return null;
  const p=A.presetByCode(item.code);
  if(!p.cap) return null;
  if(p.cap.sink && item.sinkType==='none') return 'sink';
  if(p.cap.sink && item.sinkType!=='none' && !item.faucet) return 'faucet';
  if(p.cap.hob && item.hobType==='none') return 'appliance';
  if(p.cap.hood && item.hoodType==='none') return 'appliance';
  if(p.cap.fridge && !item.fridgeIn) return 'appliance';
  return null;
}
function selectedItem(){
  if(!STATE.selection || STATE.selection.type!=='item') return null;
  return STATE.plan.items.find(i=>i.id===STATE.selection.id)||null;
}
function renderTabCatalog(){
  const it=selectedItem();
  const forced=forcedCategoryFor(it);
  if(forced && forced!==STATE.catFilter && STATE._lastForced!==forced){ STATE.catFilter=forced; }
  STATE._lastForced=forced;
  let cats=D.CATEGORIES.slice();
  if(forced){ cats=[cats.find(c=>c.k===forced), ...cats.filter(c=>c.k!==forced)]; }
  const cards=buildCatalogCards(it);
  const filtered=cards.filter(c=>{
    if(STATE.catFilter!=='all' && c.cat!==STATE.catFilter) return false;
    if(STATE.catQuery && !c.q.includes(STATE.catQuery)) return false;
    return true;
  });
  let note='';
  const itCap = it && it.origin==='preset' ? A.presetByCode(it.code).cap : null;
  if(STATE.catFilter==='sink' && !(itCap&&itCap.sink)) note='Mosogatótálcához jelöljön ki egy mosogatószekrényt (a Berendezés közben elhelyezett „Mosogatószekrény” típusú elemet).';
  if(STATE.catFilter==='faucet' && !(it&&it.sinkType&&it.sinkType!=='none')) note='Csaptelephez jelöljön ki egy már behelyezett mosogatótálcás elemet.';
  if(STATE.catFilter==='appliance' && !itCap) note='Egyes gépekhez (sütő, mikró, mosogatógép) megfelelő kamra/szekrény szükséges – ha egy termék nem választható, olvassa el a mellette lévő megjegyzést.';
  return `
    <div class="catBar">${cats.map(c=>`<button class="catChip ${STATE.catFilter===c.k?'on':''}" data-cat="${c.k}">${esc(c.n)}</button>`).join('')}</div>
    <div class="searchRow"><input type="text" id="catSearch" placeholder="Keresés kód vagy név szerint…" value="${esc(STATE.catQuery)}"></div>
    ${note?`<div class="infoNote">${icon('info',15)} <div>${note}</div></div>`:''}
    <div class="cgrid">${filtered.map(cardHtml).join('')}</div>
    ${!filtered.length?'<p class="lead">Nincs találat.</p>':''}
  `;
}
function buildCatalogCards(selItem){
  const cards=[];
  D.PRESETS.forEach(p=>{
    cards.push({kind:'preset', code:p.c, cat:p.f, n:p.n, sku:p.c, w:p.w, d:p.d||D.FAMILY[p.f].d, h:p.h||D.FAMILY[p.f].h,
      q:(p.c+' '+p.n).toLowerCase(), disabled:false});
  });
  D.EXTRA_CATALOG.forEach(ex=>{
    cards.push({kind:'extra', code:ex.id, cat:ex.cat, n:ex.n, sku:ex.sku, w:ex.w, d:ex.d, h:ex.h,
      q:(ex.sku+' '+ex.n).toLowerCase(), price:ex.price, designOnly:ex.designOnly,
      stock: ex.stock==='out'?'out':ex.stock==='rendel'?'order':'ok'});
  });
  ['sink1','sink1d','sink2'].forEach(key=>{
    const a=D.APPLIANCES[key];
    const okHost = selItem && selItem.origin==='preset' && A.presetByCode(selItem.code).cap && A.presetByCode(selItem.code).cap.sink
      && D.fitsCab(key, A.presetByCode(selItem.code).w);
    cards.push({kind:'sink', code:key, cat:'sink', n:a.n, sku:a.sku, w:a.w, d:a.d, h:a.h,
      q:(a.sku+' '+a.n).toLowerCase(), price:a.price, stock:A.stockOf(a.sku),
      disabled:!okHost, note: okHost?'':'Mosogatótálcához jelöljön ki egy mosogatószekrényt.'});
  });
  D.FAUCETS.forEach(f=>{
    const okHost = selItem && selItem.origin==='preset' && selItem.sinkType && selItem.sinkType!=='none';
    cards.push({kind:'faucet', code:f.key, cat:'faucet', n:f.n, sku:f.key.toUpperCase(), w:60,d:60,h:260,
      q:(f.n+' '+f.finish).toLowerCase(), price:f.price, stock:'ok',
      disabled:!okHost, note: okHost?'':'Csaptelephez jelöljön ki egy mosogatótálcát.', finish:f.finish});
  });
  [['oven','Sütőhöz jelöljön ki egy tűzhelyszekrényt vagy sütős kamrát.'],
   ['micro','Mikróhoz jelöljön ki egy sütő-mikró kamraszekrényt.'],
   ['dw45','Mosogatógéphez jelöljön ki egy megfelelő méretű mosogatógép-szekrényt.'],
   ['dw60','Mosogatógéphez jelöljön ki egy megfelelő méretű mosogatógép-szekrényt.'],
   ['fridge','Hűtőhöz jelöljön ki egy hűtős kamraszekrényt.'],
   ['hob60','Főzőlaphoz jelöljön ki egy tűzhelyszekrényt.'],
   ['hood50','Beépíthető páraelszívóhoz jelöljön ki egy páraelszívós felsőszekrényt.'],
   ['hood60','Beépíthető páraelszívóhoz jelöljön ki egy páraelszívós felsőszekrényt.']
  ].forEach(([key,note])=>{
    const a=D.APPLIANCES[key];
    let ok=false, already=false;
    if(selItem && selItem.origin==='preset'){
      const p=A.presetByCode(selItem.code);
      if(p.cap){
        if(key==='oven' && p.cap.oven) already=true;
        if(key==='micro' && p.cap.micro) already=true;
        if((key==='dw45'||key==='dw60') && p.cap.dishw) already=true;
        if(key==='fridge' && p.cap.fridge && !selItem.fridgeIn && D.fitsCab(key,p.w)) ok=true;
        if(key==='fridge' && p.cap.fridge && selItem.fridgeIn) already=true;
        if((key==='hob60') && p.cap.hob && selItem.hobType==='none' && D.fitsCab(key,p.w)) ok=true;
        if((key==='hob60') && p.cap.hob && selItem.hobType!=='none') already=true;
        if((key==='hood50'||key==='hood60') && p.cap.hood && selItem.hoodType==='none' && D.fitsCab(key,p.w)) ok=true;
        if((key==='hood50'||key==='hood60') && p.cap.hood && selItem.hoodType!=='none') already=true;
      }
    }
    cards.push({kind:'appliance', code:key, cat:'appliance', n:a.n, sku:a.sku, w:a.w, d:a.d, h:a.h,
      q:(a.sku+' '+a.n).toLowerCase(), price:a.price, stock:a.outOfStock?'out':A.stockOf(a.sku),
      disabled: !ok && !already, already, note: (ok||already)?'':note});
  });
  return cards;
}
function cardHtml(c){
  let thumb='';
  if(c.kind==='preset') thumb=cabinetThumb(A.presetByCode(c.code));
  else if(c.kind==='extra') thumb=genericThumb(D.EXTRA_CATALOG.find(e=>e.id===c.code));
  const stockCls=c.stock==='out'?'out':c.stock==='order'?'order':'ok';
  const stockTxt=c.stock==='out'?'Elfogyott':c.stock==='order'?'Rendelésre':(c.kind==='preset'?'':'Raktáron');
  return `<div class="ccard ${c.disabled?'disabled':''}" data-card="${c.kind}|${c.code}">
    <div class="cth">${thumb?`<img src="${thumb}">`:`<div style="height:100%;display:grid;place-items:center;color:var(--dim2)">${icon(c.kind==='sink'?'cooking-pot':c.kind==='faucet'?'droplets':c.kind==='appliance'?'cog':'package',34)}</div>`}</div>
    <div class="cmeta">
      <div class="csku">${esc(c.sku)}</div>
      <div class="cnm">${esc(c.n)}</div>
      <div class="cdm">${c.w} × ${c.d} × ${c.h} mm</div>
      ${c.price!=null && !c.designOnly ? `<div class="cprice">${A.fmtFt(c.price)}</div>`:''}
      ${c.designOnly?`<div class="cnote">Csak tervezéshez</div>`:''}
      ${stockTxt?`<div class="cstock ${stockCls}">${stockTxt}</div>`:''}
      ${c.already?`<div class="cnote" style="color:var(--ok)">Már tartalmazza</div>`: c.note?`<div class="cnote">${esc(c.note)}</div>`:''}
    </div>
    ${!c.disabled?`<div class="addbtn">${icon('plus',15)}</div>`:''}
  </div>`;
}
function bindTab2(){
  document.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{ STATE.catFilter=b.dataset.cat; STATE._lastForced=null; renderAllUI(); });
  const sIn=$('catSearch'); if(sIn) sIn.oninput=()=>{ STATE.catQuery=sIn.value.trim().toLowerCase(); renderPanelBody(); bindTab2(); sIn.focus(); };
  document.querySelectorAll('[data-card]').forEach(elm=>elm.onclick=()=>{
    const [kind,code]=elm.dataset.card.split('|');
    onCatalogCardClick(kind,code);
  });
  if(STATE.tab2==='properties') bindProperties();
  if(STATE.tab2==='compositions') bindCompositions();
}
function onCatalogCardClick(kind, code){
  const it=selectedItem();
  if(kind==='preset'||kind==='extra'){ U.placeCatalogItem(code, kind==='preset'?'preset':'extra'); renderAllUI(); return; }
  if(!it){ showToast('Előbb jelöljön ki egy befogadó szekrényt.'); return; }
  const p=A.presetByCode(it.code);
  if(kind==='sink'){
    if(!p.cap||!p.cap.sink||!D.fitsCab(code,p.w)){ showToast('Ehhez a szekrényhez nem illik ez a mosogató.'); return; }
    it.sinkType=code; A.rebuildItem(it); A.pushHistory(); STATE.catFilter='faucet'; showToast('Mosogató hozzárendelve. Most válasszon csaptelepet.'); renderAllUI();
  } else if(kind==='faucet'){
    if(!it.sinkType||it.sinkType==='none'){ showToast('Előbb válasszon mosogatót.'); return; }
    it.faucet=code; A.rebuildItem(it); A.pushHistory(); showToast('Csaptelep hozzárendelve.'); renderAllUI();
  } else if(kind==='appliance'){
    if(!p.cap){ showToast('Ehhez az elemhez nem rendelhető gép.'); return; }
    if(code==='fridge' && p.cap.fridge && !it.fridgeIn){ it.fridgeIn=true; A.rebuildItem(it); A.pushHistory(); showToast('Hűtő hozzárendelve.'); renderAllUI(); }
    else if(code==='hob60' && p.cap.hob && it.hobType==='none'){ it.hobType='hob60'; A.rebuildItem(it); A.pushHistory(); showToast('Főzőlap hozzárendelve.'); renderAllUI(); }
    else if((code==='hood50'||code==='hood60') && p.cap.hood && it.hoodType==='none' && D.fitsCab(code,p.w)){ it.hoodType=code; A.rebuildItem(it); A.pushHistory(); showToast('Páraelszívó hozzárendelve.'); renderAllUI(); }
    else if((code==='oven'&&p.cap.oven)||(code==='micro'&&p.cap.micro)||((code==='dw45'||code==='dw60')&&p.cap.dishw)){ showToast('Ez a szekrény már tartalmazza ezt a gépet.'); }
    else showToast('Ehhez a szekrényhez nem illik ez a gép.');
  }
}

/* ===================== 2. LÉPÉS – TULAJDONSÁGOK ===================== */
function renderTabProperties(){
  const props=STATE.plan.props;
  const sw=(items,key,render)=>items.map(([k,label])=>`
    <div class="sw2 ${props[key]===k?'on':''}" data-prop="${key}|${k}">
      <div class="pv" style="${render(k)}"></div><div class="lb">${esc(label)}</div>
    </div>`).join('');
  return `
    <p class="lead">A front, a korpusz, a munkalap és a fogantyú választéka a konfigurátor teljes anyaglistája; a választás az egész konyhára vonatkozik.</p>
    <div class="sec"><h4>Fogantyú</h4><div class="swgrid">${sw(D.HANDLES.map(h=>[h[0],h[1]]), 'handle', k=>`background:${k==='cyl'?'#c6cace':k==='sq'?'#d2d6da':'#17181a'}`)}</div></div>
    <div class="sec"><h4>Front</h4><div class="swgrid">${sw(Object.keys(D.FINISHES).map(n=>[n,n]), 'front', k=>'background:#'+D.FINISHES[k].c.toString(16).padStart(6,'0'))}</div></div>
    <div class="sec"><h4>Korpusz</h4><div class="swgrid">${sw(Object.keys(D.FINISHES).map(n=>[n,n]), 'carcass', k=>'background:#'+D.FINISHES[k].c.toString(16).padStart(6,'0'))}</div></div>
    <div class="sec"><h4>Munkalap</h4><div class="swgrid">${sw(Object.keys(D.TOPS).map(n=>[n,n]), 'top', k=>'background:#'+D.TOPS[k].c.toString(16).padStart(6,'0'))}</div></div>
  `;
}
function bindProperties(){
  document.querySelectorAll('[data-prop]').forEach(b=>b.onclick=()=>{
    const [key,val]=b.dataset.prop.split('|');
    STATE.plan.props[key]=val;
    A.rebuildAllItems(); A.pushHistory(); renderAllUI();
  });
}

/* ===================== 2. LÉPÉS – ÖSSZEÁLLÍTÁSOK ===================== */
function renderTabCompositions(){
  return `
    <p class="lead">Előre összeállított ajánlások. A legalkalmasabb szabad falra kerülnek, utána elemenként módosíthatók.</p>
    ${D.COMPOSITIONS.map((c,i)=>{
      const total=c.codes.reduce((a,code)=>{ const p=A.presetByCode(code); return a+(p?priceOfPreset(p):0); },0)
        + (c.extra&&c.extra.sinkType? D.APPLIANCES[c.extra.sinkType].price:0);
      return `<div class="compcard">
        <div class="cc-code">${c.codes.map(code=>`<span>${esc(code)}</span>`).join('')}</div>
        <h5>${esc(c.n)}</h5><div class="ccd">${esc(c.d)}</div>
        <div class="ccinfo"><span>${c.codes.length} elem · ${c.wallLen} mm falhossz</span><span class="ccprice">${A.fmtFt(total)}</span></div>
        <button class="btn primary block" data-insert-comp="${i}">+ Beillesztés</button>
      </div>`;
    }).join('')}
  `;
}
function priceOfPreset(p){
  const props=STATE.plan.props;
  let sum=0;
  const dummyItem={origin:'preset', code:p.c, sinkType:'none', hobType:'none', hoodType:'none', fridgeIn:false, faucet:null};
  A.itemBOM(dummyItem).forEach(l=>sum+=l.price*l.qty);
  return sum;
}
function bindCompositions(){
  document.querySelectorAll('[data-insert-comp]').forEach(b=>b.onclick=()=>{
    const comp=D.COMPOSITIONS[parseInt(b.dataset.insertComp)];
    insertComposition(comp);
  });
}
function insertComposition(comp){
  const placed=[];
  comp.codes.forEach(code=>{
    const p=A.presetByCode(code);
    const guess=findFreeSpotLocal(p.f, p.w);
    const item={id:A.uid(), code, origin:'preset', x:guess.x, y:guess.y, rot:0, wallIndex:null,
      sinkType:'none', hobType:'none', hoodType:'none', fridgeIn:false, faucet:null};
    U.snapItemToWalls(item);
    STATE.plan.items.push(item);
    placed.push(item);
  });
  if(comp.extra){
    if(comp.extra.sinkOn){
      const it=placed.find(i=>i.code===comp.extra.sinkOn);
      if(it){ it.sinkType=comp.extra.sinkType; }
    }
    if(comp.extra.fridgeOn){
      const it=placed.find(i=>i.code===comp.extra.fridgeOn);
      if(it){ it.fridgeIn=true; }
    }
  }
  placed.forEach(A.rebuildItem);
  A.pushHistory();
  showToast(`${comp.n} beillesztve.`);
  renderAllUI();
}
function findFreeSpotLocal(family, w){
  // ugyanaz a logika, mint ui-common findFreeSpotOnWall, csak itt lokálisan hívható az insertComposition körben
  const room=STATE.plan.room, segs=A.wallsOf(room);
  for(const seg of segs){
    const sameWall=STATE.plan.items.filter(it=>it.wallIndex===seg.idx && A.itemFamily(it)===family);
    let maxEndT=0;
    sameWall.forEach(it=>{
      const near=A.nearestWall(room,{x:it.x,y:it.y}); if(!near) return;
      const fp=A.itemFootprint(it); const tEnd=near.t*seg.len+fp.w/2;
      if(tEnd>maxEndT) maxEndT=tEnd;
    });
    if(maxEndT+w<=seg.len){
      const centerT=maxEndT+w/2;
      return {x:seg.a.x+(seg.b.x-seg.a.x)*(centerT/seg.len), y:seg.a.y+(seg.b.y-seg.a.y)*(centerT/seg.len)};
    }
  }
  const c=A.roomCenterMM(); return {x:c.x,y:c.y};
}

/* ===================== 2. LÉPÉS – KIVÁLASZTOTT ELEM PANEL ===================== */
function nearestNeighbor(item){
  let best=null;
  STATE.plan.items.forEach(o=>{
    if(o.id===item.id) return;
    const d=Math.hypot(o.x-item.x,o.y-item.y);
    const fp1=A.itemFootprint(item), fp2=A.itemFootprint(o);
    const gap=d-(Math.max(fp1.w,fp1.d)/2+Math.max(fp2.w,fp2.d)/2);
    if(!best||gap<best.gap) best={o,gap};
  });
  return best;
}
function itemLabel(it){
  if(it.origin==='preset') return A.presetByCode(it.code).n;
  const ex=D.EXTRA_CATALOG.find(e=>e.id===it.code); return ex?ex.n:it.code;
}
function itemSku(it){
  if(it.origin==='preset') return A.presetByCode(it.code).c;
  const ex=D.EXTRA_CATALOG.find(e=>e.id===it.code); return ex?ex.sku:it.code;
}
function renderItemPanel(id){
  const it=STATE.plan.items.find(x=>x.id===id);
  if(!it) return '';
  const fp=A.itemFootprint(it);
  const dist=A.cardinalDistances({x:it.x,y:it.y});
  const nn=nearestNeighbor(it);
  const p=it.origin==='preset'?A.presetByCode(it.code):null;
  let capInfo='';
  if(p && p.cap){
    const bits=[];
    if(p.cap.oven) bits.push('HOMEFORT HSB64DGX sütő');
    if(p.cap.micro) bits.push('Gorenje BM201AG1X mikró');
    if(p.cap.dishw) bits.push((p.w>=550?'HOMEFORT HMGB0661B':'HOMEFORT HMGB0421B')+' mosogatógép');
    if(it.sinkType!=='none') bits.push(D.APPLIANCES[it.sinkType].n);
    if(it.faucet) bits.push(D.FAUCETS.find(f=>f.key===it.faucet).n);
    if(it.hobType!=='none') bits.push(D.APPLIANCES[it.hobType].n);
    if(it.hoodType!=='none') bits.push(D.APPLIANCES[it.hoodType].n);
    if(it.fridgeIn) bits.push(D.APPLIANCES.fridge.n);
    if(bits.length) capInfo=`<div class="infoNote">${icon('info',15)} <div>Tartalmazza: ${bits.map(esc).join(', ')}</div></div>`;
  }
  return `${closeSelBtn()}
    <div class="selhdr">KIJELÖLT TERMÉK</div><div class="selname">${esc(itemLabel(it))}</div>
    <div class="selsub">${esc(itemSku(it))}${it.wallIndex!=null?' · Fal '+(it.wallIndex+1)+' mentén':' · szabadon álló'}</div>
    ${capInfo}
    <div class="btnrow" style="margin-bottom:14px">
      <button class="btn sm" id="iRot">${icon('rotate-cw',14)} Forgatás 90°</button>
      <button class="btn sm danger" id="iDel">${icon('trash-2',14)} Törlés</button>
    </div>
    <div class="distgrid">
      <div class="distbox"><div class="dl">Bal fal</div><div class="dv">${fmtDist(dist.left)}</div></div>
      <div class="distbox"><div class="dl">Jobb fal</div><div class="dv">${fmtDist(dist.right)}</div></div>
      <div class="distbox"><div class="dl">Felső fal</div><div class="dv">${fmtDist(dist.top)}</div></div>
      <div class="distbox"><div class="dl">Alsó fal</div><div class="dv">${fmtDist(dist.bottom)}</div></div>
    </div>
    <div class="distbox" style="margin-bottom:14px"><div class="dl">Legközelebbi</div>
      <div class="dv" style="font-size:12px">${nn?esc(itemSku(nn.o))+' — '+(nn.gap<=20?'érintkezik':(nn.gap/10).toFixed(0)+' cm'):'—'}</div></div>
    <details class="adv"><summary>Pontos beállítás (pozíció, szög)</summary><div class="advbody">
      <div class="row2">
        <label class="fld"><div class="lbl"><span>Pozíció balról (X)</span><span>mm</span></div><input type="number" step="10" id="iX" value="${Math.round(it.x)}"></label>
        <label class="fld"><div class="lbl"><span>Pozíció fentről (Y)</span><span>mm</span></div><input type="number" step="10" id="iY" value="${Math.round(it.y)}"></label>
      </div>
      <label class="fld"><div class="lbl"><span>Elforgatás</span><span>fok</span></div><input type="number" step="5" id="iRotF" value="${Math.round(it.rot||0)}"></label>
      <label class="fld"><div class="lbl"><span>Méret (szélesség × mélység × magasság)</span><span>${icon('lock',11)} fix méret</span></div>
        <input type="text" value="${fp.w} × ${fp.d} × ${(p?(p.h||D.FAMILY[p.f].h):(D.EXTRA_CATALOG.find(e=>e.id===it.code)||{}).h)} mm" disabled></label>
      <div class="note">Ez a termék csak ebben a méretben rendelhető. Más méretért törölje, és tegyen a helyére egy másik méretű terméket a Katalógusból.</div>
    </div></details>
  `;
}
function bindItemPanel(id){
  const it=STATE.plan.items.find(x=>x.id===id);
  if(!it) return;
  const cb=$('selClose'); if(cb) cb.onclick=()=>{ STATE.selection=null; A.applySelectionHighlight(); renderAllUI(); };
  $('iRot').onclick=()=>{ it.rot=((it.rot||0)+90)%360; it.wallIndex=null; A.rebuildItem(it); A.pushHistory(); renderAllUI(); };
  $('iDel').onclick=()=>{ U.removeItem(id); renderAllUI(); };
  $('iX').onchange=()=>{ it.x=parseFloat($('iX').value)||it.x; U.snapItemToWalls(it); A.rebuildItem(it); A.pushHistory(); renderAllUI(); };
  $('iY').onchange=()=>{ it.y=parseFloat($('iY').value)||it.y; U.snapItemToWalls(it); A.rebuildItem(it); A.pushHistory(); renderAllUI(); };
  $('iRotF').onchange=()=>{ it.rot=parseFloat($('iRotF').value)||0; it.wallIndex=null; A.rebuildItem(it); A.pushHistory(); renderAllUI(); };
}

/* ===================== LEBEGŐ MINI-KÁRTYA (3D, kijelölt elem) ===================== */
export function updateMiniCard(){
  const el=$('miniCard');
  const show = STATE.step===2 && STATE.view==='3d' && STATE.selection && STATE.selection.type==='item';
  if(!show){ el.style.display='none'; el.dataset.itemId=''; return; }
  const it=STATE.plan.items.find(x=>x.id===STATE.selection.id);
  if(!it){ el.style.display='none'; el.dataset.itemId=''; return; }
  if(el.dataset.itemId!==it.id){
    el.dataset.itemId=it.id;
    el.innerHTML=`
      <div style="font-size:12px;font-weight:700;margin-bottom:2px">${esc(itemLabel(it))}</div>
      <div style="font-size:10px;color:var(--dim2);margin-bottom:8px">${esc(itemSku(it))}${it.wallIndex!=null?' · Fal '+(it.wallIndex+1):''}</div>
      <div style="display:flex;gap:6px">
        <button class="btn sm" id="mcRot" title="Forgatás 90°">${icon('rotate-cw',14)}</button>
        <button class="btn sm danger" id="mcDel" title="Törlés">${icon('trash-2',14)}</button>
        <button class="btn sm ghost" id="mcClose" title="Bezár">${icon('x',14)}</button>
      </div>`;
    $('mcRot').onclick=()=>{ it.rot=((it.rot||0)+90)%360; it.wallIndex=null; A.rebuildItem(it); A.pushHistory(); renderAllUI(); };
    $('mcDel').onclick=()=>{ U.removeItem(it.id); renderAllUI(); };
    $('mcClose').onclick=()=>{ STATE.selection=null; A.applySelectionHighlight(); renderAllUI(); };
  }
  el.style.display='block';
  positionMiniCard();
}
export function positionMiniCard(){
  const el=$('miniCard');
  if(el.style.display==='none'||!el.dataset.itemId) return;
  const it=STATE.plan.items.find(x=>x.id===el.dataset.itemId);
  if(!it){ el.style.display='none'; return; }
  const h = it.origin==='preset' ? (A.presetByCode(it.code).h||D.FAMILY[A.presetByCode(it.code).f].h) : (D.EXTRA_CATALOG.find(x=>x.id===it.code)||{}).h||800;
  const s=U.projectToScreen(it.x,it.y, A.itemFloorOffset(it)+h+40);
  el.style.display = s.visible ? 'block' : 'none';
  if(s.visible){ el.style.left=s.x+'px'; el.style.top=s.y+'px'; }
}
window.__HOMELUX_POSITION_MINICARD__ = ()=>positionMiniCard();

/* ===================== 3. LÉPÉS – ÖSSZEGZÉS ===================== */
function renderSummary(){
  const groups=STATE.plan.items.map(it=>({item:it, lines:A.itemBOM(it)}));
  const extra=A.extraAggregateLines();
  const totals=A.computeTotals();
  return `
    <div class="infoNote">${icon('info',15)} <div><b>Fontos tudnivaló:</b> a helyiségben elhelyezett konnektorok, kapcsolók, nyílászárók, burkolatok és minden egyéb, nem kifejezetten katalóguselem kizárólag prezentációs célt szolgál, és nem része az árajánlatnak.</div></div>
    <div class="sec">
      <div class="switch ${STATE.plan.machinesOn?'on':''}" id="machineSwitch" style="cursor:pointer">
        <div class="sw"></div><div><b style="font-size:12.5px">Gépekkel, mosogatóval és csapteleppel</b>
        <div class="note">Kikapcsolva a gépek, a mosogató és a csaptelep nem kerül az összegbe, az árajánlatba és a kosárba.</div></div>
      </div>
    </div>
    <div class="sec"><h4>Termékek <button class="btn sm ghost" id="refreshPrices">${icon('refresh-cw',14)} Árak ellenőrzése</button></h4>
      <div class="note" style="margin-bottom:10px">Árak és készlet frissítve a webshopból. (demó)</div>
      ${groups.map(g=>renderBomGroup(g)).join('')}
      ${extra.length?`<div class="bomgroup"><h4 style="margin:9px 0 2px">Automatikusan hozzáadott kiegészítők</h4>
        ${extra.map(l=>renderBomLine(l)).join('')}</div>`:''}
    </div>
    <div class="sec">
      <div class="hdrRow"><span class="bigNum" id="sumTotal">${A.fmtFt(totals.grand)}</span></div>
      <div class="subNote">Bruttó ár. A végleges árat a webshop kosara mutatja.</div>
      <button class="btn block" id="btnPdf" style="margin-top:12px">${icon('file-down',15)} PDF letöltése</button>
    </div>
  `;
}
function renderBomGroup(g){
  const nm=itemLabel(g.item), sku=itemSku(g.item);
  const sub=g.lines.reduce((a,l)=>a+(!l.designOnly && (!A.isMachineLine(l)||STATE.plan.machinesOn) ? l.price*l.qty:0),0);
  return `<div class="bomgroup"><div class="bomgrouphdr">
      <img src="${g.item.origin==='preset'?cabinetThumb(A.presetByCode(g.item.code)):genericThumb(D.EXTRA_CATALOG.find(e=>e.id===g.item.code))}">
      <div><div class="gn">${esc(nm)}</div><div class="gc">${esc(sku)}</div></div>
      <div class="gp">${A.fmtFt(sub)}</div>
    </div>
    ${g.lines.map(l=>renderBomLine(l)).join('')}
  </div>`;
}
function renderBomLine(l){
  const excluded = l.designOnly || (A.isMachineLine(l) && !STATE.plan.machinesOn);
  const stockTxt=l.stock==='out'?'Elfogyott':l.stock==='order'?'Rendelésre':'Raktáron';
  return `<div class="bomrow ${excluded?'excluded':''}">
    <div class="bommain"><div class="bn">${esc(l.n)}</div><div class="bs">${esc(l.sku)} · ${l.qty} db · <span style="color:${l.stock==='out'?'#ff7a73':l.stock==='order'?'var(--warn)':'var(--ok)'}">${stockTxt}</span></div></div>
    <div class="bomprice"><div class="bp">${l.designOnly?'—':A.fmtFt(l.price*l.qty)}</div>${excluded?'<div class="bq">nincs az összegben</div>':''}</div>
  </div>`;
}
function bindSummary(){
  $('machineSwitch').onclick=()=>{ STATE.plan.machinesOn=!STATE.plan.machinesOn; A.pushHistory(); renderAllUI(); };
  $('refreshPrices').onclick=()=>{ showToast('Árak és készlet frissítve a webshopból. (demó)'); renderAllUI(); };
  $('btnPdf').onclick=()=>{ window.print(); };
}

export function renderAllUI(){
  if(!STATE.plan) return;
  renderStepBar();
  renderTabRow();
  renderPanelBody();
  U.renderCanvasTop();
  U.renderCamIcons();
  U.renderLeftRail();
  updateBottomBar();
  const nb=$('nextBtn');
  nb.style.display = STATE.step<3 ? 'block' : 'none';
  nb.innerHTML = (STATE.step===1 ? 'Tovább a termékekhez ' : 'Tovább az összegzéshez ')+icon('arrow-right',15);
  const hint=$('hint');
  if(STATE.mode==='drawCustom'){
    hint.style.display='block';
    hint.textContent = STATE.drawPoints.length>=3 ? 'Koppintson az első pontra a lezáráshoz' : 'Koppintson a sarokpontokra sorban';
  } else hint.style.display='none';
  refreshIcons();
}
function updateBottomBar(){
  const totals=A.computeTotals();
  $('grandTotal').textContent=A.fmtFt(totals.grand);
}
U.setRenderAllUI(renderAllUI);
window.__HOMELUX_RENDER__ = renderAllUI;
window.__HOMELUX_INSERT_COMP__ = (i)=> insertComposition(D.COMPOSITIONS[i]);

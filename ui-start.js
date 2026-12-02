/* ============================================================
   Kezdőoldal: helyiségtípus választó, mentett tervek, alaprajz-
   indítási módok (egyedi rajz / kész tervek / alaprajzformák).
   ============================================================ */
import * as A from './app.js';
import * as U from './ui-common.js';
import {icon, refreshIcons} from './icons.js';

const STATE=A.STATE, D=A.D, $=A.$, esc=U.esc, showToast=A.showToast;
let startSub='rooms';

export function openStartScreen(){
  startSub='rooms';
  $('startScreen').classList.add('on');
  render();
}
export function closeStartScreen(){
  $('startScreen').classList.remove('on');
}

function fmtTime(ts){
  if(!ts) return 'nincs mentve';
  const d=new Date(ts);
  return `mentve: ${d.getFullYear()}. ${String(d.getMonth()+1).padStart(2,'0')}. ${String(d.getDate()).padStart(2,'0')}. ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function render(){
  const el=$('startScreen');
  el.innerHTML = startSub==='rooms' ? renderRooms() : renderKitchenStart();
  bind();
  refreshIcons();
}

function renderRooms(){
  const plans=A.loadAllPlans().sort((a,b)=>(b.savedAt||0)-(a.savedAt||0));
  const kinds=[
    ['Konyha', true, 'Alsó- és felsőszekrények, magasszekrények, gépek'],
    ['Fürdőszoba', false, 'Mosdószekrények, tükrös és kiegészítő szekrények'],
    ['Gardrób', false, 'Beépített és nyitott tárolórendszerek'],
    ['Előszoba', false, 'Előszobafalak, cipős- és tárolószekrények'],
    ['Nappali', false, 'Médiafalak, vitrinek, polcrendszerek'],
    ['Hálószoba', false, 'Gardróbszekrények, komódok, éjjeliszekrények']
  ];
  return `
    <div class="startHead">
      <div style="font-weight:800">NOVA<span style="color:var(--acc)">KONYHA</span></div>
      <div class="langsel"><select disabled><option>🇭🇺 Magyar</option></select></div>
    </div>
    <div class="startMain">
      <div class="lead" style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim2)">1. LÉPÉS · HELYISÉG TÍPUSA</div>
      <h1 style="margin:4px 0 6px;font-size:24px">Milyen helyiséget rendezünk be?</h1>
      <p class="lead">A katalógust és a kiinduló alaprajzot a helyiséghez igazítjuk.</p>
      ${plans.length?`<button class="startcard" id="continueRow" style="width:100%;border:none;text-align:left;cursor:pointer;margin-bottom:18px">
        <div class="ic2">${icon('rotate-ccw',20)}</div><div><div class="t">Folytatás: ${esc(plans[0].name)}</div><div class="d">Konyha · ${fmtTime(plans[0].savedAt)}</div></div>
      </button>`:''}
      ${plans.length?`<h4 style="font-size:10.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--dim);margin:0 0 10px">Mentett tervek ezen az eszközön</h4>
        ${plans.map(p=>`<div class="savedRow" data-load-plan="${p.id}">
          <div class="ic">${icon('folder',18)}</div><div><div class="nm">${esc(p.name)}</div><div class="tm">Konyha · ${fmtTime(p.savedAt)}</div></div>
          <button class="del" data-del-plan="${p.id}">${icon('x',14)}</button>
        </div>`).join('')}`:''}
      <div class="kindcards">
        ${kinds.map(([n,avail,d])=>`<div class="kcard ${avail?'':'off'}" data-kind="${esc(n)}">
          <div class="kph"></div>
          ${!avail?'<div class="soon">Hamarosan</div>':''}
          <div class="kbody"><h4>${esc(n)}</h4><p>${esc(d)}</p></div>
        </div>`).join('')}
      </div>
    </div>
  `;
}

function renderKitchenStart(){
  const readyPlans=[
    {n:'Klasszikus konyha', d:'Téglalap · ajtóval, ablakkal', area:'15,1 m²', count:'10 elem', price:665900, shape:'rect', comp:0},
    {n:'L alakú konyha', d:'L alakú helyiség · pult és magasszékrények', area:'12,2 m²', count:'11 elem', price:724000, shape:'l', comp:2},
    {n:'Kompakt konyha', d:'U alakú helyiség · kompakt sor', area:'13,7 m²', count:'5 elem', price:287100, shape:'u', comp:1}
  ];
  return `
    <div class="startHead">
      <button class="btn sm" id="backToRooms">${icon('arrow-left',14)} Vissza</button>
      <div class="langsel"><select disabled><option>🇭🇺 Magyar</option></select></div>
    </div>
    <div class="startMain">
      <div class="lead" style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim2)">1. LÉPÉS · KONYHA ALAPRAJZA</div>
      <h1 style="margin:4px 0 6px;font-size:24px">Hogyan kezdjük a tervet?</h1>
      <p class="lead">Induljon egy kész konyhatervből, vagy válassza ki a helyiség alaprajzformáját. Minden fal, sarok és elem utána módosítható.</p>

      <div class="startcards">
        <div class="startcard" id="customDrawRow" style="cursor:pointer">
          <div class="ic2">${icon('pencil-ruler',20)}</div>
          <div><div class="t">Egyedi alaprajz rajzolása</div><div class="d">Ha egyik forma sem illik: koppintással jelölje sorban a sarkokat.</div></div>
        </div>
      </div>

      <h4 style="font-size:10.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--dim);margin:22px 0 10px">Kész tervek · berendezett kiinduló tervek</h4>
      <div class="planpresets">
        ${readyPlans.map((p,i)=>`<div class="ppcard" data-ready="${i}" style="cursor:pointer">
          <div class="pph"></div><h5>${esc(p.n)}</h5><div class="pd">${esc(p.d)}</div>
          <div class="pd">${p.area} · ${p.count}</div><div class="pp">${A.fmtFt(p.price)}</div>
        </div>`).join('')}
      </div>

      <h4 style="font-size:10.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--dim);margin:22px 0 10px">Alaprajzformák · üres helyiség</h4>
      <div class="shapecards">
        ${['rect','l','u','angled'].map(k=>`<div class="shapecard" data-emptyshape="${k}" style="cursor:pointer">
          ${shapeSvg(k)}<div class="sn">${esc(A.SHAPES[k].n)}</div><div class="sm">${esc(A.SHAPES[k].dim)}</div>
        </div>`).join('')}
      </div>
    </div>
  `;
  function shapeSvg(k){
    const paths={
      rect:'M10,10 H70 V50 H10 Z',
      l:'M10,10 H70 V28 H40 V50 H10 Z',
      u:'M10,10 H70 V50 H52 V28 H28 V50 H10 Z',
      angled:'M10,10 H70 V38 L48,50 H10 Z'
    };
    return `<svg viewBox="0 0 80 60"><path d="${paths[k]}" fill="none" stroke="#9aa0a8" stroke-width="2.5"/></svg>`;
  }
}

function bind(){
  if(startSub==='rooms'){
    const cr=$('continueRow'); if(cr) cr.onclick=()=>{
      const plans=A.loadAllPlans().sort((a,b)=>(b.savedAt||0)-(a.savedAt||0));
      loadPlan(plans[0]);
    };
    document.querySelectorAll('[data-load-plan]').forEach(r=>r.onclick=(e)=>{
      if(e.target.closest('[data-del-plan]')) return;
      const p=A.loadAllPlans().find(x=>x.id===r.dataset.loadPlan);
      if(p) loadPlan(p);
    });
    document.querySelectorAll('[data-del-plan]').forEach(b=>b.onclick=(e)=>{
      e.stopPropagation();
      A.deletePlan(b.dataset.delPlan);
      render();
    });
    document.querySelectorAll('[data-kind]').forEach(c=>c.onclick=()=>{
      if(c.dataset.kind!=='Konyha'){ showToast('Ez a helyiségtípus hamarosan érkezik.'); return; }
      startSub='kitchen'; render();
    });
  } else {
    $('backToRooms').onclick=()=>{ startSub='rooms'; render(); };
    $('customDrawRow').onclick=()=>{
      const plan=A.newPlan('Új konyhaterv');
      startNewPlan(plan, true);
    };
    document.querySelectorAll('[data-emptyshape]').forEach(c=>c.onclick=()=>{
      const plan=A.newPlan('Új konyhaterv');
      plan.room=A.newRoom(c.dataset.emptyshape);
      startNewPlan(plan, false);
    });
    document.querySelectorAll('[data-ready]').forEach(c=>c.onclick=()=>{
      const idx=parseInt(c.dataset.ready);
      const shapes=['rect','l','u'];
      const comps=[0,2,1];
      const plan=A.newPlan(['Klasszikus konyha','L alakú konyha','Kompakt konyha'][idx]);
      plan.room=A.newRoom(shapes[idx]);
      startNewPlan(plan, false, comps[idx]);
    });
  }
}

function loadPlan(p){
  STATE.plan=JSON.parse(JSON.stringify(p));
  STATE.history=[]; STATE.future=[]; STATE.selection=null; STATE.mode='select';
  STATE.step=1; STATE.view='2d'; STATE.catFilter='all'; STATE.catQuery='';
  A.setCamera(A.ortho); A.controls.enabled=false;
  A.fullRebuild(); A.frameCameraToRoom();
  closeStartScreen();
  window.__HOMELUX_RENDER__ && window.__HOMELUX_RENDER__();
}
function startNewPlan(plan, drawCustom, compIndex){
  STATE.plan=plan;
  STATE.history=[]; STATE.future=[]; STATE.selection=null; STATE.mode='select';
  STATE.step=1; STATE.view='2d'; STATE.catFilter='all'; STATE.catQuery='';
  A.setCamera(A.ortho); A.controls.enabled=false;
  A.fullRebuild(); A.frameCameraToRoom();
  closeStartScreen();
  window.__HOMELUX_RENDER__ && window.__HOMELUX_RENDER__();
  if(drawCustom){ U.startCustomDraw(); window.__HOMELUX_RENDER__ && window.__HOMELUX_RENDER__(); }
  if(compIndex!=null){ window.__HOMELUX_INSERT_COMP__ && window.__HOMELUX_INSERT_COMP__(compIndex); }
  A.pushHistory();
}

window.__HOMELUX_START__ = {open:openStartScreen, close:closeStartScreen};

export function tryLoadFromHash(){
  const h=location.hash;
  if(h.startsWith('#c=')){
    try{
      const json=decodeURIComponent(atob(h.slice(3)));
      const plan=JSON.parse(json);
      plan.id=A.uid();
      loadPlan(plan);
      return true;
    }catch(e){ console.warn('Megosztott terv betöltése sikertelen', e); }
  }
  return false;
}

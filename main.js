/* ============================================================
   Belépési pont: összeköti az engine/állapot réteget (app.js),
   az interakciókat (ui-common.js), a panel-renderelést
   (ui-panels.js) és a kezdőoldalt (ui-start.js).
   ============================================================ */
import * as A from './app.js';
import * as U from './ui-common.js';
import * as P from './ui-panels.js';
import * as S from './ui-start.js';
import {icon, refreshIcons} from './icons.js';

const {STATE, $, showToast} = A;

window.__HOMELUX_UI__ = {updateDimLayer: U.updateDimLayer};

A.bootstrap();
U.initInteraction();

if(!S.tryLoadFromHash()){
  S.openStartScreen();
}

/* ===================== GOMBOK ===================== */
$('nextBtn').onclick=()=>P.goToStep(STATE.step+1);
$('btnUndo').onclick=A.undo;
$('btnRedo').onclick=A.redo;
$('btnSaveLater').onclick=U.openAiLaterModal;
$('btnCart').onclick=()=>{
  if(!STATE.plan || !STATE.plan.items.length){ showToast('Üres a terv — adjon hozzá legalább egy elemet.'); return; }
  showToast('Demó: ez a verzió nincs összekapcsolva valódi webshop-kosárral.');
};
$('helpBtn').onclick=openHelpModal;

/* ===================== BILLENTYŰPARANCSOK ===================== */
window.addEventListener('keydown', e=>{
  const tag=(e.target&&e.target.tagName)||'';
  const typing = tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT';
  const mod=e.ctrlKey||e.metaKey;
  if(mod && e.key.toLowerCase()==='s'){ e.preventDefault(); if(STATE.plan) A.saveNow(); return; }
  if(mod && e.key.toLowerCase()==='z' && e.shiftKey){ e.preventDefault(); A.redo(); return; }
  if(mod && e.key.toLowerCase()==='z'){ e.preventDefault(); A.undo(); return; }
  if(!typing && (e.key==='Delete'||e.key==='Backspace') && STATE.selection && STATE.selection.type==='item'){
    e.preventDefault();
    U.removeItem(STATE.selection.id);
    window.__HOMELUX_RENDER__ && window.__HOMELUX_RENDER__();
  }
  if(!typing && e.key==='Escape'){
    if(STATE.mode==='drawCustom'){ U.cancelCustomDraw(); }
    else if(STATE.selection){ STATE.selection=null; window.__HOMELUX_RENDER__ && window.__HOMELUX_RENDER__(); }
  }
});

/* ===================== SÚGÓ ===================== */
const HELP_TABS=[
  ['Első lépések', ['Válasszon kész tervet vagy alaprajzformát, vagy rajzoljon egyedi alaprajzot.',
    'A terv három lépésből áll: Helyiség → Berendezés → Összegzés.',
    'A Súgó gombbal bármikor visszatérhet ide.']],
  ['Alaprajz', ['Húzza a sarokpontokat vagy a falakat 2D nézetben — a méretek élőben frissülnek.',
    'A kiválasztott fal panelén a „Sarokpont (+)” gombbal új sarokpontot ad a fal közepéhez.',
    'Ajtót, ablakot a Nyílászárók fülön adhat hozzá.']],
  ['Berendezés', ['Koppintson egy katalógus-kártyára: az elem a legalkalmasabb szabad falra kerül.',
    'A szekrények a legközelebbi falhoz és szomszédhoz igazodnak.',
    'Mozgatáshoz fogja meg és húzza az elemet — ez 2D-ben és 3D-ben is működik.']],
  ['Színek, munkalap, fogantyúk', ['A megjelenést a Tulajdonságok fülön változtathatja.',
    'Front, korpusz, munkalap, fogantyú — mind az egész konyhára érvényes.']],
  ['Mosogató és gépek', ['Előbb a mosogatószekrényt jelölje ki, majd a Katalógusból válasszon mosogatót, végül csaptelepet.',
    'Beépíthető géphez előbb a megfelelő szekrényt/kamrát kell kijelölni.',
    'Ha egy termék nem választható, olvassa el a mellette lévő megjegyzést.']],
  ['Összegzés', ['Az Elmentem későbbre gombbal e-mailben elküldheti magának a tervet.',
    'A kosárba helyezés előtt (demóban) az árakat és a készletet újra ellenőrizzük.']]
];
function openHelpModal(){
  const body=HELP_TABS.map(([t,items],i)=>`
    <details class="adv" ${i===0?'open':''}><summary>${t}</summary><div class="advbody">
      ${items.map(x=>`<div style="padding:5px 0;font-size:12.5px;color:var(--dim)">${icon('check',13)} ${x}</div>`).join('')}
    </div></details>`).join('');
  U.openModal(`<h3>Videós segítség</h3><div class="msub">Hat rövid témakör az alkalmazás használatához. (Ebben a demóban szöveges formában.)</div>
    ${body}
    <p class="note" style="margin-top:14px">Elakadt? Szakértői segítség — <a class="phone" style="color:var(--acc2)" href="tel:+3617001234">+36 1 700 1234</a></p>`, true);
}

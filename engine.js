/* ============================================================
   3D geometria- és materialépítők – szekrények, gépek, helyiség.
   A parametrikus szekrénygenerátor a "Konyhakatalógus – admin
   áttekintés" referencia buildCabinet()-jének adaptációja.
   ============================================================ */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {FINISHES, TOPS, K, S, FAMILY, APPLIANCES, fitsCab, FAUCETS} from './data.js';

export const mm = v => v/1000;

/* ---------- textúrák ---------- */
function woodCanvas(hex, px=512){
  const cv=document.createElement('canvas'); cv.width=cv.height=px;
  const x=cv.getContext('2d'); const base=new THREE.Color(hex);
  x.fillStyle='#'+base.getHexString(); x.fillRect(0,0,px,px);
  for(let i=0;i<Math.round(px/2);i++){
    const y=Math.random()*px, l=(Math.random()-0.5)*0.26;
    const c=base.clone().offsetHSL(0,(Math.random()-0.5)*0.03,l*0.4);
    x.strokeStyle=`rgba(${(c.r*255)|0},${(c.g*255)|0},${(c.b*255)|0},${0.1+Math.random()*0.3})`;
    x.lineWidth=0.4+Math.random()*2.4; x.beginPath(); x.moveTo(0,y);
    for(let p=0;p<=px;p+=px/16) x.lineTo(p, y+Math.sin(p*0.013+y)*3.2+(Math.random()-0.5)*1.6);
    x.stroke();
  }
  return cv;
}
function stoneCanvas(hex, px=512){
  const cv=document.createElement('canvas'); cv.width=cv.height=px;
  const x=cv.getContext('2d'); const base=new THREE.Color(hex);
  x.fillStyle='#'+base.getHexString(); x.fillRect(0,0,px,px);
  const img=x.getImageData(0,0,px,px), d=img.data;
  for(let i=0;i<d.length;i+=4){const n=(Math.random()-0.5)*16; d[i]+=n; d[i+1]+=n; d[i+2]+=n;}
  x.putImageData(img,0,0);
  for(let i=0;i<22;i++){
    x.strokeStyle=`rgba(255,255,255,${0.03+Math.random()*0.06})`; x.lineWidth=0.6+Math.random()*1.6;
    x.beginPath(); let a=Math.random()*px,b=Math.random()*px; x.moveTo(a,b);
    for(let k=0;k<7;k++){a+=(Math.random()-0.5)*px*0.3; b+=(Math.random()-0.4)*px*0.23; x.lineTo(a,b);}
    x.stroke();
  }
  return cv;
}
const texCache={};
function getTex(kind,hex,scale){
  const key=kind+hex+scale; if(texCache[key]) return texCache[key];
  const t=new THREE.CanvasTexture(kind==='wood'?woodCanvas(hex):stoneCanvas(hex));
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace;
  t.repeat.set(scale,scale); t.anisotropy=8;
  return texCache[key]=t;
}
const matCache={};
export function panelMat(def, texScale){
  const s=Math.round((texScale||1)*4)/4;
  const key=def.c+'|'+def.rough+'|'+(def.cc||0)+'|'+(def.wood||0)+(def.stone||0)+'|'+s;
  if(matCache[key]) return matCache[key];
  const m=new THREE.MeshPhysicalMaterial({color:def.c,roughness:def.rough,metalness:0,
    clearcoat:def.cc?1:0.08, clearcoatRoughness:def.cc?0.03:0.3});
  if(def.wood) m.map=getTex('wood',def.c,s); else if(def.stone) m.map=getTex('stone',def.c,1);
  return matCache[key]=m;
}
const MET={
  cyl:new THREE.MeshPhysicalMaterial({color:0xc6cace,metalness:1,roughness:0.22}),
  sq:new THREE.MeshPhysicalMaterial({color:0xd2d6da,metalness:1,roughness:0.3}),
  black:new THREE.MeshPhysicalMaterial({color:0x17181a,metalness:0.65,roughness:0.38})
};
const faucetMatCache={};
function faucetMat(color){
  const key='f'+color; if(faucetMatCache[key]) return faucetMatCache[key];
  return faucetMatCache[key]=new THREE.MeshPhysicalMaterial({color,metalness:0.9,roughness:0.28});
}
const matSteel=new THREE.MeshPhysicalMaterial({color:0xb9bec3,metalness:1,roughness:0.28});
const matGlass=new THREE.MeshPhysicalMaterial({color:0xdfe9ec,transparent:true,opacity:0.22,
  roughness:0.05,metalness:0,transmission:0.9,thickness:0.01,side:THREE.DoubleSide});
const matAppliance=new THREE.MeshPhysicalMaterial({color:0x1b1d20,roughness:0.15,metalness:0.35,clearcoat:1});
const matPanelDark=new THREE.MeshPhysicalMaterial({color:0x2b2e31,roughness:0.34,metalness:0.6});
const matGlassDark=new THREE.MeshPhysicalMaterial({color:0x0d0f11,roughness:0.07,metalness:0.2,clearcoat:1});
const matDisplay=new THREE.MeshStandardMaterial({color:0x0c1114,roughness:0.2,emissive:0x1d6274,emissiveIntensity:0.55});
const matInner=new THREE.MeshStandardMaterial({color:0xe9e7e2,roughness:0.85});
export const genericMatCache={};
export function genericMat(color){
  const key='g'+color; if(genericMatCache[key]) return genericMatCache[key];
  return genericMatCache[key]=new THREE.MeshPhysicalMaterial({color,roughness:0.55,metalness:0.05});
}

/* ---------- makeCfg: preset + futásidejű hozzárendelt állapot (item) -> építő konfiguráció ---------- */
export function makeCfg(p, item, props){
  const F=FAMILY[p.f];
  return {
    family:p.f, w:p.w, h:p.h||F.h, d:p.d||F.d, layout:p.s, doors:p.dr||1,
    front:props.front, carcass:props.carcass, top:props.top, handle:props.handle,
    glass:!!p.glass, corner:!!p.corner,
    fridgeIn: !!(item && item.fridgeIn),
    sinkType: (item && item.sinkType) || 'none',
    hobType:  (item && item.hobType) || 'none',
    hoodType: (item && item.hoodType) || 'none',
    faucet: (item && item.faucet) || null,
    shape: p.corner?'corner':'box', frontStyle:'flat',
    showTop:true, showPlinth:true, showShelf:true
  };
}

/* ---------- a parametrikus szekrényépítő ---------- */
export function buildCabinet(cfg){
  const G=new THREE.Group(); const movers=[]; let parts=0;
  const box=(w,h,d,mat,r)=>{
    const g = r===0 ? new THREE.BoxGeometry(mm(w),mm(h),mm(d))
                    : new RoundedBoxGeometry(mm(w),mm(h),mm(d),2,mm(r||1.2));
    const m=new THREE.Mesh(g,mat); m.castShadow=true; m.receiveShadow=true; parts++; return m;
  };
  const handle=(len,vertical)=>{
    const g=new THREE.Group(); const mat=MET[cfg.handle]||MET.sq; const postL=24;
    if(cfg.handle==='cyl'){
      const bar=new THREE.Mesh(new THREE.CylinderGeometry(mm(6),mm(6),mm(len),16),mat);
      bar.rotation.z=Math.PI/2; g.add(bar);
      [-1,1].forEach(s=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(mm(5),mm(5),mm(postL),10),mat);
        p.rotation.x=Math.PI/2; p.position.set(mm((len/2-18)*s),0,mm(-postL/2)); g.add(p);});
    } else {
      const bar=new THREE.Mesh(new THREE.BoxGeometry(mm(len),mm(12),mm(12)),mat); g.add(bar);
      [-1,1].forEach(s=>{const p=new THREE.Mesh(new THREE.BoxGeometry(mm(10),mm(10),mm(postL)),mat);
        p.position.set(mm((len/2-16)*s),0,mm(-postL/2)); g.add(p);});
    }
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;parts++;}});
    if(vertical) g.rotation.z=Math.PI/2;
    return g;
  };
  const appHandle=len=>{
    const g=new THREE.Group();
    const bar=new THREE.Mesh(new THREE.CylinderGeometry(mm(9),mm(9),mm(len),16),matSteel);
    bar.rotation.z=Math.PI/2; g.add(bar);
    [-1,1].forEach(s=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(mm(7),mm(7),mm(26),10),matSteel);
      p.rotation.x=Math.PI/2; p.position.set(mm((len/2-14)*s),0,mm(-13)); g.add(p);});
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;parts++;}});
    return g;
  };
  const frontPanel=(w,h,type)=>{
    const g=new THREE.Group();
    const fm=panelMat(FINISHES[cfg.front]||FINISHES['Kasmír'], Math.max(w,h)/600);
    if(type==='glass' && h>170 && w>170){
      const fr=60;
      const mk=(bw,bh,x,y)=>{const m=box(bw,bh,K.panel,fm,1.2);m.position.set(mm(x),mm(y),0);g.add(m);};
      mk(w,fr,0,(h-fr)/2); mk(w,fr,0,-(h-fr)/2);
      mk(fr,h-2*fr,-(w-fr)/2,0); mk(fr,h-2*fr,(w-fr)/2,0);
      const gl=new THREE.Mesh(new THREE.BoxGeometry(mm(w-2*fr),mm(h-2*fr),mm(5)),matGlass); g.add(gl); parts++;
    } else g.add(box(w,h,K.panel,fm,1.2));
    return g;
  };

  const F=FAMILY[cfg.family];
  const W=cfg.w, H=cfg.h, D=cfg.d;
  const plinthH=(cfg.showPlinth&&F.plinth)?K.plinth:0;
  const carH=H-plinthH;
  const cm=panelMat(FINISHES[cfg.carcass]||FINISHES['Evogloss Fehér Matt'], Math.max(W,carH)/600);

  // ===== L alakú sarokszekrény =====
  const buildCorner=()=>{
    const arm   = cfg.family==='wall' ? 370 : 600;
    const faceA = W - arm, faceB = D - arm;
    if(faceA<180 || faceB<180) return false;
    if(plinthH>0){
      const p1=box(W,plinthH,K.panel,cm,0.6);
      p1.position.set(0,mm(plinthH/2),mm(-D/2+arm-K.plinthSet-K.panel/2)); G.add(p1);
      const p2=box(K.panel,plinthH,faceB,cm,0.6);
      p2.position.set(mm(-W/2+arm-K.plinthSet-K.panel/2),mm(plinthH/2),mm(-D/2+arm+faceB/2)); G.add(p2);
    }
    const g=new THREE.Group(); g.position.y=mm(plinthH); G.add(g);
    const cy=mm(carH/2);
    const sideL=box(K.panel,carH,D,cm,0.5); sideL.position.set(mm(-W/2+K.panel/2),cy,0); g.add(sideL);
    const sideB=box(W-K.panel,carH,K.panel,cm,0.5); sideB.position.set(mm(K.panel/2),cy,mm(-D/2+K.panel/2)); g.add(sideB);
    const endR=box(K.panel,carH,arm-K.panel,cm,0.5);
    endR.position.set(mm(W/2-K.panel/2),cy,mm(-D/2+K.panel+(arm-K.panel)/2)); g.add(endR);
    const endF=box(arm-K.panel,carH,K.panel,cm,0.5);
    endF.position.set(mm(-W/2+K.panel+(arm-K.panel)/2),cy,mm(D/2-K.panel/2)); g.add(endF);
    [0,1].forEach(i=>{
      const y=i?mm(carH-K.panel/2):mm(K.panel/2);
      const a=box(W-2*K.panel,K.panel,arm-K.panel,cm,0.4);
      a.position.set(0,y,mm(-D/2+K.panel+(arm-K.panel)/2)); g.add(a);
      const b=box(arm-2*K.panel,K.panel,faceB,cm,0.4);
      b.position.set(mm(-W/2+arm/2),y,mm(-D/2+arm+faceB/2)); g.add(b);
    });
    {
      const n=cfg.family==='tall'?4:(cfg.family==='wall'?2:1);
      for(let i=1;i<=n;i++){
        const y=mm(carH*i/(n+1));
        const a=box(W-2*K.panel-4,16,arm-K.panel-20,cm,0.4);
        a.position.set(0,y,mm(-D/2+K.panel+(arm-K.panel)/2)); g.add(a);
        const b=box(arm-2*K.panel-4,16,faceB-20,cm,0.4);
        b.position.set(mm(-W/2+arm/2),y,mm(-D/2+arm+faceB/2)); g.add(b);
      }
    }
    const mkFace=(cx,cz,rotY,fw,hinge)=>{
      const fg=new THREE.Group(); fg.position.set(mm(cx),0,mm(cz)); fg.rotation.y=rotY; g.add(fg);
      const dw=fw-2*K.gap, sh=carH-2*K.gap;
      const pivot=new THREE.Group();
      pivot.position.set(mm(hinge*dw/2),mm(K.gap+sh/2),mm(K.panel/2));
      const panel=frontPanel(dw,sh,cfg.glass?'glass':'flat');
      panel.position.x=mm(-hinge*dw/2);
      const hl=Math.max(60,Math.min(224,sh*0.42,dw*2.2));
      const hh=handle(hl,true);
      const hy=cfg.family==='wall'?-sh/2+hl/2+55:(cfg.family==='tall'?0:sh/2-hl/2-55);
      hh.position.set(mm(-hinge*(dw/2-45)),mm(hy),mm(K.panel/2+22)); panel.add(hh);
      pivot.add(panel); fg.add(pivot);
      movers.push({node:pivot,kind:'door',dir:-hinge});
    };
    mkFace(-W/2+arm+faceA/2,-D/2+arm,0,faceA,1);
    mkFace(-W/2+arm,-D/2+arm+faceB/2,Math.PI/2,faceB,-1);
    return true;
  };
  const isCorner = cfg.shape==='corner' && buildCorner();
  if(!isCorner){
  if(plinthH>0){
    const p=box(W,plinthH,K.panel,cm,0.6);
    p.position.set(0,mm(plinthH/2),mm(D/2-K.plinthSet-K.panel/2)); G.add(p);
    [-1,1].forEach(s=>{const leg=box(40,plinthH,40,new THREE.MeshStandardMaterial({color:0x2b2d30,roughness:0.7}),0);
      leg.position.set(mm((W/2-40)*s),mm(plinthH/2),mm(-D/2+60)); G.add(leg);});
  }

  const carc=new THREE.Group(); carc.position.y=mm(plinthH); G.add(carc);
  const cy=mm(carH/2);
  [-1,1].forEach(s=>{const side=box(K.panel,carH,D,cm,0.5);
    side.position.set(mm((W/2-K.panel/2)*s),cy,0); carc.add(side);});
  const innerW=W-2*K.panel;
  const hasSink = cfg.showTop && F.top && fitsCab(cfg.sinkType,W);
  const b0=box(innerW,K.panel,D,cm,0.5); b0.position.set(0,mm(K.panel/2),0); carc.add(b0);
  if(hasSink){ [-1,1].forEach(sg=>{const rail=box(innerW,K.panel,100,cm,0.5);
      rail.position.set(0,mm(carH-K.panel/2),mm(sg*(D/2-55))); carc.add(rail);}); }
  else { const b1=box(innerW,K.panel,D,cm,0.5); b1.position.set(0,mm(carH-K.panel/2),0); carc.add(b1); }
  const back=box(innerW,carH-2*K.panel,K.back,cm,0);
  back.position.set(0,cy,mm(-D/2+K.back/2)); carc.add(back);

  const segs = S[cfg.layout]||[];
  const totalFrontH=carH-2*K.gap;
  let cursor=K.gap;
  const zFront=mm(D/2+K.panel/2);
  const ordered=segs.slice().reverse();
  const fixedH=ordered.map(s=> s[0]==='oven'?APPLIANCES.oven.h : s[0]==='micro'?APPLIANCES.micro.h : 0);
  const fixedSum=fixedH.reduce((a,b)=>a+b,0);
  const flexRatio=ordered.reduce((a,s,i)=>a+(fixedH[i]?0:s[1]),0)||1;
  const flexSpace=Math.max(0,totalFrontH-fixedSum-K.gap*Math.max(0,ordered.length-1));

  ordered.forEach((seg,i)=>{
    const [type,ratio]=seg;
    const sh=fixedH[i]?fixedH[i]:flexSpace*(ratio/flexRatio);
    const yc=mm(cursor+sh/2); cursor+=sh+K.gap;

    if(type==='door'){
      const nd=cfg.doors;
      const dw=(W-K.gap*(nd+1))/nd;
      for(let j=0;j<nd;j++){
        const hingeLeft = nd===1 ? true : (j===0);
        const xc=-W/2+K.gap+j*(dw+K.gap)+dw/2;
        const pivot=new THREE.Group();
        pivot.position.set(mm(xc+(hingeLeft?-dw/2:dw/2)),yc,zFront);
        const panel=frontPanel(dw,sh,cfg.glass?'glass':'flat');
        panel.position.x=mm(hingeLeft?dw/2:-dw/2);
        const hl=Math.max(60,Math.min(224,sh*0.42,sh*0.9,dw*2.2));
        const hh=handle(hl,true);
        const hy = cfg.family==='wall' ? -sh/2+hl/2+55 : (cfg.family==='tall'?0:sh/2-hl/2-55);
        hh.position.set(mm(hingeLeft?dw/2-45:-dw/2+45),mm(hy),mm(K.panel/2+22));
        panel.add(hh);
        pivot.add(panel); carc.add(pivot);
        movers.push({node:pivot,kind:'door',dir:hingeLeft?-1:1});
      }
    }
    else if(type==='drawer'||type==='pullout'){
      const g=new THREE.Group(); g.position.set(0,yc,zFront);
      const panel=frontPanel(W-2*K.gap,sh,'flat'); g.add(panel);
      const hl=Math.min(320,(W-2*K.gap)*0.5); const hh=handle(hl,false);
      hh.position.set(0,mm(type==='pullout'?sh/2-120:0),mm(K.panel/2+22)); panel.add(hh);
      const bx=box(W-2*K.panel-20,Math.max(24,Math.min(sh-20,carH*0.5)),Math.max(60,D-80),matInner,0.5);
      bx.position.set(0,0,mm(-(D-80)/2-K.panel/2)); g.add(bx);
      carc.add(g);
      movers.push({node:g,kind:'drawer',travel:mm((D-60)*K.drawerOut),z0:zFront});
    }
    else if(type==='flip'){
      const pivot=new THREE.Group(); pivot.position.set(0,mm(cursor-K.gap),zFront);
      const panel=frontPanel(W-2*K.gap,sh,cfg.glass?'glass':'flat'); panel.position.y=mm(-sh/2);
      const hh=handle(Math.min(320,(W-2*K.gap)*0.5),false);
      hh.position.set(0,mm(-sh/2+70),mm(K.panel/2+22)); panel.add(hh);
      pivot.add(panel); carc.add(pivot);
      movers.push({node:pivot,kind:'flip'});
    }
    else if(type==='dishw'){
      const A=APPLIANCES[W>=550?'dw60':'dw45'];
      const g=new THREE.Group(); g.position.set(0,mm(-plinthH+K.gap),zFront);
      const fh=Math.min(carH+plinthH-2*K.gap,A.h), fw=Math.min(W-2*K.gap,A.w);
      const panel=frontPanel(fw,fh,'flat'); panel.position.y=mm(fh/2);
      const hh=handle(Math.min(320,fw*0.55),false);
      hh.position.set(0,mm(fh/2-70),mm(K.panel/2+22)); panel.add(hh);
      const ctl=box(fw-40,14,10,matPanelDark,0.5);
      ctl.position.set(0,mm(fh/2-9),mm(K.panel/2+6)); panel.add(ctl);
      g.add(panel); carc.add(g); movers.push({node:g,kind:'tilt'});
      const body=box(A.w-12,A.h-40,Math.min(A.d,D-40),matAppliance,1);
      body.position.set(0,mm(-plinthH+A.h/2),mm(D/2-Math.min(A.d,D-40)/2-30)); carc.add(body);
    }
    else if(type==='oven'||type==='micro'){
      const A=APPLIANCES[type==='oven'?'oven':'micro'];
      const g=new THREE.Group(); g.position.set(0,yc,zFront);
      const aw=Math.min(A.w,W-2*K.gap), ah=Math.min(A.h,sh);
      const dIn=Math.max(120,Math.min(D-70,A.d));
      const body=box(Math.max(60,aw-10),Math.max(40,ah-6),dIn,matAppliance,1);
      body.position.z=mm(-dIn/2-K.panel/2); g.add(body);
      g.add(box(aw,ah,K.panel,matSteel,1.2));
      const sH=Math.max(14,Math.min(type==='oven'?52:34,ah*0.26));
      const strip=box(Math.max(40,aw-24),sH,4,matPanelDark,0.8);
      strip.position.set(0,mm(ah/2-sH/2-10),mm(K.panel/2+2)); g.add(strip);
      const disp=box(Math.min(130,aw*0.28),Math.max(7,sH*0.4),2,matDisplay,0.4);
      disp.position.set(mm(-aw*0.21),mm(ah/2-sH/2-10),mm(K.panel/2+4)); g.add(disp);
      const win=box(Math.max(40,aw-40),Math.max(18,ah-sH-44),5,matGlassDark,0.8);
      win.position.set(0,mm(-(sH+12)/2),mm(K.panel/2+2)); g.add(win);
      const hb=appHandle(Math.max(60,Math.min(aw*0.78,aw-50)));
      hb.position.set(0,mm(ah/2-sH-24),mm(K.panel/2+22)); g.add(hb);
      carc.add(g);
    }
  });

  if(cfg.fridgeIn){
    const fh=Math.max(200,carH-140), fd=Math.max(80,D-90);
    const fb=box(Math.max(60,innerW-12),fh,fd,matAppliance,1.5);
    fb.position.set(0,mm(carH/2),mm(5)); carc.add(fb);
    const sp=box(Math.max(60,innerW-10),10,12,matSteel,0.5);
    sp.position.set(0,mm(carH/2-fh/2+fh*0.40),mm(fd/2+5)); carc.add(sp);
  }
  if(cfg.layout==='door1'||cfg.layout==='tall2'||cfg.layout==='open'){
    const n=cfg.family==='tall'?4:(cfg.family==='wall'?2:1);
    for(let i=1;i<=n;i++){
      const sh=box(innerW-4,16,D-K.back-30,cm,0.4);
      sh.position.set(0,mm(carH*i/(n+1)),mm(10)); carc.add(sh);
    }
  }
  }

  // munkalap kivágásokkal
  if(cfg.showTop && F.top){
    const topD=Math.max(K.topD,D);
    const tm=panelMat(TOPS[cfg.top]||TOPS['A600'],Math.max(W,topD)/700);
    const zc=D/2-topD/2+10, yTop=H+K.topT, zF=zc+topD/2, zB=zc-topD/2;
    const SK=fitsCab(cfg.sinkType,W)?APPLIANCES[cfg.sinkType]:null;
    const HB=fitsCab(cfg.hobType,W)?APPLIANCES[cfg.hobType]:null;
    let sx=0,hx=0;
    if(SK&&HB){ sx=-W/2+SK.w/2+45; hx=W/2-HB.w/2-45; }
    const cuts=[];
    if(SK) cuts.push({x0:sx-(SK.w-26)/2,x1:sx+(SK.w-26)/2,
      z0:zc-(Math.min(SK.d,topD-80)-26)/2,z1:zc+(Math.min(SK.d,topD-80)-26)/2});
    if(HB) cuts.push({x0:hx-(HB.w-34)/2,x1:hx+(HB.w-34)/2,
      z0:zc-(Math.min(HB.d,topD-80)-34)/2,z1:zc+(Math.min(HB.d,topD-80)-34)/2});
    cuts.sort((a,b)=>a.x0-b.x0);
    const slab=(w,d,cx,cz)=>{ if(w<=1||d<=1) return;
      // r=0: nincs lekerekítés az élen, így két szomszédos szekrény munkalapja
      // varrat nélkül, egybefüggően illeszkedik egymáshoz
      const m=box(w,K.topT,d,tm,0); m.position.set(mm(cx),mm(yTop-K.topT/2),mm(cz)); G.add(m); };
    let xc=-W/2;
    cuts.forEach(c=>{
      slab(c.x0-xc,topD,(xc+c.x0)/2,zc);
      slab(c.x1-c.x0,zF-c.z1,(c.x0+c.x1)/2,(c.z1+zF)/2);
      slab(c.x1-c.x0,c.z0-zB,(c.x0+c.x1)/2,(zB+c.z0)/2);
      xc=c.x1;
    });
    slab(W/2-xc,topD,(xc+W/2)/2,zc);

    if(SK){
      const bd=Math.min(SK.d,topD-80)-26, t=12;
      const mkBasin=(cx,bw)=>{
        const w=Math.max(140,bw);
        const put=(a,b,c,x,y,z)=>{const m=box(a,b,c,matSteel,1);m.position.set(mm(cx+x),mm(y),mm(zc+z));G.add(m);};
        const rw=16;
        put(w+2*rw,7,rw,0,yTop+3.6,-bd/2-rw/2); put(w+2*rw,7,rw,0,yTop+3.6,bd/2+rw/2);
        put(rw,7,bd,-w/2-rw/2,yTop+3.6,0);      put(rw,7,bd,w/2+rw/2,yTop+3.6,0);
        put(t,SK.h,bd,-w/2+t/2,yTop-SK.h/2,0);
        put(t,SK.h,bd, w/2-t/2,yTop-SK.h/2,0);
        put(w-2*t,SK.h,t,0,yTop-SK.h/2,-bd/2+t/2);
        put(w-2*t,SK.h,t,0,yTop-SK.h/2, bd/2-t/2);
        put(w-2*t,9,bd-2*t,0,yTop-SK.h+4.5,0);
        const dr=new THREE.Mesh(new THREE.CylinderGeometry(mm(44),mm(44),mm(12),20),matPanelDark);
        dr.position.set(mm(cx),mm(yTop-SK.h+11),mm(zc)); parts++; G.add(dr);
      };
      if(cfg.sinkType==='sink2'){ mkBasin(sx-SK.w/4-6,SK.w/2-34); mkBasin(sx+SK.w/4+6,SK.w/2-34); }
      else if(cfg.sinkType==='sink1d'){
        mkBasin(sx-SK.w/4-16,SK.w*0.40);
        const dr=box(SK.w*0.40,8,bd-30,matSteel,1);
        dr.position.set(mm(sx+SK.w/4+16),mm(yTop+3.6),mm(zc)); G.add(dr);
      } else mkBasin(sx,SK.w-34);
      const tapX=(cfg.sinkType==='sink1')?sx:sx-SK.w/2+80, tapZ=zB+85;
      const fdef=FAUCETS.find(f=>f.key===cfg.faucet);
      const fmat=fdef?faucetMat(fdef.color):matSteel;
      const tap=new THREE.Mesh(new THREE.CylinderGeometry(mm(17),mm(19),mm(260),16),fmat);
      tap.position.set(mm(tapX),mm(yTop+130),mm(tapZ)); parts++; G.add(tap);
      const spout=new THREE.Mesh(new THREE.TorusGeometry(mm(70),mm(15),10,20,Math.PI),fmat);
      spout.position.set(mm(tapX),mm(yTop+258),mm(tapZ+70)); spout.rotation.y=Math.PI/2; parts++; G.add(spout);
    }
    if(HB){
      const hb=box(HB.w,12,Math.min(HB.d,topD-80),matGlassDark,1);
      hb.position.set(mm(hx),mm(yTop+6.5),mm(zc)); G.add(hb);
      const cols=[-145,145], rows=[-115,115];
      cols.forEach(a=>rows.forEach(b=>{
        const r=new THREE.Mesh(new THREE.TorusGeometry(mm(72),mm(2.5),8,36),
          new THREE.MeshStandardMaterial({color:0x6b6f74,roughness:0.5}));
        r.rotation.x=-Math.PI/2; r.position.set(mm(hx+a),mm(yTop+12.8),mm(zc+b)); parts++; G.add(r);
      }));
    }
  }

  const HD=fitsCab(cfg.hoodType,W)?APPLIANCES[cfg.hoodType]:null;
  if(HD && cfg.family==='wall'){
    const hd=box(HD.w,HD.h,Math.min(HD.d,D+70),matSteel,1);
    hd.position.set(0,mm(HD.h/2),mm(25)); G.add(hd);
    const slide=box(HD.w-24,26,170,matSteel,1);
    slide.position.set(0,mm(HD.h/2),mm(D/2+80)); G.add(slide);
    const grill=box(HD.w-70,5,Math.min(HD.d,D+50)-70,matPanelDark,0.5);
    grill.position.set(0,mm(2),mm(25)); G.add(grill);
  }

  return {group:G, movers, parts};
}

export function applyOpen(movers,t){
  const e=t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  movers.forEach(m=>{
    if(m.kind==='door') m.node.rotation.y=m.dir*e*(105*Math.PI/180);
    if(m.kind==='drawer') m.node.position.z=m.z0+m.travel*e;
    if(m.kind==='flip') m.node.rotation.x=-e*(82*Math.PI/180);
    if(m.kind==='tilt') m.node.rotation.x= e*(80*Math.PI/180);
  });
}

/* ---------- egyszerűsített "generikus" katalógustételek (dobozmodell) ---------- */
export function buildGeneric(def){
  const G=new THREE.Group();
  const mat=genericMat(def.color!=null?def.color:0xbbbbbb);
  const geo=new RoundedBoxGeometry(mm(def.w),mm(def.h),mm(def.d),2,mm(Math.min(14,def.w*0.02)));
  const mesh=new THREE.Mesh(geo,mat); mesh.castShadow=true; mesh.receiveShadow=true;
  mesh.position.y=mm(def.h/2);
  G.add(mesh);
  // halvány felirat-szerű sáv a könnyebb felismeréshez
  const band=new THREE.Mesh(new THREE.BoxGeometry(mm(def.w*0.86),mm(Math.min(40,def.h*0.08)),mm(2)),
    new THREE.MeshStandardMaterial({color:0x000000,opacity:0.12,transparent:true}));
  band.position.set(0,mm(def.h*0.82),mm(def.d/2+1));
  G.add(band);
  return {group:G, movers:[], parts:2};
}

/* ---------- helyiség (falak, padló, nyílászárók) ---------- */
export function wallSegs(room){
  const n=room.corners.length, segs=[];
  for(let i=0;i<n;i++){
    const a=room.corners[i], b=room.corners[(i+1)%n];
    segs.push({a,b,len:Math.hypot(b.x-a.x,b.y-a.y),idx:i});
  }
  return segs;
}
function polyCenter(corners){
  let x=0,y=0; corners.forEach(c=>{x+=c.x;y+=c.y;}); return {x:x/corners.length,y:y/corners.length};
}
export function polyArea(corners){
  let a=0; const n=corners.length;
  for(let i=0;i<n;i++){const p=corners[i],q=corners[(i+1)%n]; a+=p.x*q.y-q.x*p.y;}
  return Math.abs(a)/2;
}
export const roomCenter = room => polyCenter(room.corners);

export function buildRoomGroup(room, matDefs){
  const G=new THREE.Group();
  const c=roomCenter(room);
  const segs=wallSegs(room);
  const t=room.wallThickness, h=room.ceilingHeight;
  const wallMat=new THREE.MeshStandardMaterial({color: matDefs.wallColor, roughness:0.92});
  const floorDef=matDefs.floorDef;
  const floorMat = floorDef.wood ? panelMat({c:floorDef.hex,rough:0.7,wood:1}, 2.2)
                                  : floorDef.stone ? panelMat({c:floorDef.hex,rough:0.5,stone:1},1.4)
                                  : new THREE.MeshStandardMaterial({color:floorDef.hex,roughness:0.8});

  // padló – polygon shape
  // FONTOS: a Shape saját (x,y) síkja a room (x,y) síkjának felel meg, de a
  // room.y tengely a világ +Z tengelyére képeződik (lásd toWorld()), míg a
  // Shape "y" tengelye rotateX(-90°) után negálás nélkül a világ -Z-re
  // képeződne — emiatt a padló a Z tengely mentén TÜKRÖZVE jelent meg a
  // falakhoz/bútorokhoz képest (szimmetrikus téglalapnál ez észrevehetetlen,
  // de L/U alakú vagy átméretezett helyiségnél szétcsúszik a padló és a fal).
  const shape=new THREE.Shape(room.corners.map(p=>new THREE.Vector2(mm(p.x-c.x),-mm(p.y-c.y))));
  const floorGeo=new THREE.ShapeGeometry(shape);
  floorGeo.rotateX(-Math.PI/2);
  // UV az X/Z síkra
  {
    const pos=floorGeo.attributes.position, uv=floorGeo.attributes.uv;
    for(let i=0;i<pos.count;i++){ uv.setXY(i, pos.getX(i)*1.3, pos.getZ(i)*1.3); }
  }
  // a fenti Y-negálás megfordítja a sokszög körüljárási irányát, ami a
  // generált normált lefelé fordítaná — a padlót soha nem nézzük alulról,
  // ezért mindkét oldalról láthatóvá tesszük, hogy felülnézetben is
  // helyesen (és nem feketén) jelenjen meg.
  floorMat.side=THREE.DoubleSide;
  const floor=new THREE.Mesh(floorGeo, floorMat); floor.receiveShadow=true; G.add(floor);

  // falak + nyílászárók kivágásokkal
  const wallGroup=new THREE.Group(); G.add(wallGroup);
  const openingsByWall={};
  (room.openings||[]).forEach(o=>{ (openingsByWall[o.wallIndex]=openingsByWall[o.wallIndex]||[]).push(o); });

  segs.forEach(seg=>{
    const dx=seg.b.x-seg.a.x, dy=seg.b.y-seg.a.y, len=seg.len;
    const ang=Math.atan2(dy,dx);
    const midx=(seg.a.x+seg.b.x)/2-c.x, midy=(seg.a.y+seg.b.y)/2-c.y;
    const wg=new THREE.Group();
    wg.position.set(mm(midx),0,mm(midy)); wg.rotation.y=-ang;
    wg.userData.wallIndex=seg.idx;
    wg.userData.outwardNormal={x:Math.sin(ang), z:-Math.cos(ang)};
    wallGroup.add(wg);
    const opens=(openingsByWall[seg.idx]||[]).slice().sort((p,q)=>p.offset-q.offset);
    let cursor=-len/2;
    const segsX=[];
    opens.forEach(o=>{
      const x0=-len/2+o.offset, x1=x0+o.width;
      if(x0>cursor) segsX.push({x0:cursor,x1:x0,full:true});
      segsX.push({x0,x1,open:o});
      cursor=x1;
    });
    if(cursor<len/2) segsX.push({x0:cursor,x1:len/2,full:true});
    segsX.forEach(sgx=>{
      if(sgx.full){
        const w=sgx.x1-sgx.x0; if(w<=1) return;
        const m=new THREE.Mesh(new RoundedBoxGeometry(mm(w),mm(h),mm(t),2,mm(3)),wallMat);
        m.position.set(mm((sgx.x0+sgx.x1)/2),mm(h/2),0); m.castShadow=true; m.receiveShadow=true;
        wg.add(m);
      } else {
        const o=sgx.open; const w=sgx.x1-sgx.x0;
        if(o.type==='break'){ return; } // teljes nyitás, nincs fal
        const topH = o.type==='window' ? (o.parapet+o.height) : o.height;
        const botGap = o.type==='window' ? o.parapet : 0;
        if(botGap>1){
          const m=new THREE.Mesh(new THREE.BoxGeometry(mm(w),mm(botGap),mm(t)),wallMat);
          m.position.set(mm((sgx.x0+sgx.x1)/2),mm(botGap/2),0); wg.add(m);
        }
        if(h-topH>1){
          const m=new THREE.Mesh(new THREE.BoxGeometry(mm(w),mm(h-topH),mm(t)),wallMat);
          m.position.set(mm((sgx.x0+sgx.x1)/2),mm(topH+(h-topH)/2),0); wg.add(m);
        }
        // nyílászáró maga
        const frameMat=new THREE.MeshStandardMaterial({color:0xf2f2ef,roughness:0.5});
        if(o.type==='door'){
          const leafMat=new THREE.MeshStandardMaterial({color:0xece7df,roughness:0.6});
          const leaf=new THREE.Mesh(new THREE.BoxGeometry(mm(w-60),mm(o.height-20),mm(40)),leafMat);
          leaf.position.set(mm((sgx.x0+sgx.x1)/2),mm(o.height/2),mm(-t/2+20)); wg.add(leaf);
          const frame=new THREE.Mesh(new THREE.BoxGeometry(mm(w),mm(o.height),mm(t)),frameMat);
          frame.position.set(mm((sgx.x0+sgx.x1)/2),mm(o.height/2),0);
          frame.scale.set(1,1,1); frame.material=frameMat;
          const edges=new THREE.EdgesGeometry(frame.geometry);
          const line=new THREE.LineSegments(edges,new THREE.LineBasicMaterial({color:0x8a8f96}));
          line.position.copy(frame.position); wg.add(line);
        } else if(o.type==='window'){
          const glassMesh=new THREE.Mesh(new THREE.BoxGeometry(mm(w-50),mm(o.height-50),mm(16)),matGlass);
          glassMesh.position.set(mm((sgx.x0+sgx.x1)/2),mm(o.parapet+o.height/2),0); wg.add(glassMesh);
          const fr=new THREE.Mesh(new THREE.BoxGeometry(mm(w),mm(o.height),mm(t*0.7)),frameMat);
          fr.position.set(mm((sgx.x0+sgx.x1)/2),mm(o.parapet+o.height/2),0);
          const edges=new THREE.EdgesGeometry(fr.geometry);
          const line=new THREE.LineSegments(edges,new THREE.LineBasicMaterial({color:0x8a8f96}));
          line.position.copy(fr.position); wg.add(line);
        }
      }
    });
  });

  return G;
}

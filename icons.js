/* ============================================================
   Lucide ikon-helper. A lucide UMD csomagot az index.html tölti be
   (window.lucide), ez a modul csak <i data-lucide="..."> placeholder-t
   generál, és minden render végén lecseréli azokat valódi SVG-re.
   ============================================================ */
export function icon(name, size, extraStyle){
  const s = size||16;
  return `<i data-lucide="${name}" style="width:${s}px;height:${s}px;display:inline-block;vertical-align:-${Math.round(s*0.17)}px;${extraStyle||''}"></i>`;
}
export function refreshIcons(){
  if(window.lucide && window.lucide.createIcons) window.lucide.createIcons();
}

/* Roadmap batch 9: insert blank space (17), copy and paste between notebooks (18, notebooks only). */
(()=>{
const viewTop=p=>(view.scrollTop-p*(H+G))/(W/1000);
const ys=s=>s.q.map(a=>a[1]);

// Push everything that starts below the middle of the screen down by 150 units.
window.roadmapSpace=()=>{
  const p=cur,line=(view.scrollTop+view.clientHeight/2-p*(H+G))/(W/1000),move=(pages[p]||[]).filter(s=>Math.min(...ys(s))>=line);
  if(!move.length){note('لا يوجد محتوى تحت منتصف الشاشة');return}
  if(Math.max(...move.flatMap(ys))+150>1400){note('لا تتسع الصفحة لمساحة إضافية');return}
  const before=snap(p);
  pages[p]=pages[p].map(s=>move.includes(s)?{...s,q:s.q.map(([x,y,...r])=>[x,y+150,...r])}:s);
  sel=[];commit(p,before);save();draw(p);pop.style.display='none';
};

const prevMenu=selectionMenu;
selectionMenu=function(p){
  prevMenu(p);if(!sel.length)return;
  const b=Object.assign(document.createElement('button'),{type:'button',textContent:'نسخ للحافظة',onclick:()=>{
    try{localStorage.nbClip=JSON.stringify(sel);note('نُسخ. افتح أي دفتر واختر «لصق»')}catch{note('المحدد أكبر من أن يُنسخ')}}});
  b.style.cssText='width:auto;padding:0 10px';pop.append(b);
};
window.roadmapPaste=()=>{
  let items;try{items=JSON.parse(localStorage.nbClip)}catch{}
  if(!items?.length){note('الحافظة فارغة: حدّد ثم اضغط «نسخ للحافظة»');return}
  const p=cur,dy=Math.max(40,viewTop(p)+120)-Math.min(...items.flatMap(ys)),g='g'+Math.random().toString(36).slice(2,9),before=snap(p);
  const copy=items.map(s=>({...s,g,layer:S.layer,lock:false,q:s.q.map(([x,y,...r])=>[x,y+dy,...r])}));
  (pages[p]||=[]).push(...copy);commit(p,before);S.tool='lasso';sel=copy;save();bar();draw(p);selectionMenu(p);
};
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools10.js'}));

/* Roadmap batch 1: scribble erase, eyedropper, saved colours, shortcuts, timer. */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const isScribble=q=>{const X=q.map(a=>a[0]),Y=q.map(a=>a[1]),w=Math.max(...X)-Math.min(...X),h=Math.max(...Y)-Math.min(...Y),i=w>=h?0:1;
  let len=0,turns=0,dir=0,edge=q[0]?.[i];
  for(let k=1;k<q.length;k++){len+=Math.hypot(q[k][0]-q[k-1][0],q[k][1]-q[k-1][1]);const v=q[k][i];
    if(!dir){if(Math.abs(v-edge)>12){dir=Math.sign(v-edge);edge=v}}else if((v-edge)*dir>0)edge=v;else if(Math.abs(v-edge)>12){turns++;dir=-dir;edge=v}}
  return turns>=5&&len>3.5*Math.hypot(w,h)};
const segDist=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
const dense=q=>q.flatMap((a,i)=>{const b=q[i+1];if(!b)return[a];const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6)||1;return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])});
const baseCommit=commit;
commit=function(p,before){
  const list=pages[p]||[],last=list[list.length-1];
  if(S.scribble!==false&&last&&!last.shape&&!last.poly&&!last.g&&FREE.includes(last.t)&&last.t!=='hl'&&list.length===JSON.parse(before).length+1&&isScribble(last.q)){
    const marks=dense(last.q);
    const hit=list.filter(s=>s!==last&&FREE.includes(s.t)&&!s.shape&&!s.lock&&layerOfStroke(s)===layerOfStroke(last)&&dense(s.q).some(pt=>marks.some(m=>Math.hypot(m[0]-pt[0],m[1]-pt[1])<9)));
    if(hit.length)pages[p]=list.filter(s=>s!==last&&!hit.includes(s));
  }
  baseCommit(p,before);
};
const layerOfStroke=s=>s.layer||1;

let picking=false;
const setColor=c=>{cfg(S.tool).c=c;S.recent=[c,...(S.recent||[]).filter(x=>x!==c)].slice(0,8);save();bar()};
const baseOptions=options;
options=function(t){
  baseOptions(t);
  if(['eraser','lasso','hand','laser','image'].includes(t))return;
  const box=el('div',{dir:'rtl'},pop);box.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px';
  const hex=el('input',{value:cfg(t).c,maxLength:7,ariaLabel:'رمز اللون HEX',dir:'ltr'},box);hex.style.width='90px';
  hex.onchange=()=>{if(/^#[0-9a-f]{6}$/i.test(hex.value)){setColor(hex.value);options(t)}else hex.value=cfg(t).c};
  el('button',{type:'button',textContent:'قطّارة',onclick:()=>{picking=true;pop.style.display='none';note('المس اللون المطلوب في الصفحة')}},box);
  el('button',{type:'button',textContent:'حفظ اللون',onclick:()=>{S.saved=[cfg(t).c,...(S.saved||[]).filter(x=>x!==cfg(t).c)].slice(0,12);save();options(t)}},box);
  for(const c of new Set([...(S.saved||[]),...(S.recent||[])])){const b=el('button',{type:'button',ariaLabel:c,onclick:()=>{setColor(c);options(t)}},box);b.style.cssText=`width:28px;height:28px;border-radius:50%;border:2px solid #888;background:${c}`}
};
document.addEventListener('pointerdown',e=>{
  if(!picking)return;e.preventDefault();e.stopPropagation();picking=false;
  for(const n of document.elementsFromPoint(e.clientX,e.clientY)){
    if(!(n instanceof HTMLCanvasElement||n instanceof HTMLImageElement))continue;
    try{const r=n.getBoundingClientRect(),c=el('canvas',{width:1,height:1}),x=c.getContext('2d'),W0=n.naturalWidth||n.width,H0=n.naturalHeight||n.height;
      x.drawImage(n,(e.clientX-r.left)*W0/r.width,(e.clientY-r.top)*H0/r.height,1,1,0,0,1,1);const d=x.getImageData(0,0,1,1).data;
      if(d[3]>40){setColor('#'+[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join(''));return}}catch{}
  }
  setColor('#ffffff');
},true);

addEventListener('keydown',e=>{
  if(e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
  const mod=e.ctrlKey||e.metaKey,k=e.code;
  if(mod&&(k==='KeyZ'||k==='KeyY')){e.preventDefault();e.stopImmediatePropagation();(k==='KeyY'||e.shiftKey)?step(re,un,'after'):step(un,re,'before');return}
  if(mod||e.altKey)return;
  const tool={KeyP:'fountain',KeyB:'ball',KeyH:'hl',KeyE:'eraser',KeyL:'lasso',KeyT:'text'}[k];
  if(tool&&S.tool!==tool){e.preventDefault();choose(tool)}
},true);

let timer;
window.roadmapTimer=()=>{
  document.querySelector('#focus-timer')?.remove();clearInterval(timer);
  const box=el('div',{id:'focus-timer',dir:'rtl'},document.body);
  box.style.cssText='position:fixed;z-index:40;bottom:calc(12px + env(safe-area-inset-bottom));left:12px;background:#1c1c1e;color:#fff;padding:8px;border-radius:12px;display:flex;gap:6px;align-items:center';
  const out=el('output',{textContent:'المؤقت'},box);
  const start=min=>{const end=Date.now()+min*60000;clearInterval(timer);const tick=()=>{const s=Math.max(0,Math.ceil((end-Date.now())/1000));out.textContent=s?`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`:'انتهى الوقت';if(!s){clearInterval(timer);navigator.vibrate?.(500)}};tick();timer=setInterval(tick,500)};
  for(const[label,m]of[['تركيز 25',25],['حصة 45',45],['راحة 5',5]])el('button',{type:'button',textContent:label,onclick:()=>start(m)},box);
  el('button',{type:'button',textContent:'×',ariaLabel:'إغلاق المؤقت',onclick:()=>{clearInterval(timer);box.remove()}},box);
};
window.roadmapScribble=()=>{S.scribble=S.scribble===false;save();note(S.scribble?'الشطب للمسح: مفعّل':'الشطب للمسح: متوقف')};
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools2.js'}));

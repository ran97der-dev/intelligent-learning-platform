/* Roadmap batch 4: rectangle selection, left hand, signature and stamps, study tapes. */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const uid=()=>'g'+Math.random().toString(36).slice(2,9);

// Rectangle selection. A drag that starts on the current selection still moves it.
let drag=null;
const pageOf=c=>Object.keys(live).find(k=>live[k]===c);
const point=(c,e)=>{const r=c.getBoundingClientRect(),k=W*c.d/1000;return[((e.clientX-r.left)*c.width/r.width+c.ox*c.d)/k,((e.clientY-r.top)*c.height/r.height+c.oy*c.d)/k]};
const stop=e=>{e.preventDefault();e.stopImmediatePropagation()};
addEventListener('pointerdown',e=>{
  if(!S.rectSelect||S.tool!=='lasso'||e.button>0||drag)return;const p=pageOf(e.target);if(p===undefined)return;
  const a=point(e.target,e),pts=sel.flatMap(s=>s.q);
  if(pts.length&&sel.every(s=>(pages[p]||[]).includes(s))){const X=pts.map(v=>v[0]),Y=pts.map(v=>v[1]);if(a[0]>=Math.min(...X)-15&&a[0]<=Math.max(...X)+15&&a[1]>=Math.min(...Y)-15&&a[1]<=Math.max(...Y)+15)return}
  stop(e);const box=el('div',{},document.body);box.style.cssText='position:fixed;z-index:20;border:2px dashed #2f6df6;background:#2f6df622;pointer-events:none';
  drag={id:e.pointerId,p:+p,c:e.target,a,x:e.clientX,y:e.clientY,box};pop.style.display='none';
},true);
addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;stop(e);
  Object.assign(drag.box.style,{left:Math.min(drag.x,e.clientX)+'px',top:Math.min(drag.y,e.clientY)+'px',width:Math.abs(e.clientX-drag.x)+'px',height:Math.abs(e.clientY-drag.y)+'px'})},true);
const finish=e=>{if(drag?.id!==e.pointerId)return;stop(e);const{p,c,a,box}=drag,b=point(c,e);drag=null;box.remove();
  const l=Math.min(a[0],b[0]),r=Math.max(a[0],b[0]),t=Math.min(a[1],b[1]),d=Math.max(a[1],b[1]);
  sel=(pages[p]||[]).filter(s=>(s.layer||1)===S.layer&&!s.lock&&s.q.some(([x,y])=>x>=l&&x<=r&&y>=t&&y<=d));draw(p);if(sel.length)selectionMenu(p)};
addEventListener('pointerup',finish,true);addEventListener('pointercancel',finish,true);

const place=()=>({p:cur,y:Math.max(60,Math.min(1300,(view.scrollTop+view.clientHeight/2-cur*(H+G))/(W/1000)))});
const add=(p,items)=>{const before=snap(p);(pages[p]||=[]).push(...items);commit(p,before);S.tool='lasso';sel=items;save();bar();draw(p);selectionMenu(p)};
const signature=()=>{try{return JSON.parse(localStorage.nbSig||'null')}catch{return null}};

const prevMenu=selectionMenu;
selectionMenu=function(p){
  prevMenu(p);const ink=sel.filter(s=>s.t!=='image'&&!s.v);if(!ink.length)return;
  el('button',{type:'button',textContent:'حفظ كتوقيع',onclick:()=>{
    const all=ink.flatMap(s=>s.q),l=Math.min(...all.map(a=>a[0])),t=Math.min(...all.map(a=>a[1]));
    try{localStorage.nbSig=JSON.stringify(ink.map(s=>({...s,q:s.q.map(([x,y,...r])=>[x-l,y-t,...r])})));note('حُفظ التوقيع')}catch{note('تعذر حفظ التوقيع')}
  }},pop).style.cssText='width:auto;padding:0 10px';
};

window.roadmapStamps=()=>{
  pop.className='sw';pop.innerHTML='';pop.style.display='block';
  const button=(text,fn)=>el('button',{type:'button',textContent:text,onclick:fn},pop).style.cssText='width:auto;padding:0 10px';
  button('توقيعي',()=>{const sig=signature();if(!sig){note('حدّد توقيعك ثم اضغط «حفظ كتوقيع»');return}
    const{p,y}=place(),g=uid();add(p,sig.map(s=>({...s,g,layer:S.layer,lock:false,q:s.q.map(([x,dy,...r])=>[x+350,dy+y,...r])})))});
  for(const[text,color]of[['تمت المراجعة','#2a9d5b'],['مهم','#da4733'],['مسودة','#535c5c'],['سري','#a62a2a']])
    button(text,()=>{const{p,y}=place();add(p,[{t:'text',layer:S.layer,v:text+'\n'+new Date().toLocaleDateString('ar'),c:color,s:24,a:1,w:260,q:[[370,y]]}])});
};
window.roadmapTapes=open=>{
  let n=0;for(const p of Object.keys(pages)){const tapes=(pages[p]||[]).filter(s=>s.t==='tape'&&!!s.open!==open);if(!tapes.length)continue;
    const before=snap(p);tapes.forEach(s=>s.open=open);n+=tapes.length;commit(+p,before)}
  note(n?`${open?'كُشف':'أُخفي'} ${n} من أشرطة الحفظ`:'لا توجد أشرطة لتغييرها');
};
const style=el('style',{textContent:'body[data-hand=left] #num{left:12px;right:auto}body[data-hand=left][data-bar=left] #num{left:62px}'},document.head);
document.body.dataset.hand=S.hand||'right';
window.roadmapRect=()=>{S.rectSelect=!S.rectSelect;S.tool='lasso';save();bar();note(S.rectSelect?'التحديد: مستطيل':'التحديد: حر')};
window.roadmapHand=()=>{S.hand=S.hand==='left'?'right':'left';S.barAt=S.hand==='left'?'left':'top';document.body.dataset.hand=S.hand;document.body.dataset.bar=S.barAt;save();note(S.hand==='left'?'وضع اليد اليسرى: مفعّل':'وضع اليد اليسرى: متوقف')};
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools5.js'}));

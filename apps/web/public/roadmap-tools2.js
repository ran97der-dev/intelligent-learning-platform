/* Roadmap batch 2: circle to select, restyle selection, toolbar position. */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const names2={fountain:'حبر',ball:'جاف',pencil:'رصاص',marker:'ماركر',brush:'فرشاة',calli:'خط عربي',dashed:'متقطع'};

const prevCommit=commit;
commit=function(p,before){
  const list=pages[p]||[],ring=list[list.length-1];
  if(S.circleSelect&&ring&&!ring.shape&&!ring.poly&&!ring.g&&FREE.includes(ring.t)&&ring.t!=='hl'&&list.length===JSON.parse(before).length+1){
    const q=ring.q,X=q.map(a=>a[0]),Y=q.map(a=>a[1]),w=Math.max(...X)-Math.min(...X),h=Math.max(...Y)-Math.min(...Y);
    const len=q.reduce((n,a,i)=>i?n+Math.hypot(a[0]-q[i-1][0],a[1]-q[i-1][1]):0,0);
    const closed=Math.hypot(q[0][0]-q.at(-1)[0],q[0][1]-q.at(-1)[1])<.2*Math.hypot(w,h);
    const found=closed&&w>40&&h>40&&len>2.2*Math.max(w,h)?list.filter(s=>s!==ring&&!s.lock&&(s.layer||1)===(ring.layer||1)&&s.q.every(pt=>inside(pt,q))):[];
    if(found.length){pages[p]=list.filter(s=>s!==ring);S.tool='lasso';sel=found;save();bar();draw(p);selectionMenu(p);return}
  }
  prevCommit(p,before);
};

const prevMenu=selectionMenu;
selectionMenu=function(p){
  prevMenu(p);
  const strokes=sel.filter(s=>s.t!=='image'&&!s.v);if(!strokes.length)return;
  const box=el('div',{dir:'rtl'},pop);box.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px';
  const change=fn=>{const before=snap(p);strokes.forEach(fn);commit(p,before);selectionMenu(p)};
  for(const c of new Set(['#000000','#2f6df6','#da4733','#2a9d5b',...(S.saved||[])])){
    const b=el('button',{type:'button',ariaLabel:'لون '+c,onclick:()=>change(s=>s.c=c)},box);b.style.cssText=`width:28px;height:28px;border-radius:50%;border:2px solid #888;background:${c}`}
  el('button',{type:'button',textContent:'أرفع',onclick:()=>change(s=>s.s=Math.max(.5,s.s/1.25))},box);
  el('button',{type:'button',textContent:'أسمك',onclick:()=>change(s=>s.s=Math.min(100,s.s*1.25))},box);
  const pens=strokes.filter(s=>names2[s.t]&&!s.shape);if(!pens.length)return;
  const pick=el('select',{ariaLabel:'نوع القلم'},box);el('option',{value:'',textContent:'نوع القلم'},pick);
  for(const[value,textContent]of Object.entries(names2))el('option',{value,textContent},pick);
  pick.onchange=()=>pick.value&&change(s=>{if(pens.includes(s))s.t=pick.value});
};

el('style',{textContent:`
body[data-bar=bottom] #bar{top:auto;bottom:0;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 10px)}
body[data-bar=bottom] #pop{top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 62px)}
body:is([data-bar=left],[data-bar=right]) #bar{display:flex;flex-direction:column;bottom:0;right:auto;width:54px;box-sizing:border-box;align-items:center;padding-top:calc(env(safe-area-inset-top,0px) + 8px);padding-bottom:calc(env(safe-area-inset-bottom,0px) + 8px)}
body[data-bar=right] #bar{left:auto;right:0}
body:is([data-bar=left],[data-bar=right]) #bar .cap{justify-self:center;flex-direction:column;height:auto;width:42px!important;min-width:0!important;align-self:center}
body[data-bar=right] #num{right:62px}
body:is([data-bar=left],[data-bar=right]) #bar>#tools{flex:1;min-height:0}
body:is([data-bar=left],[data-bar=right]) #strip{flex-direction:column;overflow:hidden auto;min-height:0}`},document.head);
const order=['top','bottom','right','left'],labels={top:'الأعلى',bottom:'الأسفل',right:'اليمين',left:'اليسار'};
document.body.dataset.bar=S.barAt||'top';
window.roadmapBar=()=>{S.barAt=order[(order.indexOf(S.barAt||'top')+1)%4];document.body.dataset.bar=S.barAt;save();note('شريط الأدوات: '+labels[S.barAt])};
window.roadmapCircle=()=>{S.circleSelect=!S.circleSelect;save();note(S.circleSelect?'الدائرة للتحديد: مفعّلة':'الدائرة للتحديد: متوقفة')};
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools3.js'}));

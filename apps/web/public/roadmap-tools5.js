/* Roadmap batch 5: drag the toolbar (19), custom stamps (47), shuffled tape review with stats (60). */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const button=(text,fn)=>{const b=el('button',{type:'button',textContent:text,onclick:fn},pop);b.style.cssText='width:auto;padding:0 10px';return b};
const read=(k,d)=>{try{return JSON.parse(localStorage[k])??d}catch{return d}};
const write=(k,v)=>{try{localStorage[k]=JSON.stringify(v);return true}catch{note('تعذر الحفظ: مساحة التخزين ممتلئة');return false}};
const panel=()=>{pop.className='sw';pop.innerHTML='';pop.style.display='block'};

// 19: drag the grip and release near the edge you want.
const grip=el('button',{type:'button',textContent:'⠿',title:'اسحب لنقل الشريط'});
grip.setAttribute('aria-label','اسحب لنقل شريط الأدوات');
grip.style.cssText='touch-action:none;cursor:grab';
document.querySelector('#bar .cap')?.append(grip);
let from=null;
grip.onpointerdown=e=>{from=[e.clientX,e.clientY];grip.setPointerCapture(e.pointerId)};
grip.onpointercancel=()=>from=null;
grip.onpointerup=e=>{if(!from)return;const moved=Math.hypot(e.clientX-from[0],e.clientY-from[1]);from=null;if(moved<40)return;
  const x=e.clientX/innerWidth,y=e.clientY/innerHeight;
  S.barAt=Object.entries({top:y,bottom:1-y,left:x,right:1-x}).sort((a,b)=>a[1]-b[1])[0][0];
  document.body.dataset.bar=S.barAt;save()};

// 47: the user's own stamps.
const addStamp=({text,color})=>{
  const p=cur,y=Math.max(60,Math.min(1300,(view.scrollTop+view.clientHeight/2-p*(H+G))/(W/1000))),before=snap(p);
  const s={t:'text',layer:S.layer,v:text+'\n'+new Date().toLocaleDateString('ar'),c:color,s:24,a:1,w:260,q:[[370,y]]};
  (pages[p]||=[]).push(s);commit(p,before);S.tool='lasso';sel=[s];save();bar();draw(p);selectionMenu(p)};
const baseStamps=window.roadmapStamps;
window.roadmapStamps=()=>{
  baseStamps();
  const mine=read('nbStamps',[]);
  mine.forEach((s,i)=>{button(s.text,()=>addStamp(s)).style.color=s.color;
    const x=button('×',()=>{mine.splice(i,1);write('nbStamps',mine);roadmapStamps()});x.setAttribute('aria-label','حذف ختم '+s.text)});
  const name=el('input',{placeholder:'ختم جديد',maxLength:30},pop),color=el('input',{type:'color',value:'#2f6df6'},pop);
  name.style.cssText='width:120px;font-size:16px';name.onkeydown=e=>e.stopPropagation();
  button('إضافة',()=>{const text=name.value.trim();if(text&&write('nbStamps',[...mine,{text,color:color.value}]))roadmapStamps()});
};

// 60: visit hidden tapes in random order and record what was remembered.
window.roadmapReview=()=>{
  const queue=Object.keys(pages).flatMap(p=>(pages[p]||[]).filter(s=>s.t==='tape'&&!s.open).map(s=>({p:+p,s})));
  for(let i=queue.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[queue[i],queue[j]]=[queue[j],queue[i]]}
  if(!queue.length){note('لا توجد أشرطة مخفية للمراجعة');return}
  const total=queue.length;let i=0,ok=0;
  const show=()=>{
    if(i===total){const all=read('nbTapeStats',{ok:0,n:0});all.ok+=ok;all.n+=total;write('nbTapeStats',all);
      panel();el('p',{textContent:`عرفت ${ok} من ${total}. المجموع على هذا الجهاز: ${all.ok} من ${all.n}`},pop);
      button('إغلاق',()=>pop.style.display='none');return}
    const{p,s}=queue[i];
    view.scrollTop=p*(H+G)+s.q[0][1]*(W/1000)-view.clientHeight/2;
    panel();el('p',{textContent:`شريط ${i+1} من ${total}`},pop);
    button('اكشف',()=>{const before=snap(p);s.open=true;commit(p,before);draw(p);
      panel();button('عرفتها',()=>{ok++;i++;show()});button('لم أعرفها',()=>{i++;show()})});
    button('إنهاء',()=>pop.style.display='none');
  };
  show();
};
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools6.js'}));

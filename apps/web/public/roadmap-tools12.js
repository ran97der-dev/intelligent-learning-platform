/* Roadmap batch 12: user page templates (65, part), list and export of written notes (45, notebooks only). */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const panel=()=>{pop.className='sw';pop.innerHTML='';pop.style.display='block'};
const button=(label,fn,parent=pop)=>{const b=el('button',{type:'button',textContent:label,onclick:fn},parent);b.style.cssText='width:auto;min-height:40px;padding:0 12px';return b};

window.roadmapTemplates=()=>{
  let list=[];try{list=JSON.parse(localStorage.nbTpl)||[]}catch{}
  const store=next=>{try{localStorage.nbTpl=JSON.stringify(next);roadmapTemplates()}catch{note('مساحة التخزين لا تكفي لحفظ القالب')}};
  panel();
  const name=el('input',{placeholder:'اسم القالب',maxLength:30},pop);name.style.cssText='width:150px;font-size:16px';name.onkeydown=e=>e.stopPropagation();
  button('احفظ هذه الصفحة قالباً',()=>{const items=(pages[cur]||[]).filter(s=>s.t!=='tpl');if(!items.length){note('الصفحة فارغة');return}store([...list,{name:name.value.trim()||'قالب '+(list.length+1),items}])});
  list.forEach((t,i)=>{
    button(t.name,()=>{const p=cur,before=snap(p),g='g'+Math.random().toString(36).slice(2,9);
      (pages[p]||=[]).push(...structuredClone(t.items).filter(s=>s.t!=='tpl').map(s=>({...s,g:s.g?s.g+g:undefined,layer:S.layer})));commit(p,before);save();draw(p);pop.style.display='none'});
    button('×',()=>store(list.filter((_,j)=>j!==i))).setAttribute('aria-label','حذف القالب '+t.name)});
};

window.roadmapNotes=()=>{
  const notes=Object.keys(pages).sort((a,b)=>a-b).flatMap(p=>(pages[p]||[]).filter(s=>typeof s.v==='string'&&s.v.trim()).map(s=>({p:+p,s})));
  panel();
  if(!notes.length){el('p',{textContent:'لا توجد ملاحظات أو نصوص مكتوبة'},pop);return}
  button('تصدير ملخص',()=>{
    const text=notes.map(({p,s})=>`صفحة ${p+1}: ${s.v}`).join('\n\n');
    const url=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/plain;charset=utf-8'}));
    el('a',{href:url,download:'notes.txt'}).click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
  const box=el('div',{},pop);box.style.cssText='max-height:40vh;overflow:auto';
  for(const{p,s}of notes){const b=button(`صفحة ${p+1}: ${s.v.replace(/\n/g,' ').slice(0,40)}`,()=>{view.scrollTop=p*(H+G)+s.q[0][1]*(W/1000)-view.clientHeight/3;pop.style.display='none'},box);
    b.style.cssText='display:block;width:100%;height:auto;min-height:40px;text-align:right'}
};
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools13.js'}));

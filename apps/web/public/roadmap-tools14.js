/* Roadmap batch 14: user pressure curve per pen (3). Untouched when the setting is 0. */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const value=()=>S.curve?.[S.tool]||0;
const curve=(p,v)=>p>0?Math.pow(p,Math.pow(2,v)):p;
const remap=(e,v)=>{const p=curve(e.pressure,v);Object.defineProperty(e,'pressure',{configurable:true,get:()=>p})};
for(const type of['pointerdown','pointermove'])addEventListener(type,e=>{
  const v=value();if(!v||e.pointerType!=='pen')return;
  const list=e.getCoalescedEvents?.()||[];list.forEach(x=>remap(x,v));remap(e,v);
  if(list.length)Object.defineProperty(e,'getCoalescedEvents',{configurable:true,value:()=>list});
},true);

window.roadmapPressure=()=>{
  pop.className='sw';pop.innerHTML='';pop.style.display='block';
  const label=el('p',{},pop),input=el('input',{type:'range',min:-1.5,max:1.5,step:.1,value:value(),dir:'ltr'},pop);
  input.style.width='240px';
  const svg=el('div',{},pop);
  const show=()=>{const v=+input.value;
    label.textContent=`حساسية «${names[S.tool]}»: ${v<0?'خفيفة (يثخن بضغط أقل)':v>0?'ثقيلة (يحتاج ضغطاً أكبر)':'عادية'}`;
    const pts=Array.from({length:21},(_,i)=>`${i*6},${120-curve(i/20,v)*120}`).join(' ');
    svg.innerHTML=`<svg width="120" height="120" style="display:block;margin:6px auto;border:1px solid"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`};
  input.oninput=()=>{(S.curve||={})[S.tool]=+input.value;save();show()};
  show();
};
})();

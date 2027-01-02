/* Roadmap batch 8: perspective and isometric guides (42), search in typed text (66, part). */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const panel=()=>{pop.className='sw';pop.innerHTML='';pop.style.display='block'};
const button=(text,fn)=>{const b=el('button',{type:'button',textContent:text,onclick:fn},pop);b.style.cssText='width:auto;min-height:40px;padding:0 12px';return b};
const L=100,R=900;

// Clip the segment a→b to the guide box (Liang–Barsky).
const clip=([x,y],[u,v],top,bottom)=>{let a=0,b=1;const dx=u-x,dy=v-y;
  for(const[p,q]of[[-dx,x-L],[dx,R-x],[-dy,y-top],[dy,bottom-y]]){if(!p){if(q<0)return null;continue}const t=q/p;if(p<0)a=Math.max(a,t);else b=Math.min(b,t)}
  return a<b?[[x+a*dx,y+a*dy],[x+b*dx,y+b*dy]]:null};
const add=make=>{
  const p=cur,top=Math.max(80,Math.min(600,(view.scrollTop-p*(H+G))/(W/1000)+80)),bottom=top+700,before=snap(p);
  const items=make(top,bottom).filter(Boolean).map(q=>({t:'line',layer:S.layer,c:'#7f8ea3',s:1,a:.45,guide:true,lock:true,q}));
  (pages[p]||=[]).push(...items);commit(p,before);save();draw(p);pop.style.display='none'};
const iso=(top,bottom)=>{const out=[],k=Math.tan(Math.PI/6);
  for(let x=L;x<=R;x+=50)out.push([[x,top],[x,bottom]]);
  for(let y=top-(R-L)*k;y<=bottom+(R-L)*k;y+=50*k*2)for(const s of[1,-1])out.push(clip([L,y],[R,y+s*(R-L)*k],top,bottom));
  return out};
const perspective=points=>(top,bottom)=>{const mid=(top+bottom)/2,out=[[[L,mid],[R,mid]]];
  for(const x of points)for(let a=0;a<24;a++){const t=a/12*Math.PI;out.push(clip([x,mid],[x+2000*Math.cos(t),mid+2000*Math.sin(t)],top,bottom))}
  return out};

window.roadmapGuides=()=>{
  panel();button('شبكة متساوية القياس',()=>add(iso));button('منظور بنقطة',()=>add(perspective([500])));button('منظور بنقطتين',()=>add(perspective([L,R])));
  button('إزالة أدلة هذه الصفحة',()=>{const p=cur,before=snap(p);pages[p]=(pages[p]||[]).filter(s=>!s.guide);commit(p,before);save();draw(p);pop.style.display='none'});
};

// Arabic-friendly match: ignore diacritics and unify alef, yaa and taa marbuta.
const plain=s=>s.toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
window.roadmapSearch=()=>{
  panel();
  const input=el('input',{placeholder:'ابحث في النصوص المكتوبة',dir:'auto'},pop),list=el('div',{},pop);
  input.style.cssText='width:230px;font-size:16px';list.style.cssText='max-height:40vh;overflow:auto';input.onkeydown=e=>e.stopPropagation();
  input.oninput=()=>{list.innerHTML='';const q=plain(input.value.trim());if(!q)return;
    const hits=Object.keys(pages).flatMap(p=>(pages[p]||[]).filter(s=>typeof s.v==='string'&&plain(s.v).includes(q)).map(s=>({p:+p,s}))).slice(0,50);
    if(!hits.length)list.textContent='لا نتائج';
    for(const{p,s}of hits){const b=el('button',{type:'button',textContent:`صفحة ${p+1}: ${s.v.replace(/\n/g,' ').slice(0,40)}`,onclick:()=>{view.scrollTop=p*(H+G)+s.q[0][1]*(W/1000)-view.clientHeight/3;pop.style.display='none'}},list);
      b.style.cssText='display:block;width:100%;height:auto;min-height:40px;text-align:right'}};
  input.focus();
};
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools9.js'}));

/* Roadmap batch 3: group, align, order, filter the selection; extra shapes. */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const uid=()=>'g'+Math.random().toString(36).slice(2,9);

// Copies of a group become a group of their own.
const prevCommit=commit;
commit=function(p,before){
  const old=JSON.parse(before),list=pages[p]||[],used=new Set(old.map(s=>s.g).filter(Boolean)),fresh={};
  if(list.length>old.length)for(const s of list.slice(old.length))if(used.has(s.g))s.g=fresh[s.g]??=uid();
  prevCommit(p,before);
};

// A group moves as one unit; bounds and alignment use the same units.
const units=()=>Object.values(sel.reduce((m,s,i)=>{(m[s.g||'#'+i]??=[]).push(s);return m},{}));
const bounds=list=>{const pts=list.flatMap(s=>(s.t==='image'||s.v)&&s.w?[s.q[0],[s.q[0][0]+s.w,s.q[0][1]+(s.h||0)]]:s.q),X=pts.map(a=>a[0]),Y=pts.map(a=>a[1]);return{l:Math.min(...X),r:Math.max(...X),t:Math.min(...Y),b:Math.max(...Y)}};
const shift=(list,dx,dy)=>list.forEach(s=>s.q=s.q.map(([x,y,...r])=>[x+dx,y+dy,...r]));

const prevMenu=selectionMenu;
selectionMenu=function(p){
  const ids=new Set(sel.map(s=>s.g).filter(Boolean));
  if(ids.size){sel=(pages[p]||[]).filter(s=>sel.includes(s)||ids.has(s.g));draw(p)}
  prevMenu(p);if(!sel.length)return;
  const box=el('div',{dir:'rtl'},pop);box.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:8px';
  const add=(text,fn)=>el('button',{type:'button',textContent:text,onclick:fn},box).style.cssText='width:auto;padding:0 8px';
  const change=fn=>{const before=snap(p);fn();commit(p,before);selectionMenu(p)};
  if(units().length>1){
    add('تجميع',()=>change(()=>{const g=uid();sel.forEach(s=>s.g=g)}));
    for(const[text,key,axis]of[['محاذاة يمين','r',0],['محاذاة يسار','l',0],['محاذاة أعلى','t',1],['محاذاة أسفل','b',1]])
      add(text,()=>change(()=>{const all=bounds(sel);for(const u of units()){const d=all[key]-bounds(u)[key];shift(u,axis?0:d,axis?d:0)}}));
    add('توسيط أفقي',()=>change(()=>{const a=bounds(sel);for(const u of units()){const b=bounds(u);shift(u,(a.l+a.r-b.l-b.r)/2,0)}}));
  }
  if(ids.size)add('فك التجميع',()=>change(()=>sel.forEach(s=>delete s.g)));
  add('إلى الأمام',()=>change(()=>pages[p]=[...pages[p].filter(s=>!sel.includes(s)),...sel]));
  add('إلى الخلف',()=>change(()=>pages[p]=[...sel,...pages[p].filter(s=>!sel.includes(s))]));
  const kind=s=>s.t==='image'?'الصور':s.v?'النص':s.shape||s.poly||['line','arrow','rect','ellipse','tri','axes'].includes(s.t)?'الأشكال':'الخطوط';
  const kinds=new Set(sel.map(kind));
  if(kinds.size>1)for(const k of kinds)add(k+' فقط',()=>{sel=sel.filter(s=>kind(s)===k);draw(p);selectionMenu(p)});
};

const ring=(cx,cy,rx,ry,from=0,to=2*Math.PI)=>Array.from({length:49},(_,i)=>{const a=from+(to-from)*i/48;return[cx+rx*Math.cos(a),cy+ry*Math.sin(a)]});
const SHAPES={
  'نجمة':[Array.from({length:11},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?45:110;return[r*Math.cos(a),r*Math.sin(a)]})],
  'فقاعة كلام':[[[-130,-80],[130,-80],[130,50],[-30,50],[-85,105],[-75,50],[-130,50],[-130,-80]]],
  'مكعب':[[[-100,-40],[40,-40],[40,100],[-100,100],[-100,-40]],[[-100,-40],[-40,-100],[100,-100],[100,40],[40,100]],[[40,-40],[100,-100]]],
  'أسطوانة':[ring(0,-80,90,28),[[-90,-80],[-90,80]],[[90,-80],[90,80]],ring(0,80,90,28,0,Math.PI)],
  'مخروط':[ring(0,80,90,28),[[-90,80],[0,-110],[90,80]]],
};
const insert=parts=>{
  const p=cur,sc=W/1000,y=Math.max(150,Math.min(1264,(view.scrollTop+view.clientHeight/2-p*(H+G))/sc));
  const before=snap(p),pen=cfg('ball'),g=parts.length>1?uid():undefined;
  const items=parts.map(q=>({t:'ball',layer:S.layer,c:pen.c,s:pen.s,a:1,poly:true,g,q:q.map(([a,b])=>[500+a,y+b,.5])}));
  (pages[p]||=[]).push(...items);commit(p,before);S.tool='lasso';sel=items;save();bar();draw(p);selectionMenu(p);
};
window.roadmapShapes=()=>{
  pop.className='sw';pop.innerHTML='';pop.style.display='block';
  for(const[name,parts]of Object.entries(SHAPES))el('button',{type:'button',textContent:name,onclick:()=>insert(parts)},pop).style.cssText='width:auto;padding:0 10px';
};
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools4.js'}));

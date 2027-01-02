/* Roadmap batch 10: circuit and chemistry symbols (41), tool-menu search and first-use tip (75). */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const ring=(x,y,r,n=48,turn=0)=>Array.from({length:n+1},(_,i)=>[x+r*Math.cos(turn+i/n*2*Math.PI),y+r*Math.sin(turn+i/n*2*Math.PI)]);
// Each symbol is a list of polylines in a box about 200 wide, centred on 0,0.
const symbols={
  'مقاومة':[[[-100,0],[-60,0],[-50,-20],[-30,20],[-10,-20],[10,20],[30,-20],[50,20],[60,0],[100,0]]],
  'مكثف':[[[-100,0],[-10,0]],[[-10,-35],[-10,35]],[[10,-35],[10,35]],[[10,0],[100,0]]],
  'بطارية':[[[-100,0],[-10,0]],[[-10,-40],[-10,40]],[[10,-20],[10,20]],[[10,0],[100,0]]],
  'مصباح':[[[-100,0],[-35,0]],ring(0,0,35),[[-25,-25],[25,25]],[[-25,25],[25,-25]],[[35,0],[100,0]]],
  'مفتاح':[[[-100,0],[-35,0]],ring(-30,0,5),[[-26,-3],[35,-35]],ring(35,0,5),[[40,0],[100,0]]],
  'أرضي':[[[0,-50],[0,0]],[[-35,0],[35,0]],[[-22,14],[22,14]],[[-9,28],[9,28]]],
  'حلقة بنزين':[ring(0,0,70,6,Math.PI/6),ring(0,0,42)],
};
const insert=parts=>{
  const p=cur,y=Math.max(100,Math.min(1250,(view.scrollTop+view.clientHeight/2-p*(H+G))/(W/1000))),g='g'+Math.random().toString(36).slice(2,9),before=snap(p);
  const items=parts.map(q=>({t:'ball',layer:S.layer,c:'#222',s:3,a:1,g,q:q.map(([a,b])=>[500+a,y+b,.5])}));
  (pages[p]||=[]).push(...items);commit(p,before);S.tool='lasso';sel=items;save();bar();draw(p);selectionMenu(p)};
window.roadmapSymbols=()=>{
  pop.className='sw';pop.innerHTML='';pop.style.display='block';
  for(const[name,parts]of Object.entries(symbols))el('button',{type:'button',textContent:name,onclick:()=>insert(parts)},pop).style.cssText='width:auto;min-height:40px;padding:0 12px';
};

// Add a search box whenever the tools menu is opened.
new MutationObserver(()=>{
  const wide=[...pop.querySelectorAll('button.wide')];
  if(!wide.some(b=>b.textContent==='إدارة الصفحات')||pop.querySelector('.find'))return;
  const input=el('input',{className:'find',type:'search',placeholder:'ابحث عن أداة',dir:'rtl'});
  input.style.cssText='width:100%;box-sizing:border-box;font-size:16px;padding:8px;margin-bottom:6px';
  input.onkeydown=e=>e.stopPropagation();
  input.oninput=()=>{for(const b of pop.querySelectorAll('button.wide'))b.style.display=b.textContent.includes(input.value.trim())?'':'none'};
  pop.prepend(input);
}).observe(pop,{childList:true});

try{if(!localStorage.nbTipSeen){localStorage.nbTipSeen='1';note('كل الأدوات الإضافية في القائمة، وفيها خانة بحث. اسحب ⠿ لنقل الشريط.')}}catch{}
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools11.js'}));

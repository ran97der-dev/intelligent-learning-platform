/* Roadmap batch 11: mind map from a list (59), saved page versions (67, part). */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const panel=()=>{pop.className='sw';pop.innerHTML='';pop.style.display='block'};
const button=(label,fn)=>{const b=el('button',{type:'button',textContent:label,onclick:fn},pop);b.style.cssText='width:auto;min-height:40px;padding:0 12px';return b};

// First line is the centre; the other lines branch around it.
window.roadmapMind=()=>{
  panel();
  const input=el('textarea',{placeholder:'الفكرة الرئيسية في السطر الأول\nثم فرع في كل سطر',rows:6,dir:'auto'},pop);
  input.style.cssText='width:240px;font-size:16px';input.onkeydown=e=>e.stopPropagation();
  button('أنشئ الخريطة',()=>{
    const[root,...branches]=input.value.split('\n').map(s=>s.trim()).filter(Boolean);
    if(!branches.length){note('اكتب فكرة رئيسية وفرعاً واحداً على الأقل');return}
    const p=cur,cy=Math.max(380,Math.min(1000,(view.scrollTop+view.clientHeight/2-p*(H+G))/(W/1000))),g='g'+Math.random().toString(36).slice(2,9),before=snap(p),items=[];
    const add=o=>items.push({layer:S.layer,a:1,g,...o});
    const box=(label,x,y,c)=>{add({t:'rect',c,s:3,q:[[x-90,y-35],[x+90,y+35]]});add({t:'text',v:label.slice(0,18),c:'#222',s:20,w:170,q:[[x-80,y-12]]})};
    const list=branches.slice(0,10);
    list.forEach((name,i)=>{const t=i/list.length*2*Math.PI-Math.PI/2,x=500+340*Math.cos(t),y=cy+300*Math.sin(t);
      add({t:'line',c:'#7f8ea3',s:2,q:[[500+95*Math.cos(t),cy+40*Math.sin(t)],[x-95*Math.cos(t),y-40*Math.sin(t)]]});box(name,x,y,'#2a9d5b')});
    box(root,500,cy,'#2f6df6');
    (pages[p]||=[]).push(...items);commit(p,before);S.tool='lasso';sel=items;save();bar();draw(p);pop.style.display='none';
  });
};

window.roadmapVersions=()=>{
  const p=cur,key=`nbVer:${new URLSearchParams(location.search).get('id')||'main'}:${p}`;
  let list=[];try{list=JSON.parse(localStorage[key])||[]}catch{}
  const store=next=>{try{localStorage[key]=JSON.stringify(next);return true}catch{note('مساحة التخزين لا تكفي لحفظ النسخة');return false}};
  panel();
  button('حفظ نسخة من هذه الصفحة',()=>{if(store([{at:Date.now(),items:pages[p]||[]},...list].slice(0,5)))roadmapVersions()});
  for(const v of list)button('استعادة '+new Date(v.at).toLocaleString('ar'),()=>{
    const before=snap(p);pages[p]=structuredClone(v.items);sel=[];commit(p,before);save();draw(p);note('استُعيدت النسخة، ويمكنك التراجع')});
};
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools12.js'}));

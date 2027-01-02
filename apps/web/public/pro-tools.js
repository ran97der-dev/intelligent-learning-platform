// Pro editing tools for notebook-editor.html: zoom, eraser modes, colours, favourite pens,
// hover preview, page manager, PDF export, notebook backup and presentation mode.
(()=>{
const css=document.createElement('style');css.textContent=`
#zoombadge{position:fixed;z-index:4;left:11px;bottom:calc(env(safe-area-inset-bottom,0px) + 44px);width:auto;height:34px;padding:0 12px;border-radius:17px;background:rgba(72,72,76,.93);color:#fff;font-size:13px}
#hover{position:fixed;z-index:4;pointer-events:none;border-radius:50%;border:1px solid #888;translate:-50% -50%;opacity:.6;display:none}
#pop.sw .row+.row{margin-top:6px;flex-wrap:wrap;justify-content:center;max-width:520px}#pop.sw .row span:not(.sep){white-space:nowrap}#pop input[type=color]{flex:none;width:36px;height:36px;border:0;padding:0;background:none}#pop.sw input[type=range]{width:170px;flex:none}
.favbtn{position:relative}.favbtn i{position:absolute;right:5px;bottom:5px;width:11px;height:11px;border-radius:50%;border:1px solid #fff}
#pages{position:fixed;inset:0;z-index:20;background:var(--bg);overflow:auto;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px 40px;direction:rtl}
#pages header{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
#pages .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:16px}
#pages canvas{position:static;width:100%;height:auto;border-radius:8px;box-shadow:0 1px 8px var(--sh)}
#pages .acts{display:flex;justify-content:center;gap:2px;font-size:13px}#pages .acts button{width:34px;height:34px;background:#8882}
body.present #bar,body.present #num,body.present #zoombadge{display:none}
#unpresent{position:fixed;z-index:9;top:calc(env(safe-area-inset-top,0px) + 10px);left:10px;display:none}body.present #unpresent{display:block}`;
document.head.append(css);
const div=(cls,parent)=>{const d=document.createElement('div');if(cls)d.className=cls;parent?.append(d);return d};
const redraw=()=>{for(const k in live)draw(+k)};
const dismiss=()=>pop.style.display='none';

/* Zoom: pinch with two fingers, 100% to 400% */
const badge=btn('',()=>zoomTo(1,view.clientWidth/2,view.clientHeight/2),'','إعادة التكبير إلى 100%');badge.id='zoombadge';document.body.append(badge);
const showZoom=()=>{badge.textContent=Math.round(Z*100)+'% ↺';badge.style.display=Z>1?'':'none'};
// from: point of the old view that should end up under "to" in the new view.
function zoomTo(z,fx,fy,tx=fx,ty=fy){
  z=Math.max(1,Math.min(4,z));if(z<1.08)z=1;
  ed?.done();const r=z/Z,X=view.scrollLeft+fx,Y=view.scrollTop+fy,p=Math.floor(Y/(H+G)),inner=Y-p*(H+G);
  space.style.transform='';Z=z;touches.clear();layout();
  view.scrollLeft=X*r-tx;view.scrollTop=p*(H+G)+inner*r-ty;render();showZoom()}
let pinch=null;
const fingers=e=>[...e.touches].filter(t=>t.touchType!='stylus');
const spread=([a,b])=>({d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2});
view.addEventListener('touchstart',e=>{const f=fingers(e);if(f.length!=2||penBusy()||e.target.closest('#box'))return;const s=spread(f);pinch={...s,now:s,scale:1,moved:false}},{passive:true});
view.addEventListener('touchmove',e=>{const f=fingers(e);if(!pinch||f.length!=2)return;e.preventDefault();
  const s=spread(f),scale=Math.max(1/Z,Math.min(4/Z,s.d/(pinch.d||1)));
  // Small jitter must still count as a two-finger tap (undo).
  if(!pinch.moved&&Math.abs(s.d-pinch.d)<14&&Math.hypot(s.x-pinch.x,s.y-pinch.y)<12)return;
  pinch.moved=true;pinch.now=s;pinch.scale=scale;
  space.style.transformOrigin=`${view.scrollLeft+pinch.x}px ${view.scrollTop+pinch.y}px`;
  space.style.transform=`translate(${s.x-pinch.x}px,${s.y-pinch.y}px) scale(${scale})`},{passive:false});
const endPinch=e=>{if(!pinch||fingers(e).length>1)return;const q=pinch;pinch=null;if(!q.moved)return;
  if(Math.abs(q.scale-1)<.03){space.style.transform='';view.scrollLeft-=q.now.x-q.x;view.scrollTop-=q.now.y-q.y;return}
  zoomTo(Z*q.scale,q.x,q.y,q.now.x,q.now.y)};
view.addEventListener('touchend',endPinch);view.addEventListener('touchcancel',endPinch);
document.addEventListener('gesturestart',e=>e.preventDefault());
showZoom();

/* Eraser: whole object, part of a stroke, or highlighter only */
const split=(s,m,r)=>{const q=[];
  s.q.forEach((a,i)=>{const b=s.q[i+1];q.push(a);if(!b)return;const n=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/Math.max(2,r/3));
    for(let j=1;j<n;j++)q.push(a.map((v,k)=>v+((b[k]??v)-v)*j/n))});
  const parts=[[]];for(const a of q)Math.hypot(a[0]-m[0],a[1]-m[1])<r?parts.push([]):parts.at(-1).push(a);
  return parts.length==1?[s]:parts.filter(a=>a.length>1).map(a=>({...s,q:a}))};
rubOut=(list,m,r,near)=>list.flatMap(s=>{
  if(layerOf(s)!=S.layer)return[s];
  if(S.erase=='hl'&&s.t!='hl')return[s];
  if(S.erase=='part'){if(s.t=='image'||s.v)return[s];if(FREE.includes(s.t)&&!s.poly)return split(s,m,r)}
  return near(s,m,r)?[]:[s]});
let lastPen=S.tool=='eraser'?'fountain':S.tool;
const chooseBase=choose;choose=function(t){if(t!='eraser')lastPen=t;chooseBase(t)};
afterErase=()=>{if(S.eraseBack){S.tool=lastPen;save();bar()}};

/* Custom colour, thickness, line stabiliser, eraser options and favourite pens */
const optionsBase=options;
options=function(t){optionsBase(t);const k=cfg(t),row=div('row',pop),again=()=>{save();options(t)};
  const chip=(label,on,fn)=>row.append(btn((on?'✓ ':'')+label,()=>{fn();again()},'wide'));
  const slider=(label,min,max,step,value,fn)=>{row.insertAdjacentHTML('beforeend',`<span>${label}</span>`);const i=document.createElement('input');i.type='range';i.min=min;i.max=max;i.step=step;i.value=value;i.ariaLabel=label;i.oninput=()=>{fn(+i.value);save()};row.append(i)};
  if(t=='eraser'){
    for(const[v,label]of[['all','الكائن كله'],['part','جزء من الخط'],['hl','التظليل فقط']])chip(label,(S.erase||'all')==v,()=>S.erase=v);
    chip('العودة للقلم',S.eraseBack,()=>S.eraseBack=!S.eraseBack);slider('الحجم',6,60,1,k.s,v=>k.s=v);return}
  if(!base[t])return;
  const color=document.createElement('input');color.type='color';color.ariaLabel='لون مخصص';color.value=k.c;color.onchange=()=>{k.c=color.value;again()};row.append(color);
  slider('السمك',base[t]*.3,base[t]*4,base[t]*.1,k.s,v=>k.s=v);
  if(FREE.includes(t)){slider('تثبيت الخط',0,10,1,S.stab||0,v=>S.stab=v);
    const favs=S.favs||[],i=favs.findIndex(f=>f.t==t&&f.c==k.c&&f.s==k.s);
    row.append(btn(i<0?'★ حفظ قلماً مفضلاً':'✕ إزالة من المفضلة',()=>{S.favs=i<0?[...favs,{t,c:k.c,s:k.s,a:k.a}].slice(-5):favs.filter((_,j)=>j!=i);save();bar();options(t)},'wide'))}};
const barBase=bar;
bar=function(){barBase();const s=$('#strip'),first=s.firstChild;
  for(const f of S.favs||[]){const k=cfg(f.t),on=S.tool==f.t&&k.c==f.c&&k.s==f.s;
    const b=btn(ico(f.t)+`<i style="background:${f.c}"></i>`,()=>{ed?.done();S.tool=f.t;Object.assign(cfg(f.t),{c:f.c,s:f.s,a:f.a});lastPen=f.t;dismiss();save();bar()},'favbtn'+(on?' on':''),'قلم مفضل '+names[f.t]);s.insertBefore(b,first)}
  if((S.favs||[]).length){const sep=document.createElement('span');sep.className='sep';s.insertBefore(sep,first)}};
bar();

/* Hover preview for Apple Pencil on iPads that report hover */
const ring=div('',document.body);ring.id='hover';
view.addEventListener('pointermove',e=>{const t=S.tool;if(e.pointerType!='pen'||e.buttons||!base[t]){ring.style.display='none';return}
  const k=cfg(t),size=Math.max(4,k.s*W/1000*(t=='eraser'?2:1));
  Object.assign(ring.style,{display:'block',left:e.clientX+'px',top:e.clientY+'px',width:size+'px',height:size+'px',background:t=='eraser'?'transparent':k.c})},{passive:true});
for(const n of['pointerdown','pointerleave'])view.addEventListener(n,()=>ring.style.display='none',true);

/* Rendering whole pages away from the screen */
const lastUsed=()=>Math.max(0,...Object.keys(pages).filter(k=>pages[k]?.length).map(Number));
window.renderPage=(...args)=>renderPage(...args);
const ready=async list=>Promise.all(list.map(o=>{if(o.t=='image'){const m=imgs[o.src]||(imgs[o.src]=Object.assign(new Image,{src:o.src}));return m.decode().catch(()=>{})}
  if(o.f){SmartShapes.loadNoteFont(o.f);return document.fonts.load('20px "'+o.f+'"',o.v).catch(()=>{})}}));
async function renderPage(p,width,change){
  const list=change?change(visible(pages[p]||[])):visible(pages[p]||[]);await ready(list);
  let back=null;
  if(PDF&&!bgs[p]&&doc){const g=await doc.getPage(p+1),v=g.getViewport({scale:width/g.getViewport({scale:1}).width});back=document.createElement('canvas');back.width=v.width;back.height=v.height;await g.render({canvasContext:back.getContext('2d'),viewport:v}).promise}
  const c=document.createElement('canvas');c.width=width;c.height=Math.round(width*1.414);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.scale(width/1000,width/1000);
  const keep=sel;sel=[];if(back)bgs[p]=back;paper(x,p);for(const o of list)item(x,o,p);if(back)delete bgs[p];sel=keep;return c}

/* Export the whole notebook as one PDF (one JPEG per page) */
function makePdf(shots){
  const enc=new TextEncoder(),parts=[],offsets=[];let size=0;
  const add=v=>{const b=typeof v=='string'?enc.encode(v):v;parts.push(b);size+=b.length};
  const obj=(n,head,stream)=>{offsets[n]=size;add(`${n} 0 obj\n${head}\n`);if(stream){add('stream\n');add(stream);add('\nendstream\n')}add('endobj\n')};
  add('%PDF-1.4\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');
  obj(2,`<</Type/Pages/Count ${shots.length}/Kids[${shots.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>`);
  shots.forEach((s,i)=>{const n=3+i*3,draw_='q 595 0 0 842 0 0 cm /I Do Q';
    obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);
    obj(n+1,`<</Length ${draw_.length}>>`,draw_);
    obj(n+2,`<</Type/XObject/Subtype/Image/Width ${s.w}/Height ${s.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${s.data.length}>>`,s.data)});
  const start=size,count=3+shots.length*3;
  add(`xref\n0 ${count}\n0000000000 65535 f \n`);for(let n=1;n<count;n++)add(String(offsets[n]).padStart(10,'0')+' 00000 n \n');
  add(`trailer\n<</Size ${count}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts,{type:'application/pdf'})}
// Sharing needs a fresh tap, so the finished file is offered behind a button.
function offer(blob,name){note(name+' جاهز');const file=new File([blob],name,{type:blob.type});
  pop.append(btn('حفظ أو مشاركة',async()=>{try{if(navigator.canShare?.({files:[file]}))return await navigator.share({files:[file]})}catch(e){if(e.name=='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)},'wide'))}
async function exportPdf(){
  ed?.done();const total=PDF?N:lastUsed()+1,shots=[];
  try{for(let p=0;p<total;p++){note(`تجهيز الصفحة ${p+1} من ${total}`);const c=await renderPage(p,1240),url=c.toDataURL('image/jpeg',.82);
      shots.push({w:c.width,h:c.height,data:Uint8Array.from(atob(url.split(',')[1]),ch=>ch.charCodeAt(0))});c.width=c.height=0}
    offer(makePdf(shots),'notebook.pdf')}catch(e){note('تعذر تصدير PDF')}}

/* Backup of this notebook to a file, and restoring it after the existing pages */
const backup=()=>{ed?.done();offer(new Blob([JSON.stringify({app:'rander-notebook',pages})],{type:'application/json'}),'notebook-backup.json')};
const restore=()=>{const f=document.createElement('input');f.type='file';f.accept='.json,application/json';
  f.onchange=async()=>{try{const data=JSON.parse(await f.files[0].text());if(data.app!='rander-notebook')throw 0;
      const from=Object.keys(data.pages).filter(k=>data.pages[k]?.length).map(Number).sort((a,b)=>a-b);if(!from.length)return note('النسخة فارغة');
      const at=Object.values(pages).some(a=>a.length)?lastUsed()+1:0;
      for(const k of from){const n=at+k-from[0];if(!data.pages[k].every(o=>Array.isArray(o.q)&&typeof o.t=='string'))throw 0;pages[n]=data.pages[k];if(n>=N)grow(n+50)}
      un=[];re=[];stamp();save();hist();redraw();go(at);note('استُعيدت النسخة ابتداءً من الصفحة '+(at+1))}catch(e){note('الملف ليس نسخة احتياطية صالحة')}};f.click()};

/* Page manager: thumbnails, bookmarks, duplicate, move, delete */
let marks=[];try{marks=JSON.parse(localStorage['nbB'+ID]||'[]')}catch(e){}
const saveMarks=()=>{try{localStorage['nbB'+ID]=JSON.stringify(marks)}catch(e){}};
// Edits the pages as a list of {items, mark}. Undo history refers to page numbers, so it is cleared.
function reorder(fn){const list=Array.from({length:lastUsed()+1},(_,i)=>({items:pages[i]||[],mark:marks.includes(i)}));fn(list);
  pages={};marks=[];list.forEach((s,i)=>{if(s.items.length)pages[i]=s.items;if(s.mark)marks.push(i)});
  if(list.length>=N)grow(list.length+50);un=[];re=[];sel=[];saveMarks();stamp();save();hist();redraw();manager()}
async function manager(){
  ed?.done();dismiss();$('#pages')?.remove();const panel=div('',document.body);panel.id='pages';
  const head=document.createElement('header');head.innerHTML='<b>الصفحات</b>';head.append(btn('إغلاق',()=>panel.remove(),'wide'));panel.append(head);
  const grid=div('grid',panel),total=PDF?N:Math.min(N,Math.max(lastUsed()+2,cur+1,...marks.map(m=>m+1)));
  for(let p=0;p<total;p++){const card=div('',grid),cover=document.createElement('canvas');cover.width=170;cover.height=240;card.append(cover);
    cover.onclick=()=>{panel.remove();go(p)};
    const acts=div('acts',card);acts.insertAdjacentHTML('beforeend',`<b style="align-self:center;margin-inline-end:4px">${p+1}</b>`);
    const add=(label,text,fn)=>acts.append(btn(text,fn,'',label+' '+(p+1)));
    add('علامة مرجعية',marks.includes(p)?'★':'☆',()=>{marks=marks.includes(p)?marks.filter(m=>m!=p):[...marks,p];saveMarks();manager()});
    if(!PDF&&p<=lastUsed()){
      add('تكرار','⧉',()=>reorder(l=>l.splice(p+1,0,{items:structuredClone(l[p].items),mark:false})));
      if(p>0)add('تقديم','↑',()=>reorder(l=>l.splice(p-1,0,...l.splice(p,1))));
      if(p<lastUsed())add('تأخير','↓',()=>reorder(l=>l.splice(p+1,0,...l.splice(p,1))));
      add('حذف','🗑',()=>{if(confirm(`حذف الصفحة ${p+1}؟ لا يمكن التراجع.`))reorder(l=>l.splice(p,1))})}}
  // Draw the thumbnails one by one so the panel opens at once.
  for(const[p,card]of[...grid.children].entries()){if(!panel.isConnected)return;const c=await renderPage(p,340);card.firstChild.getContext('2d').drawImage(c,0,0,170,240);c.width=c.height=0}}

/* Presentation mode: only the page and the laser pointer */
let before=null;
const leave=btn('إنهاء العرض',()=>{document.body.classList.remove('present');S.tool=before||S.tool;bar()},'wide');leave.id='unpresent';document.body.append(leave);
const present=()=>{ed?.done();dismiss();before=S.tool;S.tool='laser';document.body.classList.add('present')};

/* Tape as a self test */
const tapes=()=>Object.values(pages).flat().filter(o=>o.t=='tape');
const quiz=()=>{const all=tapes();if(!all.length)return note('ضع شريطاً لاصقاً على الإجابات أولاً');const open=all.some(o=>!o.open);all.forEach(o=>o.open=open);save();redraw();dismiss()};

window.roadmapBackup=backup;
$('#hist [aria-label="المزيد"]').addEventListener('click',()=>{
  for(const[label,fn]of[['إدارة الصفحات',manager],['تصدير الدفتر PDF',exportPdf],['وضع العرض',present],['توقيع وأختام',()=>roadmapStamps()],['تحديد: حر أو مستطيل',()=>roadmapRect()],['كشف كل أشرطة الحفظ',()=>roadmapTapes(true)],['إخفاء كل أشرطة الحفظ',()=>roadmapTapes(false)],['وضع اليد اليسرى',()=>roadmapHand()],['أشكال إضافية',()=>roadmapShapes()],['مراجعة عشوائية للأشرطة',()=>roadmapReview()],['ملفات أدوات جاهزة',()=>roadmapPresets()],['ملء الشاشة',()=>roadmapFull()],['ستارة الكشف',()=>roadmapCurtain()],['بقعة ضوء',()=>roadmapSpot()],['رسم دالة',()=>roadmapPlot()],['مخطط أعمدة أو دائري',()=>roadmapChart()],['جدول',()=>roadmapTable()],['أدلة المنظور والشبكة',()=>roadmapGuides()],['بحث في النصوص',()=>roadmapSearch()],['إدراج مساحة فارغة',()=>roadmapSpace()],['لصق من الحافظة',()=>roadmapPaste()],['رموز الدوائر والكيمياء',()=>roadmapSymbols()],['خريطة ذهنية',()=>roadmapMind()],['نسخ الصفحة المحفوظة',()=>roadmapVersions()],['قوالبي',()=>roadmapTemplates()],['قائمة الملاحظات',()=>roadmapNotes()],['حساسية ضغط القلم',()=>roadmapPressure()],['مكان شريط الأدوات',()=>roadmapBar()],['الدائرة للتحديد: تشغيل أو إيقاف',()=>roadmapCircle()],['مؤقت التركيز',()=>roadmapTimer()],['الشطب للمسح: تشغيل أو إيقاف',()=>roadmapScribble()],['اللوحة اللانهائية',()=>{location.href='infinite-board.html?id='+encodeURIComponent(new URLSearchParams(location.search).get('id')||'main')}],['إظهار أو إخفاء كل الأشرطة',quiz],['حفظ نسخة احتياطية',backup],['استعادة نسخة احتياطية',restore]])pop.append(btn(label,fn,'wide'))});
})();

document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools.js'}));

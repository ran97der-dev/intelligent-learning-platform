/* Roadmap batch 6: tool presets (21), full screen with floating tool (26), reveal curtain and spotlight (62). */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const btn2=(text,fn,parent)=>{const b=el('button',{type:'button',textContent:text,onclick:fn},parent);b.style.cssText='width:auto;min-height:40px;padding:0 12px';return b};

window.roadmapPresets=()=>{
  pop.className='sw';pop.innerHTML='';pop.style.display='block';
  for(const[name,pins]of[['دراسة',['fountain','hl','eraser','tape','sticky','text']],['رسم',['pencil','brush','marker','eraser','lasso','ruler']],['تصحيح',['ball','hl','eraser','arrow','ellipse','text']]])
    btn2(name,()=>{S.pins=[...pins];S.tool=pins[0];save();bar();note('أدوات '+name)},pop);
};

el('style',{textContent:'body[data-full] #bar{display:none}'},document.head);
let dock=null;
const leave=()=>{dock?.remove();dock=null;delete document.body.dataset.full;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
window.roadmapFull=()=>{
  if(dock){leave();return}
  pop.style.display='none';document.body.dataset.full='1';
  document.documentElement.requestFullscreen?.().catch(()=>{});
  dock=el('div',{dir:'rtl'},document.body);
  dock.style.cssText='position:fixed;z-index:30;bottom:calc(12px + env(safe-area-inset-bottom));left:12px;display:flex;gap:6px';
  let pen=['eraser','hand'].includes(S.tool)?'fountain':S.tool;
  const choice=(text,tool)=>btn2(text,()=>{if(!['eraser','hand'].includes(S.tool))pen=S.tool;S.tool=tool||pen;save();bar()},dock);
  choice('قلم');choice('ممحاة','eraser');choice('يد','hand');btn2('خروج',leave,dock);
};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&dock)leave()});

const drag=(node,move)=>{node.style.touchAction='none';
  node.onpointerdown=e=>{if(e.target.tagName!=='BUTTON')node.setPointerCapture(e.pointerId)};
  node.onpointermove=e=>{if(node.hasPointerCapture(e.pointerId))move(e)}};
let curtain=null,spot=null;
window.roadmapCurtain=()=>{
  pop.style.display='none';
  if(curtain){curtain.remove();curtain=null;return}
  curtain=el('div',{dir:'rtl'},document.body);
  curtain.style.cssText='position:fixed;z-index:25;left:0;right:0;bottom:0;top:35%;background:#1d2430;color:#fff;text-align:center;padding-top:8px;cursor:ns-resize';
  el('div',{textContent:'اسحب لأسفل لكشف المزيد'},curtain);btn2('إغلاق الستارة',roadmapCurtain,curtain);
  drag(curtain,e=>curtain.style.top=Math.max(0,Math.min(innerHeight-90,e.clientY-16))+'px');
};
window.roadmapSpot=()=>{
  pop.style.display='none';
  if(spot){spot.remove();spot=null;return}
  spot=el('div',{},document.body);
  spot.style.cssText='position:fixed;z-index:25;width:220px;height:220px;border-radius:50%;left:calc(50% - 110px);top:calc(50% - 110px);box-shadow:0 0 0 200vmax #000c;border:2px solid #fff;display:flex;align-items:flex-end;justify-content:center';
  btn2('إغلاق',roadmapSpot,spot);
  drag(spot,e=>{spot.style.left=e.clientX-110+'px';spot.style.top=e.clientY-110+'px'});
};
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools7.js'}));

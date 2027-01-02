/* Roadmap batch 13: weekly backup reminder (70, part: the browser needs a tap to save a file). */
(()=>{
const WEEK=7*864e5;
const remind=()=>{
  let last=0;try{last=+localStorage.nbBackupAt||0}catch{return}
  if(Date.now()-last<WEEK||!Object.values(pages).some(list=>list?.some(s=>s.t!=='tpl')))return;
  pop.className='sw';pop.innerHTML='';pop.style.display='block';
  pop.append(Object.assign(document.createElement('p'),{textContent:'مرّ أسبوع على آخر تذكير. احفظ نسخة احتياطية من هذا الدفتر.'}));
  for(const[label,save]of[['حفظ الآن',true],['ذكّرني لاحقاً',false]]){
    const b=Object.assign(document.createElement('button'),{type:'button',textContent:label,onclick:()=>{
      pop.style.display='none';
      if(save){roadmapBackup();try{localStorage.nbBackupAt=Date.now()}catch{}}}});
    b.style.cssText='width:auto;min-height:40px;padding:0 12px';pop.append(b)}
};
setTimeout(remind,5000);
window.roadmapRemind=remind;
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools14.js'}));

/* Roadmap batch 7: function plots (38), bar and pie charts and tables (39). */
(()=>{
const el=(tag,props,parent)=>{const n=Object.assign(document.createElement(tag),props);parent?.append(n);return n};
const line=(q,c='#222',s=2,t='line')=>({t,layer:S.layer,c,s,a:1,q});
const text=(v,x,y,w=90,s=18)=>({t:'text',layer:S.layer,v,c:'#222',s,a:1,w,q:[[x,y]]});
const put=make=>{
  const p=cur,top=Math.max(80,Math.min(700,(view.scrollTop-p*(H+G))/(W/1000)+80)),items=make(top),g='g'+Math.random().toString(36).slice(2,9),before=snap(p);
  items.forEach(s=>s.g=g);(pages[p]||=[]).push(...items);commit(p,before);S.tool='lasso';sel=items;save();bar();draw(p);selectionMenu(p)};

const compile=src=>{
  const e=src.replace(/\s|^y=/g,'').replace(/(\d)(?=[a-z(])/g,'$1*').replace(/\^/g,'**');
  if(!e||!/^(?:sin|cos|tan|sqrt|abs|log|exp|pi|x|\d|\.|\+|-|\*|\/|\(|\))+$/.test(e))throw 0;
  const f=Function('x','const{sin,cos,tan,sqrt,abs,log,exp,PI:pi}=Math;return '+e.replace(/^-/,'0-'));f(1);return f};
const plot=f=>put(top=>{
  const X=x=>500+x*30,Y=y=>top+300-y*30,out=[line([[X(-10),Y(0)],[X(10),Y(0)]]),line([[X(0),Y(10)],[X(0),Y(-10)]]),text('10',X(10)-20,Y(0)+6,40),text('10',X(0)+6,Y(10),40)];
  let part=[];const flush=()=>{if(part.length>1)out.push(line(part,'#2f6df6',3,'ball'));part=[]};
  for(let i=-400;i<=400;i++){const x=i/40,y=f(x);if(Number.isFinite(y)&&Math.abs(y)<=10)part.push([X(x),Y(y),.5]);else flush()}
  flush();return out});

const parse=v=>v.split(/[,،\n]/).map(s=>{const[a,b]=s.split(/[:=]/);return b===undefined?['',+a]:[a.trim(),+b]}).filter(d=>d[1]>0).slice(0,12);
const bars=data=>put(top=>{
  const max=Math.max(...data.map(d=>d[1])),w=600/data.length,out=[line([[200,top],[200,top+400],[800,top+400]])];
  data.forEach(([name,n],i)=>{const x=200+i*w+w*.15,h=n/max*360;
    out.push(line([[x,top+400-h],[x+w*.7,top+400]],'#2f6df6',3,'rect'),text(String(n),x,top+370-h,w),text(name,x,top+410,w))});return out});
const pie=data=>put(top=>{
  const sum=data.reduce((n,d)=>n+d[1],0),at=(a,r)=>[500+r*Math.cos(a),top+260+r*Math.sin(a),.5];
  const out=[line(Array.from({length:97},(_,i)=>at(i/48*Math.PI,200)),'#222',3,'ball')];let a=-Math.PI/2;
  for(const[name,n]of data){const next=a+n/sum*Math.PI*2,mid=at((a+next)/2,250);
    out.push(line([[500,top+260],at(a,200).slice(0,2)]),text(`${name} ${Math.round(n/sum*100)}%`,mid[0]-45,mid[1]-10));a=next}
  return out});
const table=(rows,cols)=>put(top=>{
  const w=700/cols,out=[];
  for(let r=0;r<=rows;r++)out.push(line([[150,top+r*60],[850,top+r*60]]));
  for(let c=0;c<=cols;c++)out.push(line([[150+c*w,top],[150+c*w,top+rows*60]]));
  return out});

const form=(placeholder,actions)=>{
  pop.className='sw';pop.innerHTML='';pop.style.display='block';
  const input=el('input',{placeholder,dir:'auto'},pop);input.style.cssText='width:220px;font-size:16px';input.onkeydown=e=>e.stopPropagation();
  for(const[label,run]of actions){const b=el('button',{type:'button',textContent:label,onclick:()=>{try{run(input.value)}catch{note('تحقق من الصيغة: '+placeholder)}}},pop);b.style.cssText='width:auto;padding:0 12px'}
};
const chart=draw=>v=>{const d=parse(v);if(!d.length)throw 0;draw(d)};
window.roadmapPlot=()=>form('مثال: x^2/4-3 أو sin(x)',[['ارسم',v=>plot(compile(v))]]);
window.roadmapChart=()=>form('مثال: أحمد:5، سارة:8',[['أعمدة',chart(bars)],['دائري',chart(pie)]]);
window.roadmapTable=()=>form('صفوف×أعمدة، مثال: 4×3',[['أدرج',v=>{const[r,c]=v.split(/[x×*]/).map(Number);if(!(r>0&&r<=15&&c>0&&c<=8))throw 0;table(r|0,c|0)}]]);
})();
document.head.append(Object.assign(document.createElement('script'),{src:'roadmap-tools8.js'}));

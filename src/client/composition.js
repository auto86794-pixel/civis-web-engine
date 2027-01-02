const align=['left','center','right'];
const allowed={buttonStyle:['solid','outline'],radius:[0,48],vertical:[0,120],align,order:['first','last'],zoom:[100,200],x:[0,100],y:[0,100],shade:[0,90]};
const valid=(key,v)=>{
 const a=allowed[key];
 return Array.isArray(a)&&(typeof a[0]==='string'?a.includes(v):Number.isInteger(v)&&v>=a[0]&&v<=a[1]);
};
export function compositionData(source,target,hero=false){
 function read(obj,mobile=false){
  if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('Érvénytelen vizuális beállítás.');
  const result={};
  for(const [k,v] of Object.entries(obj)){
   if(k==='phone'&&!mobile)result.phone=read(v,true);
   else if((k==='buttonColor'||(hero||mobile)&&k==='background')&&typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v))result[k]=v;
   else if(valid(k,v)&&(hero||k!=='shade'&&!(mobile&&k==='align')))result[k]=v;
   else throw Error('Ellenőrizd a képkivágást és az igazítást.');
  }
  return result;
 }
 if(source.visual!==undefined)target.visual=read(source.visual);
}
export function cropped(v){
 return [v,v?.phone].some(o=>['zoom','x','y'].some(k=>o?.[k]!==undefined));
}
export function position(focus){
 return [focus==='left'?0:focus==='right'?100:50,focus==='top'?0:focus==='bottom'?100:50];
}
function crop(selector,v,focus){
 const [x,y]=position(focus);
 const at=(v.x??x)+'% '+(v.y??y)+'%';
 return selector+'{object-position:'+at+';transform-origin:'+at+';transform:scale('+(v.zoom??100)/100+')}';
}
function text(sel,a){
 const axis=a==='left'?'flex-start':a==='right'?'flex-end':'center';
 const margin=a==='left'?'0 auto':a==='right'?'auto 0':'auto';
 return sel+'{text-align:'+a+'}'+sel+' p{margin-inline:'+margin+'}'+sel+' small{justify-content:'+axis+'}';
}
function finish(sel,v,contrast,hero=false){
 let css='';
 if(v.vertical!==undefined)css+=(hero?'.hero.hero.hero.hero .wrap':sel)+'{padding-block:'+v.vertical+'px}';
 if(!hero&&v.background)css+=sel+'{background:'+v.background+';color:'+contrast(v.background)+'}'+sel+' small{color:inherit}';
 const button=sel+' .cta';
 if(v.buttonStyle||v.buttonColor){
  const color=v.buttonColor;
  const outline=v.buttonStyle==='outline';
  css+=button+'{text-shadow:none;'+(outline?'background:transparent;color:'+(color||'inherit')+';border:2px solid currentColor':'background:'+(color||'var(--accent)')+';color:'+(color?contrast(color):'var(--onAccent)')+';border:0')+'}';
 }
 if(v.radius!==undefined)css+=button+'{border-radius:'+v.radius+'px}';
 return css;
}
export function compositionCSS(s,contrast){
 let css='',mobile='';
 const v=s.visual;
 if(v){
  const photo=s.layout==='split'&&s.photo,cover=s.layout==='cover'&&s.photo;
  if(cropped(v)&&(photo||cover))css+='.hero .photo{display:block;overflow:hidden}.hero .photo img{display:block;width:100%;height:100%;object-fit:cover}';
  if(cropped(v)&&photo)css+='@media(max-width:700px){.hero.split .wrap>.photo{height:auto;aspect-ratio:4/3;position:relative}.hero.split .photo img{position:absolute;inset:0}}';
  function hero(o,phone){
   let out='';
   if(o.align){
    out+=text('.hero .wrap>div',o.align);
    if(cover)out+='.hero.cover .wrap>div{margin-inline:'+(o.align==='right'?'auto 0':o.align==='center'?'auto':'0 auto')+'}';
   }
   if(!cover&&o.background)out+='.hero:not(.cover){background:'+o.background+';color:'+contrast(o.background)+'}.hero:not(.cover) small{color:inherit}';
   if((photo||cover)&&cropped(v))out+=crop('.hero .photo img',o,s.focus);
   if(photo&&o.order){
    const first=o.order==='first';
    out+='.hero.split .wrap>.photo{order:'+(first?-1:0)+'}';
    if(phone||s.heroCenter)out+='.hero.split .wrap>.photo{margin-block:'+(first?'0 24px':'24px 0')+'}';
    else if(first&&!s.heroCenter)out+='@media(min-width:701px){.hero.split:not(.centered) .wrap:before{left:-5%;right:auto}}';
   }
   if(cover&&(o.shade!==undefined||o.align)){
    const shade=(o.shade??62)/100;
    out+='.hero.cover.cover .wrap{display:flex;flex-direction:row;align-items:center;padding-block:clamp(44px,6vw,80px)}.hero.cover.cover .wrap>div{max-width:min(100%,680px);color:white;text-shadow:0 1px 5px #0006}.hero.cover .wrap .cta{text-shadow:none}.hero.cover .wrap small{color:white}.hero.cover .wrap>.photo{position:absolute;inset:0;width:100%;height:100%;margin:0}.hero.cover.cover:after{display:block;background:rgba(3,14,24,'+shade+')}';
   }
   return out+finish('.hero.hero .wrap',o,contrast,true);
  }
  css+=hero(v,false);
  mobile+=hero({...v,...v.phone},true);
 }
 [s,...s.subpages||[]].forEach((page,n)=>page.blocks.forEach((b,i)=>{
  if(b.hidden)return;
  const sel='main.wrap[data-layout="'+n+'"] article#b'+i;
  const o=b.visual||{};
  function alignBlock(a){
   return text(sel,a)+sel+' .piece{text-align:'+a+';align-items:'+(a==='left'?'flex-start':a==='right'?'flex-end':'center')+'}'+sel+'>:is(p,h2,small){width:100%}'+sel+'>:is(.cta,.serviceIcon){align-self:'+(a==='left'?'flex-start':a==='right'?'flex-end':'center')+'}';
  }
  css+=finish(sel,o,contrast);
  if(o.phone)mobile+=finish(sel,{...o,...o.phone},contrast);
  if(o.align)css+=alignBlock(o.align);
  if(b.mobileAlign)mobile+=alignBlock(b.mobileAlign);
  if(!b.image)return;
  if(cropped(o)){
   const frame=sel+' .cropBox{display:block;overflow:hidden;aspect-ratio:3/2;border-radius:12px}'+sel+' .cropBox img{width:100%;height:100%;max-height:none;object-fit:cover;border-radius:0}'+crop(sel+' .cropBox img',o);
   if(cropped({...o,phone:undefined}))css+=frame;else mobile+=frame;
   if(o.phone)mobile+=crop(sel+' .cropBox img',{...o,...o.phone});
  }
  if(o.order)css+='@media(min-width:701px){'+sel+'{display:grid;grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;gap:4%}'+sel+'>div{display:block}'+sel+'>figure{order:'+(o.order==='first'?-1:1)+';margin:0}}';
  if(o.phone?.order)mobile+=sel+'{display:flex;flex-direction:column;align-items:stretch}'+sel+'>figure{order:'+(o.phone.order==='first'?-1:1)+';margin:0}';
 }));
 return css+(mobile?'@media(max-width:700px){'+mobile+'}':'');
}

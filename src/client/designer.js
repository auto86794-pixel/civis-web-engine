import {arrange} from './visual.js';
import {catalog} from './media.js';
const $=id=>document.getElementById(id);
function button(label,fn){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;
}
export const designerCSS=`
body:not(.cweEdit) [contenteditable]{cursor:text}
body:not(.cweEdit) [contenteditable]:is(:focus,:hover){outline:1px dashed #bb9856;outline-offset:4px}
body:not(.cweEdit) [contenteditable]:empty{min-height:1em}
body:not(.cweEdit) .current40{outline:2px solid #d5ac65;outline-offset:-2px}
`;
export function designer(redraw){
 const tree=$('studioTree'),frame=$('canvas'),form=$('design'),editor=$('editor'),inspector=$('studioInspector');
 const modes=[...$('propertyModes').children],tools=[...$('layerTools').children];
 let site,page,route,selected='hero',mode=0,source=-1,previousCount=0,inline=false,scrollNext=false;
 const narrow=()=>matchMedia('(max-width:1000px)').matches;
 const doc=()=>frame.contentDocument;
 function dock(side=''){editor.dataset.dock=side}
 $('showLayers').onclick=()=>dock('left');$('showProps').onclick=()=>dock('right');
 editor.querySelectorAll('.dockClose').forEach(b=>b.onclick=()=>dock());
 editor.addEventListener('keydown',e=>{if(e.key==='Escape')dock()});
 for(const [from,to] of Object.entries({layerMedia:'mediaOpen',layerLibrary:'sectionsOpen',layerAdd:'kitOpen',layerWizard:'wizardOpen',layerTemplates:'industryOpen'})){
  $(from).onclick=()=>{dock();$(to).click()};
 }
 function where(key){
  if(typeof key==='number')return '#b'+key;
  return {hero:route?'.chapter':'.hero',gallery:'#galeria',contact:'#contact',head:'header',brand:'header'}[key];
 }
 function highlight(scroll=false){
  const d=doc();if(!d)return;
  d.querySelectorAll('.current40').forEach(x=>x.classList.remove('current40'));
  const el=d.querySelector(where(selected));if(!el)return;
  el.classList.add('current40');
  if(scroll){
   if(selected==='hero'||selected==='head'||selected==='brand')d.defaultView.scrollTo(0,0);
   else el.scrollIntoView({block:'start',behavior:selected==='contact'?'instant':'auto'});
  }
 }
 function fields(i){
  return document.querySelectorAll(route?'#pageFields>fieldset':'#blocks>fieldset')[i];
 }
 function focus(modeIndex=0,reset=true){
  mode=modeIndex;
  form.querySelectorAll('.branch40,.target40').forEach(el=>el.classList.remove('branch40','target40'));
  form.classList.remove('branch40','tune40');
  let target=typeof selected==='number'?fields(selected):selected==='hero'?(route?$('pageFields'):$('studioHero')):selected==='gallery'?$('galleryPanel'):selected==='head'?$('header42'):selected==='contact'?$('studioContact'):$('identityPanel');
  if(mode===1){
   if(selected==='hero'&&!route)target=$('studioHero').querySelector('.composition');
   else if(typeof selected==='number'){form.classList.add('tune40');target?.querySelectorAll(':scope>details').forEach(e=>e.open=true)}
   else if(!['head','contact'].includes(selected))target=$('identityPanel');
  }
  if(mode!==2&&target){
   target.classList.add('target40');
   if(target.matches('details'))target.open=true;
   for(let el=target.parentElement;el&&el!==inspector;el=el.parentElement){
    if(el.matches('details'))el.open=true;
    el.classList.add('branch40');
   }
  }
  modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(mode===i)));
  if(reset)inspector.scrollTop=0;
 }
 modes.forEach((b,i)=>b.onclick=()=>focus(i));
 function choose(key,scroll=false){
  selected=key;focus();paint();highlight(scroll);
  if(scroll)dock(narrow()?'right':'');
 }
 $('saveSection41').onclick=()=>{
  if(typeof selected!=='number'||$('sectionsOpen').disabled)return;
  dock();$('sectionsOpen').dispatchEvent(new CustomEvent('template41',{detail:selected}));
 };
 function paint(){
  [...tree.children].forEach(node=>node.querySelector('button').setAttribute('aria-pressed',String(node.dataset.ref===String(selected))));
  const i=selected,ok=typeof i==='number'&&page?.blocks[i];
  $('saveSection41').hidden=!ok;
  tools.forEach((b,k)=>b.disabled=!ok||k===0&&i===0||k===1&&i===page.blocks.length-1||k===2&&page.blocks.length>=9);
  tools[3].title=ok&&page.blocks[i].hidden?'Megjelenítés':'Elrejtés';
  tools[3].setAttribute('aria-label',tools[3].title);
 }
 function move(i,j,copy=false){
  if(!page?.blocks[i]||!page.blocks[j]||copy&&page.blocks.length>=9)return;
  arrange(page,i,j,copy);selected=copy?i+1:j;previousCount=page.blocks.length;scrollNext=true;redraw();
 }
 tools[0].onclick=()=>move(selected,selected-1);
 tools[1].onclick=()=>move(selected,selected+1);
 tools[2].onclick=()=>move(selected,selected,true);
 tools[3].onclick=()=>{const b=page.blocks[selected];b.hidden=!b.hidden;redraw()};
 function name(b,i){return (route?b.title:b.menu)||b.title||'Szakasz '+(i+1)}
 function row(key,text,hidden=false){
  const node=document.createElement('div'),b=button(text,()=>choose(key,true));
  b.title=text;node.dataset.ref=key;node.className='layer40'+(hidden?' muted40':'');node.append(b);
  if(typeof key==='number'){
   node.draggable=true;
   node.ondragstart=e=>{source=key;e.dataTransfer.setData('text/plain',String(key));e.dataTransfer.effectAllowed='move'};
   node.ondragover=e=>{if(source>=0){e.preventDefault();node.classList.add('over40')}};
   node.ondragleave=()=>node.classList.remove('over40');
   node.ondragend=()=>{source=-1;tree.querySelectorAll('.over40').forEach(el=>el.classList.remove('over40'))};
   node.ondrop=e=>{e.preventDefault();node.classList.remove('over40');if(source>=0&&source!==key)move(source,key);source=-1};
   if(hidden){const dot=document.createElement('small');dot.textContent='Rejtett';node.append(dot)}
  }
  tree.append(node);
 }
 function update(s,path){
  const next=path?s.subpages.find(x=>x.slug===path):s;
  const changed=site!==s||route!==path;
  if(changed){selected=next&&(path||s.brand)?'hero':'brand';mode=0;dock()}
  else if(next&&next.blocks.length>previousCount){selected=next.blocks.length-1;mode=0;scrollNext=true}
  else if(typeof selected==='number'&&!next?.blocks[selected])selected='hero';
  site=s;page=next;route=path;previousCount=page?.blocks.length||0;
  tree.replaceChildren();
  row('head','Fejléc és menü');
  if(page){
   row('hero',route?'Aloldal adatai':'Nyitóképernyő');
   page.blocks.forEach((b,i)=>row(i,name(b,i),b.hidden));
   if(!route)row('gallery','Galéria');
  }
  row('contact','Lábléc és kapcsolat');row('brand','Arculat');
  $('layerAdd').disabled=!page;$('layerLibrary').disabled=!page;
  const photos=$('layerPhotos');photos.replaceChildren();
  for(const a of catalog(s).slice(0,4)){
   const pick=button('',()=>{dock();$('mediaOpen').click();$('mediaQuery').value=a.name;$('mediaQuery').oninput()});
   const img=new Image();img.src=a.src;img.alt=a.alt||a.name;pick.title='Médiatár · '+a.name;pick.append(img);photos.append(pick);
  }
  paint();focus(mode,changed||scrollNext);
 }
 function bind(d){
  if(!d)return;
  $('studioSize').textContent=$('pageSize').textContent;
  highlight(scrollNext||selected==='contact');scrollNext=false;
  d.addEventListener('click',e=>{
   if($('editPreview').checked||e.target.closest('a,button,summary,form'))return;
   const section=e.target.closest('article[id^=b],.hero,.chapter,.album,footer,header');
   if(!section)return;
   const id=section.id;
   const k=/^b\d+$/.test(id)?Number(id.slice(1)):id==='galeria'?'gallery':section.matches('footer')?'contact':section.matches('header')?'head':!page?'brand':'hero';
   if(k!==selected||mode!==0)choose(k);
  });
  if(!page)return;
  const pairs=[];
  function attach(el,input,key){
   if(!el||!input)return;
   pairs.push(el);
   el.addEventListener('focus',()=>{if(!$('editPreview').checked&&selected!==key)choose(key)});
   el.addEventListener('beforeinput',e=>{if(e.inputType==='insertParagraph'||e.inputType==='insertLineBreak'&&input.tagName==='INPUT')e.preventDefault()});
   el.addEventListener('drop',e=>e.preventDefault());
   el.addEventListener('input',()=>{
    if($('editPreview').checked||!input.isConnected||d!==doc())return;
    const raw=el.textContent;
    const value=raw.replace(/\r/g,'').replace(input.tagName==='INPUT'?/\n/g:/\u0000/g,' ').slice(0,input.maxLength<0?undefined:input.maxLength);
    if(raw!==value)el.textContent=value;
    inline=true;
    try{input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}))}finally{inline=false}
   });
  }
  for(const [selector,k] of [['h1','title'],['p','intro'],['small','label']]){
   if(route&&k==='label')continue;
   attach(d.querySelector((route?'.chapter ':'.hero ')+selector),route?$('pageFields').querySelector(':scope>label [data-page-field="'+k+'"]'):form.elements.namedItem(k),'hero');
  }
  page.blocks.forEach((b,i)=>{
   const article=d.getElementById('b'+i),box=fields(i);
   if(!article||!box)return;
   const fieldsList=box.querySelectorAll(':scope>label>input,:scope>label>textarea');
   attach(article.querySelector('h2'),fieldsList[route?0:1],i);
   attach(article.querySelector('p'),fieldsList[route?1:2],i);
  });
  const toggle=$('editPreview'),original=toggle.onchange;
  const set=()=>pairs.forEach(el=>{if(toggle.checked)el.removeAttribute('contenteditable');else el.setAttribute('contenteditable','plaintext-only')});
  toggle.onchange=()=>{original?.();set()};set();
 }
 function live(){
  if(page)page.blocks.forEach((b,i)=>{const label=tree.querySelector('[data-ref="'+i+'"] button');if(label)label.textContent=label.title=name(b,i)});
 }
 return {update,bind,live,get inline(){return inline},invalid(){focus(2);if(narrow())dock('right')}};
}

import {catalog,design,variant} from './catalog.js';
import {illustrated,photoSet} from './photoSets.js';
import {files} from './render.js';
import {bindMenu} from './navigation.js';
const $=id=>document.getElementById(id);
const themes=['A','B'];
const emailOK=v=>/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(v);
function tag(name,text='',cls=''){
 const e=document.createElement(name);e.textContent=text;e.className=cls;return e;
}
export function sectorDesk(save){
 const dlg=$('industryDialog'),form=$('industryForm'),grid=$('sectorGrid');
 const brand=$('sectorBrand'),email=$('sectorEmail'),domain=$('sectorDomain'),mobile=$('sectorMobile');
 const frames=[$('sectorPreview'),$('sectorSecond')],urls=new Map();
 let selected,choice,filter='',compare=false,route='',timer,offset=0;
 const mode=$('photoMode'),options=$('sectorPhotos');
 let layout='split',coverIndex=0;
 for(const btn of $('visualFilter').children)btn.onclick=()=>{
  layout=btn.dataset.layout;offset=0;browse();
 };
 mode.onchange=()=>{route='';draw()};
 const name=t=>t+' · '+variant(selected.key,t).name;
 function resize(box){
  const frame=box.querySelector('iframe');
  if(!frame||!box.clientWidth)return;
  const mini=box.classList.contains('miniSite');
  const width=mini?1280:mobile.checked?390:compare?1140:Math.max(900,box.clientWidth);
  const scale=Math.min(1,box.clientWidth/width);
  frame.style.width=width+'px';
  frame.style.height=Math.ceil(box.clientHeight/scale)+'px';
  frame.style.transform='scale('+scale+')';
  frame.style.left=Math.max(0,(box.clientWidth-width*scale)/2)+'px';
 }
 const observer=new ResizeObserver(rows=>rows.forEach(x=>resize(x.target)));
 function release(frame){
  frame.onload=null;frame.removeAttribute('srcdoc');
  if(urls.has(frame))URL.revokeObjectURL(urls.get(frame));
  urls.delete(frame);
 }
 function clear(){
  clearTimeout(timer);observer.disconnect();
  for(const frame of [...urls.keys()])release(frame);
  grid.replaceChildren();
 }
 function display(frame,s,mini=false){
  const f=files(s,{},true,mini?'':route);
  if(urls.has(frame))URL.revokeObjectURL(urls.get(frame));
  const css=f['style.css']+(mini?'html{overflow:hidden}':'');
  const url=URL.createObjectURL(new Blob([css],{type:'text/css'}));
  urls.set(frame,url);
  frame.onload=()=>{
   const doc=frame.contentDocument;
   if(!doc||mini)return;
   bindMenu(doc);
   doc.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a)return;
    if(a.hasAttribute('data-route')){e.preventDefault();route=a.dataset.route;draw()}
    else if(!a.getAttribute('href')?.startsWith('#'))e.preventDefault();
   });
  };
  frame.srcdoc=f['index.html'].replace('href="style.css"','href="'+url+'"');
  observer.observe(frame.parentElement);resize(frame.parentElement);
 }
 function browse(){
  clear();selected=null;
  for(const btn of $('visualFilter').children)btn.setAttribute('aria-pressed',String(layout===btn.dataset.layout));
  $('sectorBrowse').hidden=false;$('sectorDetail').hidden=true;
  brand.disabled=email.disabled=domain.disabled=true;
  for(const d of catalog){
   if($('industryFilter').value&&$('industryFilter').value!==d.key)continue;
   for(const t of themes){
    if(filter&&filter!==t)continue;
    const site=illustrated(design(d.key,t),layout,0),v=variant(d.key,t);
    const card=tag('article','','templateCard'),box=tag('div','','miniSite'),frame=tag('iframe');
    frame.title=d.name+' · '+v.name;frame.tabIndex=-1;frame.setAttribute('sandbox','allow-same-origin');frame.setAttribute('aria-hidden','true');
    const select=tag('button','','templateSelect');select.type='button';select.dataset.key=d.key;select.dataset.theme=t;
    select.setAttribute('aria-label',d.name+' · '+t+' · '+v.name+' megnyitása');
    const row=tag('div','','templateMeta'),desc=tag('div'),dots=tag('div','','colorDots');
    desc.append(tag('small',d.name),tag('strong',t+' · '+v.name));
    for(const color of [site.ink,site.accent,site.paper]){
     const dot=tag('span');dot.style.backgroundColor=color;dots.append(dot);
    }
    row.append(desc,dots,tag('span','','cardArrow'));
    box.append(frame);card.append(box,row,select);grid.append(card);
    select.onclick=()=>{offset=dlg.scrollTop;show(d,t)};
    display(frame,site,true);
   }
  }
  $('templateCount').textContent=grid.children.length+' sablon';
  dlg.scrollTop=offset;
 }
 function draw(){
  clearTimeout(timer);if(!selected)return;
  options.hidden=$('photoHint').hidden=mode.value==='graphic';
  [...options.children].forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===coverIndex)));
  const visible=compare?themes:[choice];
  $('designFrames').classList.toggle('compare',compare);
  $('sectorCaptionA').hidden=!compare;
  frames[1].parentElement.parentElement.hidden=!compare;
  $('compareDesign').setAttribute('aria-pressed',String(compare));
  $('compareDesign').textContent=compare?'Egy terv':'A/B egymás mellett';
  $('activeDesign').textContent=compare?'Összehasonlítás':name(choice);
  $('sectorCreate').textContent='Projekt indítása · '+choice+' aktív';
  for(const b of $('sectorChoices').children)b.setAttribute('aria-pressed',String(b.dataset.theme===choice));
  frames.forEach((frame,i)=>{
   const t=visible[i];
   if(!t){release(frame);return}
   const s=design(selected.key,t,brand.value,emailOK(email.value)?email.value:'');
   $('sectorCaption'+themes[i]).textContent=name(t);
   frame.title=selected.name+' · '+name(t);
   display(frame,illustrated(s,mode.value,coverIndex));
  });
 }
 function show(d,t){
  clear();selected=d;choice=t;compare=false;route='';
  mode.value=layout;coverIndex=0;options.replaceChildren();
  photoSet(d.key).forEach(({src,alt},i)=>{
   const btn=tag('button'),img=tag('img');btn.type='button';btn.title=alt;
   img.src=src;img.alt=alt;btn.append(img);options.append(btn);
   btn.onclick=()=>{coverIndex=i;route='';draw()};
  });
  brand.disabled=email.disabled=domain.disabled=false;
  brand.value=d.brand;domain.value='';email.value='';mobile.checked=matchMedia('(max-width:700px)').matches;
  $('sectorBrowse').hidden=true;$('sectorDetail').hidden=false;
  $('sectorHeading').textContent=d.name;
  $('sectorChoices').replaceChildren();
  for(const key of themes){
   const b=tag('button',name(key));b.type='button';b.dataset.theme=key;
   b.onclick=()=>{choice=key;draw()};$('sectorChoices').append(b);
  }
  $('sectorPages').textContent='8 oldal · Főoldal, szolgáltatások, három részletes aloldal, bemutatkozás, tudástár és cikk';
  form.querySelector('.error').hidden=true;dlg.scrollTop=0;draw();
 }
 for(const d of catalog)$('industryFilter').add(new Option(d.name,d.key));
 $('industryFilter').onchange=()=>{offset=0;browse()};
 for(const b of $('themeFilter').children)b.onclick=()=>{
  filter=b.dataset.theme;
  for(const opt of $('themeFilter').children)opt.setAttribute('aria-pressed',String(opt===b));
  offset=0;browse();
 };
 $('industryOpen').onclick=()=>{
  filter='';layout='split';offset=0;$('industryFilter').value='';
  for(const opt of $('themeFilter').children)opt.setAttribute('aria-pressed',String(opt.dataset.theme===''));
  dlg.showModal();browse();
 };
 $('sectorBack').onclick=browse;
 $('compareDesign').onclick=()=>{compare=!compare;draw()};
 dlg.onclose=clear;
 for(const el of [brand,email])el.oninput=()=>{clearTimeout(timer);timer=setTimeout(draw,250)};
 mobile.onchange=()=>frames.forEach(f=>resize(f.parentElement));
 form.onsubmit=e=>{
   e.preventDefault();if(!selected)return;
   const error=form.querySelector('.error');
   if(!brand.value.trim()||email.value&&!emailOK(email.value)){
    error.textContent='Ellenőrizd a márkanevet és az e-mail-címet.';error.hidden=false;return;
   }
   save({key:selected.key,layout:mode.value,coverIndex,theme:choice,brand:brand.value.trim(),domain:domain.value.trim(),email:email.value},form,'template');
 };
}

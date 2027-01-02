import {preparePhoto} from './hero.js';
import {arrange,bindPreview} from './visual.js';
import {usage,limit} from './media.js';
const $=id=>document.getElementById(id);
function tag(name,text,cls=''){
 const e=document.createElement(name);e.className=cls;e.textContent=text;return e;
}
function button(text,fn){
 const b=tag('button',text,'outline');b.type='button';b.addEventListener('click',fn);return b;
}
export const studioCSS=`
body .swap41{position:absolute;z-index:5;inset:10px 10px auto auto;display:flex;align-items:center;gap:6px;border:1px solid #fff9;border-radius:20px;background:#103d34ed;color:white;box-shadow:0 2px 9px #0002;cursor:pointer;padding:7px 12px;font:600 13px/1.3 system-ui}
body .swap41:hover,body .swap41:focus-visible{background:#ffdfaa;color:#103d34}
body.cweEdit .swap41{display:none}
body.cweEdit .cweBar{display:flex;align-items:center;gap:4px;flex-wrap:wrap;grid-column:1/-1;order:-10;width:100%;margin-bottom:12px;padding:5px;border-radius:10px;background:#edf3ee;color:#113e32;font:600 13px system-ui}
body:not(.cweEdit) .cweBar{display:none}
body.cweEdit .cweBar button{background:white;border:1px solid #d5e0dc;padding:7px;color:#164836;cursor:pointer;border-radius:7px;font:inherit}
body.cweEdit .cweBar button:hover{background:#124636;color:white}
body.cweEdit .cweBar button:disabled{opacity:.42;cursor:default}
body.cweEdit .cweBar span{padding:7px;cursor:grab;touch-action:none;user-select:none}
body.cweEdit .cweDrop{outline:3px solid #b68b3b;outline-offset:-3px}
body.cweEdit img.cweImage,body.cweEdit .cweImage{cursor:pointer;outline:2px dashed #c69f58;outline-offset:-4px}
body.cweEdit .cweImage:hover{outline:4px solid #c69f58}
body.cweEdit .hero.cover .wrap:after{content:"Nyitókép szerkesztése";font:600 14px system-ui;cursor:pointer;background:white;color:#103e34;padding:12px;border-radius:8px;position:absolute;right:10px;bottom:8px}
body.cweEdit .hero.cover .wrap{position:relative}
body.cweEdit article.story.right>figure{grid-row:2}
`;
export function studio(request,refresh,shortcut){
 const toggle=$('editPreview'),desk=$('sectionDesk'),photo=$('photoDesk');
 let page,site,selected=0,busy=false;
 const active=()=>page?.blocks[selected];
 const tell=msg=>$('sectionMsg').textContent=msg;
 const close=()=>{desk.close();refresh()};
 function choose(i){
  selected=i;
  const b=active();
  $('pieceChoice').value=String(i);
  $('pieceName').value=b.title.slice(0,90);
  $('pieceHide').textContent=b.hidden?'Megjelenítés':'Elrejtés';
  $('pieceCopy').disabled=page.blocks.length>=9;
  for(const key of ['mobileAlign','mobileSize','mobileSpace'])$(key).value=b[key]??'';
 }
 function list(){
  $('pieceChoice').replaceChildren(...page.blocks.map((b,i)=>new Option((i+1)+'. '+b.title+(b.hidden?' · rejtett':''),i)));
  choose(Math.min(selected,page.blocks.length-1));
 }
 async function library(cmd,args={}){
  if(busy)return;
  busy=true;desk.inert=true;tell('Feldolgozás…');
  try{
   const data=await request('library',{cmd,...args});
   if(!desk.isConnected||!desk.open)return;
   if(cmd==='get'){
    const b=data.block;
    if(page.blocks.length>=9)throw Error('Egy oldalon legfeljebb 9 szakasz lehet.');
    if(page.theme&&b.body.length>2000)throw Error('Ezt a hosszú szakaszt aloldalon vagy cikkben használhatod.');
    if(!page.theme&&!b.body.trim())throw Error('Aloldalhoz szöveggel kitöltött szakasz szükséges.');
    if(page.theme&&/^\d+$/.test(b.menu))b.menu=b.title.slice(0,40);
    page.blocks.push(b);
    if(usage(site).bytes>limit){page.blocks.pop();throw Error('A szakasz nem fér a tervbe. Csökkentsd a képek méretét.')}
    selected=page.blocks.length-1;close();return;
   }
   const root=$('pieces');root.replaceChildren();
   for(const item of data.items){
    const row=tag('div','','pieceRow'),info=tag('div');
    info.append(tag('b',item.name),tag('small',item.title));
    const add=button('Beszúrás',()=>library('get',{id:item.id}));
    add.disabled=page.blocks.length>=9;
    row.append(info,add,button('Törlés',()=>{
     if(confirm('Törlöd a könyvtárból? A beillesztett példányok megmaradnak.'))library('remove',{id:item.id});
    }));
    root.append(row);
   }
   if(!data.items.length)root.append(tag('p','Az első mentett szakaszod itt fog megjelenni.'));
   tell(cmd==='save'?'Szakasz mentve a könyvtárba.':cmd==='remove'?'A könyvtári példányt töröltük.':'');
  }catch(e){tell(e.message)}
  finally{busy=false;desk.inert=false}
 }
 function open(i=0){
  if(!page||busy)return;
  selected=i;list();$('pieces').replaceChildren();desk.showModal();desk.scrollTop=0;library('list');
 }
 $('pieceChoice').onchange=e=>choose(Number(e.target.value));
 $('pieceSave').onclick=()=>library('save',{name:$('pieceName').value,block:mobile({...active()})});
 $('pieceHide').onclick=()=>{active().hidden=!active().hidden;close()};
 $('pieceCopy').onclick=()=>{arrange(page,selected,selected,true);close()};
 $('pieceDone').onclick=()=>desk.close();
 function mobile(b){
  for(const key of ['mobileAlign','mobileSize','mobileSpace']){
   const v=$(key).value;
   if(v)b[key]=key==='mobileAlign'?v:Number(v);else delete b[key];
  }
  return b;
 }
 $('pieceSettings').onclick=()=>{
  mobile(active());
  $('viewMode').value='mobile';$('viewMode').dispatchEvent(new Event('change'));close();
 };
 desk.oncancel=e=>{if(busy)e.preventDefault()};
 $('sectionsOpen').onclick=()=>open(selected);
 $('sectionsOpen').addEventListener('template41',e=>{
  if(!page?.blocks[e.detail]||busy)return;
  open(e.detail);
  $('pieceName').scrollIntoView({block:'center'});
 });
 function image(item,hero=false){
  const form=$('photoForm'),file=$('directFile'),alt=$('directAlt'),caption=$('directCaption');
  form.reset();alt.value=item.alt||'';caption.value=item.caption||'';
  caption.parentElement.hidden=hero;
  $('directThumb').src=hero?item.photo:item.src;
  $('photoMsg').textContent='';
  let data;
  file.onchange=async()=>{
   if(!file.files[0])return;
   photo.inert=true;busy=true;$('photoMsg').textContent='Kép optimalizálása…';
   try{data=await preparePhoto(file.files[0],!hero);$('directThumb').src=data;alt.value='';caption.value='';$('photoMsg').textContent=''}
   catch(e){$('photoMsg').textContent=e.message;file.value=''}
   finally{photo.inert=false;busy=false}
  };
  photo.oncancel=e=>{if(busy)e.preventDefault()};
  $('photoCancel').onclick=()=>photo.close();
  form.onsubmit=e=>{
   e.preventDefault();
   const key=hero?'photo':'src',old=item[key];
   if(data)item[key]=data;
   if(usage(site).bytes>limit){item[key]=old;$('photoMsg').textContent='A kép nem fér a 3 MB-os tervbe.';return}
   item.alt=alt.value;if(!hero)item.caption=caption.value;
   photo.close();refresh();
  };
  photo.showModal();
 }
 function bind(doc,plan,target){
  if(!doc)return;
  site=plan;page=target;
  $('sectionsOpen').disabled=!page;
  bindPreview(doc,page,refresh);
  doc.addEventListener('keydown',shortcut);
  if(!page){toggle.onchange=null;return}
  const setMode=toggle.onchange;
  toggle.onchange=()=>{setMode();doc.body.classList.toggle('cweEdit',toggle.checked)};
  toggle.onchange();

  function swap(host,item,hero=false){
   if(!host||!item)return;
   if(doc.defaultView.getComputedStyle(host).position==='static')host.style.position='relative';
   const b=button('↻ Képcsere',()=>{if(!busy)image(item,hero)});
   b.className='swap41';b.title=hero?'Nyitókép cseréje':item.alt||'Kép cseréje';
   host.append(b);
  }
  function editable(el,item,hero=false){
   if(!el||!item)return;
   el.classList.add('cweImage');
   const edit=e=>{
    if(!toggle.checked||busy)return;
    e.preventDefault();e.stopPropagation();image(item,hero);
   };
   el.addEventListener('click',edit,true);
   el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')edit(e)});
   const apply=toggle.onchange;
   toggle.onchange=()=>{apply();if(toggle.checked)el.tabIndex=0;else el.removeAttribute('tabindex')};
   if(toggle.checked)el.tabIndex=0;
  }
  if(page.theme){
   if(page.photo)swap(doc.querySelector('.hero.split .wrap,.hero.cover .wrap'),page,true);
   page.gallery?.forEach((item,i)=>swap(doc.getElementById('kep-'+i),item));
   editable(doc.querySelector('.hero.split .photo'),page,true);
   const cover=doc.querySelector('.hero.cover .wrap');
   if(cover)cover.addEventListener('click',e=>{if(e.target===cover&&toggle.checked)image(page,true)});
   page.gallery?.forEach((item,i)=>editable(doc.querySelector('#kep-'+i+' img'),item));
  }
  page.blocks.forEach((b,i)=>{
   const article=doc.getElementById('b'+i);if(!article)return;
   swap(article.querySelector('figure'),b.image);
   article.querySelectorAll('.piece').forEach((part,j)=>swap(part,b.kit?.items[j]?.image));
   editable(article.querySelector('figure img'),b.image);
   article.querySelectorAll('.piece').forEach((part,j)=>editable(part.querySelector('img'),b.kit?.items[j]?.image));
   const bar=tag('div','','cweBar'),handle=tag('span','⠿  '+(i+1));
   handle.title='Húzd egy másik szakaszra';
   const move=to=>{arrange(page,i,to);refresh()};
   const up=button('↑',()=>move(i-1)),down=button('↓',()=>move(i+1));
   up.disabled=i===0;down.disabled=i===page.blocks.length-1;
   up.ariaLabel='Szakasz fel';down.ariaLabel='Szakasz le';
   const copy=button('Másolás',()=>{arrange(page,i,i,true);refresh()});
   copy.disabled=page.blocks.length>=9;
   bar.append(handle,up,down,copy,button('Elrejtés',()=>{b.hidden=true;refresh()}),button('Beállítások',()=>open(i)),button('Sablon mentése',()=>$('sectionsOpen').dispatchEvent(new CustomEvent('template41',{detail:i}))));
   article.prepend(bar);
   let landing;
   function mark(e){
    landing?.classList.remove('cweDrop');
    landing=doc.elementFromPoint(e.clientX,e.clientY)?.closest('main>article[id^="b"]');
    if(landing!==article)landing?.classList.add('cweDrop');
   }
   handle.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();handle.setPointerCapture(e.pointerId);
   });
   handle.addEventListener('pointermove',e=>{
    if(!handle.hasPointerCapture(e.pointerId))return;
    if(e.clientY<45||e.clientY>doc.defaultView.innerHeight-45)doc.defaultView.scrollBy({top:e.clientY<45?-35:35,behavior:'instant'});
    mark(e);
   });
   handle.addEventListener('pointerup',e=>{
    if(!handle.hasPointerCapture(e.pointerId))return;
    mark(e);
    if(landing&&landing!==article)move(Number(landing.id.slice(1)));
   });
   handle.addEventListener('lostpointercapture',()=>{landing?.classList.remove('cweDrop');landing=null});
  });
 }
 return {bind};
}

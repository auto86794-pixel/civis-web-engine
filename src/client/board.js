import {progress} from './progress.js';
const $=id=>document.getElementById(id);
function el(type,txt='',cls=''){
 const e=document.createElement(type);e.textContent=txt;e.className=cls;return e;
}
const milestones=['Tervezés','Szerkesztés','Ügyfélbemutató','Jóváhagyás','Átadás'];
export function journey(p,event){
 const stage=progress(p,event);
 const step=({lead:0,design:p.hasPhoto||p.hasDraft?1:0,sent:2,seen:2,changes:1,approved:3,ready:4,done:4})[stage.key];
 return {...stage,step,finished:stage.key==='done'};
}
export function board(request,open,editProject,action){
 let projects=[],selected='',page=0,events=[],seq=0,rows=false,ready=false;
 const cache=new Map();
 function track(){
  const p=projects.find(x=>x.id===selected);if(!p)return;
  const event=events.find(e=>e.project===p.id),status=journey(p,event);
  for(const card of $('projectTiles').children){
   const item=projects.find(x=>x.id===card.dataset.id);
   card.classList.toggle('picked',item===p);
   card.querySelector('.tilePick').setAttribute('aria-pressed',String(item===p));
   card.querySelector('.tileStatus').textContent=ready?journey(item,events.find(e=>e.project===item.id)).title:item.status;
  }
  $('trackName').textContent=p.name;
  $('trackSteps').replaceChildren(...milestones.map((name,i)=>{
   const done=ready&&(status.finished||i<status.step);
   const item=el('li','',done?'complete':ready&&i===status.step?'present':'');
   if(ready&&i===status.step)item.setAttribute('aria-current','step');
   item.append(el('i',done?'✓':String(i+1)),el('span',name));return item;
  }));
  $('trackTask').textContent=ready?status.title+' · '+status.task:'A folyamat állapotát az ügyfélbemutatók frissítése után látod.';
  $('trackStart').onclick=()=>open(p.id);
  $('trackDetails').onclick=()=>editProject(p);
 }
 function draw(){
  const token=++seq,items=projects.slice(page*3,page*3+3),grid=$('projectTiles');
  if(!items.some(x=>x.id===selected))selected=items[0]?.id;
  grid.replaceChildren();grid.classList.toggle('compact',rows);
  $('boardPrev').disabled=page===0;$('boardNext').disabled=(page+1)*3>=projects.length;
  $('boardPage').textContent=(page+1)+' / '+Math.ceil(projects.length/3);
  $('boardPages').hidden=projects.length<=3;
  $('boardView').setAttribute('aria-pressed',String(!rows));$('boardList').setAttribute('aria-pressed',String(rows));
  const pending=[];
  function image(id,src){
   const cover=Array.from(grid.children).find(c=>c.dataset.id===id)?.querySelector('.tileCover');
   if(src&&cover){const img=el('img');img.alt='';img.src=src;cover.prepend(img)}
  }
  for(const p of items){
   const card=el('article'),site=p.details.site;
   card.dataset.id=p.id;
   const start=()=>open(p.id),cover=action(p.name+' szerkesztése',start,null,'tileCover',true);
   if(/^#[a-f0-9]{6}$/i.test(site?.ink))cover.style.backgroundColor=site.ink;
   cover.append(el('span',site?.brand||p.name));
   const info=el('div','','tileBody'),meta=el('div','','tileLine'),line=el('div','','tileLine');
   meta.append(el('small',p.domain),el('small',p.status,'tileStatus'));
   const select=action(p.name,()=>{selected=p.id;track()},null,'tilePick');select.title='Projektút · '+p.name;
   line.append(select,action('Szerkesztés · '+p.name,start,'ArrowUpRight','iconBtn',true));
   info.append(meta,line);
   if(p.hasDraft)info.append(el('small','Folytatható felhővázlat','draftLabel'));
   card.append(cover,info);grid.append(card);
   if(!rows&&p.hasPhoto&&['split','cover'].includes(site?.layout)){
    const key=p.id+':'+p.revision;
    if(cache.has(key))image(p.id,cache.get(key));else pending.push({id:p.id,revision:p.revision});
   }
  }
  track();
  if(pending.length)request('covers',{projects:pending}).then(list=>{
   if(token!==seq||!grid.isConnected)return;
   for(const {id,src} of list){
    const ref=pending.find(x=>x.id===id);if(!ref||!src)continue;
    if(cache.size>=9)cache.delete(cache.keys().next().value);
    cache.set(id+':'+ref.revision,src);image(id,src);
   }
  }).catch(()=>{if(token===seq&&grid.isConnected)$('boardNote').textContent='A borítóképek nem töltődtek be. A projektek továbbra is megnyithatók.'});
 }
 $('boardPrev').onclick=()=>{if(page){page--;draw()}};
 $('boardNext').onclick=()=>{if((page+1)*3<projects.length){page++;draw()}};
 $('boardView').onclick=()=>{rows=false;draw()};
 $('boardList').onclick=()=>{rows=true;draw()};
 return {
  render(list,id){
   seq++;projects=list;ready=false;events=[];$('workshop').hidden=!projects.length;
   if(!projects.length)return;
   if(projects.some(p=>p.id===id))selected=id;
   page=Math.max(0,Math.floor(projects.findIndex(p=>p.id===selected)/3));
   $('boardNote').textContent='A képre kattintva szerkeszthetsz, a névre kattintva megjelenik a projektút.';
   draw();
  },
  update(data){events=data;ready=true;track()}
 };
}

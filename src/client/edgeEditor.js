import {edgePreset} from './identity.js';
import {groups} from './edges.js';
import {arrange} from './visual.js';
const $=id=>document.getElementById(id);
function tag(name,text=''){const e=document.createElement(name);e.textContent=text;return e}
function button(label,fn,disabled=false){
 const b=tag('button',label);b.type='button';b.onclick=fn;b.disabled=disabled;return b;
}
function templates(site,projects,id,refresh,kind,root){
 const panel=tag('details'),name=tag('input'),pick=tag('select'),status=tag('small');
 name.maxLength=60;name.placeholder='Sablon neve';name.setAttribute('aria-label','Sablon neve');
 panel.append(tag('summary',kind==='header'?'Saját fejlécek':'Saját láblécek'));
 status.role='status';pick.add(new Option('Válassz sablont…',''));pick.setAttribute('aria-label','Mentett sablonok');
 const items=[];
 for(const p of projects){
  const own=p.id===id,source=own?site:p.details?.site;
  for(const item of source?.edges||[]){
   if(item.kind!==kind)continue;
   pick.add(new Option((own?'Saját':p.name)+' · '+item.name,items.length));
   items.push({own,item});
  }
 }
 const done=msg=>{
  refresh();root.querySelector('details').open=true;root.querySelector('[role=status]').textContent=msg+' A felhőmentéshez válaszd a Terv mentése gombot.';
 };
 const save=button('Sablon mentése',()=>{
  try{
   const item=edgePreset(kind,name.value,site.look),list=site.edges??=[];
   const index=list.findIndex(x=>x.kind===kind&&x.name.toLowerCase()===item.name.toLowerCase());
   if(index!==-1){
    if(!confirm('Frissíted a saját sablont?'))return;
    list[index]=item;
   }else{
    if(list.length>=24)throw Error('Ebben a tervben már 24 sablon van.');
    list.push(item);
   }
   done('Sablon hozzáadva.');
  }catch(e){status.textContent=e.message}
 });
 name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save.click()}};
 const use=button('Alkalmazás',()=>{
  const entry=items[pick.value];if(!entry)return;
  Object.assign(site.look,edgePreset(kind,entry.item.name,entry.item.look).look);
  done('Megjelenés alkalmazva.');
 },true);
 const remove=button('Törlés',()=>{
  const entry=items[pick.value];
  if(!entry?.own||!confirm('Törlöd a sablont? A már alkalmazott megjelenés megmarad.'))return;
  site.edges=site.edges.filter(x=>x!==entry.item);done('Sablon törölve.');
 },true);
 pick.onchange=()=>{use.disabled=!items[pick.value];remove.disabled=!items[pick.value]?.own};
 panel.append(tag('small','Csak a megjelenést menti. A célprojekt színei, menüpontjai és elérhetőségei megmaradnak.'),name,save,pick,use,remove,status);
 if(root.dataset.project===id&&root.querySelector('details')?.open)panel.open=true;
 root.dataset.project=id;
 root.replaceChildren(panel);
}
function structure(site,refresh){
 const root=$('nav42'),list=site.subpages||[],pages=list.filter(x=>x.kind==='page');
 root.replaceChildren();
 const isPage=list.length>0,entries=isPage?pages:site.blocks;
 root.append(tag('small',isPage?'Az aloldalak két szintre rendezhetők. A cikkek a Tudástárba kerülnek.':'A menü sorrendje a szakaszokat is mozgatja. Almenühöz hozz létre legalább két aloldalt.'));
 function renderEntry(item){
  const row=tag('div'),label=tag('input'),siblings=entries.filter(x=>!isPage||x.parent===item.parent),index=siblings.indexOf(item);
  row.className='navRow42'+(item.parent?' sub42':'');
  label.value=item.menu;label.maxLength=40;label.setAttribute('aria-label','Menüpont neve');
  label.oninput=()=>{
   item.menu=label.value;
   if(isPage){
    const option=Array.from($('pageChoice').options).find(o=>o.value===item.slug);
    if(option)option.textContent=(item.parent?'↳ ':'')+label.value;
    if($('pageChoice').value===item.slug){
     const f=$('pageFields').querySelector('[data-page-field=menu]');if(f)f.value=label.value;
    }
    for(const o of root.querySelectorAll('option'))if(o.value===item.slug)o.textContent='↳ '+label.value;
   }else{
    const f=$('blocks').querySelectorAll(':scope>fieldset')[entries.indexOf(item)]?.querySelector('input');if(f)f.value=label.value;
   }
  };
  function shift(delta){
   const other=siblings[index+delta];
   if(!other)return;
   if(isPage){const i=list.indexOf(item),j=list.indexOf(other);[list[i],list[j]]=[other,item]}
   else arrange(site,entries.indexOf(item),entries.indexOf(other));
   refresh();
  }
  row.append(label);
  for(const d of [-1,1]){
   const b=button(d<0?'↑':'↓',()=>shift(d),!siblings[index+d]);b.title=d<0?'Feljebb':'Lejjebb';row.append(b);
  }
  if(isPage){
   const parent=tag('select');parent.setAttribute('aria-label','Menü helye');
   parent.add(new Option('Főmenü',''));
   for(const p of pages)if(p!==item&&!p.parent)parent.add(new Option('↳ '+p.menu,p.slug));
   parent.value=item.parent||'';parent.disabled=pages.some(p=>p.parent===item.slug);
   parent.oninput=()=>{item.parent=parent.value;refresh()};row.append(parent);
  }else if(item.hidden)row.append(tag('small','Rejtett szakasz'));
  root.append(row);
 }
 for(const item of entries.filter(x=>!x.parent)){
  renderEntry(item);
  if(isPage)for(const child of pages.filter(x=>x.parent===item.slug))renderEntry(child);
 }
}
export function edgeEditor(site,projects,id,refresh){
 const header=$('optionsHeader'),footer=$('optionsFooter');
 for(const [kind,keys] of Object.entries(groups)){
  const container=kind==='header'?header:footer;
  container.replaceChildren(...keys.map(k=>$('look-'+k).parentElement));
  templates(site,projects,id,refresh,kind,$(kind==='header'?'presetsHeader':'presetsFooter'));
 }
 $('header42').insertBefore($('bookingPanel'),$('presetsHeader'));
 $('studioContact').append($('networks'));
 const hint=()=>{
  $('bookHint42').textContent=['both','booking'].includes(site.look.action)&&!site.booking?'A foglalási gombhoz kapcsold be az időpontfoglalást. Addig a kapcsolat látható.':'';
 };
 $('look-action').onchange=hint;$('bookOn').onchange=hint;hint();
 structure(site,refresh);
 $('header42').ontoggle=()=>{if($('header42').open)structure(site,refresh)};
}

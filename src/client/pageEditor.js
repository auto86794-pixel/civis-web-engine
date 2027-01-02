import {kitEditor} from './kitEditor.js';
import {formatPanel,orderPanel} from './visual.js';
import {blockTools} from './pictures.js';
import {routeOk,routes} from './pages.js';
const $=id=>document.getElementById(id);
function tag(name,text=''){const node=document.createElement(name);node.textContent=text;return node}
function button(text,fn,disabled=false){
  const el=tag('button',text);el.type='button';el.className='linkBtn';el.disabled=disabled;el.onclick=fn;return el;
}
function field(root,item,key,title,max,multi=false,after){
  const label=tag('label',title),el=tag(multi?'textarea':'input');
  el.dataset.pageField=key;el.maxLength=max;el.value=item[key];if(multi)el.rows=4;
  el.oninput=()=>{item[key]=el.value;after?.(el)};
  label.append(el);root.append(label);return el;
}
const block=()=>({menu:'1',title:'Új fejezet',body:'Ide írd a tartalmat.'});
export function pageEditor(site,selected,select,redraw,upload,library){
  const list=site.subpages??=[],picker=$('pageChoice'),panel=$('pageFields');
  const current=list.find(p=>p.slug===selected);
  picker.replaceChildren(new Option('Főoldal',''),...routes(site).map(p=>new Option((p.kind==='post'?'Cikk · ':p.parent?'↳ ':'')+p.menu,p.slug)));
  picker.value=selected;picker.onchange=()=>select(picker.value);
  const add=kind=>{
    if(list.length>=24)return;
    const name=kind==='post'?'Cikk':'Oldal';
    let i=1;while(list.some(p=>p.slug===name.toLowerCase()+'-'+i))i++;
    const slug=name.toLowerCase()+'-'+i;
    list.push({kind,slug,parent:'',menu:name+' '+i,title:'Új '+name.toLowerCase(),intro:'',seoTitle:'',description:'',indexable:false,blocks:[block()]});
    select(slug,true);
  };
  $('plusPage').onclick=()=>add('page');$('plusPost').onclick=()=>add('post');
  $('plusPage').disabled=$('plusPost').disabled=list.length>=24;
  panel.replaceChildren();
  $('homeFields').hidden=!!selected;
  if(!current){
    if(selected==='tudastar')panel.append(tag('p','A Tudástár a cikkekből automatikusan épül fel. A sorrendet a cikkeknél módosíthatod.'));
    return;
  }
  const i=list.indexOf(current);
  const update=()=>select(current.slug,true);
  const shift=j=>{[list[i],list[j]]=[list[j],current];update()};
  const row=tag('div');row.append(button('↑ Fel',()=>shift(i-1),!i),button('↓ Le',()=>shift(i+1),i===list.length-1),
    button('Törlés',()=>{
      if(!confirm('Törlöd ezt az oldalt a szerkesztett tervből?'))return;
      list.splice(i,1);for(const p of list)if(p.parent===current.slug)p.parent='';
      select('',true);
    }));
  panel.append(row);
  field(panel,current,'menu','Menüfelirat',40,false,el=>{picker.selectedOptions[0].text=el.value});
  const slugLabel=tag('label','Fájlnév .html nélkül'),slug=tag('input');
  slug.value=current.slug;slug.maxLength=60;
  slug.onchange=()=>{
    const value=slug.value.trim();
    if(value===current.slug)return;
    if(!routeOk(value)||list.some(p=>p.slug===value)){alert('Egyedi fájlnév szükséges, például rolunk vagy elso-cikk.');slug.value=current.slug;return}
    for(const p of list)if(p.parent===current.slug)p.parent=value;
    if(site.opening?.destination===current.slug+'.html')site.opening.destination=value+'.html';
    if(site.buttonUrl===current.slug+'.html')site.buttonUrl=value+'.html';
    for(const b of site.blocks)if(b.url===current.slug+'.html')b.url=value+'.html';
    current.slug=value;update();
  };
  slugLabel.append(slug);panel.append(slugLabel);
  if(current.kind==='page'){
    const label=tag('label','Menü helye'),parent=tag('select');parent.add(new Option('Főmenü',''));
    for(const p of list)if(p!==current&&!p.parent&&p.kind==='page')parent.add(new Option('Almenü · '+p.menu,p.slug));
    parent.value=current.parent;parent.disabled=list.some(p=>p.parent===current.slug);
    parent.onchange=()=>{current.parent=parent.value;update()};label.append(parent);panel.append(label);
  }
  field(panel,current,'title','Főcím',180);field(panel,current,'intro','Bevezető',1200,true);
  const seo=tag('details');seo.append(tag('summary','Aloldal SEO-beállításai'));
  field(seo,current,'seoTitle','SEO-cím',250);field(seo,current,'description','Meta leírás',1500,true);
  const flag=tag('input'),label=tag('label');label.className='switch';flag.type='checkbox';flag.checked=current.indexable;
  flag.oninput=()=>current.indexable=flag.checked;label.append(flag,'Indexelhető nyilvános exportban');seo.append(label);
  const meta=library.find(m=>['/'+current.slug,'/'+current.slug+'/','/'+current.slug+'.html'].includes(m.path));
  if(meta)seo.append(button('SEO-adatok átvétele',()=>{current.seoTitle=meta.title;current.description=meta.description;current.indexable=meta.indexable;update()}));
  panel.append(seo);
  orderPanel(panel,current,update);
  current.blocks.forEach((b,j)=>{
    b.menu=String(j+1);
    const box=tag('fieldset');box.append(tag('legend','Blokk '+(j+1)));
    field(box,b,'title','Cím',120);field(box,b,'body','Szöveg',6000,true);
    formatPanel(box,current,j,update);
    if(b.kit)kitEditor(box,b,redraw,upload);else blockTools(box,b,upload,redraw);
    const swap=k=>{[current.blocks[j],current.blocks[k]]=[current.blocks[k],b];update()};
    box.append(button('Fel',()=>swap(j-1),!j),button('Le',()=>swap(j+1),j===current.blocks.length-1),
      button('Törlés',()=>{if(confirm('Törlöd a blokkot?')){current.blocks.splice(j,1);update()}},current.blocks.length===1));
    panel.append(box);
  });
  panel.append(button('+ Új tartalmi blokk',()=>{current.blocks.push(block());update()},current.blocks.length>=9));
}

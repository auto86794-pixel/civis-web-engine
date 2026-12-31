import {palettes,choices,defaults,applyStyle,snapshot} from './identity.js';
import {themes} from './site.js';
const $=id=>document.getElementById(id);
function tag(name,text='',cls=''){
 const e=document.createElement(name);e.textContent=text;e.className=cls;return e;
}
function swatch(colors){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 100 19');svg.setAttribute('aria-hidden','true');
 colors.forEach((value,i)=>{
   const rect=document.createElementNS(svg.namespaceURI,'rect');
   rect.setAttribute('x',String([0,47,74][i]));rect.setAttribute('width',String(i===0?47:27));
   rect.setAttribute('height','19');rect.setAttribute('fill',value);svg.append(rect);
 });
 return svg;
}
export function identityEditor(site,projects,id,refresh){
 const panel=$('lookOptions'),grid=$('paletteGrid'),select=$('savedLooks'),status=$('lookStatus');
 const look=site.look??=defaults();
 panel.replaceChildren();grid.replaceChildren();status.textContent='';
 for(const [name,ink,accent,paper] of palettes){
   const b=tag('button','','palette');b.type='button';
   b.append(swatch([ink,accent,paper]),tag('span',name));
   b.setAttribute('aria-pressed',String(site.ink===ink&&site.accent===accent&&site.paper===paper));
   b.onclick=()=>{Object.assign(site,{ink,accent,paper});refresh()};
   grid.append(b);
 }
 for(const [key,[title,opts]] of Object.entries(choices)){
   const label=tag('label',title),el=tag('select');el.id='look-'+key;
   for(const [value,name] of Object.entries(opts))el.add(new Option(name,value));
   el.value=look[key];el.oninput=()=>look[key]=el.value;
   label.append(el);panel.append(label);
 }
 for(const [key,title] of [['sticky','Rögzített fejléc'],['mobile','Hamburger menü mobilon']]){
   const label=tag('label',title,'switch'),el=tag('input');el.type='checkbox';el.id='look-'+key;
   el.checked=look[key];el.oninput=()=>look[key]=el.checked;
   label.prepend(el);panel.append(label);
 }
 $('lookReset').onclick=()=>{
   Object.assign(site,themes[site.theme]);site.look=defaults();refresh();
   status.textContent='A sablon arculata visszaállt.';
 };
 const entries=[];
 select.replaceChildren(new Option('Válassz arculatot…',''));
 for(const project of projects){
   const own=project.id===id,source=own?site:project.details?.site;
   if(!source?.styles?.length)continue;
   const group=tag('optgroup');group.label=own?'Aktuális projekt':project.name;
   source.styles.forEach((item,index)=>{
     group.append(new Option(item.name,String(entries.length)));
     entries.push({item,index,own});
   });
   select.append(group);
 }
 const selected=()=>select.value===''?null:entries[Number(select.value)];
 select.onchange=()=>{
   const entry=selected(),preview=$('savedPreview');
   preview.replaceChildren();
   if(entry){
     const x=entry.item;
     preview.append(swatch([x.ink,x.accent,x.paper]),tag('small',choices.pair[1][x.look.pair]));
   }
   $('useLook').disabled=!entry;$('removeLook').hidden=!entry?.own;
 };
 select.onchange();
 $('lookName').value='';
 $('keepLook').onclick=()=>{
   try{
     const item=snapshot(site,$('lookName').value);
     const styles=site.styles??=[];
     const index=styles.findIndex(x=>x.name.toLocaleLowerCase('hu')===item.name.toLocaleLowerCase('hu'));
     if(index>=0){
       if(!confirm('Frissíted a meglévő arculatot ebben a tervben?'))return;
       styles[index]=item;
     }else{
       if(styles.length>=12)throw Error('Már 12 arculatot tárolsz ebben a tervben.');
       styles.push(item);
     }
     refresh();status.textContent='A listához adva. A felhőmentéshez kattints a Terv mentése gombra.';
   }catch(err){status.textContent=err.message}
 };
 $('lookName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('keepLook').click()}};
 $('useLook').onclick=()=>{
   const entry=selected();if(!entry)return;
   applyStyle(site,entry.item);refresh();
   status.textContent='Alkalmazva · '+entry.item.name;
 };
 $('removeLook').onclick=()=>{
   const entry=selected();
   if(entry?.own&&confirm('Eltávolítod a listából? A már alkalmazott megjelenés változatlan marad.')){
     site.styles.splice(entry.index,1);refresh();
   }
 };
}

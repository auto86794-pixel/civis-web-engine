import {variants,split,heroPreset,movieType,movieLimit} from './opening.js';
import {preparePhoto} from './hero.js';
import {usage,limit} from './media.js';
const $=id=>document.getElementById(id);
function tag(t,text=''){const e=document.createElement(t);e.textContent=text;return e}
function button(label,fn){
 const b=tag('button',label);b.type='button';b.onclick=fn;return b;
}
export async function uploadOpening(site,key,files){
 if(!files.length)return;
 const v={...site.opening};
 if(key==='video'){
  const file=files[0];
  if(!['video/mp4','video/webm'].includes(file.type)||file.size>movieLimit)throw Error('Legfeljebb 1,4 MB-os MP4 vagy WebM videót válassz.');
  v.video=await new Promise((ok,no)=>{const reader=new FileReader();reader.onerror=()=>no(Error('Nem olvasható videó.'));reader.onload=()=>ok(reader.result);reader.readAsDataURL(file)});
  movieType(v.video);
  await new Promise((ok,no)=>{
   const video=tag('video');video.muted=true;
   const finish=valid=>{clearTimeout(timer);video.onloadeddata=null;video.onerror=null;video.removeAttribute('src');video.load();valid?ok():no(Error('A böngésző nem tudta lejátszani a videót.'))};
   const timer=setTimeout(()=>finish(false),12000);video.onloadeddata=()=>finish(!!video.videoWidth);video.onerror=()=>finish(false);video.src=v.video;video.load();
  });
  v.mode='movie';
 }else if(key==='mobile')v.mobile=await preparePhoto(files[0],true);
 else{
  v.slides=[...v.slides||[]];
  if(v.slides.length+files.length>3)throw Error('Legfeljebb három további képet válassz.');
  for(const file of files)v.slides.push(await preparePhoto(file,true));
  v.mode='slider';
 }
 if(usage({...site,opening:v}).bytes>limit)throw Error('A terv meghaladná a 3 MB-ot. Válassz kisebb fájlt vagy törölj egy korábbit.');
 site.opening=v;
}
export function openingEditor(s,projects,id,refresh,upload){
 const panel=$('opening43'),assets=$('assets43'),store=$('presets43');
 const read=()=>s.opening||{},write=()=>s.opening??={};
 panel.replaceChildren();assets.replaceChildren();store.replaceChildren();
 function select(key,label,options,root=panel){
  const box=tag('label',label),el=tag('select');el.id='opening-'+key;
  for(const [k,text] of Object.entries(options))el.add(new Option(text,k));
  el.value=read()[key]??({speed:5,mode:'still',height:0}[key]??'base');
  el.oninput=()=>{
   const v=write();v[key]=['height','speed'].includes(key)?Number(el.value):el.value;
   if(key==='variant'){
    if(el.value!=='base'){
     s.layout=split(el.value)?'split':'cover';delete s.heroCenter;
     if(s.visual){delete s.visual.align;delete s.visual.order}
    }
    refresh();
   }
  };
  box.append(el);root.append(box);
 }
 select('variant','Nyitóképernyő stílusa',{base:'Eredeti elrendezés',...variants});
 select('height','Legkisebb magasság',{0:'Sablon szerint',420:'420 px',540:'540 px',680:'680 px',820:'820 px',100:'Teljes képernyő'});
 select('overlay','Képfedés teljes háttérnél',{base:'Alapérték',veil:'Egyenletes fátyol',fade:'Oldalsó színátmenet',rise:'Alulról sötétedő'});
 select('motion','Megjelenés',{base:'Animáció nélkül',soft:'Áttűnés',lift:'Finom emelkedés',zoom:'Közelítés'});
 panel.append(tag('small','A fedés erősségét a Vizuális beállítások alatt módosíthatod. A képes stílushoz nyitókép szükséges.'));
 for(const [key,label,max] of [['second','Második gomb felirata',60],['destination','Második gomb célja',600]]){
  const input=$('open-'+key);input.value=read()[key]||'';input.maxLength=max;input.oninput=()=>write()[key]=input.value;
 }
 select('mode','Lejátszás',{still:'Állókép',slider:'Automatikus képváltás',movie:'Néma háttérvideó'},assets);
 select('speed','Képváltás ideje',{3:'3 mp',5:'5 mp',8:'8 mp',12:'12 mp'},assets);
 assets.append(tag('small','Az első kép a nyitókép. Külön mobilkép esetén 700 px-ig ez az állókép jelenik meg a lejátszás helyén.'));
 function picker(key,title){
  const label=tag('label',title),el=tag('input');el.type='file';el.id='asset-'+key;
  el.multiple=key==='slides';el.accept=key==='video'?'video/mp4,video/webm':'image/jpeg,image/png,image/webp';
  el.onchange=()=>{const files=Array.from(el.files);el.value='';upload(key,files)};
  label.append(el);assets.append(label);
 }
 function pic(src,remove,shift){
  const row=tag('div'),img=tag('img');row.className='pic43';img.src=src;img.alt='';
  row.append(img);if(shift)row.append(button('↑ Előre',shift));row.append(button('Törlés',remove));assets.append(row);
 }
 const v=read();
 picker('slides','További képek · legfeljebb 3');
 (v.slides||[]).forEach((src,i)=>pic(src,()=>{
  v.slides.splice(i,1);if(!v.slides.length&&v.mode==='slider')v.mode='still';refresh();
 },i?()=>{[v.slides[i-1],v.slides[i]]=[v.slides[i],v.slides[i-1]];refresh()}:null));
 picker('mobile','Külön mobilkép');
 if(v.mobile)pic(v.mobile,()=>{delete v.mobile;refresh()});
 picker('video','Videó · MP4 vagy WebM · max. 1,4 MB');
 assets.append(tag('small','Használj hang nélküli klipet. A fájl változatlanul kerül a ZIP-be, a lejátszás némítva indul. A teljes terv legfeljebb 3 MB lehet.'));
 if(v.video)assets.append(button('Videó törlése · '+Math.round(v.video.length*.75/1000)+' kB',()=>{delete v.video;if(v.mode==='movie')v.mode='still';refresh()}));
 const name=tag('input'),pick=tag('select'),entries=[];
 name.placeholder='Sablon neve';name.maxLength=60;name.setAttribute('aria-label','Nyitósablon neve');
 pick.add(new Option('Válassz sablont…',''));pick.setAttribute('aria-label','Mentett nyitósablonok');
 for(const p of projects){
  const own=p.id===id;
  for(const item of (own?s:p.details?.site)?.heroPresets||[]){
   pick.add(new Option((own?'Saját':p.name)+' · '+item.name,entries.length));entries.push({own,item});
  }
 }
 const save=button('Sablon mentése',()=>{
  try{
   const item=heroPreset(name.value,s),list=s.heroPresets??=[];
   const index=list.findIndex(x=>x.name.toLowerCase()===item.name.toLowerCase());
   if(index>=0){if(!confirm('Frissíted a meglévő nyitósablont?'))return;list[index]=item}
   else{if(list.length>=12)throw Error('Legfeljebb 12 nyitósablon menthető.');list.push(item)}
   refresh();$('presetMsg43').textContent='Hozzáadva. A felhőmentéshez mentsd a tervet is.';
  }catch(e){$('presetMsg43').textContent=e.message}
 });
 name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save.click()}};
 const use=button('Alkalmazás',()=>{
  const entry=entries[pick.value];if(!entry)return;
  const item=heroPreset(entry.item.name,entry.item);
  s.layout=item.layout;s.heroCenter=item.heroCenter;
  if(item.visual)s.visual=item.visual;else delete s.visual;
  for(const k of ['variant','height','overlay','motion','speed'])delete write()[k];
  Object.assign(write(),item.opening);refresh();
 });
 const remove=button('Törlés',()=>{
  const entry=entries[pick.value];if(!entry?.own||!confirm('Törlöd a sablont?'))return;
  s.heroPresets=s.heroPresets.filter(x=>x!==entry.item);refresh();
 });
 pick.onchange=()=>{use.disabled=!entries[pick.value];remove.disabled=!entries[pick.value]?.own};pick.onchange();
 store.append(tag('small','Az elrendezés és a stílus átvihető. A képek, a videó, a szövegek és a linkek a célprojektből maradnak.'),name,save,pick,use,remove);
 $('presetMsg43').textContent='';
}

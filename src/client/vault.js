import {folders,normalizeSearch,pageSize} from './mediaFolders.js';
import {photoSet} from './photoSets.js';
import {preparePhoto} from './hero.js';
const $=key=>document.getElementById('vault'+key);
const size=n=>n<1048576?Math.ceil(n/1024)+' KB':(n/1048576).toFixed(2).replace('.',',')+' MB';
function button(label,fn,cls='outline'){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.onclick=fn;return b;
}
const attrs=({name,alt,folder,tags,favorite})=>({name,alt,folder,tags,favorite});
async function thumbnail(src){
 const img=new Image();img.src=src;await img.decode();
 const canvas=document.createElement('canvas');
 for(const edge of [320,240,160]){
  const scale=Math.min(1,edge/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  const thumb=canvas.toDataURL('image/jpeg',.74);if(thumb.length<53355)return thumb;
 }
 throw Error('A bélyegkép túl nagy.');
}
async function sampleSource(path){
 const r=await fetch(path,{credentials:'same-origin'});
 if(!r.ok)throw Error('Nem tölthető be a mintakép.');
 const bytes=new Uint8Array(await r.arrayBuffer());
 if(bytes.length>79480||bytes[0]!==255||bytes[1]!==216)throw Error('Érvénytelen mintakép.');
 return 'data:image/jpeg;base64,'+btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''));
}
export function mediaVault(request){
 const dlg=$(''),grid=$('Grid'),msg=$('Message'),query=$('Search'),folder=$('Folder');
 const api=(cmd,data={})=>request('mediaLibrary',{cmd,...data});
 let mode='Mine',page=0,token=0,timer,busy=false,current,insert,destination,industry;
 const samples=Object.keys(folders).filter(k=>k!=='other').flatMap(k=>photoSet(k).map((a,i)=>({
  name:folders[k]+' · '+(i+1),folder:k,alt:a.alt,tags:'mintakép',thumb:a.src,sample:true
 })));
 for(const [key,name] of Object.entries(folders))for(const e of [folder,$('Category')])e.add(new Option(name,key));
 const say=t=>msg.textContent=t;
 const error=e=>say(e instanceof DOMException?'Nem sikerült feldolgozni a képet.':e.message);
 function cancel(){clearTimeout(timer);token++}
 function close(){if(!busy)dlg.close()}
 dlg.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 $('Close').onclick=close;
 dlg.onclose=()=>{cancel();current=null;insert=null;grid.replaceChildren();$('Apply').replaceChildren();$('Preview').removeAttribute('src');$('Form').reset()};
 async function run(fn){
  if(busy)return;
  cancel();busy=true;dlg.inert=true;say('Feldolgozás…');
  try{await fn()}catch(e){error(e)}
  finally{busy=false;dlg.inert=false}
 }
 function card(a){
  const node=document.createElement('article');
  const pick=button('',()=>run(async()=>{
   const data=a.sample?{...a,src:await sampleSource(a.thumb)}:await api('get',{id:a.id});
   inspect(data);
  }),'vaultPick');
  const img=new Image();img.src=a.thumb;img.alt=a.alt;img.loading='lazy';
  const name=document.createElement('strong'),meta=document.createElement('small');
  name.textContent=a.name;meta.textContent=folders[a.folder]+(a.sample?' · Minta':' · '+size(a.bytes));
  pick.append(img,name,meta);node.append(pick);
  if(!a.sample){
   const fav=button(a.favorite?'★':'☆',()=>run(async()=>{
    await api('update',{id:a.id,revision:a.revision,...attrs(a),favorite:!a.favorite});
    await list(a.favorite?'Kivetted a kedvencek közül.':'Kedvencekhez adva.');
   }),'vaultStar');
   fav.setAttribute('aria-pressed',String(a.favorite));fav.setAttribute('aria-label','Kedvenc · '+a.name);node.append(fav);
  }
  grid.append(node);
 }
 async function list(note=''){
  cancel();const seq=token;
  current=null;$('Detail').hidden=true;$('List').hidden=false;
  $('Preview').removeAttribute('src');$('Apply').replaceChildren();
  for(const key of ['Mine','Stars','Samples'])$(key).setAttribute('aria-pressed',String(key===mode));
  const q=query.value.trim(),key=folder.value;
  grid.replaceChildren();$('Pager').hidden=true;$('Count').textContent='Betöltés…';$('Usage').textContent='';
  $('Help').textContent=mode==='Samples'?'32 MI-illusztráció. Saját referenciához használj valódi fotót. A mintát megnyitva elmentheted a közös képtárba.':
   'Csak az adminisztrátor látja. A projektbe illesztett másolat a képtár módosítása után is megmarad.';
  say(note);
  try{
   let rows,count;
   if(mode==='Samples'){
    const filtered=samples.filter(a=>(!key||key===a.folder)&&normalizeSearch(a.name+' '+a.alt+' '+a.tags).includes(normalizeSearch(q)));
    count=filtered.length;rows=filtered.slice(page*pageSize,(page+1)*pageSize);
    $('Usage').textContent='A minták nem foglalnak helyet az adatbázisban.';
   }else{
    const result=await api('list',{folder:key,q,favorite:mode==='Stars',page});
    if(seq!==token)return;
    page=result.page;rows=result.items;count=result.count;
    $('Usage').textContent='Közös képtár · '+result.total+' fotó · '+size(result.bytes)+' képekkel és bélyegképekkel';
   }
   $('Count').textContent=count+' találat';
   rows.forEach(card);
   if(!count){
    const empty=document.createElement('div');empty.className='vaultEmpty';
    empty.textContent=q||key?'Nincs találat. Próbálj másik szót vagy mappát.':mode==='Stars'?'A csillaggal megjelölt fotók itt jelennek meg.':'Tölts fel képeket, vagy válassz a 32 mintából.';
    if(mode==='Mine')empty.append(button('Mintaképek megnyitása',()=>$('Samples').click()));
    grid.append(empty);
   }
   $('Pager').hidden=count<=pageSize;$('Prev').disabled=!page;$('Next').disabled=(page+1)*pageSize>=count;
   $('Page').textContent=(page+1)+' / '+Math.ceil(count/pageSize);
  }catch(e){if(seq===token){$('Count').textContent='Nem tölthető be a képtár.';error(e)}}
 }
 function inspect(a){
  current=a;cancel();$('Detail').hidden=false;$('List').hidden=true;dlg.scrollTop=0;say('');
  $('Heading').textContent=a.id?'Kép adatai':'Új közös kép';
  $('Name').value=a.name.slice(0,90);$('Alt').value=a.alt||'';$('Category').value=a.folder||industry;
  $('Tags').value=a.tags||'';$('Favorite').checked=!!a.favorite;
  $('Save').textContent=a.id?'Módosítások mentése':'Mentés a közös képtárba';
  $('Remove').hidden=!a.id;
  const img=$('Preview');img.alt=a.alt||'Kép előnézete';
  $('Info').textContent='';
  img.onload=()=>{$('Info').textContent=img.naturalWidth+' × '+img.naturalHeight+' px · '+size(a.bytes||Math.floor((a.src.length-23)*.75))+' · JPEG'};
  img.src=a.src;
  const apply=$('Apply');apply.replaceChildren();
  if(insert){
   const add=(title,dest)=>apply.append(button(title,()=>run(async()=>{
    await insert({...a,alt:$('Alt').value.trim(),name:$('Name').value.trim()||a.name},dest);
    dlg.close();
   }),'mainBtn'));
   if(destination!=null)add('Beillesztés a kijelölt helyre',destination);
   else{add('Nyitóképnek','hero');add('Galériába','gallery')}
   const note=document.createElement('small');note.textContent='Beillesztéskor másolat készül. A közös kép adatait külön mentheted.';apply.append(note);
  }
 }
 const saveNew=async a=>api('save',{...attrs(a),src:a.src,thumb:await thumbnail(a.src)});
 function reset(){page=0;query.value='';folder.value=''}
 function show(modeNew='Mine'){mode=modeNew;reset();dlg.scrollTop=0;return list()}
 for(const k of ['Mine','Stars','Samples'])$(k).onclick=()=>show(k);
 $('Reset').onclick=()=>show(mode);
 $('Back').onclick=()=>list();
 $('Prev').onclick=()=>{page--;dlg.scrollTop=0;list()};
 $('Next').onclick=()=>{page++;dlg.scrollTop=0;list()};
 query.oninput=()=>{cancel();page=0;timer=setTimeout(()=>list(),260)};
 folder.onchange=()=>{page=0;list()};
 $('Form').onsubmit=e=>{
  e.preventDefault();run(async()=>{
   const a={name:$('Name').value.trim(),alt:$('Alt').value.trim(),folder:$('Category').value,tags:$('Tags').value.trim(),favorite:$('Favorite').checked};
   if(current.id)await api('update',{...a,id:current.id,revision:current.revision});
   else{await saveNew({...a,src:current.src});mode='Mine';reset()}
   await list('A kép adatait elmentettük.');
  });
 };
 $('Remove').onclick=()=>{
  if(!current?.id||!confirm('Törlöd a közös képtárból? A tervekben használt másolatok megmaradnak.'))return;
  run(async()=>{await api('remove',{id:current.id,revision:current.revision});await list('A közös képet töröltük.')});
 };
 $('Upload').onclick=()=>$('File').click();
 $('File').onchange=e=>{
  const files=[...e.target.files];e.target.value='';if(!files.length)return;
  const category=folder.value||industry;
  if(files.length>1&&!confirm(files.length+' kép optimalizálása és mentése a közös képtárba. Mappa – '+folders[category]+'. Folytatod?'))return;
  run(async()=>{
   let saved=0,failed=[];
   for(const file of files){
    say('Optimalizálás · '+(saved+failed.length+1)+' / '+files.length);
    try{
     const a={name:file.name.replace(/[\x00-\x1f]/g,' ').trim().slice(0,90)||'Fotó',src:await preparePhoto(file),folder:category,alt:'',tags:'',favorite:false};
     if(files.length===1){inspect(a);return}
     await saveNew(a);saved++;
    }catch(err){
     if(files.length===1||err.status===401)throw err;
     failed.push(file.name+' – '+err.message);
    }
   }
   mode='Mine';reset();await list(saved+' kép elmentve.'+(failed.length?' Kimaradt '+failed.length+' kép. '+failed.slice(0,3).join(' · '):''));
  });
 };
 function open({item,apply,target,key}={}){
  insert=apply;destination=target;industry=Object.hasOwn(folders,key)?key:'other';
  dlg.showModal();mode='Mine';reset();
  if(item)inspect(item);else list();
 }
 $('Open').onclick=()=>open();
 return open;
}

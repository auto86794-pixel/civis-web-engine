import {sectors} from './industries.js';
import {generate,defaultIntro} from './wizardData.js';
import {industryArt} from './industryArt.js';
import {files} from './render.js';
import {bindMenu} from './navigation.js';

const $=id=>document.getElementById('wiz'+id);
export function wizardDesk(save){
 const dlg=document.getElementById('wizardDialog'),form=document.getElementById('wizardForm'),frame=$('Frame'),rows=$('Rows');
 const steps=[...form.querySelectorAll('section')],error=form.querySelector('.error');
 const drafts=new Map();
 let step,key,logo,upload=0,pending,data,url;
 function problem(msg){
   error.textContent=msg;error.hidden=!msg;
   if(msg)error.scrollIntoView({block:'nearest'});
 }
 function clear(){
   frame.onload=null;frame.removeAttribute('srcdoc');
   if(url)URL.revokeObjectURL(url);
   url=null;
 }
 function draw(route=''){
   const f=files(data.projects[0].details.site,data.pages[0],true,route);
   if(url)URL.revokeObjectURL(url);
   url=URL.createObjectURL(new Blob([f['style.css']],{type:'text/css'}));
   frame.onload=()=>{
     const doc=frame.contentDocument;
     if(!doc)return;
     bindMenu(doc);
     doc.addEventListener('click',e=>{
       const a=e.target.closest('a');
       if(!a)return;
       if(a.hasAttribute('data-route')){e.preventDefault();draw(a.dataset.route)}
       else if(!a.getAttribute('href')?.startsWith('#'))e.preventDefault();
     });
   };
   frame.srcdoc=f['index.html'].replace('href="style.css"','href="'+url+'"');
 }
 function show(i){
   if(i!==4)clear();
   problem('');step=i;
   steps.forEach((s,j)=>s.hidden=j!==i);
   [...$('Progress').children].forEach((el,j)=>el.setAttribute('aria-current',j===i?'step':'false'));
   $('Next').textContent=i===4?'Új projekt mentése':'Tovább →';
   $('Back').hidden=!i;dlg.scrollTop=0;
 }
 function count(){
   $('Add').disabled=rows.children.length>=6;
   for(const btn of rows.querySelectorAll('button'))btn.disabled=rows.children.length===1;
 }
 function add({name='',text=''}={}){
   const el=document.createElement('div');
   el.innerHTML='<label>Szolgáltatás<input required maxlength="40"></label><label>Leírás<textarea rows="2" required maxlength="300"></textarea></label><button type="button" class="linkBtn">Törlés</button>';
   el.querySelector('input').value=name;el.querySelector('textarea').value=text;
   el.querySelector('button').onclick=()=>{el.remove();count()};
   rows.append(el);count();
 }
 function read(){
   const fields=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
   return {...fields,brand:fields.company,key,logo,services:[...rows.children].map(el=>({
    name:el.querySelector('input').value.trim(),text:el.querySelector('textarea').value.trim()}))};
 }
 for(const d of sectors){
   const card=document.createElement('button');card.type='button';card.className='sectorCard';card.dataset.key=d.key;
   card.innerHTML='<span class="sectorArt"><b>'+d.brand+'</b>'+industryArt(d.key)+'</span><span class="sectorCaption">'+d.name+'</span>';
   card.onclick=()=>{
     key=d.key;
     for(const el of $('Grid').children)el.setAttribute('aria-pressed',String(el===card));
     problem('');
   };
   $('Grid').append(card);
 }
 $('Add').onclick=()=>{add();rows.lastChild.querySelector('input').focus()};
 $('Back').onclick=()=>{if(step===2)drafts.set(key,read());show(step-1)};
 $('Mobile').onchange=()=>frame.className=$('Mobile').checked?'narrow':'';
 $('Remove').onclick=()=>{upload++;pending=false;logo='';$('Logo').value='';$('Remove').hidden=true;problem('')};
 $('Logo').onchange=async e=>{
   const token=++upload,file=e.target.files[0];pending=true;logo='';$('Remove').hidden=true;problem('');
   try{
     if(!file)return;
     if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8000000)throw Error();
     const img=await createImageBitmap(file);
     try{
       if(token!==upload)return;
       const c=document.createElement('canvas'),k=Math.min(1,180/img.width,120/img.height);
       c.width=Math.max(1,Math.round(k*img.width));c.height=Math.max(1,Math.round(k*img.height));
       c.getContext('2d').drawImage(img,0,0,c.width,c.height);
       logo=c.toDataURL();$('Remove').hidden=false;problem('');
     }finally{img.close()}
   }catch{if(token===upload){$('Logo').value='';problem('Válassz érvényes, legfeljebb 8 MB-os PNG-, JPEG- vagy WebP-képet.')}}
   finally{if(token===upload)pending=false}
 };
 document.getElementById('wizardOpen').onclick=()=>{
   form.reset();drafts.clear();rows.replaceChildren();key='';frame.className='';data=null;
   for(const el of $('Grid').children)el.setAttribute('aria-pressed','false');
   $('Remove').onclick();show(0);dlg.showModal();form.elements.company.focus();
 };
 dlg.onclose=()=>{upload++;clear();data=null;drafts.clear()};
 form.onsubmit=e=>{
   e.preventDefault();
   try{
     if(step===4){save(data,form);return}
     for(const el of steps[step].querySelectorAll('input,textarea')){
       if(el.required&&!el.value.trim())el.value='';
       if(!el.checkValidity()){el.closest('details')?.setAttribute('open','');el.reportValidity();return}
     }
     if(step===1){
       if(!key)throw Error('Válassz egy iparágat.');
       const d=sectors.find(x=>x.key===key);
       const draft=drafts.get(key)??{headline:d.title,intro:defaultIntro(d),
        services:d.services.map(([,name,text])=>({name,text}))};
       form.elements.headline.value=draft.headline;form.elements.intro.value=draft.intro;
       rows.replaceChildren();draft.services.forEach(add);
     }
     if(step===3){
       if(pending)throw Error('A logó feldolgozása még tart.');
       const input=read();
       if(input.email&&!/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(input.email))throw Error('Ellenőrizd az e-mail-címet.');
       data=generate(input,crypto.randomUUID());
       $('Name').textContent=data.projects[0].domain;
       $('SEO').textContent=data.pages[0].title;$('Desc').textContent=data.pages[0].description;
       $('Note').textContent=(!input.email&&!input.phone?'Hiányzik az e-mail és a telefon. ':'')+'A mentés új felhőprojektet hoz létre. Az oldal és az ügyféllink nem lesz nyilvános.';
       draw();
     }
     show(step+1);
   }catch(err){problem(err.message)}
 };
}

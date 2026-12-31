import {sectors,industrySite,starter} from './industries.js';
import {industryArt} from './industryArt.js';
import {files} from './render.js';
import {bindMenu} from './navigation.js';
const $=id=>document.getElementById(id);
export function sectorDesk(save){
 const dlg=$('industryDialog'),form=$('industryForm'),grid=$('sectorGrid'),frame=$('sectorPreview');
 const brand=$('sectorBrand'),email=$('sectorEmail'),domain=$('sectorDomain'),mobile=$('sectorMobile');
 let selected,url,route='',timer;
 function clear(){
   clearTimeout(timer);
   frame.onload=null;frame.removeAttribute('srcdoc');
   if(url)URL.revokeObjectURL(url);
   url=null;
 }
 function browse(){
   clear();selected=null;
   $('sectorBrowse').hidden=false;$('sectorDetail').hidden=true;
   brand.disabled=email.disabled=domain.disabled=true;
   dlg.scrollTop=0;
 }
 function draw(){
   clearTimeout(timer);
   if(!selected)return;
   const site=industrySite(selected.key,brand.value,email.value&&email.validity.valid&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)?email.value:'');
   const f=files(site,{},true,route);
   if(url)URL.revokeObjectURL(url);
   url=URL.createObjectURL(new Blob([f['style.css']],{type:'text/css'}));
   frame.onload=()=>{
     const doc=frame.contentDocument;
     if(!doc)return;
     bindMenu(doc);
     doc.addEventListener('click',e=>{
       const a=e.target.closest('a[data-route]');
       if(a){e.preventDefault();route=a.dataset.route;draw()}
     });
   };
   frame.srcdoc=f['index.html'].replace('href="style.css"','href="'+url+'"');
 }
 function show(d){
   selected=d;route='';brand.disabled=email.disabled=domain.disabled=false;
   brand.value=d.brand;domain.value='';email.value='';mobile.checked=false;frame.className='';
   $('sectorBrowse').hidden=true;$('sectorDetail').hidden=false;
   $('sectorHeading').textContent=d.name;
   $('sectorPages').textContent='Főoldal · Szolgáltatások · '+d.services.map(x=>x[1]).join(' · ')+' · Rólunk · Tudástár · Cikk';
   form.querySelector('.error').hidden=true;
   dlg.scrollTop=0;draw();
 }
 grid.replaceChildren();
 for(const d of sectors){
   const el=document.createElement('button');el.type='button';el.className='sectorCard';el.dataset.key=d.key;
   // Only built-in template constants are rendered in these cards.
   el.innerHTML='<span class="sectorArt"><b>'+d.brand+'</b>'+industryArt(d.key)+'</span><span class="sectorCaption">'+d.name+'<span aria-hidden="true">→</span></span>';
   el.onclick=()=>show(d);grid.append(el);
 }
 $('industryOpen').onclick=()=>{browse();dlg.showModal()};
 $('sectorBack').onclick=browse;
 dlg.onclose=clear;
 for(const el of [brand,email])el.oninput=()=>{clearTimeout(timer);timer=setTimeout(draw,250)};
 mobile.onchange=()=>frame.className=mobile.checked?'narrow':'';
 form.onsubmit=e=>{
   e.preventDefault();if(!selected)return;
   const error=form.querySelector('.error');
   try{
     if(!brand.value.trim())throw Error('Add meg a projekt nevét.');
     if(email.value&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value))throw Error('Adj meg teljes e-mail-címet.');
     save(starter(selected.key,brand.value,domain.value,email.value,crypto.randomUUID()),form);
   }catch(err){error.textContent=err.message;error.hidden=false}
 };
}

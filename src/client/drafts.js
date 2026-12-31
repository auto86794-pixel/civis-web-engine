import {pack} from './media.js';
import {validate} from './site.js';

// Each editor instance owns at most one write in flight. A stale tab cannot replace another tab's draft.
export function draftSession(project,request,site,display){
 const base={id:project.id,revision:project.revision};
 let token=null,timeout,pending,disposed=false,sequence=0,saved=-1,blocked=false;
 const send=(cmd,extra={})=>request('working',{...base,cmd,token,...extra});
 function status(msg,bad=false){if(!disposed)display(msg,bad)}
 function schedule(){
   clearTimeout(timeout);
   if(!disposed&&!blocked)timeout=setTimeout(store,2000);
 }
 async function store(){
   if(disposed||blocked||pending||saved===sequence)return;
   let plan;
   try{plan=pack(validate(site()))}catch(e){status('A vázlat nem menthető. '+e.message,true);return}
   const version=sequence;
   status('Vázlat mentése…');
   pending=send('store',{site:plan}).then(result=>{
     token=result.token;project.hasDraft=true;saved=version;
     if(sequence===version)status('Felhővázlat · '+new Date(result.savedAt).toLocaleTimeString('hu-HU')+' · A verzió még nem változott.');
   }).catch(e=>{
     blocked=e.status===409;
     status('A mentés nem sikerült. '+e.message,true);
   }).finally(()=>{
     pending=null;
     if(sequence!==version)schedule();
   });
   await pending;
 }
 return {
   get safe(){return saved===sequence&&!blocked},
   get writing(){return !!pending},
   async read(){
     const {draft}=await send('read');
     token=draft?.token||null;project.hasDraft=!!draft;
     return draft;
   },
   restored(){saved=sequence;status('A vázlat betöltve. A Terv mentése új verziót készít.')},
   async drop(){
     await send('drop');token=null;project.hasDraft=false;
   },
   change(){
     sequence++;
     if(blocked){status('Ütközés. Másik ablakban változott a terv. Frissítés előtt ments kézi ZIP-et.',true);return}
     status('Módosítva · automatikus mentésre vár');schedule();
   },
   async beforeSave(){
     clearTimeout(timeout);
     if(pending)await pending;
     clearTimeout(timeout);
     if(blocked||disposed)throw Error('A terv máshol megváltozott. A felhőpéldányt megőriztük.');
     return token;
   },
   retry:store,
   close(){disposed=true;clearTimeout(timeout)}
 };
}

export const stages=[
 ['lead','Új érdeklődő','Egyeztesd az igényeket és a határidőt.'],
 ['design','Tervezés alatt','Készítsd el az első bemutatót.'],
 ['sent','Bemutató elküldve','Várd meg az első megnyitást.'],
 ['seen','Ügyfél megtekintette','Kérj visszajelzést a bemutatott tervről.'],
 ['changes','Módosítást kért','Nézd át a kérést, majd javítsd a tervet.'],
 ['approved','Jóváhagyva','Ellenőrizd a kiválasztott verziót átadás előtt.'],
 ['ready','Átadásra kész','Add át a csomagot, majd jelöld átadottnak.'],
 ['done','Átadva','Az átadás lezárult.']
];
export function progress(p,r){
 const d=p.details||{};
 function stage(key,task){
   const [,title,hint]=stages.find(x=>x[0]===key);
   return {key,title,task:task||hint};
 }
 if(p.status==='Átadva')return stage('done');
 const ready=d.pipeline==='ready'&&(!r?!d.readyFor:d.readyFor===r.id);
 if(r?.stale)return stage('design','Újabb terv készült. Küldj friss bemutatót.');
 if(r?.alternative)return stage('changes','Az ügyfél másik változatot kér. Készíts új tervet.');
 if(r?.decision==='changes')return stage('changes');
 if(ready)return stage('ready');
 if(r?.decision==='approve')return stage('approved');
 if(r?.revoked||r?.expired)return stage('design',r.revoked?'A linket visszavontad. Készíts újat, ha szükséges.':'A link lejárt. Egyeztess új bemutatót.');
 if(r?.opened)return stage('seen');
 if(r&&(r.invite_state==='accepted'||d.sentReview===r.id))return stage('sent');
 if(r)return stage('design','A link elkészült. Küldés után jelöld elküldöttnek.');
 if(d.pipeline==='lead')return stage('lead');
 return stage('design',p.hasPhoto?'Ellenőrizd a tervet és készíts ügyféllinket.':'');
}
export function todayHU(now=new Date()){
 return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Budapest'}).format(now);
}
export function queue(projects,events,today=todayHU()){
 const latest=new Map(events.map(r=>[r.project,r]));
 return projects.map(p=>{
   const r=latest.get(p.id),s=progress(p,r),due=p.details?.dueDate||'';
   const late=s.key!=='done'&&due&&due<today;
   const rank=s.key==='done'?9:late?0:s.key==='changes'?1:due===today?2:3;
   return {...s,p,r,due,late,rank};
 }).sort((a,b)=>a.rank-b.rank||(a.due||'z').localeCompare(b.due||'z'));
}

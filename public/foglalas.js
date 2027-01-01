'use strict';
const qs=new URLSearchParams(location.search),id=qs.get('p'),view=qs.get('view');
const admin=view==='admin',team=['manager','staff'].includes(view),app=document.querySelector('#app'),statusBox=document.querySelector('#status');
const address=location.origin+'/foglalas.html?p='+encodeURIComponent(id);
const labels={new:'Kiosztásra vár',assigned:'Kiosztva',confirmed:'Egyeztetve',done:'Lezárva',cancelled:'Lemondva'};
const fmt=new Intl.DateTimeFormat('hu-HU',{timeZone:'Europe/Budapest',month:'long',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit'});
const dateFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Budapest',year:'numeric',month:'2-digit',day:'2-digit'});
const day=x=>dateFmt.format(new Date(x)),time=x=>x?fmt.format(new Date(x)):'Időpont nélkül';
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const option=(x,t,on=false)=>'<option value="'+esc(x)+'"'+(on?' selected':'')+'>'+esc(t)+'</option>';
const btn=(label,action,style='alt',value='')=>'<button type="button" class="'+style+'" data-act="'+action+'" data-val="'+esc(value)+'">'+label+'</button>';
const input=(title,name,type='text',max=80,value='')=>'<label>'+title+'<input name="'+name+'" type="'+type+'" maxlength="'+max+'" required value="'+esc(value)+'"'+(type==='password'?' autocomplete="new-password" minlength="15"':'')+'></label>';
const pass=input('Jelszó · legalább 15 karakter','password','password',128);
let state,tab='leads',filter='open',selectedDay=day(Date.now()),busy=false;
function status(text,bad=false){statusBox.textContent=text;statusBox.className=bad?'bad':''}
async function request(cmd,fields={},signal){
 const response=await fetch('/api/engine',{signal,method:'POST',headers:{'X-Civis':'1','Content-Type':'application/json'},body:JSON.stringify({action:admin&&cmd.startsWith('mail')?'mailAdmin':admin?'provision':'booking',data:{...fields,id,cmd,actor:team?state?.user?.id:undefined,role:team?view:undefined}})});
 const data=await response.json();
 if(signal?.aborted)throw new Error('Megszakított ellenőrzés.');
 if(response.status===503&&data.error?.includes('adatbázisséma'))throw Error(admin?'A foglalóhoz telepítsd az 005_booking.sql fájlt a Web Engine adatbázisában.':'A foglalás átmenetileg nem elérhető.');
 if(!response.ok){
  if(response.status===401){
   if(team)login();
   else if(admin)app.innerHTML='<a href="/">Jelentkezz be a Web Engine-be, majd nyisd meg újra a Foglalási központot.</a>';
  }
  if(team&&cmd==='desk'&&response.status===401&&!state&&data.error==='Jelentkezz be.')return null;
  throw Error(data.error||'A kérés sikertelen.');
 }
 return data;
}
async function task(fn){
 if(busy)return;
 poll?.abort();busy=true;app.inert=true;status('Feldolgozás…');
 try{await fn()}catch(err){status(err.message,err.message!=='Jelentkezz be.')}
 finally{busy=false;app.inert=false}
}
function heading(brand,role){
 document.querySelector('#brand').textContent=brand;
 document.querySelector('#who').textContent=role;
 document.title=brand+' · '+role;
}
function portalLinks(){
 return [['manager','Vezetői belépés','A csapat időpontjai, az érdeklődők kiosztása és a teljesítmény áttekintése.','M4 20V10H8V20M10 20V4H14V20M16 20V7H20V20M2 20H22'],
 ['staff','Munkatársi belépés','Saját érdeklődők, mai feladatok, visszahívások és a személyes naptár.','M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M8 15L11 18L16 13']].map(([key,title,desc,path])=>
 '<a class="portal '+key+'" href="'+address+'&amp;view='+key+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg><h2>'+title+'</h2><p>'+desc+'</p><strong>Tovább →</strong></a>').join('');
}
function chooseRole(){
 heading('Foglalási központ','Csapat');
 status('');
 app.innerHTML='<div class="chooser"><small>CSAPATBELÉPÉS</small><h1>Melyik felületet nyitod meg?</h1><div class="grid">'+portalLinks()+'</div><p class="hint">A fiókodhoz tartozó szerepkörrel tudsz belépni.</p></div>';
}
function login(){
 clearNews();
 const label=view==='manager'?'Vezetői belépés':'Munkatársi belépés';
 heading('Foglalási központ',label);
 state=null;
 app.innerHTML='<section class="narrow"><a href="'+address+'&amp;view=team">← Szerepkör választása</a><h1>'+label+'</h1><form data-cmd="login">'+input('E-mail','email','email',200)+pass.replace('new-password','current-password')+'<button>Belépek</button></form></section>';
}
function userForm(manager){
 return '<section><h2>Új '+(manager?'vezető':'munkatárs')+'</h2><form data-cmd="'+(manager?'manager':'member')+'">'+input('Név','name')+input('E-mail','email','email',200)+pass+'<p class="hint">A belépési adatokat külön, biztonságos csatornán add át. A kolléga a Fiók menüben cserélhet jelszót.</p><button>Fiók létrehozása</button></form></section>';
}
function teamList(){
 return '<section><h2>Csapattagok</h2>'+state.users.map(u=>'<div class="entry"><b>'+esc(u.name)+'</b> · '+(u.manager?'Vezető':'Munkatárs')+'<p>'+esc(u.email)+'</p>'+((admin||!u.manager)?btn(u.active?'Hozzáférés szüneteltetése':'Újraaktiválás','access',u.active?'danger':'alt',u.id):'')+'</div>').join('')+'</section>';
}
function adminPage(){
 const s=state.settings||{};
 heading(state.project,'Web Engine · Beállítások');
 app.innerHTML='<h1>Foglalási központ</h1><p>Először mentsd az adatokat kikapcsolt fogadással. Hozz létre egy vezetőt, majd a csapatoldalon nyiss időpontokat. Ezután engedélyezd a fogadást.</p><div class="grid"><div><section><form data-cmd="settings">'+input('Nyilvános márkanév','brand','text',80,s.brand)+input('Az ügyfél adatkezelési tájékoztatója (HTTPS)','privacy','url',600,s.privacy)+'<label class="line"><input type="checkbox" name="personal" '+(s.personal?'checked':'')+'>Saját naptárak a munkatársaknak</label><p class="hint">Alapból a vezető kezeli a közös naptárt. A váltás a meghirdetett sávokat megtartja. A felesleges sávokat külön vond vissza.</p><label class="line"><input type="checkbox" name="enabled" '+(s.enabled?'checked':'')+'>Nyilvános fogadás engedélyezése</label><button>Beállítások mentése</button></form></section><section><h2>Hivatkozások</h2><a href="'+address+'&amp;view=team" target="_blank" rel="noopener">Belépés kiválasztása ↗</a><p>'+address+'&amp;view=team</p><a href="'+address+'&amp;view=manager" target="_blank" rel="noopener">Vezetői belépés ↗</a><p>'+address+'&amp;view=manager</p><a href="'+address+'&amp;view=staff" target="_blank" rel="noopener">Munkatársi belépés ↗</a><p>'+address+'&amp;view=staff</p><a href="'+address+'" target="_blank" rel="noopener">Ügyfél foglalóoldala ↗</a><p>'+address+'</p></section></div><div>'+(state.settings?userForm(true)+teamList():'<section>A fiókok az első mentés után állíthatók be.</section>')+'</div></div>';
 if(state.settings)app.insertAdjacentHTML('beforeend','<div id="mailPanel"><section>'+btn('E-mail-értesítések és napló','mailRead')+'</section></div>');
}
function publicPage(){
 heading(state.brand,'Időpontfoglalás');
 const times=[...new Map(state.slots.map(x=>[x.starts,x])).values()];
 const dates=[...new Set(times.map(x=>day(x.starts)))];
 const old=app.querySelector('form[data-cmd=book]');
 const keep=old?new FormData(old):null;
 app.innerHTML='<h1>Mikor beszélgessünk?</h1><p>30 perces egyeztetés · magyarországi idő szerint</p><form data-cmd="book"><div class="grid"><section><h2>1. Időpont kiválasztása</h2>'+(dates.length?'<label>Szabad napok<select id="day">'+dates.map(x=>option(x,x)).join('')+'</select></label><div class="times" id="times"></div>':'<p>Jelenleg nincs szabad időpont. Kérhet visszahívást.</p>')+'<label class="line"><input type="radio" name="slot" value="" required '+(!dates.length?'checked':'')+'>Inkább visszahívást kérek</label><p class="hint">A foglalással lefoglaljuk a választott sávot. A részleteket a kijelölt munkatárs külön egyezteti Önnel.</p>'+btn('Időpontok frissítése','refresh')+'</section><section><h2>2. Elérhetőség</h2>'+input('Név','name','text',100)+input('Telefonszám','phone','tel',32)+input('E-mail-cím','email','email',200)+'<label>Téma (nem kötelező)<textarea rows="3" maxlength="500" name="note"></textarea></label><small>Banki vagy egészségügyi adatot ne írjon ide.</small><input type="text" name="website" hidden autocomplete="off" tabindex="-1"><label class="line"><input type="checkbox" name="consent" required><span>Megismertem az <a target="_blank" rel="noopener" href="'+esc(state.privacy)+'">adatkezelési tájékoztatót</a>, és hozzájárulok adataim kezeléséhez a kapcsolatfelvételhez.</span></label><button>Kérés elküldése</button></section></div></form>';
 if(keep)for(const k of ['name','phone','email','note'])app.querySelector('[name="'+k+'"]').value=keep.get(k)||'';
 const select=document.querySelector('#day');
 if(select){
  select.onchange=()=>{document.querySelector('#times').innerHTML=times.filter(x=>day(x.starts)===select.value).map(x=>'<label><input type="radio" name="slot" required value="'+x.id+'">'+new Intl.DateTimeFormat('hu-HU',{timeZone:'Europe/Budapest',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(x.starts))+'</label>').join('')};
  select.onchange();
 }
}
const person=id=>state.users.find(x=>x.id===id)?.name||'';
function lead(l){
 const closed=['done','cancelled'].includes(l.stage);
 const assign=state.user.manager&&!closed?'<form class="stack" data-cmd="assign"><select required aria-label="Felelős" name="user">'+option('','Válassz felelőst')+state.users.filter(x=>x.active).map(x=>option(x.id,x.name,(l.assigned||l.owner_id)===x.id)).join('')+'</select><button>'+(l.assigned?'Átosztás':'Kiosztás')+'</button></form>':'';
 const slots=state.slots.filter(s=>!s.owner_id||s.owner_id===l.assigned);
 const schedule=l.assigned&&!closed&&slots.length?'<form class="stack" data-cmd="schedule"><select required name="slot" aria-label="Új időpont">'+option('','Szabad időpontok')+slots.map(x=>option(x.id,time(x.starts))).join('')+'</select><button class="alt">'+(l.starts?'Időpont módosítása':'Időpont rögzítése')+'</button></form>':'';
 return '<article data-id="'+l.id+'" data-rev="'+l.rev+'"><div class="row"><span class="tag '+l.stage+'">'+labels[l.stage]+'</span><small>Beérkezett · '+time(l.created)+'</small></div><h3>'+esc(l.name)+'</h3><div class="stack"><a href="tel:'+l.phone.replace(/[^+0-9]/g,'')+'">'+esc(l.phone)+'</a><a href="mailto:'+encodeURIComponent(l.email).replace('%40','@')+'">'+esc(l.email)+'</a></div><p>'+esc(l.note)+'</p><b>'+time(l.starts)+'</b><p>Felelős · '+esc(person(l.assigned)||'Még nincs')+(l.owner_id?' · Naptár – '+esc(person(l.owner_id)):'')+'</p>'+assign+schedule+(closed?'':'<div class="stack">'+(l.assigned&&l.starts&&l.stage==='assigned'?btn('Egyeztetve','stage','','confirmed'):'')+(l.assigned?btn('Lezárás','stage','alt','done'):'')+btn('Lemondás','stage','danger','cancelled')+'</div>')+'</article>';
}
function inbox(){
 const leads=state.leads.filter(l=>filter==='open'?!['done','cancelled'].includes(l.stage):filter==='all'||filter===l.stage);
 return '<label>Megjelenítés<select id="filter">'+Object.entries({open:'Nyitott ügyek',...labels,all:'Minden érdeklődő'}).filter(([k])=>state.user.manager||k!=='new').map(([v,t])=>option(v,t,filter===v)).join('')+'</select></label><p class="hint">Az értesítéseket az admin állítja be. Ha nincs éles küldés, külön jelezd a változást.</p>'+(leads.map(lead).join('')||'<section>Nincs ilyen érdeklődő.</section>');
}
function calendar(){
 const u=state.user;
 const owner=state.personal&&u.manager?'<label>Naptár<select name="user">'+state.users.filter(x=>x.active).map(x=>option(x.id,x.name,x.id===u.id)).join('')+'</select></label>':'';
 const checkboxes=Array.from({length:16},(_,i)=>'<label><input type="checkbox" name="minutes" value="'+(540+30*i)+'">'+String(9+Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00')+'</label>').join('');
 const publish=state.personal||u.manager?'<form data-cmd="publish">'+owner+'<label>Nap<input required type="date" name="day" min="'+day(Date.now())+'" max="'+day(Date.now()+90*86400000)+'" value="'+selectedDay+'"></label><div class="times">'+checkboxes+'</div><button>Kijelölt sávok közzététele</button></form>':'<p>A közös sávokat a vezető nyitja meg.</p>';
 const booked=state.leads.filter(x=>x.starts&&new Date(x.starts)>new Date()&&x.stage!=='cancelled').sort((a,b)=>a.starts.localeCompare(b.starts));
 return '<div class="grid"><div><section><h2>'+(state.personal?'Saját naptár':'Közös naptár')+'</h2><small>Budapesti idő · 30 perc · 90 nap</small>'+publish+'</section><section><h2>Foglalt időpontok</h2>'+booked.map(x=>'<p>'+time(x.starts)+' · '+esc(x.name)+' · '+esc(person(x.assigned)||'Kiosztásra vár')+'</p>').join('')+'</section></div><section><h2>Szabad sávok</h2>'+(state.slots.map(x=>'<div class="entry row"><span>'+time(x.starts)+'<br>'+esc(person(x.owner_id)||'Közös')+'</span>'+(u.manager||x.owner_id===u.id?btn('Visszavonás','remove','alt',x.id):'')+'</div>').join('')||'Nincs szabad időpont.')+'</section></div>';
}
const openCase=l=>!['done','cancelled'].includes(l.stage);
const callback=l=>openCase(l)&&!l.starts;
function summary(){
 const counts=state.user.manager?['new','assigned','confirmed']:['assigned','confirmed','callbacks'];
 return '<div class="stats">'+counts.map(k=>'<div><b>'+state.leads.filter(l=>k==='callbacks'?callback(l):l.stage===k).length+'</b>'+(labels[k]||'Ebből visszahívás')+'</div>').join('')+'</div>';
}
function tasks(){
 const open=state.leads.filter(openCase),today=day(Date.now());
 const calls=open.filter(callback).sort((a,b)=>a.created.localeCompare(b.created));
 const list=rows=>rows.map(lead).join('')||'<p class="hint">Nincs ilyen feladat.</p>';
 if(tab==='callbacks')return '<p>Időpont nélküli nyitott ügyek, a legrégebbivel kezdve.</p>'+list(calls);
 const scheduled=open.filter(l=>l.starts).sort((a,b)=>a.starts.localeCompare(b.starts));
 const late=scheduled.filter(l=>day(l.starts)<today);
 return '<p>'+today+' · budapesti idő szerint</p><h2>Mai időpontok</h2>'+list(scheduled.filter(l=>day(l.starts)===today))+
 (late.length?'<h2>Korábbi nyitott időpontok</h2>'+list(late):'')+'<h2>Visszahívandó</h2>'+list(calls);
}
function statistics(){
 const manager=state.user.manager;
 const groups=manager?[{name:'Összes ügy',id:'all'},...state.users,{id:null,name:'Felelős nélkül'}]:[state.user];
 const lines=groups.map(u=>{
  const rows=state.leads.filter(l=>u.id==='all'||l.assigned===u.id);
  const closed=rows.filter(l=>l.stage==='done').length;
  return '<article class="metric"><div class="row"><h2>'+esc(u.name)+(u.active===false?' · inaktív':'')+'</h2><span class="tag">'+rows.length+' ügy</span></div><dl>'+
   [['Nyitott',rows.filter(openCase).length],['Ebből egyeztetve',rows.filter(l=>l.stage==='confirmed').length],['Ebből időpont nélkül',rows.filter(callback).length],['Lezárt',closed],['Lemondott',rows.filter(l=>l.stage==='cancelled').length]].map(([k,n])=>'<div><dt>'+k+'</dt><dd>'+n+'</dd></div>').join('')+'</dl></article>';
 }).join('');
 return '<p>Az összes eddigi ügy a jelenlegi állapot és felelős szerint. Átosztás után az ügy az új felelősnél szerepel.</p><div class="metrics">'+lines+'</div>';
}

function desk(){
 const u=state.user;
 heading(state.brand,u.name+' · '+(u.manager?'Vezető':'Munkatárs'));
 const tabs=u.manager?{leads:'Összes érdeklődő',calendar:'Csapatnaptár',members:'Csapat',stats:'Teljesítmény',account:'Fiók'}:
 {leads:'Saját érdeklődőim',calendar:'Saját naptáram',today:'Mai feladataim',callbacks:'Visszahívások',stats:'Saját statisztikáim',account:'Saját fiókom'};
 if(!tabs[tab])tab='leads';
 const content=tab==='stats'?statistics():['today','callbacks'].includes(tab)?tasks():tab==='leads'?inbox():tab==='calendar'?calendar():tab==='members'?'<div class="grid">'+userForm(false)+teamList()+'</div>':'<section class="narrow"><h2>Jelszócsere</h2><form data-cmd="password">'+pass+'<button>Mentés és kijelentkezés</button></form></section>';
 app.innerHTML='<div class="row"><small class="roleBadge">'+(u.manager?'Vezetői felület':'Munkatársi felület')+' · '+esc(u.name)+'</small><a href="'+address+'&amp;view=team" target="_blank" rel="noopener">Másik felület ↗</a></div><div class="row"><h1>'+tabs[tab]+'</h1><div class="stack">'+btn('Frissítés','refresh')+btn('Kilépés','logout')+'</div></div>'+(!state.enabled?'<p>A nyilvános fogadás szünetel.</p>':'')+summary()+'<nav>'+Object.entries(tabs).map(([k,v])=>btn(v,'tab',k===tab?'on':'',k)).join('')+'</nav>'+content;
 const select=document.querySelector('#filter');if(select)select.onchange=()=>{filter=select.value;desk()};
}
async function load(cmd=admin?'read':team?'desk':'slots',data={}){
 const result=await request(cmd,data);
 if(result===null){status('');return}
 if(cmd==='login'){tab='leads';filter='open';return load()}
 if(cmd==='password'||cmd==='logout'){login();status('Kijelentkeztél.');return}
 if(cmd==='book'){
  status('');
  app.innerHTML='<section class="narrow"><h1>'+(result.starts?'Időpont lefoglalva':'Visszahívás rögzítve')+'</h1><h2>'+time(result.starts)+'</h2><p>A munkatársunk felveszi Önnel a kapcsolatot. Kérjük, jegyezze fel a fenti adatokat.</p></section>';
  return;
 }
 state=result;clearNews();
 if(admin)adminPage();else if(team)desk();else publicPage();
 status(['read','desk','slots'].includes(cmd)?'':'Sikeres mentés.');
}
function change(cmd,data,el){
 const article=el.closest('article');
 if(article)Object.assign(data,{lead:article.dataset.id,rev:Number(article.dataset.rev)});
 if(cmd==='schedule')return confirmSlot(data);
 if((cmd==='access'||cmd==='remove'||cmd==='stage'&&data.stage!=='confirmed')&&!confirm('Megerősíted a módosítást? Éles küldésnél értesítés indulhat.'))return;
 task(()=>load(cmd,data));
}
app.onsubmit=e=>{
 e.preventDefault();
 const form=e.target,cmd=form.dataset.cmd,fd=new FormData(form),data=Object.fromEntries(fd);
 if(cmd==='mailSave'){
  if(data.mode==='live'&&!confirm('Valódi levelek küldését engedélyezed a projektben? Ellenőrizd a feladót és az ütemezést.'))return;
  return mailPanel(cmd,{...data,confirm:data.mode==='live'});
 }
 if(cmd==='book')Object.assign(data,{slot:data.slot||null,privacy:state.privacy,consent:fd.has('consent')});
 if(cmd==='settings')Object.assign(data,{enabled:fd.has('enabled'),personal:fd.has('personal')});
 if(cmd==='publish'){data.minutes=fd.getAll('minutes').map(Number);selectedDay=data.day}
 change(cmd,data,form);
};
app.onclick=e=>{
 const b=e.target.closest('button[data-act]');if(!b)return;
 const {act,val}=b.dataset;
 if(act==='mailRead')return mailPanel(act);
 if(act==='mailRetry'){if(confirm('Ellenőrizted a Brevo naplót? Ha a levél már kiment, az ismétlés másodpéldányt küldhet.'))return mailPanel(act,{job:val,confirm:true});return}
 if(act==='tab'){tab=val;task(()=>load());return}
 if(act==='refresh'){task(()=>load());return}
 const data=act==='access'?{user:val,active:!state.users.find(x=>x.id===val).active}:act==='stage'?{stage:val}:act==='remove'?{slot:val}:{};
 change(act,data,b);
};
const banner=document.getElementById('updates'),checkDialog=document.getElementById('scheduleCheck');
let poll=null;
function clearNews(){
 banner.hidden=true;
 if(team&&state?.brand)document.title=state.brand+' · '+state.user.name;
}
function news(title,detail){
 document.getElementById('newsTitle').textContent=title;
 document.getElementById('newsText').textContent=detail;
 banner.hidden=false;
 document.title='• '+title+' · '+state.brand;
}
function compareUpdates(items){
 const known=new Map(state.leads.filter(openCase).map(x=>[x.id,x.rev]));
 const added=items.filter(x=>!known.has(x.id));
 const changed=items.filter(x=>known.has(x.id)&&known.get(x.id)!==x.rev).length;
 const gone=known.size-items.length+added.length;
 if(!added.length&&!changed&&!gone)return clearNews();
 const title=added.length?(state.user.manager?'Új érdeklődés érkezett':'Új ügyet kaptál'):'Változtak a nyitott ügyek';
 const calls=added.filter(x=>x.callback).length;
 const detail=[added.length>calls?'Időponttal érkezett · '+(added.length-calls):'',calls?'Visszahívás · '+calls:'',changed?'Módosult · '+changed:'',gone?'Kikerült a listából · '+gone:''].filter(Boolean).join('   /   ');
 news(title,detail);
}
async function checkUpdates(){
 if(!state?.user||!team||document.hidden||busy||poll||checkDialog.open)return;
 const before=state;
 const controller=new AbortController();
 poll=controller;
 const stop=setTimeout(()=>controller.abort(),12000);
 try{
  const fresh=await request('updates',{},controller.signal);
  if(before===state&&!controller.signal.aborted&&!busy)compareUpdates(fresh.items);
 }catch(e){
  if(before===state&&!busy)news('Az ellenőrzés nem sikerült','A lista elavult lehet. Hamarosan újrapróbáljuk.');
  else if(!state&&!busy)status('A munkamenet megváltozott. Lépj be újra.',true);
 }finally{clearTimeout(stop);poll=null}
}
document.getElementById('reviewUpdates').onclick=()=>{
 if(busy||!state)return;
 if(app.querySelector('input:focus,textarea:focus')||[...app.querySelectorAll('input,textarea,select')].some(x=>
  x.tagName==='SELECT'?(x.value!==([...x.options].find(o=>o.defaultSelected)||x.options[0])?.value):
  x.type==='checkbox'?x.checked!==x.defaultChecked:x.value!==x.defaultValue)){
  if(!confirm('Az új lista megnyitása elveti a nem mentett mezőket. Folytatod?'))return;
 }
 tab='leads';filter='open';task(()=>load());
};
if(team&&id){
 setInterval(checkUpdates,60000);
 document.addEventListener('visibilitychange',checkUpdates);
}
function confirmSlot(data){
 const item=state.leads.find(l=>l.id===data.lead);
 const slot=state.slots.find(s=>s.id===data.slot);
 if(!item||!slot)return status('Frissítsd az időpontokat.',true);
 poll?.abort();
 const full=x=>new Intl.DateTimeFormat('hu-HU',{timeZone:'Europe/Budapest',dateStyle:'long',timeStyle:'short'}).format(new Date(x));
 document.getElementById('checkTitle').textContent=item.name;
 document.getElementById('checkOwner').textContent='Felelős · '+person(item.assigned);
 document.querySelector('#oldTime strong').textContent=item.starts?full(item.starts):'Még nincs időpont';
 document.querySelector('#newTime strong').textContent=full(slot.starts);
 document.getElementById('checkHint').textContent=(item.starts?'A régi, még jövőbeli sáv felszabadul. ':'')+
 'A mentés után az ügy állapota „Kiosztva” lesz. Éles küldés nélkül külön értesítsd az ügyfelet.';
 checkDialog.returnValue='back';
 checkDialog.onclose=()=>{if(checkDialog.returnValue==='save')task(()=>load('schedule',data))};
 checkDialog.showModal();
}

if(!id)status('A projekt hivatkozása hiányos.',true);
else if(view==='team')chooseRole();
else task(()=>load());
if(team&&id)window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});

function mailPanel(cmd,data={}){
 return task(async()=>{
  const {settings:s,ready,preview,jobs}=await request(cmd,data);
  const modes={off:'Kikapcsolva',test:'Tesztüzem',live:'Éles küldés'};
  const states={queued:'Várakozik',processing:'Küldés alatt',sent:'Brevo átvette',simulated:'Szimuláció',skipped:'Kihagyva',failed:'Sikertelen',unknown:'Ellenőrizendő'};
  const panel=document.querySelector('#mailPanel');
  panel.innerHTML='<div class="grid"><section><h2>E-mail-értesítések</h2><form data-cmd="mailSave"><label>Üzemmód<select name="mode">'+Object.entries(modes).map(([v,t])=>option(v,t,s.mode===v)).join('')+'</select></label>'+
   input('Feladó neve','sender','text',80,s.sender).replace(' required','')+
   input('Hitelesített feladói cím · tesztben elhagyható','address','email',200,s.address).replace(' required','')+
   '<div class="line">'+input('Fejléc','ink','color',7,s.ink)+input('Kiemelés','accent','color',7,s.accent)+'</div><button>Értesítések mentése</button></form></section>'+
   '<section><h2>'+modes[s.mode]+'</h2><p>'+(s.mode==='live'&&ready?'A sorban lévő leveleket az ütemező dolgozza fel.':s.mode==='test'?'A napló megmutatja, ki kapna értesítést. A tesztlevelek később sem mennek ki.':s.mode==='live'?'Az éles küldés szerverfeltételei hiányoznak.':'Nincs új értesítés. A próbához válaszd a Tesztüzem lehetőséget.')+'</p><p class="hint">'+(ready?'A szerver beállítva. Ellenőrizd az ütemező futását is.':'Élesítéshez valós domain és szerverbeállítások szükségesek.')+'</p><h3>Szövegminta · visszaigazolás</h3>'+esc(preview).split('\n\n').map(x=>'<p>'+x+'</p>').join('')+'</section></div>'+
   '<section><div class="line"><h2>Küldési napló</h2>'+btn('Napló frissítése','mailRead')+'</div><p class="hint">A legutóbbi 100 bejegyzés · budapesti idő. A Brevo átvételi jelzése után a kézbesítést a szolgáltatónál ellenőrizheted.</p>'+
   (jobs.map(j=>'<article><div class="line"><strong>'+esc(j.title)+' · '+esc(j.role)+'</strong><span>'+states[j.status]+'</span></div><p class="hint">#'+esc(j.ref)+' · '+time(j.created)+' · Esedékes '+time(j.due_at)+' · '+j.attempts+' próbálkozás '+esc(j.code)+'</p>'+
   (ready&&s.mode==='live'&&['failed','unknown'].includes(j.status)?btn('Újrapróbálás','mailRetry','alt',j.id):'')+'</article>').join('')||'<p>Még nincs bejegyzés.</p>')+'</section>';
  status(cmd==='mailRead'?'':cmd==='mailSave'?'Értesítési beállítások mentve.':'Újra sorba állítva.');
 });
}

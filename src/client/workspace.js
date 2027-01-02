import {board} from './board.js';
import {mediaVault} from './vault.js';
import {stages,queue,todayHU} from './progress.js';
import {wizardDesk} from './wizardDesk.js';
import {sectorDesk} from './sectorDesk.js';
import {pack} from './media.js';
import {builder} from './builder.js';
const $ = id=> document.getElementById(id);
const tag=(name,text='',cls='')=>{
  const node=document.createElement(name);
  if(cls)node.className=cls;
  node.textContent=text;
  return node;
};
function symbol(name) {
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'), use=document.createElementNS(ns,'use');
  for(const [k,v] of Object.entries({width:17,height:17,'aria-hidden':'true',fill:'none',stroke:'currentColor',
    'stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round',viewBox:'0 0 24 24'})) svg.setAttribute(k,v);
  use.setAttribute('href','/icons.svg#'+name);
  svg.append(use);
  return svg;
}
function action(label,fn,icon,cls='outline',only=false) {
  const b=tag('button','',cls);
  b.type='button';
  b.title=label;
  b.setAttribute('aria-label',label);
  if(icon)b.append(symbol(icon));
  if(!only)b.append(label);
  b.onclick=fn;
  return b;
}
const date=value=>new Date(value).toLocaleDateString('hu-HU',{year:'numeric', month:'short',day:'numeric'});
const shortTime=value=>new Date(value).toLocaleTimeString('hu-HU',{hour:'2-digit',minute:'2-digit'});
const detailKeys=["clientName", "company", "email", "phone", "hosting", "brand", "requirements", "startDate", "dueDate", "handover"];
const phases=['Tervezés','Fejlesztés','Tesztelés','Átadva'];
const screens={
  overview:['Projektműhely',''],
  projects:['Projektek','Itt kezelheted a domaineket, a verziókat és a fejlesztés állapotát.'],
  builder:['Weboldalépítő','Egy- és többoldalas weboldalak készítése saját tárhelyre. A ZIP az aktuális tervet tartalmazza.'],
  seo:['SEO-oldalak','Válassz projektet a keresési megjelenés szerkesztéséhez.'],
  backup:['Adatmentés','A projektek és az oldalak átvitele JSON-fájlban.']
};
function empty(icon,title,detail,buttons=[]) {
  const block=tag('div','','empty'), picture=tag('i'), row=tag('div','','buttonRow');
  picture.append(symbol(icon));row.append(...buttons);
  block.append(picture,tag('h3',title),tag('p',detail),row);
  return block;
}
const dialogError=(form,message='')=>{
  const box=form.querySelector('.error');
  box.hidden=!message;box.textContent=message;
  if(message)box.scrollIntoView({block:'nearest'});
};
function localBackup() {
  try {return localStorage.getItem('civis-engine-v1');} catch {return null;}
}

export function workspace(initial,request,signedOut) {
  let archives=[],archivedPages=[];
  function partition(data){
    archives=data.projects.filter(p=>p.details.archivedAt);
    const ids=new Set(archives.map(p=>p.id));
    archivedPages=data.pages.filter(p=>ids.has(p.project));
    return {...data,projects:data.projects.filter(p=>!ids.has(p.id)),pages:data.pages.filter(p=>!ids.has(p.project))};
  }
  let state=partition(initial), screen='overview', projectID='', editProject, editPage, pending, toastTimer, busy=false;
  const root=$('mount'), marker=$('logout');
  const current=()=>marker.isConnected;
  const projectForm=$('projectForm'), pageForm=$('seoForm'), selector=$('projectSelect');
  const project=()=>state.projects.find(p=>p.id===projectID);
  function notice(text='',bad=false) {
    if(!current())return;
    clearTimeout(toastTimer);
    const n=$('notice');
    n.hidden=!text;n.className=bad?'error':'success';n.textContent=text;
    if(text&&!bad)toastTimer=setTimeout(()=>n.hidden=true,4500);
  }
  function status(ok) {
    if(!current())return;
    $('online').classList.toggle('offline',!ok);
    $('online').querySelector('span').textContent=ok?'Felhőmentés aktív':'Kapcsolati hiba';
  }
  async function hydrate(project){
    if(project.hasPhoto&&!project.details.site.blocks){
      const {photo,plan}=await request('photo',{id:project.id,revision:project.revision});
      project.details.site={...plan,photo};
    }
  }
  const studio=builder((data,draft)=>run(async()=>{
    studio.lock(true);
    try{
      data.token=await draft.beforeSave();
      data.site=pack(data.site);await request('site',data);
      if(!current())return;
      projectID=data.id;
      const saved=state.projects.find(x=>x.id===data.id);
      saved.details={...saved.details,site:data.site};saved.revision++;saved.hasPhoto=true;saved.hasDraft=false;delete saved.details.pipeline;delete saved.details.readyFor;
      studio.render(state,projectID);
      notice('A weboldaltervet elmentettük.');
    } finally {studio.lock(false)}
  }),notice,hydrate,data=>request('manage',data),async id=>{
    projectID=id;await reload();notice('A másolat elkészült. Ellenőrizd a nyilvános tartalmat és a hivatkozásokat.');
  },request,mediaVault(request));
  function leave(){
    if(screen!=='builder')return true;
    if(!studio.warn())return false;
    projectID=studio.id||projectID;studio.discard();return true;
  }
  function beforeUnload(e){
    if(current()&&studio.unsafe){e.preventDefault();e.returnValue=true}
  }
  window.addEventListener('beforeunload',beforeUnload);
  function navigate(to) {
    if(!leave())return;
    screen=to;notice();
    $('search').value='';$('phase').value='';
    render();
    window.scrollTo(0,0);
    $(to==='builder'&&state.projects.length?'chooseSite':'pageTitle').focus({preventScroll:true});
  }
  let events=[],filterKey='',seq=0,editEvent,flowTimer,lastDay;
  const workshop=board(request,id=>{projectID=id;navigate('builder')},p=>openProject(p),action);
  function drawFlow(){
    lastDay=todayHU();
    const items=queue(state.projects,events,lastDay);
    const cards=$('flowCards'),list=$('flowList');
    cards.replaceChildren();list.replaceChildren();
    $('flowAll').setAttribute('aria-pressed',String(!filterKey));
    for(const [key,title] of stages){
      const count=items.filter(x=>x.key===key).length;
      const button=tag('button');
      button.dataset.stage=key;
      button.setAttribute('aria-pressed',String(filterKey===key));
      button.append(tag('span',title),tag('b',count));
      button.onclick=()=>{filterKey=filterKey===key?'':key;drawFlow();cards.querySelector('[data-stage="'+key+'"]').focus({preventScroll:true})};
      cards.append(button);
    }
    const selected=items.filter(x=>!filterKey||filterKey===x.key);
    $('flowTitleList').textContent=(filterKey?stages.find(x=>x[0]===filterKey)[1]:'Következő teendők')+' · '+selected.length;
    if(!selected.length)list.append(tag('p','Ebben a szakaszban nincs projekt.'));
    for(const {p,r,key,title,task,due,late} of selected){
      const row=tag('article'),who=tag('div'),next=tag('div'),buttons=tag('div','','flowButtons');
      who.append(tag('b',p.name),tag('small',p.details?.clientName||p.domain));
      if(due)who.append(tag('small',(key==='done'?'Határidő · ':late?'Lejárt · ':due===todayHU()?'Ma esedékes · ':'Átadás · ')+due,late?'flowLate':''));
      const label=tag('strong',title);
      label.dataset.stage=key;next.append(label,tag('span',task));
      if(r?.theme)next.append(tag('small',(r.stale?'Korábbi válasz':'Ügyfélválasz')+' · '+r.theme+' terv · v'+r.rev));
      if(r?.feedback){
        const note=tag('details');
        note.append(tag('summary','Ügyfélüzenet · '+date(r.decided_at)),tag('div',r.feedback));
        next.append(note);
      }
      buttons.append(action('Projekt',()=>openProject(p),null,'outline'),action('Építő',()=>{projectID=p.id;navigate('builder')},null,'mainBtn'));
      row.append(who,next,buttons);list.append(row);
    }
  }
  $('flowAll').onclick=()=>{filterKey='';drawFlow()};
  async function syncFlow(){
    clearTimeout(flowTimer);
    const token=++seq;
    if(!current()||screen!=='overview'||!state.projects.length)return;
    try{
      if(document.hidden&&$('flowCards').children.length)return;
      const data=await request('progress');
      if(!current()||token!==seq||screen!=='overview')return;
      if(!Array.isArray(data))throw Error();
      const changed=JSON.stringify(data)!==JSON.stringify(events);
      events=data;workshop.update(events);
      if(changed||lastDay!==todayHU()||!$('flowCards').children.length)drawFlow();
      $('flowSync').textContent='Bemutatók frissítve · '+shortTime(Date.now());
    }catch{
      if(current()&&token===seq)$('flowSync').textContent='A bemutatók állapota nem frissült. Próbáld újra a frissítés gombbal.';
    }finally{
      if(current()&&token===seq&&screen==='overview')flowTimer=setTimeout(syncFlow,60000);
    }
  }
  function moveProject(p,archived){
    const text=archived?'Archiválod a projektet? Az ügyféllinkek szünetelnek. A projekt és a mentett vázlat megmarad. Az űrlap nem mentett módosításai kimaradnak.':'Visszaállítod a projektet? A még érvényes, nem visszavont linkek újra elérhetőek lesznek.';
    if(!confirm(p.name+' · '+text))return;
    run(async()=>{
      await request('archive',{id:p.id,revision:p.revision,archived});
      if(!current())return;
      $('projectDialog').close();
      projectID=archived?'':p.id;
      if(archived)screen='projects';
      $('search').value='';$('phase').value='';
      await reload();notice(archived?'A projekt az archívumba került.':'A projekt ismét aktív.');
    },archived?projectForm:null);
  }
  $('archiveProject').onclick=()=>{if(editProject)moveProject(editProject,true)};
  function renderArchives(){
    $('archives').hidden=screen!=='projects';
    if(screen!=='projects')return;
    $('archiveCount').textContent=archives.length+' projekt';
    const list=$('archiveRows');list.replaceChildren();
    if(!archives.length)list.append(tag('p','Archiváláshoz nyisd meg a projektet a ceruza ikonnal, majd válaszd az Archiválás gombot.'));
    for(const p of archives){
      const row=tag('div'),desc=tag('div');
      desc.append(tag('b',p.name),tag('small',p.domain+' · '+date(p.details.archivedAt)+(p.hasDraft?' · Felhővázlat':'')));
      row.append(desc,action('Visszaállítás',()=>moveProject(p,false),null,'outline'));list.append(row);
    }
  }
  function render() {
    if(!current())return;
    const [title,sub]=screens[screen];
    document.title=title+' · Cívis Web Engine';
    root.querySelectorAll('[data-nav]').forEach(button=>{
      if(button.dataset.nav===screen)button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
    $('pageTitle').textContent=$('crumbLabel').textContent=title;
    $('subtitle').textContent=sub;
    $('flow').hidden=screen!=='overview'||!state.projects.length;
    clearTimeout(flowTimer);seq++;
    if(!$('flow').hidden){
      $('flowCards').replaceChildren();$('flowList').replaceChildren();
      $('flowSync').textContent='Frissítés…';syncFlow();
    }
    renderArchives();
    workshop.render(screen==='overview'?state.projects:[],projectID);
    $('proBanner').hidden=screen!=='overview'||!!state.projects.length;
    const drafts=state.projects.filter(p=>p.hasDraft);
    $('proGreeting').textContent=drafts.length?drafts.length+' folytatható vázlat':'Projektműhely';
    $('proText').textContent=drafts.length?'Legutóbbi projekt vázlattal · '+drafts[0].name:'A weboldaltervek módosításait külön felhővázlatban őrizzük.';
    $('proResume').textContent=drafts.length?'Vázlat megnyitása →':'Projektek megnyitása →';
    $('proResume').onclick=()=>{if(drafts.length){projectID=drafts[0].id;navigate('builder')}else navigate('projects')};
    $('summary').hidden=screen!=='overview';
    $('projectPanel').hidden=screen!=='projects'&&!(screen==='overview'&&!state.projects.length);
    $('seoPanel').hidden=screen!=='seo';$('backupPanel').hidden=screen!=='backup';
        const building=screen==='builder'&&state.projects.length>0;
    root.classList.toggle('studio40',building);
    $('builderPanel').hidden=!building;
    if(building)studio.render(state,projectID);
    if(screen==='builder'&&!building)$('projectPanel').hidden=false;
    $('wizardOpen').hidden=$('industryOpen').hidden=screen==='backup'||screen==='seo';
    $('newProject').hidden=building||screen==='backup'||(screen==='seo' && state.projects.length>0);
    $('newPage').hidden=screen!=='seo'||!state.projects.length;
    $('totalProjects').textContent=state.projects.length;
    $('totalPages').textContent=state.pages.length;
    $('totalIndex').textContent=state.pages.filter(p=>p.indexable).length;
    $('sessionInfo').textContent='Munkamenet vége · '+shortTime(state.expiresAt);
    $('fromBrowser').hidden=!localBackup();
    $('export').disabled=!state.projects.length&&!archives.length;
    if(screen==='seo')renderSEO();
    else if(!building&&screen!=='backup')renderProjects();
  }
  const emptyProjects=()=>empty('FolderOpen','Hozd létre az első projektedet',
    'Add meg a nevet és a domaint, vagy töltsd be a korábbi mentésedet.',
    [action('Új projekt',()=>openProject(),'Plus','mainBtn'),action('Mentés betöltése',()=>navigate('backup'),'Upload')]);

  function renderProjects() {
    const all=screen==='projects';
    $('listTitle').textContent=all?'Projektlista':'Legutóbbi projektek';
    $('allProjects').hidden=all||!state.projects.length;
    $('filter').hidden=!all||!state.projects.length;
    const target=$('projectList');
    target.replaceChildren();
    if(!state.projects.length) return target.append(emptyProjects());
    const search=$('search').value.toLocaleLowerCase('hu-HU').trim(), phase=$('phase').value;
    const filtered=all?state.projects.filter(p=>(p.name+' '+p.domain+' '+(p.details?.clientName||'')+' '+(p.details?.company||'')).toLocaleLowerCase('hu-HU').includes(search)&&(!phase||phase===p.status)):state.projects.slice(0,6);
    if(!filtered.length)return target.append(empty('Search','Nincs találat','Próbálj más nevet vagy állapotot.',[
      action('Szűrők törlése',()=>navigate('projects'),'X')]));
    const header=tag('div','','projectRow labels');
    ['Projekt','Állapot','Verzió','Oldalak','Módosítva',''].forEach(x=>header.append(tag('span',x)));
    target.append(header);
    const counts=new Map();
    for(const page of state.pages)counts.set(page.project,1+(counts.get(page.project)||0));
    for(const p of filtered) {
      const row=tag('div','','projectRow');
      const open=()=>{projectID=p.id;navigate('seo');};
      const identity=action(p.name+' oldalai',open,null,'identity',true);
      const initials=p.name.trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]).join('').toLocaleUpperCase('hu-HU');
      const info=tag('span');
      info.append(tag('b',p.name),tag('small',p.domain));
      if(p.hasDraft)info.append(tag('small','Felhővázlat','draftLabel'));
      if(p.details?.clientName)info.append(tag('small',p.details.clientName));
      if(p.details?.dueDate)info.append(tag('small','Átadás: '+p.details.dueDate));
      identity.append(tag('i',initials),info);
      const actions=tag('div','','rowActions');
      actions.append(action('Megnyitás az Építőben',()=>{projectID=p.id;navigate('builder')},'Layers','iconBtn',true),action('Projekt szerkesztése',()=>openProject(p),'Pencil','iconBtn',true),action('SEO-oldalak megnyitása',open,'ChevronRight','iconBtn',true));
      row.append(identity,tag('span',p.status,'badge b'+phases.indexOf(p.status)),tag('span',p.version,'version'),
        tag('span',(counts.get(p.id)||0)+' oldal','pages'),tag('span',date(p.updatedAt),'updated'),actions);
      target.append(row);
    }
  }

  function renderSEO() {
    const target=$('pageList');
    selector.hidden=!state.projects.length;
    target.replaceChildren();
    selector.replaceChildren(...state.projects.map(p=>new Option(p.name+' · '+p.domain,p.id)));
    if(!state.projects.length)return target.append(emptyProjects());
    if(!project())projectID=state.projects[0].id;
    selector.value=projectID;
    const pages=state.pages.filter(p=>p.project===projectID);
    if(!pages.length)return target.append(empty('FileText','Még nincs SEO-oldal','Kezdd a főoldallal vagy egy szolgáltatás aloldalával.',
      [action('Oldal hozzáadása',()=>openPage(),'Plus','mainBtn')]));
    for(const p of pages){
      const row=tag('div','','seoRow');
      const info=tag('button','','pageOpen');
      info.append(tag('small',p.path),tag('b',p.title),tag('span',p.description));
      info.onclick=()=>openPage(p);
      row.append(info,tag('span',p.indexable?'Indexelhető':'Noindex','badge '+(p.indexable?'b3':'b0')),
        action('SEO-adatok szerkesztése',()=>openPage(p),'Pencil','iconBtn',true));
      target.append(row);
    }
  }

  function openProject(p){
    editProject=p;$('archiveProject').hidden=!p;
    projectForm.reset();dialogError(projectForm);
    $('projectHeading').textContent=p?'Projekt szerkesztése':'Új projekt';
    if(p)for(const k of ['name','domain','version','status'])projectForm.elements[k].value=p[k];
    if(p)for(const k of detailKeys)projectForm.elements[k].value=p.details?.[k]||'';
    editEvent=p&&events.find(r=>r.project===p.id);
    const d=p?.details||{},r=editEvent;
    const valid=r&&r.invite_state!=='accepted'&&!r.stale&&!r.revoked&&!r.expired&&!r.decision&&!r.opened;
    $('flowSent').hidden=!valid;
    projectForm.elements.sentFlag.checked=!!valid&&d.sentReview===r.id;
    projectForm.elements.pipeline.value=d.pipeline||'';
    projectForm.elements.pipeline.querySelector('[value=lead]').disabled=!!r;
    projectForm.elements.pipeline.querySelector('[value=ready]').disabled=!!r&&(r.stale||r.decision==='changes');
    if(projectForm.elements.pipeline.selectedOptions[0]?.disabled||d.pipeline==='ready'&&d.readyFor!==(r?.id||undefined)&&r)projectForm.elements.pipeline.value='';
    $('flowHint').textContent=r?'A legutóbbi bemutató alapján követjük a választ. Az átadást a fejlesztési állapotban jelöld.':'Az átadást a fejlesztési állapotban jelöld. A bemutatók állapotát az Áttekintésben láthatod.';
    $('projectDialog').showModal();projectForm.elements.name.focus();
  }
  function openPage(p) {
    editPage=p;
    pageForm.reset();dialogError(pageForm);
    $('seoHeading').textContent=p?'SEO-adatok szerkesztése':'Új SEO-oldal';
    if(p){
      for(const k of ['title','path','description'])pageForm.elements[k].value=p[k];
      pageForm.elements.indexable.checked=p.indexable;
    } else if(state.pages.some(x=>x.project===projectID&&x.path==='/')) pageForm.elements.path.value='';
    pageForm.elements.path.placeholder='/kapcsolat';
    preview();
    $('pageDialog').showModal();
    pageForm.elements[p?'title':'path'].focus();
  }
  function preview(){
    const f=pageForm.elements, p=project();
    const t=f.title.value,d=f.description.value;
    $('titleLength').textContent=Array.from(t).length+' karakter';
    $('descLength').textContent=Array.from(d).length+' karakter';
    $('siteName').textContent=p.name;
    $('previewUrl').textContent='https://'+p.domain+'/'+f.path.value.trim().replace(/^\/+/,'');
    $('previewTitle').textContent=t||'Az oldal címe';
    $('previewDesc').textContent=d||'A meta leírás szövege itt jelenik meg.';
    $('indexHelp').textContent=f.indexable.checked?'Szemléltető előnézet. A kereső eltérő címet és leírást is mutathat.':
      'A noindex beállítás célja, hogy az oldal ne szerepeljen a keresési találatokban.';
    $('indexHelp').classList.toggle('warn',!f.indexable.checked);
  }
  async function reload() {
    const fresh=await request('read');
    if(!current())return;
    state=partition(fresh);status(true);render();
  }
  async function run(fn,form){
    if(busy)return;
    busy=true;notice();
    if(form)dialogError(form);
    const buttons=[...root.querySelectorAll('button:not(:disabled)')];
    buttons.forEach(b=>b.disabled=true);
    try {await fn();}
    catch(error) {
      if(!current())return;
      if(!error.status||error.status>=500)status(false);
      if(form?.closest('dialog')?.open)dialogError(form,error.message);
      else notice(error.message,true);
    } finally {buttons.forEach(b=>b.disabled=false);busy=false;}
  }
  function save(form,kind,data,feedback){
    run(async()=>{
      const result=await request(kind,data);
      if(!current())return;
      if(kind==='project')projectID=result.id;
      form.closest('dialog').close();
      try {await reload();}
      catch(error) {
        if(error.status===401)throw error;
        throw new Error('A mentés sikerült, a lista frissítése viszont nem. Kattints a frissítésre.');
      }
      notice(feedback);
    },form);
  }
  function showImport(content) {
    try {
      pending=JSON.parse(content.replace(/^\uFEFF/,''));
      if(!Array.isArray(pending?.projects)||!pending.projects.length||!Array.isArray(pending?.pages))throw new Error();
      const names=pending.projects.slice(0,12).map(p=>tag('li',p.name+' · '+p.domain));
      if(pending.projects.length>12)names.push(tag('li','További '+(pending.projects.length-12)+' projekt'));
      $('importInfo').textContent=pending.projects.length+' projekt és '+pending.pages.length+' SEO-oldal betöltése a felhőbe.';
      $('importList').replaceChildren(...names);
      dialogError($('importForm'));
      $('importDialog').showModal();
    } catch {notice('A mentés nem olvasható vagy üres. Válassz érvényes Cívis JSON-fájlt.',true);}
  }

  root.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>navigate(b.dataset.nav));
  root.querySelectorAll('.close').forEach(button=>button.onclick=()=>button.closest('dialog').close());
  root.querySelectorAll('dialog').forEach(d=>d.oncancel=e=>{if(busy)e.preventDefault();});
  $('logout').onclick=()=>run(async()=>{ if(!studio.warn())return; await request('logout'); signedOut(); });
  $('refresh').onclick=()=>run(async()=>{if(!studio.warn())return; projectID=studio.id||projectID;await reload();notice('A lista frissült.');});
  $('allProjects').onclick=()=>navigate('projects');
  $('search').oninput=renderProjects;
  $('phase').onchange=renderProjects;
  const createProject=(data,form,source='import')=>{
    if(screen==='builder'&&studio.dirty){
      dialogError(form,'Az aktuális terven nem mentett módosítások vannak. Először zárd be az ablakot és mentsd a tervet.');
      return;
    }
    run(async()=>{
      const result=await request(source,data);
      if(!current())return;
      form.closest('dialog').close();
      if(screen==='builder')studio.discard();
      projectID=result.firstProjectId;screen='builder';
      try{await reload()}catch{throw Error('A projekt elkészült. A megnyitáshoz frissítsd az oldalt.')}
      window.scrollTo(0,0);
      notice(source==='template'?'Az A és a B tervet elmentettük. A kiválasztott változatot nyitottuk meg.':'Az új projekt elkészült. Ellenőrizd a mintaszövegeket, a kapcsolati és SEO-adatokat.');
    },form);
  };
  sectorDesk(createProject);wizardDesk(createProject);
  $('newProject').onclick=()=>openProject();
  $('newPage').onclick=()=>openPage();
  selector.onchange=()=>{projectID=selector.value;renderSEO();};
  projectForm.onsubmit=e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(projectForm));
    data.details=Object.fromEntries(detailKeys.map(k=>[k,data[k]]));
    for(const k of detailKeys)delete data[k];
    data.details.pipeline=data.pipeline;
    if(data.pipeline==='ready')data.details.readyFor=editEvent?.id||editProject?.details?.readyFor;
    data.details.sentReview=$('flowSent').hidden?editProject?.details?.sentReview:(data.sentFlag?editEvent.id:undefined);
    delete data.pipeline;delete data.sentFlag;
    if(editProject)Object.assign(data,{id:editProject.id,revision:editProject.revision});
    save(projectForm,'project',data,editProject?'Projekt frissítve.':'A projekt létrejött. A nevére kattintva adhatsz hozzá oldalakat.');
  };
  pageForm.oninput=preview;
  pageForm.onsubmit=e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(pageForm));
    Object.assign(data,{project:projectID,indexable:pageForm.elements.indexable.checked});
    if(editPage)Object.assign(data,{id:editPage.id,revision:editPage.revision});
    save(pageForm,'page',data,'A SEO-adatokat elmentettük a felhőbe.');
  };
  $('selectFile').onclick=()=>$('file').click();
  $('fromBrowser').onclick=()=>showImport(localBackup());
  $('file').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';
    if(!f)return;
    if(f.size>3*1024*1024)return notice('A fájl meghaladja a 3 MB-os határt.',true);
    try {const source=await f.text();if(current())showImport(source);}
    catch {notice('Nem sikerült beolvasni a fájlt.',true);}
  };
  $('importForm').onsubmit=e=>{
    e.preventDefault();
    save($('importForm'),'import',pending,'Sikeres import. A betöltött adatokat a Projektek menüben találod.');
  };
  $('export').onclick=()=>run(async()=>{
    await reload();
    const all=[...state.projects,...archives];
    for(const project of all)await hydrate(project);
    const projects=all.map(p=>{
      const {sentReview,readyFor,...details}=p.details;
      const {hasDraft,...clean}=p;return {...clean,details};
    });
    const data={version:'4.0.0',savedAt:new Date().toISOString(),projects,pages:[...state.pages,...archivedPages]};
    const link=document.createElement('a');
    const name='civis-engine-'+data.savedAt.slice(0,10);
    const blob=new Blob([JSON.stringify(data)],{type:'application/json'});
    const split=blob.size>3*1024*1024;
    if(split){
      const {zipSync,strToU8}=await import('fflate');
      const items={};
      for(const [index,project] of data.projects.entries()){
        const part={...data,projects:[project],pages:data.pages.filter(page=>page.project===project.id)};
        const bytes=strToU8(JSON.stringify(part));
        if(bytes.length>3*1024*1024)throw Error('Egy projekt meghaladja a 3 MB-os importhatárt.');
        items['projekt-'+(index+1)+'.json']=bytes;
      }
      link.href=URL.createObjectURL(new Blob([zipSync(items,{level:0})],{type:'application/zip'}));
    }else link.href=URL.createObjectURL(blob);
    link.download=name+(split?'.zip':'.json');
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
    notice(split?'A ZIP-ben projektenként külön JSON-fájlt találsz.':'A JSON-mentés elkészült.');
  });
  render();
  return ()=>{clearTimeout(flowTimer);seq++;studio.discard();window.removeEventListener('beforeunload',beforeUnload)};
}

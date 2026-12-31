const $=id=>document.getElementById(id);
function tag(type,text='',cls=''){
  const n=document.createElement(type);n.textContent=text;n.className=cls;return n;
}
function btn(label,fn,cls='outline'){
  const b=tag('button',label,cls);b.type='button';b.onclick=fn;return b;
}
const date=v=>new Date(v).toLocaleString('hu-HU',{dateStyle:'short',timeStyle:'short'});
const label=v=>v.theme+' · v'+v.rev;
function group(title){
  const d=tag('details');d.append(tag('summary',title));return d;
}
function input(parent,text,type='text',limit=100){
  const l=tag('label',text),el=tag(type==='textarea'?'textarea':'input');
  el.maxLength=limit;l.append(el);parent.append(l);return el;
}
export function versionsPanel(project,request,ready,load,copied){
  const dialog=$('versionsDlg'),body=$('vBody'),message=$('vMessage');
  let current,busy=false;
  function show(msg='',bad=false){
    message.className=bad?'error':'success';message.hidden=!msg;message.textContent=msg;
    if(msg)dialog.scrollTop=0;
  }
  async function run(cmd,args={},section=''){
    if(busy)return;
    busy=true;body.inert=true;show();
    try{
      const data=await request({id:current.id,revision:current.revision,cmd,...args});
      if(!dialog.isConnected)return;
      if(cmd==='copy'){await copied(data.id);dialog.close();return}
      if(cmd==='load'){load(data.plan,data.rev);dialog.close();return}
      draw(data,section);
    }catch(e){if(dialog.isConnected)show(e.message,true)}
    finally{busy=false;body.inert=false}
  }
  $('versionsBtn').onclick=()=>{
    current=project();if(!current)return;
    body.replaceChildren();$('vProject').textContent=current.name+' · '+current.domain;
    dialog.showModal();
    if(!ready()){show('Előbb mentsd a módosításokat, vagy várd meg a terv betöltését.',true);return}
    run('list');
  };
  $('vClose').onclick=()=>{if(!busy)dialog.close()};
  dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
  dialog.onclose=()=>body.replaceChildren();
  function draw({versions,latest,notes,reviews,created},section){
    body.replaceChildren();
    const lookup=id=>label(versions.find(v=>v.id===id));
    const address=id=>location.origin+'/bemutato.html#'+id;
    const top=tag('div','','vRow');
    for(const v of latest)top.append(btn(label(v)+' betöltése',()=>run('load',{version:v.id})));
    body.append(top,tag('p','Az A és a B sablon mentése külön verziót hoz létre. A betöltött tervet a Terv mentése gombbal teheted aktuálissá.'));
    if(created){
      const box=tag('section','','vSecret');
      box.append(tag('b','A jelszót most mentsd el. Csak egyszer látható.'));
      for(const [text,value] of [['Ügyféllink',address(created.id)],['Jelszó',created.password]]){
        const el=input(box,text);el.readOnly=true;el.value=value;
        box.append(btn('Másolás',async e=>{try{await navigator.clipboard.writeText(value);e.target.textContent='Másolva'}catch{el.select()}}));
      }
      box.append(tag('p','A jelszót külön csatornán add át. A rendszer nem küld automatikus üzenetet.'));
      body.append(box);dialog.scrollTop=0;
    }
    const sharing=group('Megosztás és visszajelzések ('+reviews.length+')');sharing.open=section===''||section==='share';
    if(latest.length){
      const row=tag('div','','vRow'),choice=tag('select'),days=tag('select');
      choice.setAttribute('aria-label','Megosztott változatok');days.setAttribute('aria-label','Érvényesség');
      if(latest.length===2)choice.add(new Option('A és B együtt','AB'));
      for(const v of latest)choice.add(new Option(label(v),v.theme));
      for(const day of [1,7,14,30])days.add(new Option(day+' nap',day));days.value='7';
      row.append(choice,days,btn('Védett link létrehozása',()=>{
        const selected=latest.filter(v=>choice.value.includes(v.theme));
        if(confirm('Megosztásra kiválasztva: '+selected.map(label).join(', ')+' · '+days.value+' nap. Létrehozod a linket?'))
          run('share',{choice:choice.value,days:Number(days.value),versions:selected.map(v=>v.id)});
      },'mainBtn'));
      sharing.append(row);
    }else sharing.append(tag('p','A linkhez először ments egy tervet.'));
    for(const r of reviews){
      const item=tag('section'),disabled=r.revoked||r.expired;
      item.append(tag('b',r.versions.map(lookup).join(' / ')),tag('p',r.revoked?'Visszavonva':(r.expired?'Lejárt · ':'Érvényes eddig · ')+date(r.expires_at)));
      item.append(tag('p',openHistory(r)),btn('Projektösszefoglaló nyomtatása',()=>printReview(current,r,lookup)));
      if(r.decision)item.append(tag('strong',(r.decision==='approve'?'Jóváhagyva':'Módosítást kér')+' · '+lookup(r.chosen)+' · '+date(r.decided_at)),tag('p',r.feedback));
      else if(!disabled)item.append(tag('p','Válaszra vár'));
      if(!disabled){
        const link=input(item,'Ügyféllink');link.readOnly=true;link.value=address(r.id);
        item.append(btn('Visszavonás',()=>{if(confirm('Megszünteted a link hozzáférését?'))run('revoke',{review:r.id})}));
      }
      sharing.append(item);
    }
    const history=group('Verzióelőzmények ('+versions.length+')');
    for(const v of versions){
      const row=tag('div','','vRow');
      row.append(tag('span',label(v)+' · '+date(v.created_at)),btn('Visszaállítás a szerkesztőbe',()=>run('load',{version:v.id})));
      history.append(row);
    }
    const tasks=group('Belső jegyzetek ('+notes.filter(n=>!n.done).length+' nyitott)');tasks.open=section==='note';
    const note=input(tasks,'Új belső feladat vagy megjegyzés','textarea',2000);
    tasks.append(btn('Jegyzet mentése',()=>run('note',{text:note.value},'note')));
    for(const n of notes){
      const row=tag('div','','vRow');
      row.append(tag(n.done?'s':'span',n.body),btn(n.done?'Újranyitás':'Kész',()=>run('toggle',{note:n.id},'note')));
      tasks.append(row);
    }
    const copy=group('Projekt másolása');
    copy.append(tag('p','Az utolsó A és B terv, a nyilvános elérhetőségek, képek és SEO-szövegek átkerülnek. Az indexelés kikapcsolva marad. Ellenőrizd az adatokat átadás előtt.'));
    const name=input(copy,'Új projektnév'),domain=input(copy,'Új domain','text',253);
    copy.append(btn('Másolat létrehozása',()=>run('copy',{name:name.value,domain:domain.value})));
    body.append(sharing,history,tasks,copy);
  }
}

function openHistory(r){
  if(r.open_count==null)return 'A méréshez telepítsd a 004_review_opens.sql bővítést.';
  return Number(r.open_count)?'Megnyitások száma · '+r.open_count+'   |   Első · '+date(r.first_opened_at)+'   |   Legutóbbi · '+date(r.last_opened_at):'Még nincs mért megnyitás';
}
function printReview(project,r,lookup){
  const summary=tag('article');
  summary.id='reviewPrint';
  summary.append(tag('b','Cívis Web Stúdió  /  Projektösszefoglaló'),tag('h1',project.name),
    tag('p',project.domain),tag('h2','Bemutatott tervek'),tag('p',r.versions.map(lookup).join('  /  ')),
    tag('p','Létrehozva · '+date(r.created_at)),tag('p',r.revoked?'Visszavonva':(r.expired?'Lejárt · ':'Érvényes eddig · ')+date(r.expires_at)),
    tag('p',openHistory(r)),tag('h2','Ügyfélválasz'));
  if(r.decision)summary.append(tag('strong',(r.decision==='approve'?'Jóváhagyva':'Módosítás kérve')+' · '+lookup(r.chosen)+' · '+date(r.decided_at)),tag('p',r.feedback));
  else summary.append(tag('p','Nem érkezett válasz.'));
  summary.append(tag('small','Összeállítva · '+date(Date.now())+'   /   A terv jóváhagyása külön lépés a közzétételtől.'));
  document.body.append(summary);
  try{window.print()}finally{summary.remove()}
}

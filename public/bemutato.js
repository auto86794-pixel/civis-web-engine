'use strict';
const $=id=>document.getElementById(id);
const id=location.hash.slice(1);
let password='',version='',expiry,busy=false;
function statusText(text){
  $('info').textContent=text;$('info').hidden=!text;
}
function closeReview(message=''){
  password='';version='';clearTimeout(expiry);$('opinion').close();$('response').reset();$('pass').value='';
  $('gate').hidden=false;$('review').hidden=true;$('leave').hidden=true;
  $('preview').removeAttribute('srcdoc');$('versions').replaceChildren();statusText(message);
  purge();
}
async function request(args){
  const res=await fetch('/api/engine',{method:'POST',credentials:'omit',cache:'no-store',
    headers:{'Content-Type':'application/json','X-Civis':'1'},
    body:JSON.stringify({action:'guest',data:{id,password,...args}}),signal:AbortSignal.timeout(25000)});
  const data=await res.json();
  if(!res.ok)throw Error(data.error||'A bemutató nem érhető el.');
  return data;
}
function label(v){return v.theme+' terv · v'+v.rev}
const panes=[$('preview'),$('second')];
let compared=false,current=[],width=1280;
const sheets=new Map();
function purge(){
  for(const frame of panes){frame.onload=null;frame.removeAttribute('srcdoc')}
  for(const url of sheets.values())URL.revokeObjectURL(url);
  sheets.clear();current=[];compared=false;$('summary').replaceChildren();
  $('pair').hidden=true;$('active').textContent=$('selection').textContent='';
}
function resize(){
  for(const frame of panes){
    const box=frame.parentElement;
    if(!box.clientWidth)continue;
    const scale=Math.min(1,box.clientWidth/width);
    frame.style.width=width+'px';
    frame.style.height=Math.ceil(box.clientHeight/scale)+'px';
    frame.style.transform='scale('+scale+')';
    frame.style.left=(box.clientWidth-width*scale)/2+'px';
  }
}
const observer=new ResizeObserver(resize);
for(const frame of panes)observer.observe(frame.parentElement);
for(const button of $('sizes').children)button.onclick=()=>{
  width=Number(button.dataset.width);
  for(const b of $('sizes').children)b.setAttribute('aria-pressed',String(b===button));
  resize();
};
function render(frame,data){
  if(sheets.has(frame))URL.revokeObjectURL(sheets.get(frame));
  const css=URL.createObjectURL(new Blob([data.css],{type:'text/css'}));
  sheets.set(frame,css);
  frame.onload=()=>{
    const doc=frame.contentDocument;if(!doc)return;
    window.civisMenu?.(doc);animateStats(doc);
    doc.addEventListener('click',e=>{
      const a=e.target.closest('a[data-route]');
      if(a){e.preventDefault();show(data.selected,a.dataset.route,compared,frame)}
    });
  };
  frame.srcdoc=data.html.replace('href="style.css"','href="'+css+'"');
}
function line(type,value){
  const n=document.createElement(type);n.textContent=value;$('summary').append(n);
}
function refresh(){
  const selected=current.find(v=>v.id===version);
  const chosen=current.find(v=>v.id===selected.chosen);
  $('versions').replaceChildren();
  for(const v of current){
    const b=document.createElement('button');b.textContent=label(v);
    b.setAttribute('aria-pressed',String(!compared&&v.id===version));
    b.onclick=()=>{if(compared||v.id!==version)show(v.id)};
    $('versions').append(b);
  }
  if(current.length===2){
    const b=document.createElement('button');b.textContent='Összehasonlítás';
    b.setAttribute('aria-pressed',String(compared));b.onclick=()=>{if(!compared)show(version,'',true)};
    $('versions').append(b);
  }
  $('pair').hidden=!compared;$('stage').classList.toggle('split',compared);
  $('active').textContent=compared?(selected.decision?'A és B terv összehasonlítása':'Válassz tervet a visszajelzéshez'):selected.brand+'  /  '+label(selected);
  $('give').hidden=compared||!!selected.decision;
  for(const [i,pane] of panes.entries()){
    const bar=pane.closest('article').querySelector('.caption');
    bar.hidden=!compared;
    if(!compared)continue;
    const v=current[i];
    bar.firstElementChild.textContent=label(v);
    bar.lastElementChild.hidden=!!selected.decision;
    bar.lastElementChild.textContent='Visszajelzés · '+v.theme;
    bar.lastElementChild.onclick=()=>respond(v);
  }
  const decision=chosen?(selected.alternative?'Másik változat kérve · ':selected.decision==='approve'?'Jóváhagyva · ':'Módosítás kérve · ')+label(chosen):'';
  statusText(decision);
  $('summary').replaceChildren();
  line('b','Cívis Web Stúdió  /  Projektösszefoglaló');
  line('h1',current.map(v=>v.brand).filter((x,i,a)=>a.indexOf(x)===i).join(' / '));
  for(const v of current){line('h2',label(v));line('p',v.headline)}
  line('h2','Visszajelzés');line('p',decision||'Még nem érkezett válasz.');
  if(selected.decided_at)line('p',new Date(selected.decided_at).toLocaleString('hu-HU'));
  line('p','A bemutató lejárata · '+new Date(selected.expires_at).toLocaleString('hu-HU'));
  line('p','A jóváhagyás után a közzététel külön történik.');
  resize();
}
async function show(target,route='',split=false,frame=null){
  if(busy)return;
  busy=true;document.body.inert=true;statusText('Betöltés…');
  try{
    const data=await request({version:target,route});
    if(!password)return;
    if(split&&!frame){
      const other=data.versions.find(v=>v.id!==data.selected);
      const alt=await request({version:other.id});
      if(!password)return;
      for(const [i,v] of data.versions.entries())render(panes[i],v.id===data.selected?data:alt);
      current=alt.versions;
    }else{
      render(frame||panes[0],data);
      current=data.versions;
      if(!split){panes[1].onload=null;panes[1].removeAttribute('srcdoc');
        if(sheets.has(panes[1]))URL.revokeObjectURL(sheets.get(panes[1]));sheets.delete(panes[1])}
    }
    compared=split;version=data.selected;
    $('gate').hidden=true;$('leave').hidden=false;$('review').hidden=false;
    refresh();
    clearTimeout(expiry);
    expiry=setTimeout(()=>closeReview('A bemutató lezárult. A link lejártáig újra beléphetsz.'),Math.min(1800000,Math.max(0,Date.parse(current[0].expires_at)-Date.now())));
  }catch(e){closeReview(e.message)}
  finally{busy=false;document.body.inert=false}
}
function respond(v){
  if($('selection').dataset.version!==v.id)$('response').reset();
  $('selection').dataset.version=v.id;
  $('selection').textContent=label(v)+' · '+v.brand;
  $('opinion').querySelector('[value=alternative]').hidden=v.alternative==null;
  $('opinion').showModal();
}
$('print').onclick=()=>window.print();
$('gate').onsubmit=e=>{e.preventDefault();password=$('pass').value;$('pass').value='';show()};
$('leave').onclick=()=>closeReview();
$('give').onclick=()=>respond(current.find(v=>v.id===version));
$('back').onclick=()=>$('opinion').close();
$('response').onsubmit=async e=>{
  e.preventDefault();
  const decision=e.submitter?.value,feedback=$('comment').value.trim();
  if(!decision||busy)return;
  if(decision==='changes'&&!feedback)return alert('Írd le, mit szeretnél módosítani.');
  if(!confirm((decision==='alternative'?'Másik változatot kérsz? ':decision==='approve'?'Jóváhagyod ezt a tervet? ':'Elküldöd a módosításkérést? ')+$('selection').textContent))return;
  busy=true;$('response').inert=true;
  try{
    const chosen=$('selection').dataset.version;
    const result=await request({cmd:'decide',version:chosen,decision,feedback});
    if(!password)return;
    for(const v of current)Object.assign(v,{alternative:decision==='alternative',decision,chosen,decided_at:result.decided_at});
    refresh();
    $('opinion').close();$('give').hidden=true;statusText('Köszönjük! '+({alternative:'Másik változatot kértél',changes:'Módosítást kértél',approve:'Elfogadtad a tervet'})[decision]+' · '+$('selection').textContent);
  }catch(e){alert(e.message)}
  finally{busy=false;$('response').inert=false}
};
window.addEventListener('hashchange',()=>location.reload());
window.addEventListener('pagehide',()=>closeReview());
function animateStats(doc){
  if(!doc||typeof IntersectionObserver==='undefined'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const el=entry.target;
      observer.unobserve(el);
      const n=Number(el.dataset.count),start=performance.now();
      function tick(now){
        if(!el.isConnected)return;
        const t=Math.max(0,Math.min(1,(now-start)/1050));
        el.textContent=String(Math.round(n*(1-(1-t)**3)));
        if(t<1)requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  });
  doc.querySelectorAll('[data-count]').forEach(el=>observer.observe(el));
}

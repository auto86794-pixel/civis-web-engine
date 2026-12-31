'use strict';
const $=id=>document.getElementById(id);
const id=location.hash.slice(1);
let password='',version='',sheet,expiry,busy=false;
function statusText(text){
  $('info').textContent=text;$('info').hidden=!text;
}
function closeReview(message=''){
  password='';version='';clearTimeout(expiry);$('opinion').close();$('response').reset();$('pass').value='';
  $('gate').hidden=false;$('review').hidden=true;$('leave').hidden=true;
  $('preview').removeAttribute('srcdoc');$('versions').replaceChildren();statusText(message);
  if(sheet)URL.revokeObjectURL(sheet);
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
async function show(target,route=''){
  if(busy)return;
  busy=true;document.body.inert=true;statusText('Betöltés…');
  try{
    const data=await request({version:target,route});
    if(!password)return;
    version=data.selected;
    const selected=data.versions.find(v=>v.id===version);
    const chosen=data.versions.find(v=>v.id===selected.chosen);
    $('versions').replaceChildren();
    for(const v of data.versions){
      const b=document.createElement('button');b.textContent=label(v);
      b.setAttribute('aria-pressed',String(v.id===version));b.onclick=()=>{if(v.id!==version){$('response').reset();show(v.id)}};
      $('versions').append(b);
    }
    if(sheet)URL.revokeObjectURL(sheet);
    sheet=URL.createObjectURL(new Blob([data.css],{type:'text/css'}));
    $('preview').onload=()=>{window.civisMenu?.($('preview').contentDocument);animateStats($('preview').contentDocument);$('preview').contentDocument?.addEventListener('click',e=>{
      const a=e.target.closest('a[data-route]');
      if(a){e.preventDefault();show(version,a.dataset.route)}
    });};
    $('preview').srcdoc=data.html.replace('href="style.css"','href="'+sheet+'"');
    $('gate').hidden=true;$('leave').hidden=false;$('review').hidden=false;
    $('active').textContent=$('selection').textContent=label(selected);
    $('give').hidden=!!selected.decision;
    statusText(chosen?(selected.decision==='approve'?'Jóváhagyva · ':'Módosítás kérve · ')+label(chosen):'');
    clearTimeout(expiry);
    expiry=setTimeout(()=>closeReview('A bemutató lezárult. A link lejártáig újra beléphetsz.'),Math.min(1800000,Math.max(0,Date.parse(selected.expires_at)-Date.now())));
  }catch(e){closeReview(e.message)}
  finally{busy=false;document.body.inert=false}
}
$('gate').onsubmit=e=>{e.preventDefault();password=$('pass').value;$('pass').value='';show()};
$('leave').onclick=()=>closeReview();
$('give').onclick=()=>$('opinion').showModal();
$('back').onclick=()=>$('opinion').close();
$('response').onsubmit=async e=>{
  e.preventDefault();
  const decision=e.submitter?.value,feedback=$('comment').value.trim();
  if(!decision||busy)return;
  if(decision==='changes'&&!feedback)return alert('Írd le, mit szeretnél módosítani.');
  if(!confirm((decision==='approve'?'Jóváhagyod ezt a tervet? ':'Elküldöd a módosításkérést? ')+$('selection').textContent))return;
  busy=true;$('response').inert=true;
  try{
    await request({cmd:'decide',version,decision,feedback});
    $('opinion').close();$('give').hidden=true;statusText('Köszönjük! Rögzítettük a választ · '+$('selection').textContent);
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

export const modes={message:'Üzenetküldés',callback:'Visszahívást kérek',meeting:'Időpontot kérek'};
export const blank=()=>({message:false,callback:false,meeting:false,call:false,heading:'Miben segíthetünk?',faq:[]});
export function validateInbox(s){
  const cfg=s.inbox;
  if(cfg===undefined)return;
  const check=(ok,msg)=>{if(!ok)throw Error(msg||'Hibás űrlapbeállítás.')};
  const text=(v,max)=>{check(typeof v==='string'&&v.trim()&&v.length<=max&&!v.includes('\0'),'Töltsd ki a címet és a GYIK minden mezőjét.');return v.trim()};
  const out=blank();check(cfg&&typeof cfg==='object');
  for(const key of [...Object.keys(modes),'call']){
    check(typeof cfg[key]==='boolean');out[key]=cfg[key];
  }
  check(!cfg.call||s.phone?.trim(),'A lebegő gombhoz adj meg telefonszámot a Kapcsolat és lábléc résznél.');
  check(!active(s).length||s.privacy?.trim(),'Az űrlapokhoz add meg az adatkezelési tájékoztató HTTPS-címét a Kapcsolat és lábléc résznél.');
  out.heading=text(cfg.heading,100);
  check(Array.isArray(cfg.faq)&&cfg.faq.length<=12);
  out.faq=cfg.faq.map(row=>({q:text(row?.q,160),a:text(row?.a,1500)}));
  return out;
}
export const active=s=>Object.keys(modes).filter(key=>s.inbox?.[key]);
export function editInbox(s,redraw,change){
  s.inbox??=blank();
  const cfg=s.inbox,root=document.getElementById('requests');
  root.querySelectorAll('[data-mode]').forEach(input=>{
    const key=input.dataset.mode;
    input.checked=cfg[key];
    input.oninput=()=>{cfg[key]=input.checked;redraw()};
  });
  const title=document.getElementById('inboxTitle');
  title.value=cfg.heading;title.oninput=()=>cfg.heading=title.value;
  const list=document.getElementById('questions');list.replaceChildren();
  cfg.faq.forEach((row,i)=>{
    const box=document.createElement('fieldset');
    box.innerHTML='<legend>'+(i+1)+'. kérdés</legend><label>Kérdés<input maxlength="160" required></label><label>Válasz<textarea maxlength="1500" rows="4" required></textarea></label>';
    for(const [key,selector] of [['q','input'],['a','textarea']]){
      const el=box.querySelector(selector);el.value=row[key];el.oninput=()=>row[key]=el.value;
    }
    for(const [label,d] of [['Fel',-1],['Le',1],['Törlés',0]]){
      const b=document.createElement('button');b.type='button';b.textContent=label;b.className='linkBtn';b.disabled=d!==0&&!cfg.faq[i+d];
      b.onclick=()=>{
        if(d)[cfg.faq[i],cfg.faq[i+d]]=[cfg.faq[i+d],row];
        else if(confirm('Törlöd a kérdést és a választ?'))cfg.faq.splice(i,1);
        redraw();
      };
      box.append(b);
    }
    list.append(box);
  });
  const add=document.getElementById('questionAdd');add.disabled=cfg.faq.length>=12;
  add.onclick=()=>{if(cfg.faq.length<12){cfg.faq.push({q:'',a:''});redraw();list.lastChild.querySelector('input').focus()}};
}
export function inquiries(s,preview,esc){
  const cfg=s.inbox||blank(),kinds=active(s);
  const faq=cfg.faq.length?`<section class="wrap questions" id="gyik"><h2>Gyakori kérdések</h2>${cfg.faq.map(r=>`<details><summary>${esc(r.q)}</summary><p>${esc(r.a)}</p></details>`).join('')}</section>`:'';
  const menu=(faq?'<a href="#gyik">GYIK</a>':'')+(kinds.length?'<a href="#keres">Érdeklődés</a>':'');
  const call=cfg.call&&s.phone?`<a class="callNow cta" ${preview?'aria-disabled="true"':'href="tel:'+s.phone.replace(/[^+0-9]/g,'')+'"'} aria-label="Hívás ${esc(s.phone)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 3h4l2 5-3 2q2 4 6 6l2-3 5 2v4q0 3-4 2Q5 18 3 7q-1-4 2-4Z"/></svg>Hívás</a>`:'';
  const privacy=preview?'':'href="'+esc(s.privacy||'')+'" target="_blank" rel="noopener noreferrer"';
  const rows=kinds.map(k=>{
    const message=k==='message',meeting=k==='meeting';
    return `<details class="request" id="${k}" ${kinds.length===1?'open':''}><summary>${modes[k]}</summary>
    <form method="post" action="/api/contact" data-kind="${k}">
    <label>Név<input name="name" autocomplete="name" maxlength="100" required></label>
    ${k==='callback'?'':'<label>E-mail-cím<input name="email" type="email" maxlength="200" autocomplete="email" required></label>'}
    ${message?'':'<label>Telefonszám<input name="phone" type="tel" autocomplete="tel" maxlength="32" required></label>'}
    ${meeting?'<label>Javasolt időpont (magyar idő szerint)<input type="datetime-local" name="when" required></label><p>Az időpontot külön igazoljuk vissza.</p>':''}
    <label>${message?'Üzenet':meeting?'Megjegyzés (opcionális)':'Mikor hívhatunk? (opcionális)'}<textarea rows="3" maxlength="1800" name="note" ${message?'required':''}></textarea></label>
    <label hidden>Honlap<input name="website" autocomplete="off" tabindex="-1"></label>
    <label class="agree"><input type="checkbox" name="consent" required><span>Megismertem az <a ${privacy}>adatkezelési tájékoztatót</a>, és hozzájárulok adataim kezeléséhez a megkeresésem megválaszolása céljából.</span></label>
    <button class="cta" type="submit" disabled>${preview?'Előnézet · küldés kikapcsolva':'Kérés elküldése'}</button>
    <noscript>A beküldéshez engedélyezd a JavaScriptet.</noscript><p role="status" aria-live="polite"></p>
    </form></details>`;
  }).join('');
  return {menu,body:faq+(rows?`<section class="wrap questions" id="keres"><h2>${esc(cfg.heading)}</h2>${rows}</section>`:'')+call};
}
export const formStyle=`
.questions{padding:42px 0 54px;border-top:1px solid #87978b66}
.questions h2{margin:0 0 26px}.questions details{border-bottom:1px solid #87978b66}
.questions summary{list-style:none;padding:20px 0;cursor:pointer;font-size:18px;font-weight:bold;display:flex;justify-content:space-between;gap:12px}
.questions summary::after{content:'+'}.questions details[open] summary::after{content:'−'}
.questions details>p{margin-top:0;padding-bottom:18px;max-width:76ch}
.request form{max-width:690px;padding:0 0 20px;display:grid;gap:14px;grid-template-columns:100%}
.request label:not([hidden]){display:grid;gap:5px;font-weight:bold;font-size:14px;min-width:0}
.request input,.request textarea{font:16px Arial;color:#14251e;background:#fff;border:1px solid #85958e;border-radius:6px;padding:13px;width:100%;min-width:0}
.request .agree{grid-template-columns:22px 1fr;align-items:start}.agree input{width:17px;height:17px;margin:3px 0}
.agree span{font-weight:400}.agree a{text-decoration:underline}.request p{margin:0}
.request button{border:0;font:inherit;font-weight:bold;cursor:pointer;justify-self:start}
.request button:disabled{opacity:.72;cursor:default}
.callNow{display:flex;align-items:center;gap:8px;position:fixed;bottom:18px;right:18px;z-index:3;box-shadow:0 4px 20px #0003}
.callNow svg{width:20px;height:20px;color:inherit;margin:0}
body:has(.callNow) footer{padding-bottom:85px}
`;
export const formClient=`
function showInquiry(){
  const target=document.getElementById(location.hash.slice(1));
  if(target?.classList.contains('request'))target.open=true;
}
showInquiry();window.addEventListener('hashchange',showInquiry);
for(const form of document.querySelectorAll('form[data-kind]')){
 const btn=form.querySelector('button'),status=form.querySelector('[role=status]');
 if(location.protocol==='file:'){status.textContent='A küldés csak beállított szerveren működik.';continue}
 btn.disabled=false;
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(btn.disabled)return;
  btn.disabled=true;status.textContent='Küldés folyamatban…';
  const data=Object.fromEntries(new FormData(form));
  data.kind=form.dataset.kind;data.consent=form.elements.consent.checked;
  try{
   const response=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(16000)});
   const result=await response.json();
   if(response.ok&&result.ok===true){
    form.reset();status.textContent=data.kind==='meeting'?'Köszönjük! Az időpontot külön igazoljuk vissza.':'Köszönjük a megkeresést! Hamarosan jelentkezünk.';
   }else status.textContent=response.status===429?'Túl sok kérés. Próbáld újra később.':response.status===400?'Ellenőrizd a mezőket és a megadott időpontot.':'A beküldést nem sikerült megerősíteni. Keress minket a megadott elérhetőségeken.';
  }catch{status.textContent='A küldést nem sikerült megerősíteni. Kérjük, keress minket más módon.'}
  finally{btn.disabled=false}
 });
}
`;

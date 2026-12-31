import { workspace } from './workspace.js';

const $ = id => document.getElementById(id);
const field = $('password');
const account = 'Cívis Web Engine';
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('cwe-admin') : null;
let generation = 0, timer, dispose;
function message(text='', ok=false) {
  const box = $('entryMessage');
  box.hidden = !text;
  box.className = ok ? 'success':'error';
  box.textContent = text;
}
function loginButton(busy=false, label='Belépés') {
  $('signIn').disabled = busy;
  $('signIn').querySelector('span').textContent = label;
}
function togglePassword(show) {
  field.type = show ? 'text':'password';
  $('showPassword').setAttribute('aria-pressed',String(show));
  $('showPassword').setAttribute('aria-label',show?'Jelszó elrejtése':'Jelszó megjelenítése');
  $('showPassword').querySelector('use').setAttribute('href','/icons.svg#'+(show?'EyeOff':'Eye'));
}
$('showPassword').onclick = () => togglePassword(field.type==='password');

function lock(note='',ok=false) {
  generation++;dispose?.();dispose=null;
  clearTimeout(timer);
  document.querySelectorAll('dialog[open]').forEach(x=>x.close());
  $('mount').hidden=true;
  $('mount').replaceChildren();
  $('entry').hidden=false;
  field.value='';
  togglePassword(false);
  message(note,ok);
  loginButton();
  document.title='Belépés · '+account;
  window.scrollTo(0,0);
}

async function request(action,data) {
  const current=generation;
  let response, body;
  try {
    response = await fetch('/api/engine',{method:'POST', credentials:'same-origin', cache:'no-store',
      headers:{'Content-Type':'application/json','X-Civis':'1'},body:JSON.stringify({action,data}),
      signal:AbortSignal.timeout(22000)});
    body = await response.json();
  } catch {
    throw new Error('A szerver nem elérhető. Ellenőrizd a kapcsolatot és a Vercel API telepítését.');
  }
  if (current!==generation) throw new Error('A munkamenet megváltozott.');
  if (!response.ok) {
    const error=Object.assign(new Error(body.error||'A művelet nem sikerült.'),{status:response.status});
    if (response.status===401 && action!=='login' && !$('mount').hidden) lock(error.message);
    throw error;
  }
  return body;
}

async function openWorkspace(probe=false) {
  const state=await request(probe?'session':'read');
  if (state.signedIn===false) return;
  field.value='';
  togglePassword(false);
  $('mount').replaceChildren($('workspace').content.cloneNode(true));
  $('entry').hidden=true;
  $('mount').hidden=false;
  timer=setTimeout(()=>lock('A munkamenet lejárt. Jelentkezz be újra.'), Math.max(0, Date.parse(state.expiresAt)-state.serverTime));
  dispose=workspace(state,request,()=>{lock('Sikeresen kijelentkeztél.',true);channel?.postMessage('logout');});
}
if(channel)channel.onmessage=e=>{if(e.data==='logout')lock('Kijelentkeztél egy másik ablakban.');};
window.addEventListener('pageshow', event=>{if(event.persisted) location.reload();});
window.addEventListener('pagehide', event=>{if(event.persisted)lock();});
$('loginForm').onsubmit=async event=>{
  event.preventDefault();
  if ($('signIn').disabled || !field.value) return;
  loginButton(true,'Belépés…');
  message();
  try {
    await request('login',{password:field.value});
    field.value='';
    await openWorkspace();
  } catch(error) {
    message(error.message);
    if(error.status===401) { field.value=''; field.focus(); }
  } finally {loginButton();}
};

openWorkspace(true).catch(e=>{ if(e.status!==401) message(e.message); }).finally(()=>loginButton());

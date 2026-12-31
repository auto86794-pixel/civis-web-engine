import {premiumDefaults,symbols} from './premium.js';
export function applyPremium(s){
 const topics=(s.subpages||[]).filter(p=>p.parent&&p.kind==='page').map(p=>p.menu.trim()).filter(Boolean);
 s.premium={...premiumDefaults,gradient:s.theme==='A'?'rings':'soft',topics:s.email?[...new Set(topics)].slice(0,12):[]};
 if(s.photo){s.layout=s.theme==='A'?'split':'cover';s.heroCenter=false}
}
export function premiumEditor(s,refresh){
 const el=id=>document.getElementById(id);
 const p=s.premium;
 el('premiumOptions').hidden=!p;
 el('premiumSwitch').checked=!!p;
 el('premiumSwitch').oninput=e=>{
  if(e.target.checked)applyPremium(s);
  else delete s.premium;
  refresh();
 };
 if(!p)return;
 for(const k of ['header','arch','cards','gradient','label','topics']){
  const control=el('pro-'+k);
  const prop=control.type==='checkbox'?'checked':'value';
  control[prop]=k==='topics'?p.topics.join('\n'):p[k];
  control.oninput=()=>{
   p[k]=k==='topics'?control.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean):control[prop];
  };
 }
 const list=el('pro-icons');list.replaceChildren();
 s.blocks.forEach((b,i)=>{
  if(b.kit)return;
  const label=document.createElement('label'),select=document.createElement('select');
  label.textContent=(i+1)+'. '+b.menu;
  for(const [key,text] of Object.entries(symbols))select.append(new Option(text,key));
  select.value=b.icon||'auto';
  select.oninput=()=>{if(select.value==='auto')delete b.icon;else b.icon=select.value};
  label.append(select);list.append(label);
 });
}

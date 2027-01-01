import {compositionEditor} from './compositionEditor.js';
import {moveLinks} from './links.js';

function node(tag,text='',cls=''){
  const el=document.createElement(tag);
  el.textContent=text;el.className=cls;
  return el;
}
function action(text,fn){
  const btn=node('button',text,'linkBtn');btn.type='button';btn.onclick=fn;
  return btn;
}
function choice(root,obj,key,title,options){
  const label=node('label',title),select=node('select');
  select.append(new Option('Sablon szerint',''));
  for(const [v,name] of options)select.append(new Option(name,v));
  select.value=obj[key]??'';
  select.oninput=()=>{if(select.value)obj[key]=Number(select.value);else delete obj[key]};
  label.append(select);root.append(label);
}
export function arrange(page,from,to,copy=false){
  const list=page.blocks,previous=list.slice();
  if(!list[from]||!list[to]||(copy&&list.length>=9))return;
  if(copy)list.splice(from+1,0,structuredClone(list[from]));
  else list.splice(to,0,list.splice(from,1)[0]);
  if(page.theme)moveLinks(page,previous);
}
export function orderPanel(root,page,refresh){
  const panel=node('div','','blockOrder');
  choice(panel,page,'columns','Blokkok elrendezése',[1,2,3].map(n=>[n,n+' oszlop']));
  panel.append(node('small','Húzd a sorokat a kívánt helyre, vagy használd a nyilakat.'));
  let source;
  page.blocks.forEach((b,i)=>{
    const row=node('div','','orderRow');
    row.draggable=true;
    const label=node('span',(i+1)+'. '+(b.title||'Névtelen blokk'));
    row.append(label);row.title=label.textContent;
    row.classList.toggle('mutedBlock',!!b.hidden);
    const move=j=>{arrange(page,i,j);refresh()};
    for(const dir of [-1,1]){
      const btn=action(dir<0?'↑':'↓',()=>move(i+dir));
      btn.ariaLabel=(i+1)+'. blokk '+(dir<0?'fel':'le');
      btn.disabled=!page.blocks[i+dir];row.append(btn);
    }
    const hide=action(b.hidden?'Mutat':'Elrejt',()=>{b.hidden=!b.hidden;refresh()});
    hide.ariaLabel=(i+1)+'. blokk '+hide.textContent;
    row.append(hide);
    row.ondragstart=e=>{source=i;e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move'};
    row.ondragover=e=>{if(source!=null){e.preventDefault();row.classList.add('landing')}};
    row.ondragleave=e=>{if(!row.contains(e.relatedTarget))row.classList.remove('landing')};
    row.ondragend=()=>{source=null;panel.querySelectorAll('.landing').forEach(el=>el.classList.remove('landing'))};
    row.ondrop=e=>{
      if(source==null)return;
      e.preventDefault();arrange(page,source,i);source=null;refresh();
    };
    panel.append(row);
  });
  if(page.theme&&page.blocks.some(b=>b.hidden))panel.append(node('small','A rejtett blokkokra mutató egyedi gombok átmenetileg a Kapcsolathoz vezetnek.'));
  root.append(panel);
}
export function formatPanel(box,page,i,refresh){
  const b=page.blocks[i],panel=node('details','','blockFormat');
  const copy=action('Másolás',()=>{arrange(page,i,i,true);refresh()});
  copy.disabled=page.blocks.length>=9;
  const title=box.querySelectorAll('input')[page.theme?1:0];
  title.addEventListener('input',()=>{
    const row=box.parentElement.querySelectorAll('.orderRow')[i];
    row.title=(i+1)+'. '+(b.title||'Névtelen blokk');row.firstChild.textContent=row.title;
  });
  if(b.hidden)box.querySelector('legend').append(' · rejtett');
  panel.append(node('summary','Háttér és tipográfia'));
  const detail=node('details','','composition'),controls=node('div');
  detail.append(node('summary','Vizuális beállítások'),controls);
  compositionEditor(controls,b);
  box.append(detail);
  const label=node('label','Háttérszín'),color=node('input');
  color.type='color';color.value=b.background||'#ffffff';
  color.oninput=()=>{b.background=color.value};
  label.append(color);panel.append(label);
  choice(panel,b,'size','Szövegméret',[14,16,18,20,22].map(n=>[n,n+' px']));
  choice(panel,b,'space','Belső térköz',[12,20,30,40,52].map(n=>[n,n+' px']));
  panel.append(action('Sablonértékek visszaállítása',()=>{for(const key of ['background','size','space'])delete b[key];refresh()}));
  box.append(panel,copy);
}

// Editing is bound only inside the administrator's iframe after it loads.
export function bindPreview(doc,page,refresh){
  const toggle=document.getElementById('editPreview');
  toggle.disabled=!page;
  if(!page)return;
  const controls=[];
  const attach=(el,target,key,name,max,required)=>{
    if(!el)return;
    const initialTitle=el.getAttribute('title');
    const open=()=>{
      const dialog=document.getElementById('quickEdit'),form=dialog.querySelector('form');
      const field=dialog.querySelector('textarea');
      dialog.querySelector('h2').textContent=name;
      field.maxLength=max;field.value=target[key];field.required=required;
      field.rows=max>200?8:3;field.setCustomValidity('');
      field.oninput=()=>field.setCustomValidity('');
      form.onsubmit=e=>{
        e.preventDefault();
        if(required&&!field.value.trim()){field.setCustomValidity('Töltsd ki a mezőt.');field.reportValidity();return}
        target[key]=field.value;dialog.close();refresh();
      };
      dialog.showModal();field.focus();
    };
    el.onclick=e=>{if(toggle.checked){e.preventDefault();e.stopPropagation();open()}};
    el.onkeydown=e=>{if(toggle.checked&&['Enter',' '].includes(e.key)){e.preventDefault();open()}};
    controls.push(()=>{if(toggle.checked){el.tabIndex=0;el.title=name+' szerkesztése';el.setAttribute('role','button')}
      else{el.removeAttribute('tabindex');el.removeAttribute('role');if(initialTitle)el.title=initialTitle;else el.removeAttribute('title')}});
  };
  attach(doc.querySelector('.hero h1,.chapter h1'),page,'title','Főcím',180,true);
  attach(doc.querySelector('.hero p,.chapter p'),page,'intro','Bevezető',1200,false);
  if(page.theme){
    attach(doc.querySelector('.hero small'),page,'label','Felirat',90,false);
    attach(doc.querySelector('.hero .cta'),page,'button','Gombfelirat',60,true);
  }
  page.blocks.forEach((b,i)=>{
    const article=doc.getElementById('b'+i);
    if(!article)return;
    article.querySelectorAll('.piece').forEach((piece,j)=>{
      const item=b.kit?.items[j];if(!item)return;
      attach(piece.querySelector('h3'),item,'name','Megnevezés',90,true);
      attach(piece.querySelector('.detail,blockquote'),item,'text','Leírás',500,false);
      if(b.kit.kind==='prices')attach(piece.querySelector('strong'),item,'value','Ár',80,true);
    });
    if(b.cta)attach(article.querySelector('.cta'),b,'cta','Gombfelirat',60,true);
    if(b.kit?.button)article.querySelectorAll('.cta').forEach(el=>attach(el,b.kit,'button','Kapcsolati gomb',60,true));
    attach(article?.querySelector('h2'),b,'title','Blokk címe',120,true);
    attach(article?.querySelector('p'),b,'body','Blokk szövege',page.theme?2000:6000,!page.theme);
  });
  toggle.onchange=()=>controls.forEach(fn=>fn());toggle.onchange();
}

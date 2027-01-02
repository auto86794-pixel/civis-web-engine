import {templates,icons,preset,kitHTML,kitCSS} from './kits.js';
const $=id=>document.getElementById(id);
function tag(name,text='',cls=''){
  const el=document.createElement(name);el.className=cls;el.textContent=text;return el;
}
function action(text,fn,cls='linkBtn'){
  const el=tag('button',text,cls);el.type='button';el.onclick=fn;return el;
}
function input(root,obj,key,title,max,multi=false){
  const label=tag('label',title),el=tag(multi?'textarea':'input');
  if(multi)el.rows=3;
  el.maxLength=max;el.value=obj[key];el.oninput=()=>obj[key]=el.value;
  label.append(el);root.append(label);return el;
}
export function kitEditor(box,b,refresh,upload){
  const k=b.kit,kind=k.kind;
  box.querySelector('legend').append(' · '+templates[kind][0]);
  const panel=tag('div','','kitFields');
  const flag=tag('input'),label=tag('label','Ellenőriztem a tartalmat','switch');
  flag.type='checkbox';flag.checked=!k.sample;flag.oninput=()=>k.sample=!flag.checked;
  label.prepend(flag);panel.append(label);
  if(['prices','offer'].includes(kind))input(panel,k,'button','Kapcsolati gomb felirata',60);
  k.items.forEach((item,i)=>{
    const row=tag('details','','kitRow');
    const summary=tag('summary',(i+1)+'. '+item.name);
    row.append(summary);
    const name=input(row,item,'name',kind==='quotes'?'Véleményező':kind==='team'?'Név':'Megnevezés',90);
    name.addEventListener('input',()=>summary.textContent=(i+1)+'. '+item.name);
    if(kind==='services'){
      const label=tag('label','Ikon'),select=tag('select');
      for(const [key,text] of Object.entries(icons))select.add(new Option(text,key));
      select.value=item.value;select.oninput=()=>item.value=select.value;
      label.append(select);row.append(label);
    }
    if(kind==='stats'){
      const val=input(row,item,'value','Érték · egész szám',9);
      val.inputMode='numeric';
    }else{
      if(kind==='prices')input(row,item,'value','Ár és egység',80);
      input(row,item,'text',kind==='quotes'?'Vélemény':kind==='team'?'Szakterület':'Leírás',500,true);
    }
    if(kind==='team'){
      const file=tag('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';
      file.onchange=()=>{const files=Array.from(file.files);file.value='';upload(files,item)};
      const pick=action('Portré a médiatárból',()=>{});pick.classList.add('chooseBlockPhoto');pick.mediaBlock=item;
      row.append(file,pick);
      if(item.image){
        const thumb=tag('img');thumb.src=item.image.src;thumb.alt='';row.append(thumb);
        input(row,item.image,'alt','Képleírás',180);
        row.append(action('Portré eltávolítása',()=>{delete item.image;refresh()}));
      }
    }
    for(const dir of [-1,1]){
      const btn=action(dir<0?'↑ Fel':'↓ Le',()=>{k.items.splice(i,1);k.items.splice(i+dir,0,item);refresh()});
      btn.disabled=!k.items[i+dir];row.append(btn);
    }
    const del=action('Eltávolítás',()=>{if(confirm('Eltávolítod ezt az elemet?')){k.items.splice(i,1);refresh()}});
    del.disabled=k.items.length===1;row.append(del);
    panel.append(row);
  });
  if(kind!=='offer'){
    const add=action('+ Új elem',()=>{
      k.items.push({name:'Új elem',text:'',value:kind==='services'?'check':kind==='stats'?'0':kind==='prices'?'Egyedi ár':''});
      k.sample=true;refresh();
    });
    add.disabled=k.items.length>=6;panel.append(add);
  }
  box.append(panel);
}
const heroes={graphic:'Grafikával',split:'Fotóval',cover:'Háttérképpel',center:'Középre zárt'};
const miniature=`
*{box-sizing:border-box}body{margin:0;color:#113e35;background:#f8f5eb;font:17px/1.35 Arial}
main.wrap>article.kit{padding:26px 34px;border-top:5px solid #ceab6c}
.kit h2{font:36px Georgia;margin:0 0 18px}.kit .pieces{margin-top:0;gap:12px}
.kit .piece{padding:14px;background:white}.kit h3{margin:4px 0;font-size:20px}
.kit .stepNo{padding:0}.kit.stats strong{font-size:38px}
.kit .monogram{width:62px;margin:12px auto}.kit.team .piece{padding-bottom:10px}
.kit.quotes span{font-size:38px}.kit blockquote{margin-bottom:4px}
.kit.prices .detail{margin-bottom:0}.kit.prices strong{font-size:20px;margin:4px 0}
.cta{display:inline-block;background:#eaca8c;color:#133a30;padding:9px 16px;margin-top:8px;font-weight:bold}
.kit.offer,.miniHero{background:#113e35;color:white;height:100vh;display:flex!important;align-items:center;justify-content:center;flex-direction:column}
.miniHero{padding:46px;align-items:start;position:relative}.miniHero h2{font:48px Georgia;margin:0 0 18px;max-width:400px}
.miniHero.center{align-items:center;text-align:center}.miniHero i{position:absolute;right:52px;width:280px;height:210px;background:linear-gradient(152deg,transparent 55%,#164a40 55%),linear-gradient(35deg,#63867a 38%,transparent 38%),radial-gradient(circle at 65% 32%,#ffe8ac 10%,transparent 10%),linear-gradient(#ddaf73,#faf6da)}
.miniHero.graphic i{width:210px;border-radius:50%;background:repeating-radial-gradient(circle,transparent 0 22px,#e6bf7866 23px 24px)}
.miniHero.cover i{inset:0;width:100%;height:100%;opacity:.55}.miniHero h2,.miniHero .cta{position:relative}
`;
function thumbnail(key,url){
  const wrap=tag('div','','kitMini'),frame=tag('iframe');
  frame.setAttribute('sandbox','allow-same-origin');frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
  // Miniatures use only built-in sample strings.
  let html;
  if(Object.hasOwn(heroes,key))html='<div class="miniHero '+key+'">'+(key==='center'?'':'<i></i>')+'<h2>Kezdjük egy beszélgetéssel!</h2><span class="cta">Kapcsolat</span></div>';
  else{
    const b=preset(key);b.kit.sample=false;
    html='<main class="wrap"><article class="kit '+key+'"><h2>'+b.title+'</h2>'+kitHTML(b,x=>x)+'</article></main>';
  }
  frame.srcdoc='<!doctype html><html lang="hu"><head><meta charset="utf-8"><link rel="stylesheet" href="'+url+'"></head><body>'+html+'</body></html>';
  wrap.append(frame);return wrap;
}
export function kitDesk(site,route,refresh){
  const page=route?site.subpages.find(p=>p.slug===route):site;
  const dialog=$('kitDialog'),grid=$('kitGrid');
  $('kitOpen').disabled=!page;
  $('kitClose').onclick=()=>dialog.close();
  $('kitOpen').onclick=()=>{
    const url=URL.createObjectURL(new Blob([kitCSS,miniature],{type:'text/css'}));
    const resize=new ResizeObserver(entries=>{for(const entry of entries)entry.target.firstChild.style.transform='scale('+entry.contentRect.width/840+')'});
    dialog.onclose=()=>{resize.disconnect();URL.revokeObjectURL(url);grid.replaceChildren()};
    const full=page.blocks.length>=9;
    $('kitInfo').textContent=(route?page.menu:'Főoldal')+' · '+page.blocks.length+' / 9 blokk. '+(full?'Új szakaszhoz szabadíts fel egy helyet.':'Az új szakasz az oldal végére kerül. A mintaszövegeket cseréld saját tartalomra.');
    for(const key of [...(route?[]:Object.keys(heroes)),...Object.keys(templates)]){
      const hero=Object.hasOwn(heroes,key),needsPhoto=['split','cover'].includes(key)&&!site.photo;
      const title=hero?'Nyitó · '+heroes[key]:templates[key][0];
      const card=tag('div','','kitCard'),foot=tag('div','','kitFoot');
      const btn=action(needsPhoto?'Fotó szükséges':hero?'Alkalmaz':'Beillesztés',()=>{
        if(hero){
          if(site.opening)delete site.opening.variant;
          site.heroCenter=key==='center';
          site.layout=site.heroCenter?(site.photo?'split':'graphic'):key;
        }else{
          if(page.blocks.length>=9)return;
          page.blocks.push(preset(key));
        }
        dialog.close();refresh();
        const dest=hero?$('homeFields').querySelector('details'):route?$('pageFields').lastElementChild.previousElementSibling:$('blocks').lastElementChild;
        const parent=dest.closest('details');if(parent)parent.open=true;
        dest.scrollIntoView({block:'nearest'});
      },'outline');
      btn.disabled=needsPhoto||(!hero&&full);btn.dataset.preset=key;
      btn.ariaLabel=title+' · '+btn.textContent;
      foot.append(tag('strong',title),btn);card.append(thumbnail(key,url),foot);grid.append(card);resize.observe(card.firstChild);
    }
    dialog.showModal();dialog.scrollTop=0;
  };
}

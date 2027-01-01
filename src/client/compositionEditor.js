import {position} from './composition.js';
function el(tag,text='',cls=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;
}
function action(text,fn){
 const b=el('button',text);b.type='button';b.onclick=fn;return b;
}
export function compositionEditor(root,item,hero=false){
 const view=document.getElementById('viewMode');
 let phone=view.value==='mobile';
 function render(){
  const raw=item.visual||{},current=phone?raw.phone||{}:raw;
  const cfg=phone?{...raw,...raw.phone}:raw;
  const image=hero?item.photo&&item.layout!=='graphic':item.image;
  const tabs=el('div','','composeTabs');
  const panel=el('div','','composeFields');
  root.replaceChildren(tabs,panel);
  for(const [key,title] of [[false,'Alapnézet'],[true,'Mobil']]){
   const btn=action(title,()=>{
    phone=key;view.value=phone?'mobile':'';view.dispatchEvent(new Event('change'));
   });
   btn.setAttribute('aria-pressed',String(key===phone));tabs.append(btn);
  }
  if(phone)panel.append(el('small','700 px-ig érvényes. Csak az itt módosított értékek térnek el az alapnézettől.'));
  function write(key,value){
   if(!hero&&key==='align'&&phone){
    if(value)item.mobileAlign=value;else delete item.mobileAlign;
    return;
   }
   const v=item.visual??={};
   const part=phone?v.phone??={}:v;
   if(value==='')delete part[key];else part[key]=value;
   if(v.phone&&!Object.keys(v.phone).length)delete v.phone;
   if(!Object.keys(v).length)delete item.visual;
  }
  function select(key,title,values){
   const label=el('label',title),input=el('select');input.dataset.tune=key;
   const side=!hero&&key==='order'&&({left:'Bal oldal',right:'Jobb oldal',auto:'Váltakozó'})[item.image?.side];
   input.add(new Option(phone?'Sablon szerint':side?'Eredeti · '+side:'Sablon szerint',''));
   for(const [k,name] of Object.entries(values))input.add(new Option(name,k));
   input.value=(!hero&&phone&&key==='align'?item.mobileAlign:current[key])||'';
   input.oninput=()=>write(key,input.value);
   label.append(input);panel.append(label);
  }
  function range(key,title,fallback,min=0,max=100){
   const label=el('label',title),input=el('input'),out=el('span');
   input.type='range';input.min=min;input.max=max;input.value=cfg[key]??fallback;
   input.dataset.tune=key;input.setAttribute('aria-label',title);
   const update=()=>{out.textContent=input.value+'%'};
   input.oninput=()=>{update();write(key,Number(input.value))};update();
   label.append(out,input);panel.append(label);
  }
  select('align','Szöveg igazítása',{left:'Balra',center:'Középre',right:'Jobbra'});
  if(image){
   if(!hero||item.layout==='split')select('order','Kép sorrendje',phone||item.heroCenter?{first:'Szöveg felett',last:'Szöveg alatt'}:{first:'Kép balra',last:'Kép jobbra'});
   if(hero&&item.layout==='cover'){
    range('shade','Háttér sötétítése',62,0,90);
    panel.append(el('small','Egyedi igazításnál vagy sötétítésnél a kép teljes hátteret kap. Ellenőrizd a felirat olvashatóságát.'));
   }
   const [x,y]=position(hero?item.focus:'center');
   range('zoom','Nagyítás',100,100,200);
   range('x','Vízszintes fókusz',x);range('y','Függőleges fókusz',y);
   panel.append(el('small','A fókusz a levágott részeket mozgatja. Ha a teljes kép látható, először nagyíts rá.'));
  }
  if(hero&&item.layout!=='cover'){
   const label=el('label','Háttérszín'),color=el('input');
   color.type='color';color.dataset.tune='background';color.value=cfg.background||(item.theme==='A'?item.paper:item.ink);
   color.oninput=()=>write('background',color.value);label.append(color);panel.append(label);
  }
  const reset=action(phone?'Mobilbeállítások törlése':'Alapnézet visszaállítása',()=>{
   if(phone){
    if(item.visual)delete item.visual.phone;
    if(!hero)delete item.mobileAlign;
   }else if(item.visual)item.visual=item.visual.phone?{phone:item.visual.phone}:{};
   if(item.visual&&!Object.keys(item.visual).length)delete item.visual;
   render();root.dispatchEvent(new Event('input',{bubbles:true}));
  });
  reset.className='linkBtn';panel.append(reset);
 }
 render();
 root.refreshTune=()=>{phone=view.value==='mobile';render()};
}

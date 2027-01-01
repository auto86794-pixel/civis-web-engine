import {preparePhoto} from './hero.js';
import {catalog,cropRect,usage,limit,maxAssets} from './media.js';
const $=id=>document.getElementById(id);
function tag(name,text,cls){
  const el=document.createElement(name);
  if(text)el.textContent=text;
  if(cls)el.className=cls;
  return el;
}
function action(text,fn){
  const el=tag('button',text,'linkBtn');el.type='button';el.onclick=fn;return el;
}
const mb=n=>(n/1048576).toFixed(2).replace('.',',');
export function meter(s){
  const {bytes,saved,images}=usage(s);
  const t=mb(bytes)+' / 3 MB · '+images+' fotó';
  $('pageSize').textContent=t+(bytes>limit?' · Túl nagy a mentéshez':'');
  $('mediaMeter').querySelector('progress').value=100*bytes/limit;
  $('mediaMeter').querySelector('small').textContent=t+' · '+mb(Math.max(0,limit-bytes))+' MB szabad · '+mb(saved)+' MB megtakarítás az ismétlődő képeken';
}
function fileFrom(canvas){
  return new Promise((ok,fail)=>canvas.toBlob(blob=>blob?ok(blob):fail(Error('A kép nem menthető.')),'image/png'));
}
export function mediaDesk(s,redraw,change,vault){
  const dialog=$('mediaDialog'),grid=$('mediaGrid'),status=$('mediaStatus');
  let target,busy=false,source;
  const close=()=>{if(!busy)dialog.close()};
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  dialog.onclose=()=>{grid.replaceChildren();source=null;$('mediaCanvas').width=1};
  $('mediaClose').onclick=close;
  function browse(){
    $('mediaEdit').hidden=true;$('mediaBrowse').hidden=false;
    const query=$('mediaQuery').value.toLocaleLowerCase('hu').trim();
    grid.replaceChildren();
    for(const a of catalog(s)){
      if(!(a.name+' '+a.alt).toLocaleLowerCase('hu').includes(query))continue;
      const card=tag('article'),img=tag('img');img.src=a.src;img.alt=a.alt;img.loading='lazy';
      card.append(img,tag('strong',a.name),tag('small',Math.round(a.src.length*.75/1024)+' KB · '+a.uses+' helyen'+(a.pinned?' · megőrizve':'')));
      if(target!=null)card.append(action('Kiválasztás',()=>run(()=>apply(a,target))));
      else card.append(action('Nyitóképnek',()=>run(()=>apply(a,'hero'))),action('Galériába',()=>run(()=>apply(a,'gallery'))));
      card.append(action('Közös képtárba',()=>vault({item:a,key:s.industry})));
      card.append(action('Kivágás',()=>run(()=>edit(a))));
      if(!a.pinned)card.append(action('Megőrzés',()=>run(()=>pin(a))));
      else card.append(action(a.uses?'Megőrzés feloldása':'Törlés',()=>{
        if(!confirm(a.uses?'A kép a helyén marad. Feloldod a külön megőrzést?':'Törlöd a fel nem használt képet a tervből?'))return;
        s.media=s.media.filter(x=>x.src!==a.src);update('A médiatár frissült.');
      }));
      grid.append(card);
    }
    if(!grid.children.length)grid.append(tag('p',query?'Nincs találat.':'Tölts fel JPG-, PNG- vagy WebP-képet, fájlonként legfeljebb 12 MB méretben.'));
    meter(s);
  }
  function update(msg){
    $('mediaQuery').value='';status.textContent=msg;change();browse();
  }
  async function run(fn){
    if(busy)return;
    busy=true;dialog.inert=true;status.textContent='Kép feldolgozása…';
    try{await fn()}catch(err){status.textContent=err instanceof DOMException?'Nem olvasható kép.':err.message}
    finally{busy=false;dialog.inert=false}
  }
  function checkSize(plan){
    if(usage(plan).bytes>limit)throw Error('Ez a módosítás meghaladná a 3 MB-os tervméretet. Szabadíts fel helyet.');
  }
  function pin(a){
    if(s.media.some(x=>x.src===a.src)){status.textContent='Ez a kép már megvan a médiatárban.';browse();return}
    if(s.media.length>=maxAssets)throw Error('Legfeljebb 40 külön megőrzött kép lehet a tervben.');
    const media=[...s.media,{src:a.src,name:a.name.trim().slice(0,90)||'Fotó',alt:a.alt||''}];
    checkSize({...s,media});s.media=media;
    update('Kép megőrizve. A használathoz válaszd ki a képet.');
  }
  async function apply(a,dest){
    const hero=dest==='hero';
    if(dest==='gallery'&&s.gallery.length>=9)throw Error('A galéria megtelt. Legfeljebb 9 képet használhatsz.');
    let src=a.src;
    if(!hero&&src.length>106000){
      const img=new Image();img.src=src;await img.decode();
      const c=tag('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
      c.getContext('2d').drawImage(img,0,0);
      src=await preparePhoto(await fileFrom(c),true);
    }
    const image={src,alt:a.alt,caption:''};
    let undo;
    if(hero){
      const {photo,alt,layout}=s;
      undo=()=>Object.assign(s,{photo,alt,layout});
      Object.assign(s,{photo:src,alt:a.alt,layout:s.layout==='graphic'?'split':s.layout});
    }else if(dest==='gallery'){
      s.gallery.push(image);undo=()=>s.gallery.pop();
    }else if(typeof dest==='number'){
      const old=s.gallery[dest];s.gallery[dest]=image;undo=()=>s.gallery[dest]=old;
    }else{
      const old=dest.image;dest.image={...image,side:old?.side||'auto'};
      undo=()=>{if(old)dest.image=old;else delete dest.image};
    }
    try{checkSize(s)}catch(err){undo();throw err}
    dialog.close();redraw();
  }
  function draw(){
    const c=$('mediaCanvas'),[w,h]=$('mediaRatio').value.split(':').map(Number);
    const zoom=$('mediaZoom').value/100;
    const r=cropRect(source.naturalWidth,source.naturalHeight,w?w/h:0,zoom,$('mediaX').value/100,$('mediaY').value/100);
    c.width=Math.max(1,Math.round(r.width));c.height=Math.max(1,Math.round(r.height));
    $('zoomRead').textContent=zoom.toFixed(2)+'×';
    const ctx=c.getContext('2d');ctx.drawImage(source,r.left,r.top,r.width,r.height,0,0,c.width,c.height);
  }
  async function edit(a){
    source=new Image();source.src=a.src;await source.decode();
    $('mediaZoom').value=100;$('mediaX').value=$('mediaY').value=50;$('mediaRatio').value='0';
    $('mediaName').value=a.name.slice(0,76)+' – kivágás';$('mediaAlt').value=a.alt;
    $('mediaBrowse').hidden=true;$('mediaEdit').hidden=false;
    status.textContent='A kivágás külön kép lesz. A forrás változatlan marad.';draw();
    dialog.scrollTop=0;
  }
  for(const key of ['Ratio','Zoom','X','Y'])$('media'+key).oninput=draw;
  $('mediaCrop').onclick=()=>run(async()=>{
    const src=await preparePhoto(await fileFrom($('mediaCanvas')),target!=null&&target!=='hero');
    pin({src,name:$('mediaName').value,alt:$('mediaAlt').value});
  });
  $('mediaBack').onclick=()=>{status.textContent='';browse()};
  $('mediaFiles').onchange=e=>run(async()=>{
    const files=[...e.target.files];e.target.value='';
    const media=[...s.media];
    for(const file of files){
      const src=await preparePhoto(file,target!=null&&target!=='hero');
      if(media.some(a=>a.src===src))continue;
      if(media.length>=maxAssets)throw Error('Legfeljebb 40 megőrzött kép lehet. A kiválasztott fájlokat nem adtuk hozzá.');
      media.push({src,name:file.name.replace(/[\r\n]/g,' ').trim().slice(0,90)||'Kép',alt:''});
      checkSize({...s,media});
    }
    const count=media.length-s.media.length;s.media=media;update(count+' új kép. Az egyező fotókat kihagytuk.');
  });
  $('mediaQuery').oninput=browse;
  function open(dest){
    target=dest;$('mediaQuery').value='';status.textContent='';
    $('mediaTitle').textContent='Médiatár'+(dest==null?'':dest==='hero'?' · Nyitókép':dest==='gallery'||typeof dest==='number'?' · Galéria':' · Blokkkép');
    browse();dialog.showModal();
  }
  $('mediaVault').onclick=()=>vault({apply,target,key:s.industry});
  $('mediaOpen').onclick=()=>open(null);
  $('mediaHero').onclick=()=>open('hero');
  $('mediaGallery').onclick=()=>open('gallery');
  document.querySelectorAll('.chooseBlockPhoto').forEach(el=>el.onclick=()=>open(el.mediaBlock));
  document.querySelectorAll('.changeGalleryPhoto').forEach(el=>el.onclick=()=>open(el.mediaIndex));
}

import {checks,info} from './publish.js';
import {validate} from './site.js';
const $=id=>document.getElementById(id);
export async function makeAsset(file,key){
  if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>12*1024*1024)
    throw Error('Legfeljebb 12 MB-os JPG-, PNG- vagy WebP-képet válassz.');
  const img=await createImageBitmap(file);
  try{
    const icon=key==='favicon',c=document.createElement('canvas'),ctx=c.getContext('2d');
    c.width=icon?64:1200;c.height=icon?64:630;
    if(!icon){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)}
    const scale=(icon?Math.min:Math.max)(c.width/img.width,c.height/img.height);
    const w=img.width*scale,h=img.height*scale;
    ctx.imageSmoothingQuality='high';ctx.drawImage(img,(c.width-w)/2,(c.height-h)/2,w,h);
    if(icon)return c.toDataURL();
    for(const q of [.87,.76,.62,.48,.34,.22,.12,.06]){
      const src=c.toDataURL('image/jpeg',q);
      if(src.length<=128000)return src;
    }
    throw Error('A kép túl részletes. Próbálj másik fotót.');
  }finally{img.close()}
}
export function report(s,seo){
  const {ready,live,title,desc,base,image}=info(s,seo);
  $('approveSite').disabled=!ready;
  $('approveSite').checked=live;
  $('shareDomain').textContent=base||'Ellenőrizd a domaint';
  $('shareTitle').textContent=title;
  $('shareText').textContent=desc;
  for(const [id,value] of [['sharePreview',image?s.share||s.photo:''],['iconPreview',s.favicon]]){
    const img=$(id);img.hidden=!value;
    if(value){if(img.getAttribute('src')!==value)img.src=value}
    else img.removeAttribute('src');
  }
  $('clearShare').hidden=!s.share;$('clearIcon').hidden=!s.favicon;
  const list=$('reviewList');list.replaceChildren();
  const results=checks(s,seo);
  try{validate(s)}catch(err){results.unshift([false,'Mentési hiba',err.message])}
  for(const [ok,label,detail] of results){
    const li=document.createElement('li'),b=document.createElement('b');
    b.textContent=(ok?'✓ ':'! ')+label;li.className=ok?'pass':'review';
    li.append(b,document.createTextNode(detail));list.append(li);
  }
  const count=results.filter(([ok])=>!ok).length;
  $('reviewLabel').textContent=count?count+' ellenőrizendő pont':'Minden helyi ellenőrzés sikerült';
  $('robots').textContent=live?'Nyilvános export · '+base+' · sitemap.xml':'Tervezet · noindex · '+(ready?'Az indexelést a Kiadás résznél engedélyezheted.':'Ellenőrizd a / útvonalat a SEO-oldalaknál.');
}

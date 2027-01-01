import {cropped} from './composition.js';
import {icon} from './premium.js';
import {kitHTML} from './kits.js';
import {anchor} from './links.js';
const path=(kind,i)=>'images/'+kind+'-'+(i+1)+'.jpg';
export function sectionFiles(s,put,prefix=''){
  s.blocks.forEach((b,i)=>{if(!b.hidden&&b.image)put(path(prefix+'blokk',i),b.image.src)});
  s.blocks.forEach((b,i)=>{if(!b.hidden)b.kit?.items.forEach((item,j)=>{
    if(item.image)put(path(prefix+'csapat-'+(i+1),j),item.image.src);
  })});
  s.gallery?.forEach((image,i)=>put(path('galeria',i),image.src));
}
export function sections(s,preview,esc,prefix=''){
  const gallery=s.gallery||[];
  const img=(x,k,i)=>`<img src="${preview?esc(x.src):path(prefix+k,i)}" alt="${esc(x.alt)}" loading="lazy" decoding="async">`;
  const caption=x=>x.caption?`<figcaption>${esc(x.caption)}</figcaption>`:'';
  let count=0;
  let number=0;
  const blocks=s.blocks.map((b,i)=>{
    if(b.hidden)return '';
    number++;
    const text=`${s.premium?.cards&&!b.kit?icon(b,i):''}<small>${prefix?'0'+number:'0'+number+' / '+esc(b.menu)}</small><h2>${esc(b.title)}</h2><p>${esc(b.body)}</p>${b.cta?anchor(s,b.url,b.cta,'cta',preview,esc):''}`;
    if(b.kit)return `<article id="b${i}" class="kit ${esc(b.kit.kind)}">${text}${kitHTML(b,esc,(photo,j)=>img(photo,'csapat-'+(i+1),j))}</article>`;
    if(!b.image)return `<article id="b${i}">${text}</article>`;
    const auto=count++%2?'right':'left';
    const side=b.image.side==='auto'?auto:b.image.side;
    const image=img(b.image,'blokk',i);
    return `<article id="b${i}" class="story ${side}"><figure>${cropped(b.visual)?'<span class="cropBox">'+image+'</span>':image}${caption(b.image)}</figure><div>${text}</div></article>`;
  }).join('');
  if(!gallery.length)return {blocks,menu:'',album:''};
  const cards=gallery.map((x,i)=>`<figure id="kep-${i}">
    <a class="thumb" href="#nagy-${i}" aria-label="${esc(x.alt||x.caption||(i+1)+'. kép')} – nagyítás">${img(x,'galeria',i)}<span aria-hidden="true">＋</span></a>
    ${caption(x)}</figure>`).join('');
  const slides=gallery.map((x,i)=>`<div class="slide" role="dialog" aria-label="${i+1}. kép" id="nagy-${i}">
    <div class="slideTools"><span>${i+1} / ${gallery.length}</span><a href="#kep-${i}" aria-label="Bezárás">Bezárás ×</a></div>
    ${img(x,'galeria',i)}
    <div class="slideTools">${gallery.length===1?'':`<a href="#nagy-${(i+gallery.length-1)%gallery.length}" aria-label="Előző kép">←</a>`}<span>${esc(x.caption)}</span>${gallery.length===1?'':`<a href="#nagy-${(i+1)%gallery.length}" aria-label="Következő kép">→</a>`}</div></div>`).join('');
  const title=esc(s.galleryTitle);
  return {blocks,menu:`<a href="#galeria">${esc(s.galleryMenu?.trim()||(s.galleryTitle.length>20?'Galéria':s.galleryTitle))}</a>`,album:`<section class="album wrap" id="galeria"><h2>${title}</h2><div class="tiles">${cards}</div></section>${slides}`};
}
export function sectionStyles(a){
  return `
  figure{margin:0;min-width:0}figcaption{font-size:14px;line-height:1.55;padding:10px 0 0}
  .story{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:clamp(24px,5vw,68px);align-items:center}
  .story.right figure{order:1}.story h2,.album h2{font-size:clamp(30px,3.8vw,52px)}
  .story img,.thumb img{display:block;width:100%;border-radius:${a?'14px':'2px'}}
  .story img{max-height:590px;object-fit:contain}
  .album{padding:42px 0 76px;border-top:1px solid ${a?'#142e5226':'#bfa36b'}}
  .album h2{margin:0 0 32px}.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px 18px}
  .tiles:has(figure:only-child){grid-template-columns:1fr;max-width:760px}
  .tiles:has(figure:nth-child(2):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}
  .thumb{position:relative;display:block}.thumb img{aspect-ratio:4/3;object-fit:cover}
  .thumb span{position:absolute;bottom:14px;right:14px;background:#10202acc;color:white;border-radius:50%;width:36px;height:36px;display:grid;place-items:center;font-size:21px}
  .thumb:hover span{background:#10202a}
  .slide{display:none;position:fixed;inset:0;z-index:5;background:#071219f7;color:white;padding:12px 4vw;overflow:auto}
  .slide.active,.slide:target{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:12px}
  body:has(.slide.active,.slide:target){overflow:hidden}
  .slide img{width:100%;height:100%;min-height:0;object-fit:contain}
  .slideTools{display:flex;justify-content:space-between;align-items:center;gap:14px}
  .slideTools a{padding:10px 16px;flex-shrink:0;background:#ffffff1a;border-radius:6px}
  .slideTools span{max-height:16vh;overflow:auto}
  @media(max-width:700px){.story{display:flex;flex-direction:column;align-items:stretch;gap:16px}.story.right figure{order:0}
    .album{padding:30px 0 44px}.tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 10px}.thumb span{bottom:6px;right:6px;width:28px;height:28px}.slideTools a{padding:10px}}
  `;
}
export const keys=`
document.addEventListener('keydown',e=>{
 const slide=document.querySelector('.slide:target');
 if(!slide)return;
 const name={Escape:'Bezárás',ArrowLeft:'Előző kép',ArrowRight:'Következő kép'}[e.key];
 if(name){e.preventDefault();slide.querySelector('[aria-label="'+name+'"]')?.click()}
});`;

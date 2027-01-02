import {heroData} from './hero.js';
import {validTarget,anchor} from './links.js';
import {compositionData} from './composition.js';
export const variants={wide:'Panoráma',middle:'Középre zárt',right:'Jobbra zárt',lower:'Alsó felirat',card:'Lebegő kártya',leftPhoto:'Kép balra',rightPhoto:'Kép jobbra',arch:'Íves portré'};
export const split=k=>['leftPhoto','rightPhoto','arch'].includes(k);
export const movieLimit=1400000;
const fail=msg=>{throw Error(msg||'Ellenőrizd a nyitóképernyő beállításait.')};
export function movieType(data){
 if(typeof data!=='string'||data.length>1870000||!/^data:video\/(mp4|webm);base64,[A-Za-z0-9+/]+={0,2}$/.test(data))fail('Rövid MP4 vagy WebM videót válassz, legfeljebb 1,4 MB méretben.');
 let raw;try{raw=atob(data.split(',')[1])}catch{fail('Érvénytelen videófájl.')}
 const mp4=data.startsWith('data:video/mp4;');
 if(raw.length<16||raw.length>movieLimit||(mp4?raw.slice(4,8)!=='ftyp':raw.slice(0,4)!=='\x1a\x45\xdf\xa3'))fail('Érvénytelen videófájl.');
 return mp4?'mp4':'webm';
}
export function design43(v){
 if(!v||typeof v!=='object'||Array.isArray(v))fail();
 const out={};
 for(const [k,values] of Object.entries({variant:['base',...Object.keys(variants)],height:[0,420,540,680,820,100],overlay:['base','veil','fade','rise'],motion:['base','lift','soft','zoom'],speed:[3,5,8,12]})){
  if(v[k]===undefined)continue;
  if(!values.includes(v[k]))fail();out[k]=v[k];
 }
 return out;
}
export function heroPreset(name,site){
 if(typeof name!=='string'||!name.trim()||name.length>60||/[\x00-\x1f]/.test(name))fail('Adj a sablonnak 1–60 karakteres nevet.');
 if(!['cover','split','graphic'].includes(site.layout))fail();
 const result={name:name.trim(),layout:site.layout,heroCenter:site.heroCenter===true,opening:design43(site.opening||{})};
 compositionData(site,result,true);
 return result;
}
export function openingData(s,out){
 if(s.heroPresets!==undefined){
  if(!Array.isArray(s.heroPresets)||s.heroPresets.length>12)fail('Tervenként 12 nyitóképernyő-sablon tárolható.');
  out.heroPresets=s.heroPresets.map(x=>heroPreset(x?.name,x));
 }
 if(s.opening===undefined)return;
 const v=s.opening,o=design43(v);
 const label=v.second??'',url=v.destination??'';
 if(typeof label!=='string'||typeof url!=='string'||label.length>60||url.length>600||/[\x00-\x1f]/.test(label+url)||((label.trim()||url.trim())&&(!label.trim()||!validTarget(url.trim(),s))))fail('A második gombhoz adj feliratot és érvényes célt, vagy töröld mindkettőt.');
 if(label.trim()){o.second=label.trim();o.destination=url.trim()}
 if(v.mobile)o.mobile=heroData({photo:v.mobile,layout:'cover'}).photo;
 if(v.slides!==undefined){
  if(!Array.isArray(v.slides)||v.slides.length>3)fail('A nyitókép mellé legfeljebb három kép adható.');
  o.slides=v.slides.map(photo=>heroData({photo,layout:'cover'}).photo);
 }
 if(v.video){movieType(v.video);o.video=v.video}
 if(!['still','slider','movie'].includes(v.mode??'still'))fail();
 if(v.mode)o.mode=v.mode;
 if(s.layout!=='graphic'&&v.mode==='movie'&&!o.video)fail('Tölts fel rövid videót vagy válaszd az állóképet.');
 if(s.layout!=='graphic'&&v.mode==='slider'&&!o.slides?.length)fail('A képváltáshoz adj még egy képet a nyitókép mellé.');
 out.opening=o;
}
const file=i=>'images/nyito-'+i+'.jpg';
const movie=v=>'images/nyito.'+(v.startsWith('data:video/mp4;')?'mp4':'webm');
export function openingFiles(s,data){
 if(!s.photo||s.layout==='graphic'||!s.opening)return;
 const v=s.opening,put=(key,src)=>data[key]=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0));
 if(v.mobile)put(file('mobil'),v.mobile);
 if(v.mode==='slider')v.slides.forEach((src,i)=>put(file(i+1),src));
 if(v.mode==='movie')put(movie(v.video),v.video);
}
export function openingHTML(s,preview,esc,picture){
 const v=s.opening||{},enabled=s.photo&&s.layout!=='graphic';
 const second=v.second?anchor(s,v.destination||'',v.second,'cta secondary43',preview,esc):'';
 const slides=enabled&&v.mode==='slider'?v.slides||[]:[];
 const video=enabled&&v.mode==='movie'&&v.video;
 const url=(src,path)=>esc(preview?src:path);
 let controls='';
 if(enabled&&(slides.length||video||v.mobile)){
  const mobile=v.mobile?'<source media="(max-width:700px)" srcset="'+url(v.mobile,file('mobil'))+'">':'';
  const base='<picture>'+mobile+'<img fetchpriority="high" src="'+url(s.photo,'images/nyitokep.jpg')+'" alt="'+esc(s.layout==='split'?s.alt:'')+'"></picture>';
  const clip=video?'<video muted loop playsinline preload="none" aria-hidden="true" src="'+url(video,movie(video))+'"></video>':'';
  picture='<span class="photo media43">'+base+clip+'</span>';
  if(video||slides.length){
   controls='<div class="controls43" hidden data-seconds="'+(v.speed||5)+'">'+slides.map((src,i)=>'<span hidden data-slide="'+url(src,file(i+1))+'"></span>').join('')+
    (slides.length?'<button type="button" aria-label="Előző nyitókép">‹</button><output></output><button type="button" aria-label="Következő nyitókép">›</button>':'')+'<button type="button" class="play43">Lejátszás</button></div>';
  }
 }
 return {picture,controls,second};
}
export function openingCSS(s){
 const v=s.opening;if(!v)return '';
 const k=v.variant,photo=s.photo&&s.layout!=='graphic',cover=photo&&s.layout==='cover';
 const wrap='.hero.hero.hero.hero.hero .wrap',text=wrap+'>div:first-child';
 let css='.hero .cta.secondary43{margin-inline-start:10px;background:transparent;color:inherit;border:2px solid currentColor}.hero.hero{position:relative}';
 if(v.height)css+=wrap+'{min-height:'+(v.height===100?'100svh':v.height+'px')+'}';
 if(photo){
  css+='.hero .media43{overflow:hidden;position:relative}.hero .media43 picture{display:block;width:100%;height:100%}.hero .media43 img,.hero .media43 video{display:block;width:100%;height:100%;object-fit:cover;object-position:'+s.focus+'}.hero .media43 video{position:absolute;inset:0;visibility:hidden}.hero .media43 video.playing43{visibility:visible}.hero.cover .media43{position:absolute}.hero.split .wrap>.media43{height:clamp(340px,36vw,510px)}@media(max-width:700px){.hero.split.split .wrap>.media43{height:auto;aspect-ratio:4/3}}';
 }
 if(cover&&((k&&k!=='base')||(v.overlay&&v.overlay!=='base')||v.mode==='movie')){
  css+=wrap+'{display:flex;flex-direction:row;align-items:center;position:static;padding-bottom:max(78px,6vw)}'+wrap+'>.photo{position:absolute;inset:0;width:100%;height:100%;margin:0;aspect-ratio:auto}'+text+'{color:white;max-width:min(100%,660px);text-shadow:0 2px 6px #0006;align-self:center}'+text+' small{color:inherit}'+text+' .cta{text-shadow:none}';
  const layer=(shade)=>{const a=(shade??60)/100,fill='rgba(6,16,24,'+a+')';
   return '.hero.cover.cover.cover:after{display:block;background:'+(v.overlay==='fade'?'linear-gradient('+(k==='right'?270:90)+'deg,'+fill+' 25%,rgba(6,16,24,.12))':v.overlay==='rise'?'linear-gradient(0deg,'+fill+' 25%,rgba(6,16,24,.1))':fill)+'}'};
  css+=layer(s.visual?.shade);
  if(s.visual?.phone?.shade!==undefined)css+='@media(max-width:700px){'+layer(s.visual.phone.shade)+'}';
  if(k==='middle')css+=text+'{text-align:center;margin-inline:auto}'+text+' p{margin-inline:auto}'+text+' small{justify-content:center}';
  if(k==='right')css+=text+'{text-align:right;margin-inline:auto 0}'+text+' p{margin-inline:auto 0}'+text+' small{justify-content:flex-end}';
  if(k==='lower')css+=text+'{align-self:flex-end;margin-block:auto 0}';
  if(k==='card')css+=text+'{padding:clamp(18px,4vw,48px);background:#081d20bd;border:1px solid #ffffff50;border-radius:22px;backdrop-filter:blur(12px)}';
 }
 if(s.layout==='split'&&split(k)){
  css+='@media(min-width:701px){'+wrap+'>.photo{order:'+(k==='leftPhoto'?-1:1)+';border-radius:'+(k==='arch'?'50% 50% 8px 8px / 42% 42% 8px 8px':'14px')+'}}';
  if(k==='arch')css+=wrap+'>.photo{border-radius:50% 50% 8px 8px / 42% 42% 8px 8px}';
 }
 if(photo&&(v.mode==='slider'||v.mode==='movie'))css+=wrap+'{padding-bottom:max(76px,6vw)}';
 if(v.motion&&v.motion!=='base'){
  css+='@media(prefers-reduced-motion:no-preference){@keyframes arrive43{from{opacity:0;transform:'+(v.motion==='lift'?'translateY(22px)':v.motion==='zoom'?'scale(.96)':'none')+'}}'+text+'{animation:arrive43 .65s ease-out}'+wrap+'>.photo{animation:arrive43 .9s ease-out}.media43 img{transition:opacity .28s}}';
 }
 return css+'.controls43:not([hidden]){display:flex;align-items:center;gap:4px;position:absolute;bottom:12px;right:6%;z-index:2;background:#09201fe6;border:1px solid #ffffff66;padding:4px;border-radius:24px;color:white;font:600 13px system-ui}.controls43 button{cursor:pointer;color:inherit;background:transparent;border:0;font:inherit;border-radius:24px;min-height:36px;min-width:36px;padding:6px 10px}.controls43 button:hover,.controls43 button:focus-visible{background:#ffffff33}.controls43 button:not(.play43){font-size:20px}.hero:has(.controls43:not([hidden])) .wrap{padding-bottom:max(76px,6vw)}@media(max-width:520px){.hero .cta.secondary43{margin-inline:0;display:block;width:fit-content;margin-top:12px}}';
}

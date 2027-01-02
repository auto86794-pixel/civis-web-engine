import {openingCSS,openingHTML,openingFiles} from './opening.js';
import {edgeCSS} from './edges.js';
import {compositionCSS,cropped} from './composition.js';
import {mark,premiumCSS,topicBox} from './premium.js';
import {industryArt} from './industryArt.js';
import {identityCSS,hasWebfont} from './identity.js';
import {fontLicense} from './manrope.js';
import {bindMenu} from './navigation.js';
import {kitCSS,animateStats} from './kits.js';
import {layoutCSS,mobileCSS} from './layout.js';
import {routes,navPages,pageView,pageCSS} from './pages.js';
import {metadata,info,deliver} from './publish.js';
import {inquiries,active,formStyle,formClient} from './inquiries.js';
import {backend,server,setup} from './handler.js';
import {anchor,footer,linkStyle} from './links.js';
import {sections,sectionFiles,sectionStyles,keys} from './sections.js';
import {zipSync,strToU8} from 'fflate';
import {validate} from './site.js';
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function contrast(hex){
  const rgb=hex.slice(1).match(/../g).map(c=>parseInt(c,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?'#071421':'#fff';
}
export function files(s,seo,preview=false,route=''){
  if(!preview)s=validate(s);
  const a=s.theme==='A',bg=a?s.paper:s.ink;
  const font={sans:'Arial,sans-serif',serif:'Georgia,serif',human:'Trebuchet MS,sans-serif'}[s.font];
  const art=`<svg viewBox="0 0 400 400" aria-hidden="true" fill="none" stroke="currentColor">
  <defs><linearGradient id="ray"><stop stop-color="currentColor" stop-opacity=".04"/><stop offset="1" stop-color="currentColor" stop-opacity=".42"/></linearGradient></defs>
  ${[48,94,140,186].map(r=>`<circle cx="200" cy="200" r="${r}" opacity=".36"/>`).join('')}
  ${Array.from({length:72},(_,i)=>`<path transform="rotate(${i*5} 200 200)" d="M200 14v${i%6?5:14}" opacity=".6"/>`).join('')}
  ${a?'<path d="M14 200H386M200 14V386" opacity=".3"/><path d="M200 200V14A186 186 0 0 1 350 90Z" fill="url(#ray)" stroke="none"/><path d="M200 200L350 90" stroke-width="3"/><g fill="currentColor"><circle cx="200" cy="200" r="6"/><circle cx="282" cy="140" r="10"/><circle cx="103" cy="248" r="6"/><circle cx="247" cy="279" r="4"/></g><circle cx="282" cy="140" r="19"/>':'<path d="M41 288L144 185L209 222L348 83M305 83H348V126" stroke-width="4"/><path d="M60 315L145 230L214 268L343 139" opacity=".5"/>'}
  </svg>`;
  const layout=s.photo?s.layout:'graphic';
  let picture=layout==='graphic'?(industryArt(s.industry,s.catalogArt?s.theme:null)||art):`<img class="photo" fetchpriority="high" src="${preview?esc(s.photo):'images/nyitokep.jpg'}" alt="${layout==='split'?esc(s.alt):''}">`;
  if(layout!=='graphic'&&cropped(s.visual))picture='<span class="photo">'+picture.replace('class="photo"','class="framed"')+'</span>';
  const opening=openingHTML(s,preview,esc,picture);
  const book=s.booking?`<a class="cta bookNow" ${preview?'aria-disabled="true"':'href="'+esc(s.booking)+'" target="_blank" rel="noopener noreferrer"'}>Időpontfoglalás</a>`:'';
  const extra=inquiries(s,preview,esc);
  const list=routes(s),sub=list.find(p=>p.slug===route);
  const content=sub?sections(sub,preview,esc,sub.slug+'-'):sections(s,preview,esc);
  const section=sub||s;
  const attrs='data-layout="'+(sub?1+s.subpages.indexOf(sub):0)+'"'+([1,2,3].includes(section.columns)?' data-cols="'+section.columns+'"':'');
  const first=s.blocks.findIndex(b=>!b.hidden);
  const oldNav=s.blocks.map((b,i)=>b.hidden?'':`<a href="#b${i}">${esc(b.menu)}</a>`).join('')+content.menu+extra.menu;
  const pro=s.premium?.header;
  const children=sub&&s.premium?list.filter(x=>x.parent===sub.slug):[];
  const more=children.length?'<div class="wrap childLinks">'+children.map(x=>anchor(s,x.slug+'.html',x.menu,'child',preview,esc)).join('')+'</div>':'';
  const navigation=pro&&list.length?navPages(s,route,esc,false):list.length?navPages(s,route,esc)+(sub?'':'<details class="submenu"><summary>Főoldali részek</summary><div>'+oldNav+'</div></details>'):oldNav;
  const mode=s.look?.action||'base';
  const bookingLink=book&&['booking','both'].includes(mode)?book.replace('class="cta bookNow"','class="consult reserve"'):'';
  const contactLabel=mode==='base'&&pro?s.premium.label.trim()||s.contact:s.contact;
  const contactLink='<a '+(pro||mode==='contact'||mode==='booking'&&!bookingLink?'class="consult" ':'')+'href="#contact">'+esc(contactLabel)+'</a>';
  const buttons=(bookingLink&&mode==='booking'?'<a href="#contact">'+esc(s.contact)+'</a>':contactLink)+bookingLink;
  const css=`*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding:22px}body{margin:0;color:${s.ink};background:${a?'#fff':s.paper};font:16px/1.6 Arial,sans-serif;overflow-wrap:anywhere}
  header,footer{background:${s.ink};color:${contrast(s.ink)}}a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}
  .wrap{width:min(1120px,88%);margin:auto}nav,footer .wrap,.links,.brand{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
  nav,footer .wrap{justify-content:space-between;padding:23px 0}.brand{font: bold 25px ${font};gap:10px}.brand img{width:52px;height:44px;object-fit:contain}
  .links{font-size:14px;gap:10px 24px}.hero{background:${bg};color:${a?s.ink:contrast(bg)}}.hero .wrap{display:grid;grid-template-columns:1.55fr 1fr;align-items:center;gap:5%;padding:6% 0}
  svg{width:100%;color:${s.accent}}h1,h2{font-family:${font};font-weight:${a?700:400};line-height:1.06;letter-spacing:-.043em;text-wrap:balance}
  h1{font-size:clamp(38px,5.5vw,82px);margin:22px 0}h2{font-size:clamp(26px,2.4vw,36px);margin:20px 0 12px}
  small{font:bold 12px Arial;letter-spacing:.16em;text-transform:uppercase;color:${a?s.accent:'#fff'}}.hero small{color:${s.accent}}
  p{white-space:pre-line;max-width:62ch}.hero p{font-size:18px}.cta{display:inline-block;background:${s.accent};color:${contrast(s.accent)};padding:14px 23px;border-radius:${a?10:1}px;margin-top:12px;font-weight:bold}
  main.wrap{display:grid;grid-template-columns:${a?'repeat(auto-fit,minmax(min(100%,275px),1fr))':'1fr'};gap:22px;padding:62px 0}
  article{padding:30px;${a?'border:1px solid #142e521c;border-radius:20px;box-shadow:0 12px 36px #1529470b':'border-top:1px solid '+s.accent+';display:grid;grid-template-columns:1fr 2fr 3fr;gap:24px;align-items:baseline'}}article small{color:${a?s.accent:s.ink}}
  footer{padding:24px 0}footer a{text-decoration:underline;font-size:20px}
  @media(max-width:700px){.hero .wrap{display:flex;flex-direction:column;padding:44px 0 26px}svg{width:58%;margin-top:24px}article{display:block;padding:24px 18px}main.wrap{padding:30px 0}.links{gap:10px 16px}}
  .photo{width:100%;object-fit:cover;object-position:${s.focus||'center'};display:block}
  .split .wrap{grid-template-columns:1.1fr 1fr}
  .split .photo{height:clamp(340px,36vw,510px);border-radius:${a?'22px':'2px'}}
  .cover{isolation:isolate;position:relative;background:#10202a;color:#fff}
  .cover .wrap{display:flex;align-items:center;min-height:clamp(490px,46vw,700px);padding-block:80px}
  .cover .wrap>div{max-width:680px;align-self:flex-start;margin-block:auto}
  .cover .photo,.cover:after{position:absolute;inset:0;height:100%;z-index:-2}
  .cover:after{content:'';z-index:-1;background:linear-gradient(90deg,rgba(3,14,24,.88),rgba(3,14,24,.68) 53%,rgba(3,14,24,.24))}
  .hero.cover small{color:${a?'#fff':'#ffe6b7'}}
  @media(max-width:700px){.split .photo{margin-top:30px;aspect-ratio:4/3;height:auto}.cover:after{background:rgba(3,14,24,.66)}.cover .wrap{padding-block:54px}}
  ${sectionStyles(a)}
  ${linkStyle}
  ${pageCSS}
  .chapter{background:${s.paper};color:${s.ink}}
  ${formStyle}
  ${layoutCSS(s,contrast)}
  ${kitCSS}
  ${identityCSS(s,preview,contrast)}
  ${premiumCSS(s,contrast)}
  ${mobileCSS(s)}
  ${compositionCSS(s,contrast)}
  ${edgeCSS(s,contrast)}
  ${openingCSS(s)}
  ${s.booking?'.foot .bookNow{margin:0 0 24px;text-decoration:none}.hero .bookNow{margin-inline-start:10px}':''}
  @media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}`;
  const root=info(s,seo);
  const title=sub?(sub.seoTitle||sub.title):root.title,desc=sub?(sub.description||sub.intro):root.desc,live=root.live&&(!sub||sub.indexable);
  const html=`<!doctype html><html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="robots" content="${!preview&&live?'index,follow':'noindex,nofollow'}">${preview?'':metadata(s,seo,esc,sub)}${preview&&hasWebfont(s)?'<link rel="stylesheet" href="/manrope/type.css">':''}<link rel="stylesheet" href="style.css"></head><body id="top">
  <header><nav class="wrap"><a class="brand" ${sub?'data-route="" href="index.html"':'href="#top"'}>${s.logo?'<img alt="" src="'+esc(s.logo)+'">':pro?mark:''}${esc(s.brand||'Márkanév')}</a>${s.look?.mobile===false?'':'<button type="button" class="menuButton" aria-controls="primaryLinks" aria-expanded="false">Menü</button>'}<div class="links" id="primaryLinks">${navigation}${buttons}</div></nav></header>
  ${sub?pageView(s,sub,list,content,esc,attrs):`<div class="hero ${layout}${s.heroCenter?' centered':''}"><div class="wrap"><div><small>${esc(s.label)}</small><h1>${esc(s.title)}</h1><p>${esc(s.intro)}</p>${anchor(s,s.buttonUrl?.trim()||(first<0?'#contact':'#b'+first),s.button,'cta',preview,esc)}${opening.second}${book}</div>${opening.picture}</div>${opening.controls}</div>
  <main class="wrap" ${attrs}>${content.blocks}</main>${content.album}${extra.body}`}
  ${more}${footer(s,preview,esc,book+topicBox(s,sub,preview,esc))}${preview?'':'<script src="site.js"></script>'}</body></html>`;
  return {'index.html':html,'style.css':css,'site.js':"document.querySelectorAll('nav a').forEach(a=>a.onclick=()=>{document.querySelectorAll('nav a').forEach(x=>x.removeAttribute('aria-current'));a.setAttribute('aria-current','location')});"+keys+';('+bindMenu.toString()+')(document);('+animateStats.toString()+')(document);'+(active(s).length?formClient:"")};
}
export function archive(s,seo){
  const data=Object.fromEntries(Object.entries(files(s,seo)).map(([k,v])=>[k,strToU8(v)]));
  openingFiles(s,data);
  if(hasWebfont(s))data['Manrope-OFL.txt']=strToU8(fontLicense);
  if(s.photo&&s.layout&&s.layout!=='graphic'){
    data['images/nyitokep.jpg']=Uint8Array.from(atob(s.photo.split(',')[1]),x=>x.charCodeAt(0));
  }
  sectionFiles(s,(path,src)=>{data[path]=Uint8Array.from(atob(src.split(',')[1]),x=>x.charCodeAt(0))});
  for(const page of routes(s)){
    data[page.slug+'.html']=strToU8(files(s,seo,false,page.slug)['index.html']);
    sectionFiles(page,(path,src)=>{data[path]=Uint8Array.from(atob(src.split(',')[1]),x=>x.charCodeAt(0))},page.slug+'-');
  }
  deliver(s,seo,(name,text)=>{data[name]=strToU8(text)});
  for(const [key,name] of [['share','megosztas.jpg'],['favicon','favicon.png']])
    if(s[key])data[name]=Uint8Array.from(atob(s[key].split(',')[1]),x=>x.charCodeAt(0));
  const kinds=active(s);
  if(kinds.length){
    data['api/contact.js']=strToU8(backend(kinds));
    data['server.cjs']=strToU8(server);
    data['BEALLITAS.txt']=strToU8(setup);
  }
  return zipSync(data);
}

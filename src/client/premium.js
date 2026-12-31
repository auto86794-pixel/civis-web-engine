export const symbols={
 auto:'Automatikus',none:'Ikon nélkül',home:'Otthon',business:'Vállalkozás',person:'Személy',book:'Tudástár',heart:'Gondoskodás',chart:'Növekedés',shield:'Védelem',star:'Csillag'
};
const paths={
 home:'M2 11 12 3 22 11 M5 9V21H19V9 M10 21V14H14V21',
 business:'M2 7H22V21H2Z M8 7V3H16V7 M2 12Q12 16 22 12 M12 12V16',
 person:'M4 21C4 11 20 11 20 21 M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
 book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
 heart:'M12 21L3 12C-2 5 7 0 12 7C17 0 26 5 21 12Z',
 chart:'M2 18L9 11L13 15L22 5M15 5H22V12',
 shield:'M12 2L21 6Q21 18 12 22Q3 18 3 6Z M8 12L11 15L16 9',
 star:'M12 2L15 9L22 9L17 14L18 21L12 17L6 21L7 14L2 9L9 9Z'
};
export const premiumDefaults={header:true,arch:true,gradient:'soft',cards:true,label:'Konzultáció',topics:[]};
export function premiumData(s,out){
 if(s.premium!==undefined){
  const p=s.premium;
  if(!p||!['header','arch','cards'].every(k=>typeof p[k]==='boolean')||
    !['off','soft','rings'].includes(p.gradient)||typeof p.label!=='string'||p.label.length>40||
    !Array.isArray(p.topics)||p.topics.length>12||p.topics.some(x=>typeof x!=='string'||!x.trim()||x.length>70||/[\x00-\x1f\x7f]/.test(x)))
    throw Error('Ellenőrizd a prémium fejlécet és a témákat. Legfeljebb 12 téma adható meg, egyenként 70 karakterrel.');
  if(p.topics.length&&!s.email)throw Error('A témaválasztóhoz add meg a kapcsolati e-mail-címet.');
  const {header,arch,gradient,cards,label,topics}=p;
  out.premium={header,arch,gradient,cards,label,topics:[...new Set(topics.map(x=>x.trim()))]};
 }
 s.blocks.forEach((b,i)=>{
  if(b.icon===undefined)return;
  if(typeof b.icon!=='string'||!Object.hasOwn(symbols,b.icon))throw Error('Ismeretlen szolgáltatásikon.');
  out.blocks[i].icon=b.icon;
 });
}
export function icon(b,i){
 if(b.icon==='none')return '';
 const key=b.icon&&b.icon!=='auto'?b.icon:Object.keys(paths)[i%8];
 return '<svg class="serviceIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
}
export const mark='<svg class="compass" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><circle cx="22" cy="22" r="20"/><path d="M35 21A13 13 0 1 1 22 9"/><path fill="currentColor" stroke="none" d="M34 9 25 25 10 34 19 18Z"/><circle fill="white" stroke="none" cx="22" cy="22" r="2.3"/></svg>';
export function topicBox(s,sub,preview,esc){
 const items=s.premium?.topics;
 if(!items?.length||!s.email)return '';
 const options=items.map(x=>'<option'+(x===sub?.menu?' selected':'')+'>'+esc(x)+'</option>').join('');
 const attr=preview?'aria-disabled="true"':'href="mailto:'+esc(s.email)+'"';
 return '<div class="topicBox"><label>Miről beszélgetnénk?<select id="mailTopic">'+options+'</select></label><a class="cta" id="mailDraft" '+attr+'>Levél megnyitása</a><p>Az üzenetet a saját levelezőjében ellenőrizheti és küldheti el.</p></div>';
}
export function premiumCSS(s,contrast){
 const p=s.premium;
 if(!p)return '';
 const bg=s.theme==='A'?s.paper:s.ink;
 let css=':root{--accent:'+s.accent+';--tone:'+s.ink+';--sheet:'+s.paper+';--onAccent:'+contrast(s.accent)+';--base:'+bg+'}';
 css+=`
 .topicBox{text-align:left;margin-bottom:24px}.topicBox select{display:block;width:100%;margin:9px 0;padding:13px;border:1px solid #87978b;border-radius:6px;color:#102f47;background:#fff;font-size:16px}
 .topicBox p{font-size:13px;margin:12px 0}.topicBox .cta{margin:0;text-decoration:none}
 .topicBox .cta[aria-disabled]{cursor:default}
 .childLinks{display:flex;flex-wrap:wrap;gap:12px;padding-bottom:38px}
 .childLinks a{padding:10px 18px;border:1px solid currentColor;border-radius:24px;font-weight:650}
 .hero h1{font-size:clamp(38px,5.1vw,76px);line-height:1.07}
 .hero small{display:flex;align-items:center;gap:12px;letter-spacing:.11em;font-size:11px}
 .hero small:before{content:"";width:30px;height:2px;background:currentColor}
 .hero.centered small{justify-content:center}
 .hero p{line-height:1.7;max-width:44ch}.hero .cta{padding:16px 24px}
 .hero.split:not(.centered) .wrap{grid-template-columns:1fr 1.05fr}
 @media(max-width:700px){.hero .wrap{padding-block:36px}.hero h1{font-size:clamp(34px,9vw,48px)}.hero small{letter-spacing:.06em}}
 `;
 if(p.header)css+=`
 .brand .compass{width:37px;margin:0;color:currentColor}
 header .brand{gap:9px;letter-spacing:-.04em;flex-wrap:nowrap}
 header .links{font-weight:650;gap:12px 20px}
 header nav .links a.consult{background:var(--accent);color:var(--onAccent);padding:12px 20px;border-radius:24px;text-decoration:none}
 .consult:after{content:"";display:inline-block;width:.44em;height:.44em;border-right:2px solid;border-top:2px solid;transform:rotate(45deg);margin:0 0 .1em 14px}
 header nav .consult:hover{filter:brightness(.92)}
 @media(max-width:780px){header nav.enhanced .links a.consult{padding:12px 18px;margin-top:8px}.brand .compass{width:29px}}
 `;
 if(p.arch)css+='.hero.split .photo{border-radius:48% 48% 6px 6px/50% 50% 6px 6px}';
 if(p.gradient!=='off')css+=`
 .hero:not(.cover){background:linear-gradient(112deg,var(--base) 25%,color-mix(in srgb,var(--accent) 15%,var(--base)));overflow:clip}
 .hero.cover:not(.centered){background:var(--tone);color:${contrast(s.ink)}}
 .hero.cover:not(.centered) .photo{width:64%;left:auto;right:0}
 .hero.cover:not(.centered):after{background:linear-gradient(90deg,var(--tone) 36%,color-mix(in srgb,var(--tone) 90%,transparent) 46%,transparent 80%)}
 .hero.cover:not(.centered) .wrap>div{max-width:51%}
 .hero.cover:not(.centered) small{color:inherit}
 @media(max-width:700px){
 .hero.cover:not(.centered) .wrap{padding-bottom:0;flex-direction:column;align-items:stretch}
 .hero.cover:not(.centered) .wrap>div{max-width:none}
 .hero.cover:not(.centered) .photo{position:static;width:100%;margin-top:28px;height:auto;aspect-ratio:1.5}
 .hero.cover:not(.centered):after{display:none}}
 `;
 if(p.gradient==='rings')css+=`
 .split .wrap{position:relative;isolation:isolate}
 @media(min-width:701px){.hero.split:not(.centered) .wrap:before{position:absolute;content:"";z-index:-1;right:-5%;width:57%;aspect-ratio:1;border:1px solid color-mix(in srgb,var(--accent) 24%,transparent);border-radius:50%;box-shadow:0 0 0 42px color-mix(in srgb,var(--accent) 5%,transparent),0 0 0 88px color-mix(in srgb,var(--accent) 3%,transparent)}}
 `;
 if(p.cards)css+=`
 main.wrap[data-layout="0"]:not([data-cols]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}
 main.wrap[data-layout="0"]>article:not(.kit){display:flex;flex-direction:column;align-items:flex-start;grid-column:auto;gap:0;border:1px solid color-mix(in srgb,currentColor 18%,transparent);padding:clamp(19px,2.4vw,32px)}
 main.wrap[data-layout="0"]>article:not(.kit) figure{order:0;width:100%;margin:0 0 20px}
 main.wrap[data-layout="0"] .story img{width:100%;aspect-ratio:16/9;object-fit:cover}
 main.wrap[data-layout="0"] .story>div{display:contents}
 .serviceIcon{width:46px;padding:10px;border-radius:50%;background:var(--sheet);color:var(--tone);margin:0 0 14px}
 main.wrap[data-layout="0"]>article:not(.kit) h2{margin:10px 0 0;font-size:clamp(23px,2vw,32px);max-width:100%}
 main.wrap[data-layout="0"]>article:not(.kit) p{max-width:100%;margin:14px 0 22px}
 main.wrap[data-layout="0"]>article:not(.kit) .cta{margin-top:auto}
 @media(max-width:719px){main.wrap[data-layout="0"]:not([data-cols]){grid-template-columns:minmax(0,1fr)}}
 `;
 return css;
}

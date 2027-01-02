import {socialIcon} from './edges.js';
import {routes,routeOk} from './pages.js';
function localPage(url,s){
  return routes(s).find(p=>(routeOk(p.slug)||p.slug==='tudastar')&&url===p.slug+'.html');
}
import {active,modes} from './inquiries.js';
export const socials={facebook:'Facebook',instagram:'Instagram',linkedin:'LinkedIn',youtube:'YouTube',tiktok:'TikTok'};
export const legal={privacy:'Adatkezelés',imprint:'Impresszum'};
const max={phone:32,address:240,footnote:300,copyright:140,galleryMenu:40,buttonUrl:600};
const webKeys=Object.keys({...socials,...legal});
function value(raw,limit){
  if(typeof raw!=='string'||raw.length>limit||/[\x00-\x1f\x7f]/.test(raw))throw Error('Hibás vagy túl hosszú mező a hivatkozásoknál.');
  return raw.trim();
}
function web(url){
  if(!/^https:\/\/[^/]/i.test(url)||/[\s\\<>"\x00-\x1f]/.test(url))return false;
  try{
    const u=new URL(url);
    return u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password;
  }catch{return false}
}
function validPhone(v){return /^\+?[\d ().-]+$/.test(v)&&/^\d{5,15}$/.test(v.replace(/\D/g,''))}
export function validTarget(url,s){
  if(typeof url!=='string'||/[\x00-\x1f\x7f]/.test(url))return false;
  return !!localPage(url,s)||(url==='#gyik'&&!!s.inbox?.faq?.length)||(url==='#keres'&&active(s).length>0)||active(s).some(k=>url==='#'+k)||web(url)||['#top','#contact'].includes(url)||(url==='#galeria'&&!!s.gallery?.length)||
    (/^#b[0-8]$/.test(url)&&!!s.blocks[Number(url[2])])||
    /^mailto:[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(url)||(url.startsWith('tel:')&&validPhone(url.slice(4)));
}
export function checkLinks(s,out){
  for(const [k,n] of Object.entries(max))if(s[k]!==undefined)out[k]=value(s[k],n);
  if(out.phone&&!validPhone(out.phone))throw Error('Ellenőrizd a nyilvános telefonszámot.');
  if(out.buttonUrl&&!validTarget(out.buttonUrl,s))throw Error('Ellenőrizd a nyitógomb célját. Válassz létező szakaszt vagy adj meg teljes HTTPS-, tel: vagy mailto: hivatkozást.');
  for(const key of webKeys){
    if(s[key]===undefined)continue;
    const url=value(s[key],600);
    if(url&&!web(url))throw Error('Teljes https:// cím szükséges ehhez a mezőhöz: '+(socials[key]||legal[key]));
    out[key]=url;
  }
  s.blocks.forEach((b,i)=>{
    const label=value(b.cta??'',60),url=value(b.url??'',600);
    if(!label&&!url)return;
    if(!label||!validTarget(url,s))throw Error('A(z) '+(i+1)+'. blokknál töltsd ki a gomb feliratát és célját, vagy hagyd mindkettőt üresen.');
    Object.assign(out.blocks[i],{cta:label,url});
  });
}
export function moveLinks(site,previous){
  const next=url=>{
    if(!/^#b[0-8]$/.test(url))return url;
    const i=site.blocks.indexOf(previous[Number(url[2])]);
    return i<0?'':'#b'+i;
  };
  if(site.buttonUrl)site.buttonUrl=next(site.buttonUrl);
  if(site.opening?.destination)site.opening.destination=next(site.opening.destination);
  for(const b of site.blocks)if(b.url)b.url=next(b.url);
}
export function destinations(site){
  const list=document.getElementById('destinations');
  list.replaceChildren(new Option('Kapcsolat','#contact'),new Option('Lap teteje','#top'));
  site.blocks.forEach((b,i)=>!b.hidden&&list.append(new Option((i+1)+'. '+b.menu,'#b'+i)));
  for(const p of routes(site))list.append(new Option(p.menu,p.slug+'.html'));
  if(site.inbox?.faq?.length)list.append(new Option('GYIK','#gyik'));
  if(active(site).length)list.append(new Option('Érdeklődés','#keres'));
  for(const key of active(site))list.append(new Option(modes[key],'#'+key));
  if(site.gallery?.length)list.append(new Option('Galéria','#galeria'));
}
export function blockLink(box,b){
  const d=document.createElement('details');
  d.innerHTML='<summary>Gomb és hivatkozás</summary><label>Gombfelirat<input maxlength="60" placeholder="Például Beszéljünk!"></label><label>Gomb célja<input list="destinations" maxlength="600" placeholder="#contact vagy https://…"></label>';
  d.open=!!(b.cta||b.url);
  d.querySelectorAll('input').forEach((input,i)=>{
    const k=i?'url':'cta';input.value=b[k]||'';input.oninput=()=>b[k]=input.value;
  });
  box.append(d);
}
export function anchor(s,url,label,css,preview,esc){
  url=url?.trim();
  if(/^#b[0-8]$/.test(url)&&s.blocks[Number(url[2])]?.hidden)url='#contact';
  if(!validTarget(url,s))return '<span class="'+css+'">'+esc(label)+'</span>';
  const local=localPage(url,s);
  if(local)return '<a class="'+css+'" data-route="'+esc(local.slug)+'" href="'+esc(url)+'">'+esc(label)+'</a>';
  const outside=!url.startsWith('#');
  const attr=preview&&outside?'title="Az exportált oldalon nyitható meg" aria-disabled="true"':
    'href="'+esc(url)+'"'+(web(url)?' target="_blank" rel="noopener noreferrer"':'');
  return '<a class="'+css+'" '+attr+'>'+esc(label)+'</a>';
}
export function footer(s,preview,esc,topics=''){
  const links=group=>Object.entries(group).filter(([k])=>s[k]?.trim()).map(([k,label])=>{
    const link=anchor(s,s[k],label,'footLink',preview,esc);
    return group===socials&&['icons','both'].includes(s.look?.socialMode)?link.replace('>'+label+'<','>'+socialIcon(k)+'<span class="platform">'+label+'</span><'):link;
  }).join('');
  const social=links(socials),info=links(legal);
  const phone=validPhone(s.phone||'')?anchor(s,'tel:'+s.phone.replace(/[^+\d]/g,''),s.phone,'reach',preview,esc):'';
  const email=s.email?anchor(s,'mailto:'+s.email,s.email,'reach',preview,esc):'';
  const directory=s.look?.footer==='directory',signature=s.look?.footer==='signature';
  const map=directory?'<div class="footMap"><strong>Oldaltérkép</strong><a data-route="" href="index.html">Főoldal</a>'+routes(s).filter(p=>p.kind!=='post').map(p=>anchor(s,p.slug+'.html',p.menu,'footLink',preview,esc)).join('')+(routes(s).length?'':s.blocks.map((b,i)=>b.hidden?'':'<a href="#b'+i+'">'+esc(b.menu)+'</a>').join(''))+'</div>':'';
  return `<footer id="contact"><div class="wrap foot">${signature?'<div class="signature">'+esc(s.brand)+'</div>':''}
    <div><h2>${esc(s.contact)}</h2><p>${esc(s.message)}</p>${email}${phone}${s.address?`<p>${esc(s.address)}</p>`:''}</div>
    ${map}<div class="footSide">${topics}${s.footnote?`<p>${esc(s.footnote)}</p>`:''}${social?`<div class="social">${social}</div>`:''}</div>
    <div class="endline">${s.copyright?`<span>${esc(s.copyright)}</span>`:''}${info}<a href="#top">↑ Vissza</a></div>
  </div></footer>`;
}
export const linkStyle=`
footer .wrap.foot{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px 8%;align-items:start}
.foot h2{margin-top:0}.footSide:empty{display:none}.footSide p{margin:0 0 20px}
.foot a{font-size:15px;text-underline-offset:4px}.foot .reach{display:block;width:fit-content;font-size:19px;margin:6px 0}
.endline,.social{display:flex;align-items:center;gap:12px 20px;flex-wrap:wrap}
.endline{grid-column:1/-1;border-top:1px solid #ffffff42;padding-top:22px;font-size:14px}
.endline a:last-child{margin-left:auto}.social a{padding:7px 14px;border:1px solid currentColor;border-radius:22px;text-decoration:none}
.social a:hover{text-decoration:underline}.cta{max-width:100%}article:not(.story) .cta{grid-column:-2/-1;justify-self:start}
@media(max-width:700px){footer .wrap.foot{grid-template-columns:minmax(0,1fr)}.endline a:last-child{margin-left:0}}
`;

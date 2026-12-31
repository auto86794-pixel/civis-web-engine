import {kitData} from './kits.js';
import {layoutData} from './layout.js';
export const routeOk=v=>typeof v==='string'&&v.length<=60&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)&&!/^(?:index|tudastar|api|admin|bemutato|con|aux|nul|prn|com[0-9]|lpt[0-9])$/.test(v);
export function pageData(list,read,picture,check){
  if(!Array.isArray(list)||list.length>24)throw Error('Legfeljebb 24 aloldal és cikk menthető.');
  const ids=new Set();
  const result=list.map((p,i)=>{
    try{
      if(!routeOk(p?.slug)||ids.has(p.slug))throw Error('Adj egyedi, kisbetűs, ékezet nélküli útvonalat, például csaladi-tervezes.');
      ids.add(p.slug);
      check(['page','post'].includes(p.kind)&&typeof p.indexable==='boolean');
      const out={slug:p.slug,kind:p.kind,indexable:p.indexable};
      for(const [key,n] of Object.entries({menu:40,title:180,intro:1200,parent:60,seoTitle:250,description:1500}))
        out[key]=read(p,key,n,['menu','title'].includes(key));
      if(p.indexable&&(!p.seoTitle.trim()||!p.description.trim()))throw Error('Az indexeléshez töltsd ki a SEO-címet és a leírást.');
      check(Array.isArray(p.blocks)&&p.blocks.length>=1&&p.blocks.length<=9);
      out.blocks=p.blocks.map((b,j)=>{
        const item={menu:String(j+1),title:read(b,'title',120,true),body:read(b,'body',6000,true)};
        if(b.kit!==undefined){
          check(!b.image);
          item.kit=kitData(b.kit,read,picture,check);
        }
        if(b.image){
          check(['auto','left','right'].includes(b.image.side));
          item.image={...picture(b.image),side:b.image.side};
        }
        return item;
      });
      layoutData(p,out);
      return out;
    }catch(err){throw Error((i+1)+'. aloldal · '+err.message)}
  });
  for(const p of result)if(p.parent&&(p.kind!=='page'||!result.some(x=>x.kind==='page'&&!x.parent&&x.slug===p.parent&&x!==p)))
    throw Error('Ellenőrizd a szülőoldalt ennél a menüpontnál: '+p.menu);
  return result;
}
export function routes(s){
  const list=s.subpages||[],posts=list.filter(p=>p.kind==='post');
  if(!posts.length)return list;
  return [...list,{kind:'blog',slug:'tudastar',menu:'Tudástár',title:'Tudástár',intro:'',seoTitle:'Tudástár – '+s.brand,description:posts.map(p=>p.title).join(' · ').slice(0,250),indexable:posts.some(p=>p.indexable),blocks:[]}];
}
export function navPages(s,slug,esc,home=true){
  const list=routes(s);
  if(!list.length)return '';
  const link=(key,label)=>`<a data-route="${esc(key)}" href="${esc(key||'index')}.html"${key===slug?' aria-current="page"':''}>${esc(label)}</a>`;
  return (home?link('','Főoldal'):'')+list.filter(p=>!p.parent&&p.kind!=='post').map(p=>{
    const children=list.filter(x=>x.parent&&x.parent===p.slug);
    if(!children.length)return link(p.slug,p.menu);
    return `<details class="submenu"><summary>${esc(p.menu)}</summary><div>${link(p.slug,p.menu)}${children.map(c=>link(c.slug,c.menu)).join('')}</div></details>`;
  }).join('');
}
export const pageCSS=`
.links [aria-current=page]{text-decoration:underline;text-underline-offset:6px}
.submenu{position:relative}.submenu summary{cursor:pointer}.submenu>div{position:absolute;z-index:4;display:grid;min-width:190px;max-width:70vw;right:0;background:#fff;color:#132e27;padding:10px;box-shadow:0 12px 30px #0002;border-radius:10px}
.submenu a{padding:10px}.chapter{padding:clamp(38px,7vw,100px) 0}.chapter h1{max-width:22ch}
.chapter p{font-size:clamp(16px,2vw,21px);line-height:1.55}.chapter a{text-decoration:underline}.reading{display:grid;gap:14px;padding-block:40px 70px}
.reading>a{border-bottom:1px solid #87978b66;padding:20px 0}.reading h2{margin-top:0}
main.wrap.prose{display:flex;flex-direction:column}.prose p{max-width:76ch}.prose article:not(.story){display:block}
@media(max-width:850px){.submenu[open]{flex-basis:100%}.submenu>div{position:static;width:100%;max-width:100%;margin-top:8px;min-width:0}}
`;
export function pageView(s,page,list,content,esc,attrs){
  const post=page.kind==='post';
  const crumb=post?'<a href="tudastar.html" data-route="tudastar">Tudástár</a>':'<a href="index.html" data-route="">Főoldal</a>';
  const main=page.kind==='blog'?`<main class="wrap reading">${list.filter(p=>p.kind==='post').map(p=>
    `<a data-route="${esc(p.slug)}" href="${esc(p.slug)}.html"><h2>${esc(p.title)}</h2><p>${esc(p.intro||p.description)}</p><strong>Cikk olvasása →</strong></a>`).join('')}</main>`:
    `<main class="wrap prose" ${attrs}>${content.blocks}</main>`;
  return `<section class="chapter"><div class="wrap">${crumb} / ${esc(page.menu)}<h1>${esc(page.title)}</h1><p>${esc(page.intro)}</p></div></section>${main}`;
}

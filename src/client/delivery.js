import {info,checks} from './publish.js';
import {active} from './inquiries.js';
import {routes} from './pages.js';
import {zipSync,unzipSync,strFromU8} from 'fflate';
import {archive} from './render.js';
import {validate} from './site.js';

export function brokenTargets(pages,paths,base){
 const broken=new Set();
 for(const [name,page] of pages){
   for(const link of page.links){
     if(/^(mailto:|tel:|data:)/i.test(link))continue;
     try{
       const u=new URL(link,new URL(name,base));
       if(u.origin!==new URL(base).origin)continue;
       const path=decodeURIComponent(u.pathname.slice(1))||'index.html';
       const hash=decodeURIComponent(u.hash.slice(1));
       if(!paths.has(path)||(hash&&!pages.get(path)?.ids.has(hash)))broken.add(name+' → '+link);
     }catch{broken.add(name+' → '+link)}
   }
 }
 return [...broken];
}
function inspect(html){
 // Keep body IDs (including #top) without mounting or executing the document.
 const root=document.implementation.createHTMLDocument('');
 root.documentElement.innerHTML=html;
 return {
   ids:new Set([...root.querySelectorAll('[id]')].map(e=>e.id)),
   links:[...root.querySelectorAll('a[href],img[src],video[src],script[src],link[rel=stylesheet],link[rel=icon]')].map(e=>e.getAttribute('href')??e.getAttribute('src')),
   title:root.querySelector('title')?.textContent.trim(),
   desc:root.querySelector('meta[name=description]')?.content.trim(),
   index:root.querySelector('meta[name=robots]')?.content==='index,follow',
   canonical:root.querySelector('link[rel=canonical]')?.getAttribute('href'),
   missing:[...root.querySelectorAll('img:not(.brand img)')].filter(el=>!el.alt.trim()&&!el.closest('.hero:not(.split)')).map(el=>el.getAttribute('src'))
 };
}
export function quality(snapshot,parse=inspect){
 const {accepted,review:r}=snapshot;
 const site=validate(snapshot.plan),seo={...snapshot.seo,approved:true};
 const {base,live}=info(site,seo);
 const data=unzipSync(archive(site,seo));
 const instructions=['ATADAS.txt','BEALLITAS.txt'].filter(k=>data[k]).map(k=>strFromU8(data[k])).join('\n\n');
 delete data['ATADAS.txt'];delete data['BEALLITAS.txt'];
 const paths=new Set(Object.keys(data));
 const pages=new Map([...paths].filter(x=>x.endsWith('.html')).map(x=>[x,parse(strFromU8(data[x]))]));
 const list=[...pages],issues=[],tips=[];
 function check(title,errors,detail){
   const unique=[...new Set(errors.filter(Boolean))];
   issues.push({title,errors:unique,detail});
 }
 const name=accepted?r.theme+' · v'+r.rev:'Mentett terv · '+site.theme;
 const decision=r.outdated?'Újabb terv készült. Kérj új jóváhagyást.':r.alternative?'Az ügyfél másik változatot kért.':r.decision==='changes'?'Az ügyfél módosítást kért.':r.review?'Még nincs érvényes jóváhagyás.':'Készíts védett bemutatót és kérj jóváhagyást.';
 check('Ügyféljóváhagyás',accepted?[]:[decision],name+' · '+new Date(r.decided_at).toLocaleString('hu-HU'));
 check('Nyilvános domain',base&&!/(^|\.)(test|invalid|localhost|example|example\.org|example\.net|example\.com)$/i.test(seo.domain)?[]:['Állíts be végleges domaint a Projektekben.'],seo.domain);
 check('Főoldali SEO',seo.path==='/'&&seo.title?.trim()&&seo.description?.trim()?[]:['A SEO-oldalaknál töltsd ki a / útvonal címét és leírását.'],seo.title);
 const expected=new Map([['index.html',live],...routes(site).map(p=>[p.slug+'.html',live&&p.indexable])]);
 const sitemap=data['sitemap.xml']?strFromU8(data['sitemap.xml']):'';
 const indexing=[];
 if(!live)indexing.push('Engedélyezd a / útvonal indexelését a SEO-oldalaknál.');
 if(!sitemap||!strFromU8(data['robots.txt']).includes('Sitemap: '+base+'sitemap.xml'))indexing.push('A nyilvános webhelytérkép hiányzik.');
 for(const [file,enabled] of expected){
   const addr=base+(file==='index.html'?'':file),page=pages.get(file);
   if(!page||page.index!==enabled||page.canonical!==addr||sitemap.includes('<loc>'+addr+'</loc>')!==enabled)indexing.push(file+' – ellenőrizd az indexelést és a kanonikus címet.');
   if(live&&!enabled)tips.push(file+' – szándékosan maradjon noindex?');
 }
 check('Indexelés és webhelytérkép',indexing,list.filter(([,p])=>p.index).length+' indexelhető oldal');
 const seen=new Set(),meta=[];
 for(const [file,p] of list){
   if(!p.title||!p.desc)meta.push(file+' – hiányos cím vagy leírás.');
   if(seen.has(p.title))tips.push(file+' – ismétlődő SEO-cím.');
   seen.add(p.title);
 }
 check('Oldalcímek és leírások',meta,list.length+' HTML-oldal');
 check('Belső hivatkozások és fájlok',brokenTargets(pages,paths,base||'https://preview.invalid/'),list.reduce((n,[,p])=>n+p.links.length,0)+' ellenőrzött hivatkozás');
 check('Képleírások',list.flatMap(([file,p])=>p.missing.map(src=>file+' – '+src+' leírása hiányzik.')),'A tartalmi képek leírásai rendben vannak.');
 check('Kapcsolat',site.email||site.phone?[]:['Adj meg nyilvános telefonszámot vagy e-mail-címet.'],[site.phone,site.email].filter(Boolean).join(' · '));
 const results=checks(site,seo);
 const samples=results.filter(([ok,k])=>!ok&&['Mintaszöveg','Mintatartalom'].includes(k)).map(x=>x[2]);
 for(const p of [site,...routes(site)])for(const block of p.blocks){
   if(block.kit?.sample&&!block.hidden)samples.push((p.slug||'Főoldal')+' · '+block.title+' – jelöld be az „Ellenőriztem a tartalmat” mezőt.');
 }
 check('Mintatartalom',samples,'Nincs felismert helykitöltő szöveg.');
 for(const [ok,k,msg] of results)if(!ok&&['Megosztási kép','Favicon','Űrlapok'].includes(k))tips.push(k+' – '+msg);
 const passed=issues.filter(x=>!x.errors.length).length;
 return {zip:passed===issues.length?zipSync(data):null,issues,tips,passed,score:Math.round(100*passed/issues.length),ready:passed===issues.length,
  name,brand:site.brand,domain:seo.domain,files:[...paths],pages:list.map(([file,p])=>({file,title:p.title,index:p.index})),
  instructions,forms:!!active(site).length};
}

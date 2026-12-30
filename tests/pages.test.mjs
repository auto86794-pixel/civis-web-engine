import test from 'node:test';
import assert from 'node:assert/strict';
import {strFromU8,unzipSync} from 'fflate';
import {sample,validate} from '../src/client/site.js';
import {archive,files} from '../src/client/render.js';
import {projectDetails} from '../server/records.mjs';
function page(slug,kind='page',parent=''){
 return {slug,kind,parent,title:'Cím '+slug,menu:slug,intro:'Bevezető',seoTitle:'SEO '+slug,description:'Leírás '+slug,indexable:true,
 blocks:[{title:'Téma',body:'Tartalom <próba>',menu:'1'}]};
}
function example(){
 return {...sample(true),subpages:[page('rolunk'),page('csapat','page','rolunk'),page('cikk','post')]};
}
const seo={domain:'pelda.hu',path:'/',title:'Cím',description:'Leírás',approved:true,indexable:true};
test('Sablononként önálló, helyben navigálható fájlok',()=>{
 for(const theme of ['A','B']){
  const s={...example(),theme};
  const zip=unzipSync(archive(s,seo));
  for(const name of ['index','rolunk','csapat','cikk','tudastar']){
   const html=strFromU8(zip[name+'.html']);
   assert(html.includes('href="csapat.html"'));assert(html.includes('href="tudastar.html"'));
   assert.equal((html.match(/<h1>/g)||[]).length,1);assert(html.includes(s.brand));
   for(const [,path] of html.matchAll(/href="([a-z0-9-]+\.html)"/g))assert(zip[path],path);
  }
  assert(strFromU8(zip['tudastar.html']).includes('href="cikk.html"'));
  assert(strFromU8(zip['cikk.html']).includes('Tartalom &lt;próba&gt;'));
 }
});
test('A nyilvános sitemap és a strukturált adatok oldalanként eltérnek',()=>{
 const s=example();s.subpages[1].indexable=false;
 const z=unzipSync(archive(s,seo)),xml=strFromU8(z['sitemap.xml']);
 assert(xml.includes('https://pelda.hu/rolunk.html'));assert(!xml.includes('csapat.html'));
 assert(xml.includes('/tudastar.html'));assert(strFromU8(z['csapat.html']).includes('noindex,nofollow'));
 const post=strFromU8(z['cikk.html']);
 assert(post.includes('property="og:type" content="article"'));assert(post.includes('https://pelda.hu/cikk.html'));
 assert(post.includes('"@type":"Article"'));assert(post.includes('<title>SEO cikk</title>'));
 const draft=unzipSync(archive(s,{...seo,approved:false}));
 assert(!draft['sitemap.xml']);assert(strFromU8(draft['cikk.html']).includes('noindex,nofollow'));
});
test('Szerkesztő és vendégoldal csak a kért lapot rendereli',()=>{
 const s=example(),html=files(s,{},true,'csapat')['index.html'];
 assert(html.includes('<h1>Cím csapat</h1>'));assert(!html.includes('<h1>Cím cikk</h1>'));
 assert.deepEqual(projectDetails({site:s}).site,s);
});
test('Ütköző, veszélyes és hibás aloldalak nem menthetők',()=>{
 for(const slug of ['../test','a/b','a.b','ár','index','tudastar','admin','-b',''])assert.throws(()=>validate({...sample(true),subpages:[page(slug)]}));
 for(const subpages of [[page('a'),page('a')],[page('a','page','b')],[page('a','page','a')],[page('a','page','b'),page('b','page','a')]])
   assert.throws(()=>validate({...sample(true),subpages}));
});
test('Azonos blokkpozíció különböző oldalon külön képfájlt kap',()=>{
 const s=example(),photo={src:'data:image/jpeg;base64,/9j/2Q==',alt:'Kép',side:'auto',caption:''};
 s.blocks[0].image=photo;s.subpages[0].blocks[0].image=photo;
 const z=unzipSync(archive(s,seo));
 assert(z['images/blokk-1.jpg']);assert(z['images/rolunk-blokk-1.jpg']);
 assert(strFromU8(z['rolunk.html']).includes('src="images/rolunk-blokk-1.jpg"'));
});
test('A főoldali gombból elérhető aloldal és az eredeti szakaszmenü',()=>{
 const s={...example(),buttonUrl:'rolunk.html'};
 const html=files(s,seo)['index.html'];
 assert(html.includes('class="cta" data-route="rolunk" href="rolunk.html"'));
 assert(html.includes('href="#b1"'));
 assert.throws(()=>validate({...s,buttonUrl:'nincs.html'}));
});

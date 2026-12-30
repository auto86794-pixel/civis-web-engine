import test from 'node:test';
import assert from 'node:assert/strict';
import {strFromU8,unzipSync} from 'fflate';
import {sample,validate} from '../src/client/site.js';
import {archive,files} from '../src/client/render.js';
import {blank} from '../src/client/inquiries.js';
const seo={domain:'pelda.hu',path:'/',title:'Próba & cím',description:'Bemutatkozás',indexable:true,approved:true};
const s=sample(true);
test('Tervezet, hiányzó cím és hiányzó engedély esetén nincs sitemap',()=>{
 for(const page of [undefined,null,{...seo,domain:''},{...seo,path:'/egyeb'},{...seo,approved:false},{...seo,indexable:false},{...seo,title:''}]){
  const zip=unzipSync(archive(s,page));
  assert(!zip['sitemap.xml']);
  assert(strFromU8(zip['index.html']).includes('noindex,nofollow'));
  assert(!strFromU8(zip['robots.txt']).includes('Sitemap:'));
 }
});
test('A nyilvános főoldal kanonikus címe, robots és sitemap egyezik',()=>{
 const z=unzipSync(archive(s,seo));
 assert(strFromU8(z['robots.txt']).includes('Sitemap: https://pelda.hu/sitemap.xml'));
 assert(strFromU8(z['sitemap.xml']).includes('<loc>https://pelda.hu/</loc>'));
 const html=strFromU8(z['index.html']);
 assert(html.includes('rel="canonical" href="https://pelda.hu/"'));
 assert(html.includes('property="og:title" content="Próba &amp; cím"'));
 assert(z['ATADAS.txt']);
});
test('A JSON-LD csak a megadott GYIK-et mutatja, a szöveg nem zárja le a scriptet',()=>{
 const a='</script><img src=x>';
 const site={...s,inbox:{...blank(),faq:[{q:'Mikor?',a}]}};
 const html=files(site,seo)['index.html'];
 assert(!html.includes(a));
 const ld=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
 assert.equal(ld['@graph'][1].mainEntity[0].acceptedAnswer.text,a);
 assert(!files(s,seo)['index.html'].includes('FAQPage'));
});
test('Rejtett nyitófotó nem lesz megosztási kép, saját kép és ikon szerepel az exportban',()=>{
 const photo='data:image/jpeg;base64,/9j/2Q==';
 const site={...s,photo};
 assert(!files(site,seo)['index.html'].includes('og:image'));
 const z=unzipSync(archive({...site,share:photo,favicon:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='},seo));
 assert(z['favicon.png']&&z['megosztas.jpg']);
 assert(strFromU8(z['index.html']).includes('https://pelda.hu/megosztas.jpg'));
 assert.throws(()=>validate({...site,share:'https://idegen.hu/foto.jpg'}));
});
test('Szerkesztői előnézetben nincs indexelés',()=>{
 const html=files(s,seo,true)['index.html'];
 assert(html.includes('noindex'));assert(!html.includes('rel="canonical"'));
});

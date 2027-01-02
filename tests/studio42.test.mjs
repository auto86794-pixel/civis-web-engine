import test from 'node:test';
import assert from 'node:assert/strict';
import {strFromU8,unzipSync} from 'fflate';
import {sample,validate} from '../src/client/site.js';
import {archive,files} from '../src/client/render.js';
import {heads,feet} from '../src/client/edges.js';
import {edgePreset,defaults} from '../src/client/identity.js';
const booking='https://civis-web-engine.vercel.app/foglalas.html?p=12345678-1234-4234-8234-123456789012';
test('4.2 • mind a 36 új párosítás önálló stílust ad',()=>{
 const css=new Set();
 for(const header in heads)for(const footer in feet){
  const s={...sample(true),look:{header,footer,sticky:true,mobileSkin:'card'}};
  const page=files(s);
  assert(page['style.css'].includes('position:sticky'));
  css.add(page['style.css']);
 }
 assert.equal(css.size,36);
});
test('4.2 • külön sablonok, ügyféladatok és célok nélkül',()=>{
 const look={...defaults(),header:'glass',footer:'frame',action:'booking',socialMode:'icons',booking,brand:'Privát márka'};
 const edges=['header','footer'].map(k=>edgePreset(k,'Belső sablon',look));
 assert(!('footer' in edges[0].look));assert(!('header' in edges[1].look));
 assert(!JSON.stringify(edges).includes('Privát'));assert(!JSON.stringify(edges).includes('https'));
 const s=validate({...sample(true),edges});
 assert.deepEqual(s.edges,edges);
 assert(!files(s)['index.html'].includes('Belső sablon'));
 assert.throws(()=>validate({...s,edges:Array(25).fill(edges[0])}));
 for(const kind of ['constructor','__proto__','harmadik'])assert.throws(()=>edgePreset(kind,'X',look));
 assert.throws(()=>validate({...s,look:{socialMode:'bad'}}));
});
test('4.2 • foglalás nélkül kapcsolat, előnézetben nincs külső foglalási cím',()=>{
 const s={...sample(true),look:{action:'booking'}};
 const header=(preview=false)=>files(s,{},preview)['index.html'].split('</header>')[0];
 assert(!header().includes('consult reserve'));
 assert(header().includes('href="#contact"'));
 s.booking=booking;
 assert(header().includes('class="consult reserve" href="'+booking+'"'));
 assert(!header(true).includes(booking));assert(header(true).includes('class="consult reserve" aria-disabled'));
});
test('4.2 • almenü, oldaltérkép, jogi címek és ikonok az aloldali ZIP-ben',()=>{
 const page=(slug,parent='')=>({slug,parent,kind:'page',title:slug,menu:slug,intro:'',seoTitle:'',description:'',indexable:false,blocks:[{title:'Téma',body:'Leírás',menu:'1'}]});
 const s={...sample(true),subpages:[page('rolunk'),page('csapat','rolunk')],look:{footer:'directory',socialMode:'icons'},instagram:'https://example.com/insta',privacy:'https://example.com/legal'};
 const z=unzipSync(archive(s));
 for(const name of ['index.html','csapat.html']){
  const html=strFromU8(z[name]);
  for(const key of ['class="submenu"','class="footMap"','href="csapat.html"','class="platform">Instagram','href="https://example.com/legal"','href="https://example.com/insta"'])assert(html.includes(key),key);
 }
});

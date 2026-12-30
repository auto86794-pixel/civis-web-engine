import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {unzipSync,strFromU8} from 'fflate';
import {sample,validate} from '../src/client/site.js';
import {archive} from '../src/client/render.js';
import {prepareImport} from '../server/records.mjs';
const src='data:image/jpeg;base64,/9j/2Q==';
const item={src,caption:'Ősz & tél',alt:'Kép <teszt>'};
function demo(){
 const site={...sample(true),photo:src,layout:'cover',gallery:[item,item],galleryTitle:'Képeink'};
 for(const block of site.blocks.slice(0,2))block.image={...item,side:'auto'};
 return site;
}
test('Régi oldal galéria nélkül is exportálható',()=>{
 const html=strFromU8(unzipSync(archive(sample(true)))['index.html']);
 assert(!html.includes('href="#galeria"'));
});
test('A nyitókép, a két blokk és a galéria külön fájlba kerül',()=>{
 const z=unzipSync(archive(demo())),html=strFromU8(z['index.html']);
 for(const k of ['nyitokep','blokk-1','blokk-2','galeria-1','galeria-2']){
  assert(z['images/'+k+'.jpg']);assert(html.includes('images/'+k+'.jpg'));
 }
 assert(html.includes('story left')&&html.includes('story right'));
 assert(html.includes('Kép &lt;teszt&gt;')&&html.includes('Ősz &amp; tél'));
 assert(!html.includes(src));
});
test('A mentés a képsorrendet, a leírást és a pozíciót is megőrzi',()=>{
 const site=demo();site.blocks[0].image.side='right';site.gallery[1]={...item,caption:'Második'};
 const project={name:'Teszt',domain:'teszt.hu',version:'1',status:'Tervezés',id:randomUUID(),details:{site}};
 assert.deepEqual(prepareImport({projects:[project],pages:[]}).projects[0].details.site,site);
});
test('Hibás forrás, túl sok kép vagy ismeretlen elrendezés elutasítása',()=>{
 const s=demo();
 for(const gallery of [Array(10).fill(item),[{...item,src:'https://example.org/kep.jpg'}],[{...item,caption:'x'.repeat(121)}]])
   assert.throws(()=>validate({...s,gallery}));
 s.blocks[0].image.side='hibás';assert.throws(()=>validate(s));
});
test('A maximális képszám és méret belefér a kérésbe',()=>{
 const site=demo();
 const jpg=n=>src.slice(0,-2)+'A'.repeat(n-32)+'==';
 site.photo=jpg(640000);site.logo='data:image/png;base64,iVBORw0KGgo'+'A'.repeat(139960);
 const image={...item,src:jpg(106000)};
 site.blocks=Array.from({length:9},()=>({...site.blocks[0],image:{...image,side:'auto'},body:'ő'.repeat(2000)}));
 site.gallery=Array(9).fill(image);
 assert(Buffer.byteLength(JSON.stringify({action:'site',data:{site:validate(site)}}))<3*1024*1024);
});

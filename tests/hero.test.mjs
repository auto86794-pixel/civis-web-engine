import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {archive} from '../src/client/render.js';
import {sample,validate,themes} from '../src/client/site.js';
import {projectDetails} from '../server/records.mjs';
const photo='data:image/jpeg;base64,/9j/2Q==';
test('Az 1.3.0-s terv grafikus marad',()=>{
 const old=sample(true);
 for(const key of ['layout','photo','focus','alt'])delete old[key];
 assert.equal(validate(old).layout,'graphic');
 assert.equal(projectDetails({site:old}).site.brand,old.brand);
});
test('Mindkét sablon háromféle nyitóképernyőt ad át',()=>{
 for(const theme of ['A','B'])for(const layout of ['graphic','split','cover']){
  const s={...sample(true),theme,...themes[theme],layout,photo,alt:'Kép & leírás'};
  const z=unzipSync(archive(s));
  const html=strFromU8(z['index.html']);
  assert(html.includes('hero '+layout));
  assert.equal(!!z['images/nyitokep.jpg'],layout!=='graphic');
  assert.equal(html.includes('Kép &amp; leírás'),layout==='split');
  assert(!html.includes(photo));
 }
});
test('Hiányzó vagy hibás kép, ismeretlen elrendezés, túl hosszú leírás',()=>{
 for(const record of [{layout:'split'},{layout:'cover'},{layout:'other'},{focus:'invalid'},{alt:'x'.repeat(181)},{photo:'https://example.org/kep.jpg'},{photo:'x'.repeat(640001)}])
  assert.throws(()=>validate({...sample(true),...record}));
});
test('Grafikus nézetben a kép megmarad a privát tervben',()=>{
 const site={...sample(true),photo,focus:'top'};
 assert.deepEqual(projectDetails({site}).site,site);
});

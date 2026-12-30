import test from 'node:test';
import assert from 'node:assert/strict';
import {strFromU8,unzipSync} from 'fflate';
import {sample,validate} from '../src/client/site.js';
import {templates,preset} from '../src/client/kits.js';
import {files,archive} from '../src/client/render.js';
import {pack,unpack,catalog} from '../src/client/media.js';
import {checks} from '../src/client/publish.js';
const example=()=>({...sample(true),heroCenter:true,media:[],blocks:Object.keys(templates).map(preset)});
const photo={alt:'Portré',caption:'',src:'data:image/jpeg;base64,/9j/2Q=='};
test('Középre zárt nyitó és hét szakasz megjelenik mindkét sablonban',()=>{
 for(const theme of ['A','B']){
  const s={...example(),theme};
  for(const preview of [true,false]){
   const html=files(s,{},preview)['index.html'];
   assert(html.includes('hero graphic centered'));
   for(const kind of Object.keys(templates))assert(html.includes('class="kit '+kind+'"'));
   assert(html.includes('data-count="120"'));
   assert(html.includes('Mintaadatok'));
  }
  assert(checks(s,{}).some(x=>x[1]==='Szakaszkönyvtár'));
  for(const b of s.blocks)b.kit.sample=false;
  assert(!files(s)['index.html'].includes('Mintaadatok'));
 }
});
test('Csapatportrék a médiatárban, a mentésben és az exportban',()=>{
 const s=example(),team=s.blocks.pop();team.kit.items[0].image=photo;
 s.subpages=[{kind:'page',slug:'csapat',parent:'',menu:'Mi',title:'Mi',intro:'',seoTitle:'',description:'',indexable:false,blocks:[team]}];
 const plan=pack(validate(s));assert.equal(plan.pool.length,1);
 const loaded=unpack(plan);assert.equal(catalog(loaded)[0].uses,1);
 const z=unzipSync(archive(loaded,{}));
 const name='images/csapat-csapat-1-1.jpg';
 assert(z[name]);assert(strFromU8(z['csapat.html']).includes(name));
 loaded.subpages[0].blocks[0].hidden=true;
 assert(!unzipSync(archive(loaded,{}))[name]);
});
test('A kártyák mezői biztonságosan kerülnek az oldalra',()=>{
 const s=example();s.blocks[0].kit.items[0].name='<img onerror=alert(1)>';
 assert(files(s)['index.html'].includes('&lt;img onerror=alert(1)&gt;'));
 s.blocks[0].kit.items[0].value='bad';assert.throws(()=>validate(s));
 const t=example();t.blocks[2].kit.items[0].value='10e8';assert.throws(()=>validate(t));
 const u=example();u.blocks[0].kit.kind='constructor';assert.throws(()=>validate(u));
});
test('A korlátok és a sablonok független példányai',()=>{
 const s=example();s.blocks[1].kit.items[0].name='Minta';
 assert.notEqual(preset('quotes').kit.items[0].name,'Minta');
 s.blocks[1].kit.items=Array(7).fill(s.blocks[1].kit.items[0]);assert.throws(()=>validate(s));
});

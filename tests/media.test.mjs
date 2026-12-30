import test from 'node:test';
import assert from 'node:assert/strict';
import {strFromU8,unzipSync} from 'fflate';
import {sample,validate} from '../src/client/site.js';
import {pack,unpack,catalog,cropRect,usage,limit} from '../src/client/media.js';
import {projectDetails} from '../server/records.mjs';
import {files,archive} from '../src/client/render.js';
const src='data:image/jpeg;base64,/9j/2Q==',privateSrc='data:image/jpeg;base64,/9j/AAAA';
const item={src,alt:'Kép',caption:''};
function example(){
 const s={...sample(true),photo:src,layout:'split',gallery:[item],galleryTitle:'Album',
 media:[{src,name:'Fotó',alt:'Kép'},{src:privateSrc,name:'Csak belső',alt:'Vázlat'}]};
 s.blocks[0].image={...item,side:'left'};
 return s;
}
test('Korábbi terv médiatár nélkül is betölthető',()=>{
 const s=example();delete s.media;
 assert.equal(catalog(s)[0].uses,3);
 assert.deepEqual(unpack(pack(s)),s);
});
test('A nyitókép, a galéria és a blokk ugyanazt a forrást egyszer tárolja',()=>{
 const s=validate(example());s.title='@0';
 const plan=projectDetails({site:s}).site;
 assert.equal(plan.pool.length,2);
 assert.equal(JSON.stringify(plan).split(src).length,2);
 assert.deepEqual(unpack(plan),s);
 assert.deepEqual(validate(JSON.parse(JSON.stringify(plan))),s);
 assert.equal(catalog(s)[1].uses,0);
});
test('A nem használt kép és belső fájlnév kimarad a bemutatóból és a weboldalból',()=>{
 const s=example();
 const preview=files(unpack(pack(s)),{},true)['index.html'];
 assert(preview.includes(src)&&!preview.includes(privateSrc)&&!preview.includes('Csak belső'));
 const zip=unzipSync(archive(s,{}));
 assert.equal(Object.keys(zip).filter(k=>k.endsWith('.jpg')).length,3);
 assert(!strFromU8(zip['index.html']).includes('Csak belső'));
});
test('Érvénytelen hivatkozás vagy külső kép nem menthető',()=>{
 const s=pack(example());
 for(const photo of ['@9','@01','https://invalid.test'])assert.throws(()=>validate({...s,photo}));
 assert.throws(()=>validate({...s,pool:['javascript:1']}));
 assert.throws(()=>validate({...example(),media:[{src:'https://test',alt:'',name:'test'}]}));
});
test('Kivágás középre és szélekre, nagyítással',()=>{
 assert.deepEqual(cropRect(1600,900,1,1,.5,.5),{left:350,top:0,width:900,height:900});
 assert.deepEqual(cropRect(1600,900,0,2,1,1),{left:800,top:450,width:800,height:450});
});
test('Csak az egyedi képek terhelik a mentési keretet',()=>{
 const s=example();s.media=Array.from({length:6},(_,i)=>({name:'fotó',alt:'',src:'data:image/jpeg;base64,/9j/'+String(i).repeat(600000)}));
 assert(usage(s).bytes>limit);assert.throws(()=>validate(s),/3 MB/);
 s.media.length=5;assert(usage(s).bytes<limit);assert.doesNotThrow(()=>validate(s));
});

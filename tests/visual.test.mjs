import test from 'node:test';
import assert from 'node:assert/strict';
import {strFromU8,unzipSync} from 'fflate';
import {sample,validate} from '../src/client/site.js';
import {archive,files} from '../src/client/render.js';
import {arrange} from '../src/client/visual.js';

test('Blokkmozgatás és másolás után a gombok ugyanoda mutatnak',()=>{
 const s=sample(true);
 s.buttonUrl='#b0';s.blocks[1].url='#b2';s.blocks[1].cta='Bővebben';
 arrange(s,0,2);
 assert.equal(s.buttonUrl,'#b2');assert.equal(s.blocks[0].url,'#b1');
 arrange(s,0,0,true);
 assert.equal(s.buttonUrl,'#b3');assert.equal(s.blocks[1].url,'#b2');
 s.blocks[1].title='Másolat';assert.notEqual(s.blocks[0].title,'Másolat');
 for(let i=0;i<10;i++)arrange(s,1,1,true);
 assert.equal(validate(s).blocks.length,9);
});
test('A rejtett tartalom és képe csak a mentett tervben marad meg',()=>{
 const s=sample(true);
 Object.assign(s.blocks[0],{hidden:true,title:'Belső cím',menu:'Próbamenü',image:{side:'auto',src:'data:image/jpeg;base64,/9j/2Q==',alt:'Titkos',caption:''}});
 assert(validate(s).blocks[0].image);
 const zip=unzipSync(archive(s,{}));
 assert(!zip['images/blokk-1.jpg']);
 for(const html of [strFromU8(zip['index.html']),files(s,{},true)['index.html']]){
   assert.doesNotMatch(html,/Belső cím|Próbamenü|Titkos|#b0/);
   assert.match(html,/href="#b1"/);
 }
 s.buttonUrl='#b0';assert.match(files(s)['index.html'],/class="cta" href="#contact"/);
 s.blocks[0].hidden=false;assert.match(files(s)['index.html'],/href="#b0"/);
});
test('A főoldal és a cikk saját oszlopszámot és blokkstílust kap',()=>{
 const s=sample(true);s.columns=3;
 s.subpages=[{kind:'post',parent:'',slug:'proba',menu:'Cikk',title:'Cikk',intro:'',indexable:false,seoTitle:'',description:'',columns:2,
 blocks:[{menu:'1',title:'Fejezet',body:'Tartalom',size:20,space:40,background:'#103d34'}]}];
 const z=unzipSync(archive(validate(s),{}));
 assert.match(strFromU8(z['index.html']),/data-cols="3"/);
 assert.match(strFromU8(z['proba.html']),/data-layout="1" data-cols="2"/);
 assert.match(strFromU8(z['style.css']),/main\[data-layout="1"\] #b0 p\{font-size:20px/);
 assert.doesNotMatch(strFromU8(z['proba.html']),/quickEdit|editPreview/);
});
test('A blokk beállításai csak engedélyezett értékeket fogadnak el',()=>{
 for(const bad of [{size:200},{background:'#fff;display:none'},{space:-1},{hidden:'false'}]){
   const s=sample(true);Object.assign(s.blocks[0],bad);assert.throws(()=>validate(s));
 }
 assert.throws(()=>validate({...sample(true),columns:4}));
});

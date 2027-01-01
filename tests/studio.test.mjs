import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {sample,validate} from '../src/client/site.js';
import {historyStack} from '../src/client/history.js';
import {cleanSection,library} from '../server/library.mjs';
import {files} from '../src/client/render.js';
import {db} from '../server/database.mjs';
import engine from '../api/engine.js';
import {preset} from '../src/client/kits.js';
import {makeHash} from '../server/password.mjs';

test('3.5 • egy mező gépelése összevonható, másik ágon a régi előre lépés megszűnik',()=>{
 const h=historyStack(),s=sample(true),field={};h.reset(s);
 const before=s.blocks[0].title;
 for(const [i,t] of ['A','Ab','Abc'].entries()){
  s.blocks[0].title=t;h.record(s,'',field,i*100);
 }
 assert.equal(h.undo().site.blocks[0].title,before);
 assert.equal(h.back,false);
 const revived=h.redo();assert.equal(revived.site.blocks[0].title,'Abc');
 revived.site.blocks.pop();h.undo();assert.equal(h.redo().site.blocks.length,3);
 h.undo();h.record(s,'page');assert.equal(h.forward,false);
 h.reset(sample());assert.equal(h.back,false);
});
test('3.5 • lépéskorlát és oldalváltás',()=>{
 const h=historyStack(3);h.reset({});
 for(let i=1;i<=5;i++)h.record({i},'teszt');
 h.navigate('masik');assert.equal(h.undo().site.i,4);
 assert.equal(h.redo().route,'masik');
 assert.equal(h.undo().site.i,4);h.undo();assert.equal(h.undo().site.i,2);assert.equal(h.undo(),undefined);
});
test('3.5 • a mobilstílus a ZIP-be és az előnézetbe is bekerül, szerkesztőléc nélkül',()=>{
 const s=sample(true);
 Object.assign(s.blocks[0],{mobileSpace:8,mobileSize:18,mobileAlign:'right'});
 s.subpages=[{kind:'page',slug:'tema',menu:'Téma',title:'Téma',intro:'',parent:'',seoTitle:'',description:'',indexable:false,blocks:[{...s.blocks[0],mobileSize:22}]}];
 const site=validate(s);
 for(const preview of [true,false]){
  const result=files(site,{},preview);
  assert(result['style.css'].includes('@media(max-width:700px){main[data-layout="0"] article#b0{padding:8px}'));
  assert(result['style.css'].includes('main[data-layout="1"] article#b0 .piece{font-size:22px}'));
  assert(!result['index.html'].includes('cweBar'));
 }
 for(const v of [{mobileSize:33},{mobileAlign:'url()'},{mobileSpace:-1}])assert.throws(()=>validate({...s,blocks:[{...s.blocks[0],...v}]}));
});
test('3.5 • könyvtári másolat önálló, a projektfüggő gomb és rejtés kimarad',()=>{
 const block={...preset('services'),cta:'Bővebben',url:'titok.html',hidden:true,extra:'titkos',mobileSize:16};
 const copy=cleanSection(block);
 assert(!copy.url&&!copy.cta&&!copy.hidden&&!copy.extra);
 assert.equal(copy.mobileSize,16);assert.equal(copy.kit.items.length,3);
 copy.kit.items[0].name='Átírva';assert.notEqual(block.kit.items[0].name,'Átírva');
 assert.throws(()=>cleanSection({...block,title:''}));
 assert.throws(()=>cleanSection({...block,body:'X'.repeat(6001)}));
 assert.equal(cleanSection({...block,body:'X'.repeat(5000)}).body.length,5000);
});
test('3.5 • könyvtár csak adminnak, ismételhető bővítés, beillesztés és törlés',async t=>{
 const pg=new PGlite();t.after(()=>pg.close());
 delete process.env.VERCEL;process.env.DATABASE_URL='postgres://localhost/demo';process.env.CIVIS_ADMIN_HASH=await makeHash('demo-pass-12345678');
 db().query=(q,a)=>pg.query(q,a);
 await pg.exec('CREATE SCHEMA cwe');
 await assert.rejects(library({cmd:'list'}),{status:409});
 for(let i=0;i<2;i++)await pg.exec(readFileSync('sql/008_section_library.sql','utf8'));
 const res={setHeader(){},end(){}};
 await engine({headers:{host:'test.example',origin:'https://test.example','content-type':'application/json','x-civis':'1'},method:'POST',body:{action:'library',data:{cmd:'list'}}},res);
 assert.equal(res.statusCode,401);
 const {items:[item]}=await library({cmd:'save',block:sample(true).blocks[1],name:'Első'});
 assert(!('content' in item));
 const b=await library({cmd:'get',id:item.id});
 assert.equal(b.block.title,item.title);
 assert.equal((await library({cmd:'remove',id:item.id})).items.length,0);
 await assert.rejects(library({cmd:'get',id:item.id}),{status:404});
});

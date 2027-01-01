import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {strFromU8,unzipSync} from 'fflate';
import {db} from '../server/database.mjs';
import {saveSite} from '../server/records.mjs';
import {manage,guest} from '../server/reviews.mjs';
import {createTemplate,embeddedPhotos} from '../server/template.mjs';
import {design,catalog,variant} from '../src/client/catalog.js';
import {archive,files} from '../src/client/render.js';
import {validate} from '../src/client/site.js';
import engine from '../api/engine.js';
import {makeHash} from '../server/password.mjs';

for(const d of catalog)test('3.6 • '+d.name+' • két arculat, navigáció, kézi ZIP',()=>{
 const designs=['A','B'].map(t=>design(d.key,t,'Minta & Társa','studio@example.org'));
 assert.notEqual(designs[0].look.pair,designs[1].look.pair);
 assert.notEqual(designs[0].blocks[0].menu,designs[1].blocks[0].menu);
 assert.notEqual(designs[0].title,designs[1].title);
 for(const site of designs){
  assert.deepEqual(validate(site),site);
  assert.equal(site.industry,d.key);assert(site.catalogArt);
  assert.equal(site.ink,variant(d.key,site.theme).ink);
  const html=files(site,{},true)['index.html'];
  assert(html.includes('Minta &amp; Társa'));
  if(d.key==='office')assert(!JSON.stringify(site).includes('könyvel'));
  const zip=unzipSync(archive(site,{domain:'minta.hu',indexable:false}));
  const pages=Object.keys(zip).filter(k=>k.endsWith('.html'));
  assert.equal(pages.length,8);
  for(const key of pages){
   const text=strFromU8(zip[key]);assert(text.includes('noindex,nofollow'));
   for(const [,path] of text.matchAll(/href="([^"]+\.html)"/g)){const url=new URL(path,'https://minta.hu');assert.equal(url.origin,'https://minta.hu');assert(zip[url.pathname.slice(1)],path)}
  }
 }
});
test('3.6 • ismeretlen sablon és hibás adatok elutasítása',async()=>{
 assert.equal(catalog.length,8);
 assert.throws(()=>design('constructor','A'));
 for(const item of [{layout:'bad'},{coverIndex:4},{coverIndex:-1},{coverIndex:'1'},{theme:'C'},{key:'new'},{email:'bad'},{domain:'/'},{brand:''}])
  await assert.rejects(createTemplate({key:'finance',theme:'A',domain:'teszt.test',brand:'Minta',...item}),{status:400});
});
test('3.6 • adminvédelem, kettős mentés, ütközés, visszagörgetés és változatok',async t=>{
 const pg=new PGlite();t.after(()=>pg.close());
 delete process.env.VERCEL;process.env.DATABASE_URL='postgres://localhost/demo';process.env.CIVIS_ADMIN_HASH=await makeHash('demo-pass-12345678');
 db().query=async(q,a)=>{const r=await pg.query(q,a);return {...r,rowCount:r.rows.length}};
 db().connect=async()=>({query:db().query,release(){}});
 for(const name of ['001_civis_web_engine','002_project_details','003_reviews','004_review_opens','007_review_invites'])await pg.exec(readFileSync('sql/'+name+'.sql','utf8'));
 const data={brand:'PénzRadar',domain:'penzproba.test',key:'finance',theme:'B',layout:'cover',coverIndex:2};
 const res={setHeader(){},end(){}};
 await engine({headers:{host:'test.example',origin:'https://test.example','content-type':'application/json','x-civis':'1'},method:'POST',body:{action:'template',data}},res);
 assert.equal(res.statusCode,401);
 const {firstProjectId:id}=await createTemplate(data);
 for(const {plan} of (await pg.query("SELECT plan FROM cwe.design_versions")).rows){assert.equal(plan.layout,"cover");assert.equal(plan.gallery.length,3);assert.equal(plan.photo,(await embeddedPhotos("finance"))[2].src)}
 await assert.rejects(createTemplate(data),{code:'23505'});
 const state=await manage({id,revision:2,cmd:'list'});
 assert.deepEqual(state.latest.map(x=>[x.theme,x.rev]),[['A',1],['B',2]]);
 const {created}=await manage({id,revision:2,cmd:'share',choice:'AB',versions:state.latest.map(x=>x.id),days:1});
 assert.equal((await guest(created,'local')).versions.length,2);
 await saveSite({id,revision:2,site:design('finance','B','Második')});
 assert.equal((await manage({id,revision:3,cmd:'list'})).versions.length,3);
 await pg.exec("ALTER TABLE cwe.pages ADD CONSTRAINT force_failure CHECK (false) NOT VALID");
 await assert.rejects(createTemplate({...data,domain:'masik.test'}));
 assert.equal((await pg.query('SELECT id FROM cwe.projects')).rows.length,1);
 assert.equal((await pg.query('SELECT id FROM cwe.design_versions')).rows.length,3);
});

import {illustrated,photoSet} from '../src/client/photoSets.js';
for(const d of catalog)test('3.7 • '+d.name+' • nyitókép, galéria és önálló ZIP',async()=>{
 const set=await embeddedPhotos(d.key);
 assert.equal(new Set(set.map(x=>x.src)).size,4);
 for(const t of ['A','B']){
  const site=design(d.key,t);
  assert.equal(illustrated(site,'graphic',1),site);
  for(const layout of ['split','cover'])for(const i of [0,1,2,3]){
   const s=validate(illustrated(site,layout,i,set));
   assert.equal(s.photo,set[i].src);assert.equal(s.alt,set[i].alt);
   assert.deepEqual(s.gallery,set.filter((_,n)=>n!==i));
   assert(files(illustrated(site,layout,i),{},true)['index.html'].includes(photoSet(d.key)[i].src));
  }
  const zip=unzipSync(archive(illustrated(site,'cover',0,set),{domain:'minta.hu',indexable:false}));
  assert(!strFromU8(zip['index.html']).includes('/sablonkepek/'));
  set.forEach((p,i)=>assert.equal('data:image/jpeg;base64,'+Buffer.from(zip['images/'+(i?'galeria-'+i:'nyitokep')+'.jpg']).toString('base64'),p.src));
 }
});
test('3.7 • a képes sablonválasztó és az Építő vezérlői külön azonosítót használnak',()=>{
 const ids=name=>[...readFileSync('src/components/'+name+'.astro','utf8').matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 const builder=ids('Builder'),dialog=ids('Industries');
 assert(dialog.includes('sectorPhotos'));
 assert.deepEqual(dialog.filter(id=>builder.includes(id)),[]);
});

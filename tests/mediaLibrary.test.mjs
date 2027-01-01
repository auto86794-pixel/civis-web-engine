import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync,readdirSync} from 'node:fs';
import {db} from '../server/database.mjs';
import {mediaLibrary as api} from '../server/mediaLibrary.mjs';
import {normalizeSearch} from '../src/client/mediaFolders.js';
import engine from '../api/engine.js';
import {makeHash} from '../server/password.mjs';
const prefix='data:image/jpeg;base64,';
const thumb=prefix+'/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAALABADASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAAAwUG/8QAIBAAAgIBBAMBAAAAAAAAAAAAAQIDEQQABRIxBhMhQf/EABQBAQAAAAAAAAAAAAAAAAAAAAX/xAAZEQADAAMAAAAAAAAAAAAAAAAAAQIREjH/2gAMAwEAAhEDEQA/AMrLJmYGXFtUuccyJW9sKmEepFqkHHoVV2bJo9aphsiSKYxtjCTIkJViFIZSaPQ+LfI/NEBw3uJvrFsVHIc8xy9hWwDYBr9Gl8qyZU3UKhVVjxkdQFFBq7670LGtJXK6Kzikf//Z';
const image=file=>prefix+readFileSync('public/sablonkepek/'+file).toString('base64');
const data={cmd:'save',thumb,src:image('dining-0.jpg'),name:'Árnyékos terasz',folder:'dining',tags:'Étterem, nyár',alt:'Kerthelyiség',favorite:false};
test('3.9 • magyar keresés',()=>assert.equal(normalizeSearch('  Árvíztűrő TÜKÖRFÚRÓGÉP '),'arvizturo tukorfurogep'));
test('3.9 • közös képtár helyi PostgreSQL-próbája',async t=>{
 const pg=new PGlite();t.after(()=>pg.close());
 delete process.env.VERCEL;process.env.DATABASE_URL='postgres://localhost/demo';process.env.CIVIS_ADMIN_HASH=await makeHash('demo-pass-12345678');
 db().query=(q,a)=>pg.query(q,a);
 await pg.exec('CREATE SCHEMA cwe; CREATE TABLE cwe.untouched (id int); INSERT INTO cwe.untouched VALUES(39);');
 await t.test('belépés nélkül nincs hozzáférés',async()=>{
  for(const cmd of ['list','save','get','update','remove']){
   const res={setHeader(){},end(){}};
   await engine({headers:{host:'test.example',origin:'https://test.example','content-type':'application/json','x-civis':'1'},method:'POST',body:{action:'mediaLibrary',data:{cmd}}},res);
   assert.equal(res.statusCode,401);
  }
 });
 await t.test('hiányzó séma, ismételhető bővítés, üres tár',async()=>{
  await assert.rejects(api({cmd:'list'}),{status:409});
  const sql=readFileSync('sql/009_media_library.sql','utf8');
  await pg.exec(sql);await pg.exec(sql);
  assert.deepEqual(await api({cmd:'list'}),{total:0,count:0,bytes:0,items:[],page:0});
  assert.equal((await pg.query('SELECT id FROM cwe.untouched')).rows[0].id,39);
 });
 await t.test('hibás képek, mappák és keresések elutasítása',async()=>{
  for(const extra of [{src:prefix+'AAAA'},{src:'https://example.com'},{thumb:data.src},{src:prefix+'a'.repeat(640000)},{folder:'constructor'},{folder:'unknown'},{favorite:'true'},{name:' '},{tags:'a'.repeat(181)},{cmd:'list',page:-1},{cmd:'list',q:'a'.repeat(121)}])
   await assert.rejects(api({...data,...extra}),{status:400});
 });
 const {id}=await api(data);
 await t.test('ismételt feltöltés, tárolt bájtok és bélyegkép',async()=>{
  await assert.rejects(api({...data,name:'Más név'}),{status:409});
  const res=await api({cmd:'list',folder:'dining',q:'arnyekos'});
  assert.equal(res.count,1);assert.equal(res.items[0].thumb,thumb);assert(!res.items[0].src);
  assert.equal(res.bytes,[data.src,thumb].reduce((n,s)=>n+Buffer.from(s.slice(prefix.length),'base64').length,0));
  assert.equal((await api({cmd:'get',id})).src,data.src);
  assert.equal((await api({cmd:'list',q:'etterem'})).count,1);
  assert.equal((await api({cmd:'list',q:'Kerthelyiseg'})).count,1);
  assert.equal((await api({cmd:'list',q:'%'})).count,0);
 });
 await t.test('áthelyezés, kedvencek, párhuzamos szerkesztés és törlés',async()=>{
  const change={...data,id,cmd:'update',revision:1,folder:'other',favorite:true};
  await api(change);
  await assert.rejects(api(change),{status:409});
  await assert.rejects(api({cmd:'remove',id,revision:1}),{status:409});
  assert.equal((await api({cmd:'list',favorite:true,folder:'other'})).count,1);
  assert.equal((await api({cmd:'list',folder:'dining'})).count,0);
  await api({cmd:'remove',id,revision:2});
  await assert.rejects(api({cmd:'get',id}),{status:404});
 });
 await t.test('lapozható, korlátozott méretű válasz',async()=>{
  for(const file of readdirSync('public/sablonkepek').filter(f=>f.endsWith('.jpg')).slice(0,13))await api({...data,src:image(file)});
  const first=await api({cmd:'list'}),last=await api({cmd:'list',page:13});
  assert.equal(first.items.length,12);assert.equal(last.page,1);assert.equal(last.items.length,1);
  assert.equal(new Set([...first.items,...last.items].map(x=>x.id)).size,13);
 });
});

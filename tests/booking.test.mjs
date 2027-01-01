import {mailAdmin,drain,queueEvent} from '../server/mail.mjs';
import cron from '../api/mail-cron.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {db} from '../server/database.mjs';
import {saveProject,archiveProject,readWorkspace,prepareImport} from '../server/records.mjs';
import {makeHash} from '../server/password.mjs';
import {booking,provision,slotDates} from '../server/booking.mjs';
import {sample} from '../src/client/site.js';
import {files} from '../src/client/render.js';
import engine from '../api/engine.js';
import {randomUUID} from 'node:crypto';

test('3.2 • magyar félórák, téli és nyári idő, határok',()=>{
 for(const [day,h] of [['2027-01-03',8],['2027-06-03',7]]){
  const now=Date.parse(day);
  assert.equal(new Date(slotDates(day,[540],now)[0]).getUTCHours(),h);
  for(const n of [539,550,1020])assert.throws(()=>slotDates(day,[n],now));
  assert.throws(()=>slotDates(day,[540],now-91*86400000));
  assert.throws(()=>slotDates(day,[540],now+86400000));
 }
});
test('Foglalógomb az exportban, előnézetben inaktív, másoláskor leválik',()=>{
 const id=randomUUID(),booking='https://example.org/foglalas.html?p='+id;
 const site={...sample(true),booking};
 assert(files(site,{})['index.html'].includes('href="'+booking+'"'));
 assert(!files(site,{},true)['index.html'].includes(booking));
 const data=prepareImport({projects:[{id,name:'Minta',status:'Tervezés',domain:'minta.hu',version:'1',details:{site}}],pages:[]});
 assert(!data.projects[0].details.site.booking);
});
test('Foglalási központ • jogosultság és ütközés',async t=>{
 const pg=new PGlite();
 t.after(()=>pg.close());
 delete process.env.VERCEL;
 process.env.DATABASE_URL='postgres://localhost/demo';
 const password=randomUUID();
 process.env.CIVIS_ADMIN_HASH=await makeHash(password);
 for(const name of ['001_civis_web_engine','002_project_details','003_reviews','004_review_opens','005_booking','005_booking'])await pg.exec(readFileSync('sql/'+name+'.sql','utf8'));
 db().query=async(q,a)=>{const r=await pg.query(q,a);return {...r,rowCount:r.rows.length}};
 db().connect=async()=>({query:db().query,release(){}});
 const project=domain=>saveProject({name:'Teszt',domain,status:'Tervezés',version:'1',details:{}});
 const {id}=await project('teszt.test'),other=(await project('other.test')).id;
 const cfg={id,cmd:'settings',brand:'Példa',privacy:'https://example.org/doc',enabled:false,personal:false};
 const m={name:'Vezető',email:'m@example.org',password},w={...m,name:'Kolléga',email:'w@example.org'};
 const contact={privacy:cfg.privacy,name:'Ügyfél',email:'demo@example.org',phone:'+36 30 555 5555',consent:true};
 const browser=role=>{
  const req={headers:{},socket:{remoteAddress:'local'}};
  const res={setHeader(k,v){if(k==='Set-Cookie')req.headers.cookie=v.split(';')[0]}};
  return (cmd,data={})=>booking({id,cmd,role,...data},req,res,true);
 };
 const manager=browser('manager'),staff=browser('staff'),visitor=browser();
 const day=new Date(Date.now()+3*86400000).toISOString().slice(0,10);
 await t.test('Csak az Engine adminisztrátora engedélyezhet fogadást',async()=>{
  const res={setHeader(){},end(){}};
  await engine({headers:{host:'test.example',origin:'https://test.example','content-type':'application/json','x-civis':'1'},method:'POST',body:{action:'provision',data:cfg}},res);
  assert.equal(res.statusCode,401);
  await provision(cfg);await provision({...cfg,id:other});
  await assert.rejects(visitor('slots'),{status:404});
  await assert.rejects(provision({...cfg,enabled:true}),{status:400});
  await provision({id,cmd:'manager',...m});
  await provision({...cfg,enabled:true});
 });
 await t.test('A szerepkör egyezése kötelező és a régi közös belépés nem fogad el jelszót',async()=>{
  await assert.rejects(staff('login',m),{status:401});
  await assert.rejects(visitor('login',m),{status:401});
 });
 await manager('login',m);
 const desk=await manager('member',w),uid=desk.users.find(x=>!x.manager).id;
 await assert.rejects(manager('login',w),{status:401});
 await staff('login',w);
 await t.test('A két munkamenet nem cserélhető fel',async()=>{
  assert.equal((await manager('desk')).user.manager,true);
  assert.equal((await staff('desk')).user.manager,false);
  await assert.rejects(staff('desk',{role:'manager'}),{status:401});
  await assert.rejects(manager('desk',{role:'staff'}),{status:401});
 });
 await t.test('Munkatárs nem hozhat létre fiókot és nem léphet át másik projektbe',async()=>{
  await assert.rejects(staff('member',m),{status:403});
  await assert.rejects(staff('desk',{id:other}),{status:401});
  await assert.rejects(staff('publish',{day,minutes:[540]}),{status:403});
  await assert.rejects(visitor('desk'),{status:401});
 });
 await t.test('3.3 • alapból kikapcsolt, ismételhető bővítés, projektvédelem',async()=>{
  for(let i=0;i<2;i++)await pg.exec(readFileSync('sql/006_booking_mail.sql','utf8'));
  assert.equal((await mailAdmin({id,cmd:'mailRead'})).settings.mode,'off');
  await assert.rejects(mailAdmin({id,cmd:'mailSave',mode:'live',sender:'Minta',address:'a@example.org'}));
  await mailAdmin({id,cmd:'mailSave',mode:'test',sender:'Minta'});
  assert.equal((await mailAdmin({id:other,cmd:'mailRead'})).settings.mode,'off');
  const res={setHeader(){},end(){}};
  await engine({headers:{host:'test.example',origin:'https://test.example','content-type':'application/json','x-civis':'1'},method:'POST',body:{action:'mailAdmin',data:{id,cmd:'mailRead'}}},res);
  assert.equal(res.statusCode,401);
 });
 await manager('publish',{day,minutes:[540,570]});
 const {slots}=await visitor('slots');
 await t.test('Hozzájárulás, foglalás, ismételt kérés és foglalt sáv visszavonása',async()=>{
  assert.equal(slots.length,2);
  assert.deepEqual(Object.keys(slots[0]).sort(),['id','starts']);
  const data={...contact,slot:slots[0].id};
  await assert.rejects(visitor('book',{...data,consent:false}),{status:400});
  await visitor('book',data);
  await assert.rejects(visitor('book',data),{status:409});
  await assert.rejects(manager('remove',{slot:data.slot}),{status:409});
  assert.equal((await visitor('slots')).slots.length,1);
  assert.equal((await staff('desk')).leads.length,0);
 });
 const lead=(await manager('desk')).leads[0].id;
 await t.test('A jelzés jogosultsághoz kötött, elérhetőséget nem ad vissza',async()=>{
  await assert.rejects(visitor('updates'),{status:401});
  await assert.rejects(manager('updates',{actor:uid}),{status:401});
  assert.deepEqual((await staff('updates')).items,[]);
  assert.deepEqual((await manager('updates')).items,[{id:lead,rev:1,stage:'new',callback:false}]);
 });
 await t.test('Kiosztás, előző állapot védelme, egyeztetés és lemondás',async()=>{
  await assert.rejects(staff('assign',{lead,rev:1,user:uid}),{status:403});
  await manager('assign',{lead,rev:1,user:uid});
  assert.equal((await staff('desk')).leads[0].id,lead);
  await assert.rejects(staff('stage',{lead,stage:'confirmed',rev:1}),{status:409});
  await staff('stage',{lead,stage:'confirmed',rev:2});
  await staff('stage',{lead,stage:'cancelled',rev:3});
  assert.equal((await visitor('slots')).slots.length,2);
 });
 await t.test('Saját naptár, visszahívás, időpontadás és hozzáférés visszavonása',async()=>{
  await provision({...cfg,enabled:true,personal:true});
  const slot=(await staff('publish',{day,minutes:[600]})).slots.find(x=>x.owner_id===uid);
  await visitor('book',{...contact,slot:null});
  const lead=(await manager('desk')).leads[0].id;
  await manager('assign',{lead,rev:1,user:uid});
  assert.deepEqual((await staff('updates')).items,[{id:lead,rev:2,stage:'assigned',callback:true}]);
  await staff('schedule',{lead,rev:2,slot:slot.id});
  assert.deepEqual((await staff('updates')).items,[{id:lead,rev:3,stage:'assigned',callback:false}]);
  await assert.rejects(manager('access',{user:uid,active:false}),{status:409});
  await staff('stage',{lead,rev:3,stage:'done'});
  await manager('access',{user:uid,active:false});
  await assert.rejects(staff('desk'),{status:401});
  await assert.rejects(staff('updates'),{status:401});
  assert(!JSON.stringify(await readWorkspace()).includes(contact.phone));
 });
 await t.test('3.3 • címzettek, napló, szimuláció és időzítés',async()=>{
  const {jobs}=await mailAdmin({id,cmd:'mailRead'});
  assert(jobs.every(x=>x.status==='simulated'));
  for(const [event,list] of Object.entries({book:['client','manager'],callback:['manager'],assign:['staff','staff'],schedule:['client','staff'],confirmed:['client'],reminder:['client','staff'],cancelled:['client','manager','staff']}))
   assert.deepEqual(jobs.filter(j=>j.event===event).map(j=>j.target).sort(),list);
  assert.equal((await pg.query("SELECT count(*)::int AS n FROM cwe.mail_jobs WHERE event='reminder' AND due_at=starts-interval '24 hours'")).rows[0].n,2);
  assert.equal((await mailAdmin({id:other,cmd:'mailRead'})).jobs.length,0);
 });
 await t.test('3.3 • helyi Brevo utánzat, ismétlés és bizonytalan kimenet',async()=>{
  process.env.CWE_MAIL_LIVE='true';process.env.BREVO_API_KEY='mock';process.env.CRON_SECRET=randomUUID();
  const res={setHeader(){},end(){}};
  await cron({method:'GET',headers:{}},res);assert.equal(res.statusCode,401);
  let count=0;
  const mock=async(url,o)=>{count++;const body=JSON.parse(o.body);assert(!body.htmlContent.includes(contact.phone));assert.equal(body.to.length,1);return new Response(null,{status:count===1?429:201})};
  assert.equal((await drain(mock)).processed,0);
  await pg.query("UPDATE cwe.projects SET domain='minta-proba.hu' WHERE id=$1",[id]);
  await pg.query("UPDATE cwe.booking_users SET email='vezeto@minta-proba.hu' WHERE manager AND project_id=$1",[id]);
  const cfgMail={id,cmd:'mailSave',mode:'live',sender:'Teszt',address:'info@minta-proba.hu',confirm:true};
  await mailAdmin(cfgMail);
  await visitor('book',{...contact,email:'proba@minta-proba.hu',slot:slots[0].id});
  const l=(await manager('desk')).leads.find(x=>x.email==='proba@minta-proba.hu');
  await queueEvent(db(),id,l.id,'book');
  assert.equal((await drain(mock)).accepted,1);
  assert.equal(count,2);
  await pg.query("UPDATE cwe.mail_jobs SET due_at=now() WHERE status='queued'");
  await drain(async()=>{throw Error('timeout')});
  assert.equal((await drain(mock)).processed,0);
  const job=(await mailAdmin({id,cmd:'mailRead'})).jobs.find(x=>x.status==='unknown').id;
  await mailAdmin({id,cmd:'mailRetry',job,confirm:true});
  assert.equal((await drain(mock)).accepted,1);
  await manager('assign',{lead:l.id,rev:1,user:(await manager('desk')).user.id});
  await manager('stage',{lead:l.id,stage:'confirmed',rev:2});
  assert.equal((await drain(mock)).processed,2);
  await manager('stage',{lead:l.id,stage:'cancelled',rev:3});
  assert.equal((await drain(mock)).accepted,2);
  assert.equal((await pg.query("SELECT count(*)::int AS n FROM cwe.mail_jobs WHERE status='skipped' AND event='reminder'")).rows[0].n,2);
  await mailAdmin({id,cmd:'mailSave',mode:'off'});
 });
 await t.test('Archivált projektben a foglaló leáll',async()=>{
  await archiveProject({id,revision:1,archived:true});
  await assert.rejects(visitor('slots'),{status:404});
 });
});

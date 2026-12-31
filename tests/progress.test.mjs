import test from 'node:test';
import assert from 'node:assert/strict';
import {progress,queue,todayHU} from '../src/client/progress.js';
import {projectDetails} from '../server/records.mjs';
const project={id:'p',details:{}};
const event={id:'a',project:'p'};
test('Kézi mérföldkövek és a meglévő fejlesztési státusz',()=>{
 for(const status of ['Fejlesztés','Tesztelés','Tervezés'])assert.equal(progress({...project,status}).key,'design');
 assert.equal(progress({details:{pipeline:'lead'}}).key,'lead');
 assert.equal(progress({details:{pipeline:'ready'}}).key,'ready');
 assert.equal(progress({status:'Átadva'}, {...event,decision:'changes'}).key,'done');
 assert.throws(()=>projectDetails({pipeline:'approved'}));
});
test('Link létrehozása, elküldése és megnyitása külön esemény',()=>{
 const p={details:{sentReview:'a'}};
 assert.equal(progress(project,event).key,'design');
 assert.equal(progress(p,event).key,'sent');
 assert.equal(progress(p,{...event,id:'b'}).key,'design');
 assert.equal(progress(p,{...event,opened:true}).key,'seen');
 for(const k of ['revoked','expired'])assert.equal(progress(p,{...event,opened:true,[k]:true}).key,'design');
});
test('Válasz, lejárat, új mentés és új bemutató',()=>{
 const approval={...event,opened:true,decision:'approve',expired:true};
 assert.equal(progress(project,approval).key,'approved');
 assert.equal(progress(project,{...approval,stale:true}).key,'design');
 const p={details:{pipeline:'ready',readyFor:'a'}};
 assert.equal(progress(p,approval).key,'ready');
 assert.equal(progress(p,{...approval,decision:'changes'}).key,'changes');
 assert.equal(progress(p,{id:'b',opened:true}).key,'seen');
});
test('Budapesti dátum, lejárat és teendők sorrendje',()=>{
 assert.equal(todayHU(new Date('2026-12-30T23:10:00Z')),'2026-12-31');
 const data=queue([{id:'closed',status:'Átadva',details:{dueDate:'2026-01-01'}},project,{id:'today',details:{dueDate:'2026-12-31'}},{id:'late',details:{dueDate:'2026-12-29'}}],[{...event,decision:'changes'}],'2026-12-31');
 assert.deepEqual(data.map(x=>x.p.id),['late','p','today','closed']);
});

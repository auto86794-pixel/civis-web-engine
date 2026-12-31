import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {sectors} from '../src/client/industries.js';
import {prepareImport} from '../server/records.mjs';
import {archive} from '../src/client/render.js';
import {strFromU8,unzipSync} from 'fflate';
import {generate} from '../src/client/wizardData.js';
const input={brand:'Őrség & Társa',activity:'Tanácsadás',key:'estate',city:'Győr',area:'Kisalföld',phone:'+36 30 123 4567',email:'info@example.org',facebook:'https://example.org/',palette:'Balaton',
 services:[{name:'Árazás',text:'Egyedi ajánlat.'}]};
for(const d of sectors)test('Projektindító · '+d.name,()=>{
 const raw=generate({...input,key:d.key},randomUUID());
 const {projects:[p],pages:[root]}=prepareImport(raw);
 const s=p.details.site;
 assert.equal(p.domain,'orseg-tarsa.test');assert.equal(p.details.phone,s.phone);
 assert.equal(root.project,p.id);assert.equal(root.indexable,false);
 assert(root.title.includes('Győr'));assert(!JSON.stringify(s).includes('Debrecen'));
 assert.equal(s.styles[0].ink,'#12364b');assert.equal(s.blocks[0].kit.items[0].name,'Árazás');
 assert.equal(s.subpages.length,4);assert(s.subpages.every(x=>!x.indexable));
 const z=unzipSync(archive(s,{...root,domain:p.domain,approved:true}));
 const html=strFromU8(z['szolgaltatas-1-arazas.html']);
 for(const v of ['noindex','Győr','Kisalföld','mailto:info@example.org','Egyedi ajánlat.','https://example.org/'])assert(html.includes(v),v);
});
test('Hat azonos nevű szolgáltatás is külön útvonalat kap',()=>{
 const raw=generate({...input,services:Array(6).fill(input.services[0])},randomUUID());
 const s=prepareImport(raw).projects[0].details.site;
 assert.equal(new Set(s.subpages.map(p=>p.slug)).size,9);
});
test('Hiányos szolgáltatás, hibás közösségi cím és túl sok aloldal elutasítása',()=>{
 for(const patch of [{services:[]},{facebook:'http://example.org'},{services:Array(7).fill(input.services[0])},{services:[{name:' ',text:'abc'}]}])
  assert.throws(()=>generate({...input,...patch},randomUUID()));
});

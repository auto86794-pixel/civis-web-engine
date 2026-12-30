import test from 'node:test';
import assert from 'node:assert/strict';
import {strFromU8,unzipSync} from 'fflate';
import {sample,validate} from '../src/client/site.js';
import {blank} from '../src/client/inquiries.js';
import {files,archive} from '../src/client/render.js';
import {projectDetails} from '../server/records.mjs';
const site={...sample(true),privacy:'https://example.org/adatok',phone:'+36 30 1234567',
  inbox:{...blank(),call:true,meeting:true,callback:true,message:true,faq:[{q:'Mikor?',a:'<Holnap>'}]}};
const get=s=>unzipSync(archive(s));
test('A korábbi export űrlap nélkül statikus marad',()=>{
 const old=sample(true);assert.equal(Object.keys(get(old)).length,5);
 assert(!files(old)['index.html'].includes('<form'));
});
test('Űrlapokhoz tájékoztató, hívógombhoz szám kell',()=>{
 assert.throws(()=>validate({...site,privacy:''}));assert.throws(()=>validate({...site,phone:''}));
 assert.throws(()=>validate({...site,inbox:{...blank(),faq:Array(13).fill({q:'?',a:'a'})}}));
});
test('Mentés, GYIK és új gombcélok',()=>{
 assert.deepEqual(projectDetails({site}).site,site);
 for(const buttonUrl of ['#gyik','#keres','#meeting','#message','#callback'])
  assert(files({...site,buttonUrl})['index.html'].includes('&lt;Holnap&gt;'));
 assert.throws(()=>validate({...sample(true),buttonUrl:'#meeting'}));
});
function harness(s=site){
 const output=get(s),source=strFromU8(output['api/contact.js']);
 const env={SITE_ORIGIN:'https://demo.example',CONTACT_FROM:'from@example.org',CONTACT_TO:'owner@example.org',BREVO_API_KEY:'fake'};
 const calls=[],mod={};
 const mock=async(url,opts)=>{calls.push(JSON.parse(opts.body));return {ok:true,json:async()=>({messageId:'demo'})}};
 new Function('module','process','fetch',source)(mod,{env},mock);
 return {calls,env,async post(body,origin='https://demo.example'){
   const res={setHeader(){},end(s){this.payload=JSON.parse(s)}};
   await mod.exports({method:'POST',headers:{origin,'content-type':'application/json'},body},res);
   return res.statusCode;
 }};
}
const body={kind:'message',name:'Teszt',consent:true,note:'Üdvözlet',email:'visitor@example.org'};
test('Kizárólag a szerver címzettjének jelez és hibás kérésnél nem küld',async()=>{
 const h=harness();
 assert.equal(await h.post({...body,to:'other@example.org'}),200);
 assert.equal(h.calls[0].to[0].email,h.env.CONTACT_TO);
 for(const patch of [{consent:false},{name:''},{email:'hibás'},{note:''},{website:'bot'},{kind:'meeting',when:'2020-01-01T10:00',phone:'123456789'}])
  assert.equal(await h.post({...body,...patch}),400);
 assert.equal(await h.post(body,'https://other.example'),403);
 delete h.env.BREVO_API_KEY;assert.equal(await h.post(body),503);
 assert.equal(h.calls.length,1);
});
test('Kikapcsolt típus és beküldési korlát',async()=>{
 const h=harness({...site,inbox:{...blank(),callback:true}});
 assert.equal(await h.post(body),400);
 for(let i=0;i<7;i++)assert.equal(await h.post({...body,kind:'callback',phone:'+36 30 1234567'}),i===6?429:200);
});
test('Jövőbeli magyar időpont és nem létező dátum',async()=>{
 const h=harness();
 const data={...body,kind:'meeting',phone:'12345678'};
 assert.equal(await h.post({...data,when:'2099-12-01T10:00'}),200);
 assert.equal(await h.post({...data,when:'2099-02-31T10:00'}),400);
});

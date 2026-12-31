import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync} from 'fflate';
import {brokenTargets,quality} from '../src/client/delivery.js';
import {documentHTML} from '../src/client/deliveryDesk.js';
import {sample} from '../src/client/site.js';
import {server} from '../src/client/handler.js';
const base='https://pelda.hu/';
test('Belső útvonalak, fájlok, oldalanként külön horgonyok',()=>{
 const pages=new Map([
  ['index.html',{ids:new Set(['top']),links:['#top','team.html#tag','/team.html?x=3','https://pelda.hu/','https://other.hu/','mailto:a@b.hu','images/foto.jpg','team.html#top','hibas.html']}],
  ['team.html',{ids:new Set(['tag']),links:['#tag','index.html#top','/hibas.jpg']}]
 ]);
 assert.deepEqual(brokenTargets(pages,new Set([...pages.keys(),'images/foto.jpg']),base),
 ['index.html → team.html#top','index.html → hibas.html','team.html → /hibas.jpg']);
});
const snapshot={accepted:true,review:{decision:'approve',theme:'A',rev:3,decided_at:'2026-12-30T00:00:00Z'},plan:{...sample(true),email:'info@pelda.hu'},seo:{domain:'pelda.hu',path:'/',title:'Minta',description:'Bemutatkozás',indexable:true}};
const scan=()=>({ids:new Set(),links:[],missing:[],title:'Minta',desc:'Bemutatkozás',index:true,canonical:base});
test('Végleges ZIP és elkülönített, kódolt HTML-dokumentáció',()=>{
 const q=quality(snapshot,scan),z=unzipSync(q.zip);
 assert.equal(q.score,100);assert(q.tips.length);
 assert(z['index.html']&&z['sitemap.xml']&&!z['ATADAS.txt']);
 const doc=documentHTML({...q,brand:'<script>rossz</script>'},'ma');
 assert(!doc.includes('<script>'));assert(doc.includes('&lt;script&gt;'));assert(doc.includes('Telepítési útmutató'));
});
test('Jóváhagyás, éles domain, SEO, elérhetőség és képleírás hiánya blokkolja az átadást',()=>{
 for(const patch of [{accepted:false},{seo:{...snapshot.seo,domain:'minta.test'}},{seo:{...snapshot.seo,indexable:false}},{plan:sample(true)}]){
   const q=quality({...snapshot,...patch},scan);assert.equal(q.ready,false);assert.equal(q.zip,null);
 }
 assert.equal(quality(snapshot,()=>({...scan(),missing:['images/foto.jpg']})).ready,false);
});
test('A csapatképek kiszolgálhatók a csomag saját Node-kiszolgálóján is',()=>{
 const expr=server.match(/const type=(.*);/)[1];
 const mime=new Function('name','const types={};return '+expr);
 for(const path of ['/images/csapat-1-2.jpg','/images/csapat-csapat-1-2.jpg'])assert.equal(mime(path),'image/jpeg');
 assert.equal(mime('/images/rossz.txt'),null);
});

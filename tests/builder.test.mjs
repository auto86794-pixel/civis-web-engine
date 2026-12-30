import test from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {sample,validate,themes} from '../src/client/site.js';
import {archive,files} from '../src/client/render.js';
import {projectDetails,prepareImport} from '../server/records.mjs';
import {randomUUID} from 'node:crypto';
test('Közös tartalom két arculattal',()=>{
 const s=sample(true),b={...s,theme:'B',...themes.B};
 assert.notEqual(files(s)['style.css'],files(b)['style.css']);
 for(const v of [s,b])assert(files(v)['index.html'].includes(s.blocks[0].title));
});
test('A nyilvános márka kitöltése kötelező, a hibás mezők kiszűrhetők',()=>{
 assert.throws(()=>validate(sample()));
 for(const extra of [{ink:'red'},{theme:'C'},{blocks:[]},{logo:'https://example.org'},{email:'@'}])
  assert.throws(()=>validate({...sample(true),...extra}));
});
test('A ZIP csak nyilvános, kódolt tartalmat ad át',()=>{
 const s={...sample(true),clientName:'Belső ügyfél',title:'<b>Teszt</b>'};
 const z=unzipSync(archive(s));
 assert.deepEqual(Object.keys(z).sort(),['ATADAS.txt','index.html','robots.txt','site.js','style.css']);
 const html=strFromU8(z['index.html']);
 assert(!html.includes('Belső ügyfél'));assert(html.includes('&lt;b&gt;Teszt'));assert(html.includes('noindex'));
});
test('A főoldal SEO-beállítása átkerül az exportba',()=>{
 const html=files(sample(true),{title:'Új cím',description:'Rövid',indexable:true,approved:true,path:'/',domain:'pelda.hu'})['index.html'];
 assert(html.includes('<title>Új cím</title>'));assert(!html.includes('noindex'));
});
test('A terv a mentésben megmarad, régi projekthez nincs kötelező weboldal',()=>{
 const site=sample(true);
 assert(!projectDetails({}).site);
 const data=prepareImport({projects:[{id:randomUUID(),name:'Minta',domain:'pelda.hu',status:'Tervezés',version:'1',details:{site}}],pages:[]});
 assert.deepEqual(data.projects[0].details.site,site);
});

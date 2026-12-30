import test from 'node:test';
import assert from 'node:assert/strict';
import {sample,validate} from '../src/client/site.js';
import {moveLinks} from '../src/client/links.js';
import {files} from '../src/client/render.js';
import {projectDetails} from '../server/records.mjs';
test('Az 1.5-ös nyitógomb célja megmarad',()=>{
 const s=sample(true);
 assert.match(files(s)['index.html'],/class="cta" href="#b0"/);
});
test('Hibás linkek és nem létező szakaszok tiltása',()=>{
 for(const buttonUrl of ['javascript:alert(1)','//example.org','https://user:pass@example.org','#b8','#galeria','tel:123','mailto:a@'])
   assert.throws(()=>validate({...sample(true),buttonUrl}));
 for(const facebook of ['tel:123456','http://example.org','data:text/html,test'])
   assert.throws(()=>validate({...sample(true),facebook}));
});
test('A tartalmi gombok követik a blokk áthelyezését',()=>{
 const s=sample(true),before=[...s.blocks];s.buttonUrl='#b0';
 Object.assign(s.blocks[1],{cta:'A részletek',url:'#b2'});
 s.blocks.reverse();moveLinks(s,before);
 assert.equal(s.buttonUrl,'#b2');assert.equal(s.blocks[1].url,'#b0');
 assert.equal(validate(s).blocks[1].cta,'A részletek');
});
test('Külső linkek előnézete és exportja',()=>{
 const s={...sample(true),buttonUrl:'https://example.org/?a=1&b=2',phone:'+36 30 123 4567',facebook:'https://facebook.com/example',address:'<hely>',imprint:'https://example.org/ceg'};
 assert.deepEqual(projectDetails({site:s}).site,s);
 const html=files(s)['index.html'];
 assert(html.includes('href="tel:+36301234567"'));assert(html.includes('rel="noopener noreferrer"'));
 assert(html.includes('&lt;hely&gt;'));assert(html.includes('a=1&amp;b=2'));
 assert(!files(s,null,true)['index.html'].includes('href="https://facebook.com'));
});
test('Eltérő menüfelirat és képgaléria-cím',()=>{
 const s={...sample(true),galleryTitle:'Egy élet. Számtalan közös álom.',gallery:[{src:'data:image/jpeg;base64,/9j/2Q==',caption:'',alt:''}]};
 assert(files(s)['index.html'].includes('href="#galeria">Galéria</a>'));
 s.galleryMenu='Képek';assert(files(s)['index.html'].includes('href="#galeria">Képek</a>'));
});

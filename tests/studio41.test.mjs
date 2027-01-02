import test from 'node:test';
import assert from 'node:assert/strict';
import {sample,validate} from '../src/client/site.js';
import {files} from '../src/client/render.js';
import {cleanSection} from '../server/library.mjs';
test('4.1 • a gombok és térközök csak megengedett értékeket fogadnak el',()=>{
 for(const visual of [{buttonStyle:'other'},{vertical:-1},{vertical:121},{radius:49},{radius:3.5},{buttonColor:'#fff;}body{'},{phone:{buttonColor:'red'}},{phone:{radius:'1'}}])
  assert.throws(()=>validate({...sample(true),visual}));
});
test('4.1 • egyedi gombok és mobil háttér a statikus oldalon',()=>{
 const s=sample(true);
 s.visual={buttonStyle:'solid',buttonColor:'#234567',radius:0,phone:{buttonStyle:'outline',radius:32}};
 s.blocks[0].visual={vertical:80,phone:{vertical:16,background:'#253423'}};
 const exported=files(s,[]),css=exported['style.css'];
 for(const text of ['background:#234567','border-radius:0px','padding-block:80px','padding-block:16px','background:#253423','border-radius:32px','border:2px solid currentColor'])assert(css.includes(text),text);
 assert(!exported['index.html'].includes('swap41'));
 assert.deepEqual(validate(validate(s)),validate(s));
});
test('4.1 • saját sablonban megmarad a stílus, az ügyfél linkje kimarad',()=>{
 const b=sample(true).blocks[1];
 b.visual={radius:12,buttonStyle:'outline',phone:{background:'#112233',radius:0}};
 b.cta='Időpont';b.url='https://example.com';b.space=30;b.mobileSpace=8;
 const copy=cleanSection(b);
 assert.deepEqual(copy.visual,b.visual);assert.equal(copy.space,30);assert.equal(copy.mobileSpace,8);
 assert(!copy.url&&!copy.cta);
});

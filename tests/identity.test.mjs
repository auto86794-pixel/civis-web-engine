import test from 'node:test';
import assert from 'node:assert/strict';
import {strFromU8,unzipSync} from 'fflate';
import {sample,validate,themes} from '../src/client/site.js';
import {files,archive} from '../src/client/render.js';
import {snapshot,defaults,applyStyle,palettes,choices} from '../src/client/identity.js';
import {projectDetails} from '../server/records.mjs';
test('Hat paletta az A és B sablonhoz',()=>{
 assert.equal(palettes.length,6);
 for(const theme of ['A','B'])for(const [,ink,accent,paper] of palettes){
   const s={...sample(true),theme,ink,accent,paper};
   const css=files(s)['style.css'];
   for(const c of [ink,accent,paper])assert(css.includes(c));
 }
});
test('Átvitelkor az ügyfél, a tartalom, a sablon és a fotók érintetlenek maradnak',()=>{
 const source={...sample(true),look:{...defaults(),header:'light',sticky:true,radius:'round'}};
 const target={...sample(true),...themes.B,theme:'B',brand:'Másik',phone:'+36 30 1234567',logo:'egyedi',photo:'saját fotó'};
 const before=structuredClone(target);
 source.styles=[snapshot(source,'Saját')];
 const saved=projectDetails({site:source}).site;
 applyStyle(target,saved.styles[0]);
 assert.equal(target.look.sticky,true);assert.equal(target.ink,source.ink);
 target.look.sticky=false;assert(saved.styles[0].look.sticky);
 for(const key of ['brand','phone','logo','photo','theme','blocks'])assert.deepEqual(target[key],before[key]);
});
test('Csak engedélyezett stílusérték menthető',()=>{
 const s=sample(true);
 for(const key in defaults())assert.throws(()=>validate({...s,look:{[key]:'__proto__'}}));
 assert.throws(()=>validate({...s,styles:Array(13).fill(snapshot(s,'Név'))}));
 assert.throws(()=>validate({...s,styles:[{...snapshot(s,'Név'),ink:'url(test)'}]}));
});
test('Minden betűpár ékezetes, önálló exportja, privát nevek nélkül',()=>{
 for(const pair of Object.keys(choices.pair[1])){
   const s={...sample(true),look:{...defaults(),pair,sticky:true,button:'pill',header:'center',footer:'light'}};
   s.styles=[snapshot(s,'Titkos arculat')];
   const z=unzipSync(archive(s)),html=strFromU8(z['index.html']),css=strFromU8(z['style.css']);
   assert(!html.includes('Titkos arculat')&&!css.includes('Titkos arculat'));
   assert(css.includes('position:sticky')&&css.includes('border-radius:100px'));
   if(pair!=='base'){
     assert(z['Manrope-OFL.txt']);assert.equal(css.match(/data:font\/woff2/g).length,2);
     assert(files(s,{},true)['index.html'].includes('/manrope/type.css'));
   }
 }
});
test('A mobilmenü kikapcsolható, az eredeti hivatkozások megmaradnak',()=>{
 const s=sample(true);
 assert(files(s)['index.html'].includes('aria-controls="primaryLinks"'));
 const html=files({...s,look:{mobile:false}})['index.html'];
 assert(!html.includes('menuButton'));assert(html.includes('href="#b0"'));
});

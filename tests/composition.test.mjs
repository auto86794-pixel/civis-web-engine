import test from 'node:test';
import assert from 'node:assert/strict';
import {strFromU8,unzipSync} from 'fflate';
import {validate,sample} from '../src/client/site.js';
import {files,archive} from '../src/client/render.js';
import {pack,unpack} from '../src/client/media.js';
import {design,catalog} from '../src/client/catalog.js';
import {illustrated} from '../src/client/photoSets.js';
import {embeddedPhotos} from '../server/template.mjs';
import {arrange} from '../src/client/visual.js';
import {compositionCSS} from '../src/client/composition.js';

test('3.8 • a korábbi tervek változatlanok, ha nincs egyedi beállítás',()=>{
 const site=validate(sample(true));
 assert(!Object.hasOwn(site,'visual'));
 assert.equal(compositionCSS(site),'');
 assert.deepEqual(validate(site),site);
});
test('3.8 • tartományok, színek, felsorolások és mélység ellenőrzése',()=>{
 for(const visual of [null,[],{align:'top'},{shade:91},{zoom:99},{zoom:201},{phone:{x:1.5}},{phone:{y:-1}},{phone:{phone:{}}},{background:'#fff;}'},{order:'0'},{evil:true},{phone:{align:'no'}}])
  assert.throws(()=>validate({...sample(true),visual}));
 const s=sample(true);s.blocks[0].visual={phone:{zoom:400}};
 assert.throws(()=>validate(s));
});
test('3.8 • egyedi szakasz, mobiligazítás, sorrend és másolat',()=>{
 const site=sample(true);
 Object.assign(site.blocks[0],{image:{side:'auto',src:'data:image/jpeg;base64,/9j/2Q==',alt:'Kép',caption:'Leírás'},background:'#112233',mobileAlign:'left',visual:{align:'right',zoom:120,x:10,order:'last',phone:{y:25,order:'first'}}});
 arrange(site,0,0,true);site.blocks[1].visual.phone.y=92;
 const clean=validate(site);assert.equal(clean.blocks[0].visual.phone.y,25);
 const css=files(clean)['style.css'];
 for(const fragment of ['background:#112233','object-position:10% 25%','object-position:10% 92%','order:-1','text-align:right'])assert(css.includes(fragment));
 assert(files(clean)['index.html'].includes('class="cropBox"'));
});
test('3.8 • a kizárólag mobilra állított kivágás csak 700 px-ig változik',()=>{
 const s=sample(true);
 Object.assign(s.blocks[0],{image:{side:'auto',src:'data:image/jpeg;base64,/9j/2Q==',alt:'Kép',caption:''},visual:{phone:{zoom:140}}});
 assert(compositionCSS(validate(s)).startsWith('@media(max-width:700px)'));
});
for(const {key,name} of catalog)test('3.8 • '+name+' • a fotó és a beállítások a mentett tervben és ZIP-ben',async()=>{
 const set=await embeddedPhotos(key);
 for(const theme of ['A','B']){
  const plan=illustrated(design(key,theme),theme==='A'?'split':'cover',2,set);
  plan.media=[];
  plan.visual={align:'center',order:'first',zoom:125,x:20,y:80,shade:50,background:'#174035',phone:{align:'right',zoom:170,y:32,shade:78,order:'last'}};
  plan.subpages[0].blocks[0].visual={align:'center'};
  const s=validate(unpack(pack(plan)));
  assert.deepEqual(s.visual,plan.visual);assert.deepEqual(validate(s),s);
  const zip=unzipSync(archive(s,{domain:'minta.hu',indexable:false}));
  const css=strFromU8(zip['style.css']);
  for(const fragment of ['scale(1.25)','scale(1.7)','object-position:20% 32%','text-align:right','main.wrap[data-layout="1"] article#b0',theme==='A'?'background:#174035':'rgba(3,14,24,0.78)'])assert(css.includes(fragment),fragment);
  assert.equal(Buffer.from(zip['images/nyitokep.jpg']).toString('base64'),set[2].src.split(',')[1]);
  assert(strFromU8(zip['index.html']).includes('class="framed"'));
 }
});

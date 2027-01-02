import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {unzipSync,strFromU8} from 'fflate';
import {validate,sample} from '../src/client/site.js';
import {files,archive} from '../src/client/render.js';
import {variants,split,heroPreset,movieType} from '../src/client/opening.js';
import {pack,unpack} from '../src/client/media.js';
import {arrange} from '../src/client/visual.js';
import {server} from '../src/client/handler.js';
const photo=n=>'data:image/jpeg;base64,'+readFileSync('public/sablonkepek/dining-'+n+'.jpg').toString('base64');
const plan=()=>({...sample(true),layout:'cover',photo:photo(0),media:[],opening:{variant:'card',height:540,mode:'slider',speed:3,slides:[photo(1),photo(2)],mobile:photo(1),second:'Rólunk',destination:'#b0'}});
test('4.3 • nyolc képes stílus, mentés és változatlan régi tervek',()=>{
 assert(!Object.hasOwn(validate(sample(true)),'opening'));
 const css=new Set();
 for(const variant of Object.keys(variants)){
  const s=plan();s.layout=split(variant)?'split':'cover';s.opening.variant=variant;
  const clean=validate(s);assert.deepEqual(validate(pack(clean)),clean);
  css.add(files(clean)['style.css']);
 }
 assert.equal(css.size,8);
});
test('4.3 • közös képek egyszer, ZIP-ben helyi fájlok, privát sablonnév nélkül',()=>{
 const s=plan(),packed=pack(s);
 assert.equal(packed.pool.length,3);assert.deepEqual(unpack(packed),s);
 s.heroPresets=[heroPreset('Belső terv',s)];
 assert(!JSON.stringify(s.heroPresets).includes('data:image'));
 const z=unzipSync(archive(s)),html=strFromU8(z['index.html']);
 assert(!html.includes('Belső terv'));assert(!html.includes('data:image/jpeg'));
 for(const file of ['nyito-1.jpg','nyito-2.jpg','nyito-mobil.jpg'])assert(html.includes(file)&&z['images/'+file]);
 assert(html.includes('secondary43'));assert(strFromU8(z['site.js']).includes('prefers-reduced-motion'));
 s.opening.mode='still';assert(!unzipSync(archive(s))['images/nyito-1.jpg']);
});
test('4.3 • gombcél átrendezése és érvénytelen adatok',()=>{
 const s=plan();arrange(s,0,1);assert.equal(s.opening.destination,'#b1');
 for(const bad of [{height:23},{speed:-1},{mode:'movie'},{destination:'javascript:alert(1)'},{slides:[]},{mobile:'bad'},{variant:'xyz'},{motion:'bad'},{video:'xyz'},{overlay:'bad'}])assert.throws(()=>validate({...s,opening:{...s.opening,...bad}}));
 assert.throws(()=>movieType('data:video/mp4;base64,'+Buffer.alloc(100).toString('base64')));
});
test('4.3 • képek és videók a mellékelt Node-kiszolgálón',()=>{
 const mime=new Function('name',server.slice(server.indexOf('const types='),server.indexOf('http.createServer'))+'return '+server.match(/const type=(.*);/)[1]);
 for(const n of ['1','2','3','mobil'])assert.equal(mime('/images/nyito-'+n+'.jpg'),'image/jpeg');
 for(const n of ['mp4','webm'])assert.equal(mime('/images/nyito.'+n),'video/'+n);
});

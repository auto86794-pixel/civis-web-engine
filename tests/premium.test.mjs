import test from 'node:test';
import assert from 'node:assert/strict';
import {strFromU8,unzipSync} from 'fflate';
import {applyPremium} from '../src/client/premiumEditor.js';
import {sample,validate} from '../src/client/site.js';
import {files,archive} from '../src/client/render.js';
import {industrySite} from '../src/client/industries.js';
function plan(){
 const s=industrySite('finance','Próba','demo@example.org');
 applyPremium(s);
 return s;
}
test('A régebbi terv külön bekapcsolás nélkül a régi megjelenést használja',()=>{
 const s=validate(sample(true));
 assert(!Object.hasOwn(s,'premium'));
 const f=files(s,{});
 assert.doesNotMatch(f['index.html'],/class="consult"|class="compass"|class="serviceIcon"|class="topicBox"/);
 assert.doesNotMatch(f['style.css'],/serviceIcon/);
});
test('A és B fotós kezdőbeállítás, egyéni ikon és saját logó megőrzése',()=>{
 for(const theme of ['A','B']){
  const s=plan();s.theme=theme;s.photo='data:image/jpeg;base64,/9j/AAAA';s.logo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aBrsAAAAASUVORK5CYII=';
  applyPremium(s);s.blocks[1].icon='shield';
  const restored=validate(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.layout,theme==='A'?'split':'cover');
  assert.equal(restored.blocks[1].icon,'shield');
  const html=files(restored,{})['index.html'];
  assert.match(html,/class="serviceIcon"/);assert.doesNotMatch(html,/class="compass"/);
  assert.match(html,/class="consult"/);
 }
});
test('A témák sorrendje, biztonságos szövege és az aloldal előválasztása megmarad a ZIP-ben',()=>{
 const s=plan(),child=s.subpages.find(x=>x.parent);
 s.premium.label='<script>teszt</script>';
 s.premium.topics=['A & B','<b>','A & B',child.menu];
 const parsed=validate(s);assert.equal(parsed.premium.topics.length,3);
 const preview=files(parsed,{},true,child.slug)['index.html'];
 assert.match(preview,/id="mailDraft" aria-disabled/);
 const z=unzipSync(archive(parsed,{})),html=strFromU8(z[child.slug+'.html']);
 assert.match(html,/id="mailDraft" href="mailto:demo@example.org"/);
 assert(html.includes('<option selected>'+child.menu+'</option>'));
 for(const text of [preview,html]){
  assert(text.includes('&lt;script&gt;teszt&lt;/script&gt;'));
  assert(text.includes('<option>A &amp; B</option>'));
  assert(text.includes('<option>&lt;b&gt;</option>'));
 }
 assert(strFromU8(z[child.parent+'.html']).includes('class="child" data-route="'+child.slug+'"'));
 assert.match(strFromU8(z['site.js']),/encodeURIComponent/);
});
test('A témaválasztó kikapcsolható, cím nélkül és hibás adatokkal nem menthető',()=>{
 const s=plan();s.email='';s.premium.topics=['Teszt'];
 assert.throws(()=>validate(s),/e-mail/);
 s.premium.topics=[];assert.doesNotMatch(files(s,{})['index.html'],/mailTopic/);
 for(const topics of [['x'.repeat(71)],['a\nb'],Array(13).fill('a'),[1]]){
  assert.throws(()=>validate({...s,premium:{...s.premium,topics}}));
 }
 s.blocks[0].icon='__proto__';assert.throws(()=>validate(s),/ikon/);
});
test('Kikapcsolt kártyák, fejléc és átmenet mellett a témák önállóan működnek',()=>{
 const s=plan();Object.assign(s.premium,{header:false,cards:false,gradient:'off',arch:false,topics:['Időpont']});
 const f=files(s,{});
 assert.doesNotMatch(f['index.html'],/class="consult"|class="serviceIcon"/);
 assert.match(f['index.html'],/mailTopic/);
 assert.doesNotMatch(f['style.css'],/color-mix\(in srgb,var\(--tone\) 90%/);
});

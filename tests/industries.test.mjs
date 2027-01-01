import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {sectors,starter,industrySite} from '../src/client/industries.js';
import {artKeys,industryArt} from '../src/client/industryArt.js';
import {validate} from '../src/client/site.js';
import {prepareImport} from '../server/records.mjs';
import {files,archive} from '../src/client/render.js';
import {strFromU8,unzipSync} from 'fflate';

for(const d of sectors)test(d.name+' · külön projekt, menü, SEO és export',()=>{
 const id=randomUUID(),name='Teszt & társa';
 const input=starter(d.key,name,'Sajat.hu','teszt@example.org',id);
 const data=prepareImport(input),project=data.projects[0],root=data.pages[0];
 assert.notEqual(project.id,id);assert.equal(root.project,project.id);
 assert.equal(root.path,'/');assert.equal(root.indexable,false);
 assert.equal(project.domain,'sajat.hu');
 const s=project.details.site;
 assert.equal(s.brand,name);assert.equal(s.industry,d.key);assert.equal(s.subpages.length,6);
 assert.equal(s.subpages.filter(x=>x.parent==='szolgaltatasok').length,3);
 assert(s.subpages.every(x=>x.seoTitle&&x.description&&!x.indexable));
 assert(files(s,root,true)['index.html'].includes(industryArt(d.key)));
 const z=unzipSync(archive(s,{...root,domain:project.domain,approved:true}));
 assert(!z['sitemap.xml']);
 const pages=Object.keys(z).filter(x=>x.endsWith('.html'));
 assert.equal(pages.length,8);
 for(const page of pages){
   const html=strFromU8(z[page]);
   assert(html.includes('noindex,nofollow'));
   assert(html.includes('mailto:teszt@example.org'));
   assert(html.includes('Teszt &amp; társa'));
   for(const [,path] of html.matchAll(/href="([^"]+\.html)"/g)){
     const url=new URL(path,'https://sajat.hu/');
     assert.equal(url.origin,'https://sajat.hu');
     assert(z[url.pathname.slice(1)],path);
   }
 }
});
test('Az egyes példányok egymástól függetlenek, csak rögzített grafika választható',()=>{
 assert.equal(sectors.length,8);
 assert.deepEqual(sectors.map(s=>s.key),artKeys);
 const a=industrySite('estate'),b=industrySite('estate');
 a.blocks[0].kit.items[0].text='Eltérő';
 assert.notEqual(b.blocks[0].kit.items[0].text,'Eltérő');
 assert.throws(()=>validate({...a,industry:'<script>'}));
 assert.throws(()=>industrySite('ismeretlen'));
 assert.equal(industryArt('constructor'),'');
});

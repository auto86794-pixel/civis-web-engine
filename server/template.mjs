import {design,catalog} from '../src/client/catalog.js';
import {Problem,field,normalizeDomain} from './records.mjs';
import {transaction} from './database.mjs';

import {readFile} from 'node:fs/promises';
import {photoSet,illustrated} from '../src/client/photoSets.js';
import {validate} from '../src/client/site.js';

export async function embeddedPhotos(key){
 return Promise.all(photoSet(key).map(async item=>{
  const data=await readFile(new URL('../public'+item.src,import.meta.url));
  return {...item,src:'data:image/jpeg;base64,'+data.toString('base64')};
 }));
}

// Both plans are generated from the same verified contact data in one transaction.
export async function createTemplate(input){
 const {key,theme}=input||{};
 if(!catalog.some(d=>d.key===key)||!['A','B'].includes(theme))throw new Problem(400,'Válassz iparágat és változatot.');
 const brand=field(input.brand,80,'Márkanév'),domain=normalizeDomain(input.domain);
 const email=input.email?field(input.email,200,'E-mail'):'';
 if(email&&!/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email))throw new Problem(400,'Ellenőrizd a nyilvános e-mail-címet.');
 const {layout='graphic',coverIndex=0}=input;
 if(!['graphic','split','cover'].includes(layout)||!Number.isInteger(coverIndex)||coverIndex<0||coverIndex>3)
  throw new Problem(400,'Ellenőrizd a nyitókép beállításait.');
 const set=layout==='graphic'?[]:await embeddedPhotos(key);
 const plan=t=>validate(illustrated(design(key,t,brand,email),layout,coverIndex,set));
 const site=plan(theme),other=plan(theme==='A'?'B':'A');
 return transaction(async c=>{
  const {rows:[p]}=await c.query(`INSERT INTO cwe.projects(name,domain,status,version,details,revision)
   VALUES($1,$2,'Tervezés','0.1.0',$3::jsonb,2) RETURNING id`,[brand,domain,JSON.stringify({site})]);
  await c.query(`INSERT INTO cwe.design_versions(project_id,rev,theme,plan)
   VALUES($1,1,$2,$3::jsonb),($1,2,$4,$5::jsonb)`,[p.id,other.theme,JSON.stringify(other),theme,JSON.stringify(site)]);
  await c.query("INSERT INTO cwe.pages(project_id,path,title,description,indexable) VALUES($1,'/',$2,$3,false)",[p.id,brand+' | '+site.label,site.intro]);
  return {firstProjectId:p.id};
 });
}

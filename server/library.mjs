import {db} from './database.mjs';
import {Problem,field,uuid} from './records.mjs';
import {sample,validate} from '../src/client/site.js';

export function cleanSection(block){
 try{
  // Use the same whitelist as the site editor. Project-specific links stay behind.
  const source={...block,menu:block.menu||block.title?.slice(0,40)};
  delete source.url;delete source.cta;delete source.hidden;
  if(source.body?.length>2000){
   const page={kind:'page',slug:'resz',menu:'Rész',title:'Rész',intro:'',seoTitle:'',description:'',indexable:false,parent:'',blocks:[source]};
   return validate({...sample(true),subpages:[page]}).subpages[0].blocks[0];
  }
  return validate({...sample(true),blocks:[source]}).blocks[0];
 }catch{throw new Problem(400,'Ellenőrizd a szakasz címét, szövegét és képeit.')}
}
export async function library(d){
 const c=db();
 if(!(await c.query("SELECT to_regclass('cwe.section_library') AS t")).rows[0].t)throw new Problem(409,'A saját könyvtárhoz telepítsd a 008_section_library.sql bővítést.');
 if(d.cmd==='save'){
  await c.query('INSERT INTO cwe.section_library(name,content) VALUES($1,$2)',[field(d.name,90,'Szakasz neve'),JSON.stringify(cleanSection(d.block))]);
 }else if(d.cmd==='get'){
  const item=(await c.query('SELECT content FROM cwe.section_library WHERE id=$1',[uuid(d.id)])).rows[0];
  if(!item)throw new Problem(404,'A szakasz már nincs a könyvtárban.');
  return {block:cleanSection(item.content)};
 }else if(d.cmd==='remove'){
  await c.query('DELETE FROM cwe.section_library WHERE id=$1',[uuid(d.id)]);
 }else if(d.cmd!=='list')throw new Problem(400,'Ismeretlen művelet.');
 return {items:(await c.query("SELECT id,name,content->>'title' AS title,created_at FROM cwe.section_library ORDER BY created_at DESC")).rows};
}

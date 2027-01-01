import {createHash} from 'node:crypto';
import {db} from './database.mjs';
import {Problem,field,uuid,revision} from './records.mjs';
import {folders,normalizeSearch,pageSize} from '../src/client/mediaFolders.js';
const reject=()=>{throw new Problem(400,'Ellenőrizd a képet és a megadott adatokat.')};
const prefix='data:image/jpeg;base64,';
function jpeg(src,max,edge){
 if(typeof src!=='string'||src.length>max||!src.startsWith(prefix))reject();
 const data=src.slice(prefix.length),b=Buffer.from(data,'base64');
 if(b.length<32||b.toString('base64')!==data||b.readUInt16BE(0)!==0xffd8||b.readUInt16BE(b.length-2)!==0xffd9)reject();
 let size=false;
 for(let p=2;p+4<b.length;){
  if(b[p]!==255)reject();
  const type=b[p+1],n=b.readUInt16BE(p+2);
  if(n<2||p+2+n>b.length)reject();
  if([192,193,194].includes(type)){
   if(n<11||size)reject();
   const h=b.readUInt16BE(p+5),w=b.readUInt16BE(p+7);
   if(!w||!h||Math.max(w,h)>edge)reject();
   size=true;
  }
  if(type===218&&size&&n>=6&&p+n+4<b.length)return data;
  p+=n+2;
 }
 reject();
}
const optional=(v,k)=>v==null||v===''?'':field(v,180,k);
function attributes(d){
 if(typeof d.folder!=='string'||!Object.hasOwn(folders,d.folder)||typeof d.favorite!=='boolean')reject();
 return [field(d.name,90,'Kép neve'),optional(d.alt,'Képleírás'),d.folder,optional(d.tags,'Címkék'),d.favorite];
}
const meta='id,name,alt,folder,tags,favorite,revision,octet_length(image) AS bytes';
const encoded=k=>"replace(encode("+k+",'base64'),chr(10),'')";
export async function mediaLibrary(d){
 if(!d||typeof d.cmd!=='string')reject();
 const c=db();
 if(!(await c.query("SELECT to_regclass('cwe.media_library') AS t")).rows[0].t)
  throw new Problem(409,'A közös képtárhoz telepítsd a 009_media_library.sql bővítést.');
 if(d.cmd==='list'){
  const {folder='',q='',page=0,favorite=false}=d;
  if(typeof folder!=='string'||(folder&&!Object.hasOwn(folders,folder))||typeof q!=='string'||q.length>120||!Number.isSafeInteger(page)||page<0||page>1000000||typeof favorite!=='boolean')reject();
  const stats=(await c.query('SELECT count(*)::int AS total,coalesce(sum(octet_length(image)+octet_length(thumb)),0)::bigint AS bytes FROM cwe.media_library')).rows[0];
  const where=` FROM cwe.media_library WHERE ($1='' OR folder=$1) AND (NOT $2::boolean OR favorite)
   AND strpos(lower(translate(name||' '||alt||' '||tags,'áéíóöőúüűÁÉÍÓÖŐÚÜŰ','aeiooouuuaeiooouuu')),$3)>0`;
  const args=[folder,favorite,normalizeSearch(q)];
  const count=(await c.query('SELECT count(*)::int AS n'+where,args)).rows[0].n;
  const current=Math.min(page,Math.max(0,Math.ceil(count/pageSize)-1));
  const {rows}=await c.query('SELECT '+meta+','+encoded('thumb')+' AS preview'+where+' ORDER BY created_at DESC,id LIMIT $4 OFFSET $5',[...args,pageSize,current*pageSize]);
  return {total:stats.total,bytes:Number(stats.bytes),count,page:current,items:rows.map(({preview,...a})=>({...a,thumb:prefix+preview}))};
 }
 if(d.cmd==='save'){
  const attrs=attributes(d),data=jpeg(d.src,640000,1920),thumb=jpeg(d.thumb,53359,320);
  const digest=createHash('sha256').update(data,'base64').digest('hex');
  const {rows}=await c.query(`INSERT INTO cwe.media_library(name,alt,folder,tags,favorite,image,thumb,digest)
   VALUES($1,$2,$3,$4,$5,decode($6,'base64'),decode($7,'base64'),$8) ON CONFLICT(digest) DO NOTHING RETURNING id`,[...attrs,data,thumb,digest]);
  if(!rows.length)throw new Problem(409,'Ez a kép már szerepel a közös képtárban.');
  return rows[0];
 }
 const id=uuid(d.id);
 if(d.cmd==='get'){
  const item=(await c.query('SELECT '+meta+','+encoded('image')+' AS src FROM cwe.media_library WHERE id=$1',[id])).rows[0];
  if(!item)throw new Problem(404,'Ez a kép már nincs a képtárban.');
  return {...item,src:prefix+item.src};
 }
 const rev=revision(d.revision);
 let result;
 if(d.cmd==='remove')result=await c.query('DELETE FROM cwe.media_library WHERE id=$1 AND revision=$2 RETURNING id',[id,rev]);
 else if(d.cmd==='update')result=await c.query('UPDATE cwe.media_library SET name=$3,alt=$4,folder=$5,tags=$6,favorite=$7,revision=revision+1 WHERE id=$1 AND revision=$2 RETURNING id,revision',[id,rev,...attributes(d)]);
 else reject();
 if(!result.rows.length)throw new Problem(409,'A kép időközben megváltozott vagy törölték. Nyisd meg újra.');
 return result.rows[0];
}

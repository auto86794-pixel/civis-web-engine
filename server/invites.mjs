import {transaction,db} from './database.mjs';
import {Problem,uuid,revision} from './records.mjs';

const valid=x=>typeof x==='string'&&x.length<=254&&/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(x);
const sample=x=>/(^|[.@])(test|invalid|example|localhost|example\.(com|org|net))$/i.test(x);
export const inviteReady=()=>process.env.CWE_REVIEW_LIVE==='true'&&process.env.VERCEL_ENV==='production'&&
 !!process.env.BREVO_API_KEY?.trim()&&valid(process.env.CWE_REVIEW_FROM)&&!sample(process.env.CWE_REVIEW_FROM);
export async function extended(c){
 return (await c.query("SELECT count(*)=3 AS ready FROM pg_attribute WHERE attrelid='cwe.design_reviews'::regclass AND NOT attisdropped AND attname IN ('alternative','invite_state','invite_at')")).rows[0].ready;
}
export function invitation(review,email){
 const href='https://civis-web-engine.vercel.app/bemutato.html#'+uuid(review.id);
 const until=new Date(review.expires_at).toLocaleString('hu-HU',{timeZone:'Europe/Budapest',dateStyle:'long',timeStyle:'short'});
 const title=review.versions.length===2?'Elkészült a két weboldalterv':'Elkészült a weboldalterv';
 const text='A bemutatóban megnézheted az eddigi munkát, és jelezheted, min változtassunk. A belépéshez szükséges jelszót külön kapod meg.';
 const note='A link eddig érvényes (budapesti idő) · '+until;
 return {sender:{name:'Cívis Web Stúdió',email:process.env.CWE_REVIEW_FROM},to:[{email}],subject:title+' · Cívis Web Stúdió',
  textContent:[title,text,href,note,'Cívis Web Stúdió'].join('\n\n'),
  htmlContent:`<div lang="hu" style="max-width:560px;margin:auto;background:#faf7ed;color:#153b32;font:16px/1.6 Arial,sans-serif"><div style="background:#103c32;color:#f5d399;padding:22px">Cívis Web Stúdió</div><div style="padding:28px"><h2>${title}</h2><p>${text}</p><p><a style="display:inline-block;background:#105342;color:white;padding:13px 20px;text-decoration:none" href="${href}">Bemutató megnyitása →</a></p><p>${note}</p></div></div>`};
}
// A levél csak a projektben mentett kapcsolattartónak mehet. Nincs jelszó a kérésben.
export async function invite(data,transport=fetch){
 const id=uuid(data.id),review=uuid(data.review),live=data.mode==='live';
 if(!['live','test'].includes(data.mode))throw new Problem(400,'Válassz küldési módot.');
 const job=await transaction(async c=>{
  if(!await extended(c))throw new Problem(409,'A meghívóhoz a 007-es bővítés szükséges.');
  const {rows:[r]}=await c.query(`SELECT r.id,r.versions,r.expires_at,r.invite_state,p.domain,p.details->>'email' AS email
   FROM cwe.design_reviews r JOIN cwe.projects p ON p.id=r.project_id
   WHERE r.id=$1 AND p.id=$2 AND p.revision=$3 AND NOT p.details ? 'archivedAt'
    AND NOT r.revoked AND r.expires_at>now() AND r.decision IS NULL
    AND NOT EXISTS(SELECT 1 FROM cwe.design_versions v WHERE v.project_id=p.id AND v.created_at>r.created_at)
    FOR UPDATE OF p,r`,[review,id,revision(data.revision)]);
  if(!r||['sending','accepted','unknown'].includes(r.invite_state))throw new Problem(409,'Ez a meghívó már nem küldhető. Frissítsd a listát.');
  if(live&&(!inviteReady()||data.confirm!==true||!valid(r.email)||r.email!==data.email||sample(r.email)||sample(r.domain)))
   throw new Problem(400,'Ellenőrizd a projekt címzettjét, domainjét és az éles küldés beállításait.');
  await c.query('UPDATE cwe.design_reviews SET invite_state=$2,invite_at=now() WHERE id=$1',[review,live?'sending':'test']);
  return invitation(r,r.email||'minta@example.org');
 });
 if(!live)return {state:'test',preview:job.textContent};
 let state='unknown';
 try{
  const result=await transport('https://api.brevo.com/v3/smtp/email',{method:'POST',redirect:'error',headers:{'api-key':process.env.BREVO_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(job),signal:AbortSignal.timeout(7000)});
  if(result.ok)state='accepted';
  else if(result.status>=400&&result.status<500&&result.status!==408)state='failed';
 }catch{/* Bizonytalan eredmény esetén várjuk meg a szolgáltató naplóját. */}
 await db().query("UPDATE cwe.design_reviews SET invite_state=$2,invite_at=now() WHERE id=$1 AND invite_state='sending'",[review,state]);
 return {state};
}

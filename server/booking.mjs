import {waitUntil} from '@vercel/functions';
import {queueEvent,drain} from './mail.mjs';
import {createHash,randomBytes} from 'node:crypto';
import {Problem,uuid,field,revision} from './records.mjs';
import {db,transaction} from './database.mjs';
import {makeHash,verifyPassword,validPassword} from './password.mjs';
import {reserve} from './session.mjs';

const hash=v=>createHash('sha256').update(v).digest('hex');
function check(ok,msg='A művelet nem engedélyezett.',status=403){if(!ok)throw new Problem(status,msg)}
function email(v){
 const e=field(v,200,'E-mail').toLowerCase();
 check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e),'Hibás e-mail-cím.',400);
 return e;
}
const conflict='Az időpont vagy az érdeklődő megváltozott. Frissítsd a listát.';
const available=`SELECT s.id,s.starts,s.owner_id FROM cwe.booking_slots s
 LEFT JOIN cwe.booking_users u ON u.id=s.owner_id
 WHERE s.project_id=$1 AND s.starts>now() AND (s.owner_id IS NULL OR u.active)
 AND NOT EXISTS(SELECT 1 FROM cwe.booking_leads l WHERE l.project_id=s.project_id AND l.stage<>'cancelled'
 AND (l.slot_id=s.id OR (l.assigned=s.owner_id AND l.starts=s.starts)))`;
const free=async(c,id)=>(await c.query(available+' ORDER BY s.starts',[id])).rows;
const users=async(c,id)=>(await c.query('SELECT id,name,email,manager,active FROM cwe.booking_users WHERE project_id=$1 ORDER BY name',[id])).rows;
async function addUser(c,id,d,manager){
 const name=field(d.name,80,'Név'),address=email(d.email);
 check(validPassword(d.password),'A jelszó 15–128 karakter legyen.',400);
 await c.query('INSERT INTO cwe.booking_users(project_id,name,email,passhash,manager) VALUES($1,$2,$3,$4,$5)',[id,name,address,await makeHash(d.password),manager]);
}
async function config(c,id){
 const {rows:[row]}=await c.query(`SELECT b.* FROM cwe.booking_settings b JOIN cwe.projects p ON p.id=b.project_id WHERE p.id=$1 AND NOT p.details ? 'archivedAt'`,[id]);
 return row;
}
export async function provision(d){
 const id=uuid(d?.id);
 return transaction(async c=>{
  const project=(await c.query("SELECT name FROM cwe.projects WHERE id=$1 AND NOT details ? 'archivedAt' FOR UPDATE",[id])).rows[0];
  check(project);
  if(d.cmd==='settings'){
   const brand=field(d.brand,80,'Márkanév'),privacy=field(d.privacy,600,'Adatkezelés');
   check(URL.canParse(privacy)&&new URL(privacy).protocol==='https:'&&typeof d.enabled==='boolean'&&typeof d.personal==='boolean','Érvényes HTTPS adatkezelési cím szükséges.',400);
   if(d.enabled)check((await users(c,id)).some(x=>x.manager&&x.active),'Előbb hozz létre vezetői fiókot.',400);
   await c.query(`INSERT INTO cwe.booking_settings(project_id,brand,privacy,enabled,personal) VALUES($1,$2,$3,$4,$5)
    ON CONFLICT(project_id) DO UPDATE SET brand=$2,privacy=$3,enabled=$4,personal=$5`,[id,brand,privacy,d.enabled,d.personal]);
  }
  if(d.cmd==='manager'){
   check(await config(c,id),'Először mentsd a beállításokat.',400);
   try{await addUser(c,id,d,true)}catch(e){if(e.code==='23505')throw new Problem(409,'Ezzel a címmel már van csapatfiók.');throw e}
  }
  if(d.cmd==='access')await access(c,id,d,true);
  return {project:project.name,settings:await config(c,id),users:await users(c,id)};
 });
}
async function access(c,id,d,admin){
 const uid=uuid(d.user);
 check(typeof d.active==='boolean');
 const {rows:[u]}=await c.query('SELECT manager FROM cwe.booking_users WHERE project_id=$1 AND id=$2 FOR UPDATE',[id,uid]);
 check(u&&(admin||!u.manager));
 if(!d.active){
  check(!(await c.query("SELECT 1 FROM cwe.booking_leads WHERE assigned=$1 AND stage IN ('assigned','confirmed') LIMIT 1",[uid])).rows.length,'Előbb oszd át a nyitott ügyeket.',409);
  if(u.manager)check((await users(c,id)).some(x=>x.manager&&x.active&&x.id!==uid)||!(await config(c,id)).enabled,'Aktív foglalás mellett szükséges legalább egy vezető.',409);
 }
 await c.query('UPDATE cwe.booking_users SET active=$2 WHERE id=$1',[uid,d.active]);
 await c.query('DELETE FROM cwe.booking_sessions WHERE user_id=$1',[uid]);
}
export function slotDates(day,minutes,now=Date.now()){
 check(typeof day==='string'&&/^\d{4}-\d\d-\d\d$/.test(day)&&Array.isArray(minutes)&&minutes.length>0&&minutes.length<=16,'Válassz napot és félórás időpontokat.',400);
 const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Budapest',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 return [...new Set(minutes)].map(m=>{
  check(Number.isInteger(m)&&m>=540&&m<1020&&m%30===0,'Az idősáv 9 és 17 óra közé essen.',400);
  const local=day+'T'+new Date(m*60000).toISOString().slice(11,16);
  const t=[1,2].map(h=>Date.parse(local+'Z')-3600000*h).find(x=>Number.isFinite(x)&&fmt.format(x).replace(' ','T')===local);
  check(t>now&&t<=now+90*86400000,'Csak a következő 90 nap jövőbeli félórái adhatók meg.',400);
  return new Date(t).toISOString();
 });
}
async function intake(c,id,d,cfg){
 check(cfg.enabled,'A foglalás jelenleg szünetel.',404);
 if(d.cmd==='slots'){
  const slots=await free(c,id);
  return {brand:cfg.brand,privacy:cfg.privacy,slots:slots.map(({id,starts})=>({id,starts}))};
 }
 check(!d.website&&d.consent===true&&d.privacy===cfg.privacy,'Ellenőrizze az adatkezelési hozzájárulást.',400);
 const name=field(d.name,100,'Név'),phone=field(d.phone,32,'Telefon'),address=email(d.email);
 check(/^\+?[0-9 ().-]+$/.test(phone)&&/^\d{5,15}$/.test(phone.replace(/\D/g,'')),'Hibás telefonszám.',400);
 const note=d.note?.trim?.()?field(d.note,500,'Téma',true):'';
 const slot=d.slot?(await c.query(available+' AND s.id=$2 FOR UPDATE OF s',[id,uuid(d.slot)])).rows[0]:null;
 check(slot||d.slot===null,conflict,409);
 const inserted=await c.query(`INSERT INTO cwe.booking_leads(project_id,name,email,phone,note,consent_url,slot_id,starts) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
 [id,name,address,phone,note,cfg.privacy,slot?.id,slot?.starts]);
 await queueEvent(c,id,inserted.rows[0].id,slot?'book':'callback');
 return {ok:true,starts:slot?.starts};
}
async function updateLead(c,id,u,d){
 const lid=uuid(d.lead);
 const {rows:[l]}=await c.query('SELECT l.*,s.owner_id FROM cwe.booking_leads l LEFT JOIN cwe.booking_slots s ON s.id=l.slot_id WHERE l.project_id=$1 AND l.id=$2 FOR UPDATE OF l',[id,lid]);
 check(l&&(u.manager||l.assigned===u.id));
 check(l.rev===revision(d.rev)&&!['done','cancelled'].includes(l.stage),conflict,409);
 if(d.cmd==='assign'){
  check(u.manager);
  const target=uuid(d.user);
  if(target===l.assigned)return;
  const {rows:[person]}=await c.query('SELECT id FROM cwe.booking_users WHERE id=$1 AND project_id=$2 AND active FOR UPDATE',[target,id]);
  check(person,'Válassz aktív munkatársat.',400);
  let slot=l.slot_id;
  if(l.starts){
   const {rows:[busy]}=await c.query("SELECT id FROM cwe.booking_leads WHERE assigned=$1 AND starts=$2 AND id<>$3 AND stage<>'cancelled'",[target,l.starts,lid]);
   check(!busy,'A munkatárs ekkor foglalt.',409);
   const other=(await c.query(available+' AND s.starts=$2 AND s.owner_id=$3 FOR UPDATE OF s',[id,l.starts,target])).rows[0];
   if(l.owner_id&&l.owner_id!==target){
    check(other,'Ehhez az időponthoz a másik munkatársnak is nyitnia kell egy szabad sávot.',409);
    slot=other.id;
   }else if(!l.owner_id){
    const held=await c.query("SELECT 1 FROM cwe.booking_slots s JOIN cwe.booking_leads l ON l.slot_id=s.id WHERE s.owner_id=$1 AND s.starts=$2 AND l.stage<>'cancelled'",[target,l.starts]);
    check(!held.rows.length,'A munkatárs saját időpontját már lefoglalták.',409);
   }
  }
  await c.query("UPDATE cwe.booking_leads SET assigned=$1,slot_id=$2,stage='assigned',rev=rev+1 WHERE id=$3",[target,slot,lid]);
 }else if(d.cmd==='schedule'){
  check(l.assigned,'Először jelölj ki felelőst.',400);
  const slot=(await c.query(available+' AND s.id=$2 AND (s.owner_id IS NULL OR s.owner_id=$3) FOR UPDATE OF s',[id,uuid(d.slot),l.assigned])).rows[0];
  check(slot,conflict,409);
  check(!(await c.query("SELECT 1 FROM cwe.booking_slots s JOIN cwe.booking_leads l ON l.slot_id=s.id WHERE s.owner_id=$1 AND s.starts=$2 AND l.stage<>'cancelled' AND l.id<>$3",[l.assigned,slot.starts,lid])).rows.length,'A munkatárs ekkor foglalt.',409);
  await c.query("UPDATE cwe.booking_leads SET slot_id=$1,starts=$2,stage='assigned',rev=rev+1 WHERE id=$3",[slot.id,slot.starts,lid]);
 }else{
  check(d.stage==='cancelled'||(d.stage==='confirmed'&&l.assigned&&l.starts&&l.stage==='assigned')||(d.stage==='done'&&l.assigned),'Ezt az állapotot most nem választhatod.',400);
  await c.query("UPDATE cwe.booking_leads SET stage=$1,slot_id=CASE WHEN $1='cancelled' THEN NULL ELSE slot_id END,starts=CASE WHEN $1='cancelled' THEN NULL ELSE starts END,rev=rev+1 WHERE id=$2",[d.stage,lid]);
 }
 await queueEvent(c,id,lid,d.cmd==='stage'?d.stage:d.cmd,l);
}
async function dashboard(c,id,d,cfg,u){
 if(d.cmd==='member'){
  check(u.manager);await addUser(c,id,d,false);
 }else if(d.cmd==='access'){
  check(u.manager);await access(c,id,d,false);
 }else if(d.cmd==='publish'){
  check(u.manager||cfg.personal);
  const owner=cfg.personal?(u.manager&&d.user?uuid(d.user):u.id):null;
  if(owner)check((await users(c,id)).some(x=>x.id===owner&&x.active));
  const times=slotDates(d.day,d.minutes);
  await c.query(`INSERT INTO cwe.booking_slots(project_id,owner_id,starts)
   SELECT $1,$2,t FROM unnest($3::timestamptz[]) t ON CONFLICT DO NOTHING`,[id,owner,times]);
 }else if(d.cmd==='remove'){
  const r=await c.query(`DELETE FROM cwe.booking_slots s WHERE s.project_id=$1 AND s.id=$2 AND ($3::boolean OR s.owner_id=$4)
   AND NOT EXISTS(SELECT 1 FROM cwe.booking_leads l WHERE l.slot_id=s.id) RETURNING id`,[id,uuid(d.slot),u.manager,u.id]);
  check(r.rows.length,conflict,409);
 }else if(['assign','schedule','stage'].includes(d.cmd))await updateLead(c,id,u,d);
 else check(d.cmd==='desk','Ismeretlen művelet.',400);
 const leads=(await c.query(`SELECT l.id,l.name,l.email,l.phone,l.note,l.created,l.starts,l.assigned,l.stage,l.rev,s.owner_id
 FROM cwe.booking_leads l LEFT JOIN cwe.booking_slots s ON s.id=l.slot_id
 WHERE l.project_id=$1 AND ($2::boolean OR l.assigned=$3)
 ORDER BY CASE l.stage WHEN 'new' THEN 0 WHEN 'assigned' THEN 1 WHEN 'confirmed' THEN 2 ELSE 3 END,l.created DESC`,[id,u.manager,u.id])).rows;
 return {brand:cfg.brand,personal:cfg.personal,enabled:cfg.enabled,user:u,users:u.manager?await users(c,id):[u],leads,
  slots:(await free(c,id)).filter(s=>u.manager||!s.owner_id||s.owner_id===u.id)};
}
export async function booking(d,req,res,local){
 const id=uuid(d?.id),cmd=d.cmd;
 check(JSON.stringify(d).length<=5000,'Túl hosszú kérés.',413);
 const role=d.role;
 if(cmd!=='slots'&&cmd!=='book')check(role==='manager'||role==='staff','Válassz vezetői vagy munkatársi belépést. Frissítsd az oldalt.',401);
 const manager=role==='manager';
 const key=(local?'':'__Host-')+'cwe_'+role+'_'+id;
 const digest=token=>hash(id+':'+role+':'+token);
 const cookie=String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(key+'='))?.slice(key.length+1);
 const set=t=>res.setHeader('Set-Cookie',key+'='+t+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(t?28800:0)+(local?'':'; Secure'));
 if(cmd==='logout'){
  if(cookie)await db().query('DELETE FROM cwe.booking_sessions WHERE digest=$1',[digest(cookie)]);
  set('');return {ok:true};
 }
 if(cmd==='login'||cmd==='book'){
  const ip=process.env.VERCEL?String(req.headers['x-vercel-forwarded-for']||'shared').split(',')[0]:req.socket.remoteAddress;
  await reserve('booking-'+cmd+hash(String(ip)),cmd==='login'?12:8);
  if(cmd==='login')await reserve('booking-all',120);
 }
 try{
  const result=await transaction(async c=>{
   // Mutations within one project are serialized, including simultaneous bookings and reassignments.
   if(!['desk','slots','login','updates'].includes(cmd))await c.query('SELECT id FROM cwe.projects WHERE id=$1 FOR UPDATE',[id]);
   const cfg=await config(c,id);
   check(cfg,'A foglaló nem elérhető.',404);
   if(cmd==='slots'||cmd==='book')return intake(c,id,d,cfg);
   if(cmd==='login'){
    const {rows:[u]}=await c.query('SELECT id,manager,passhash FROM cwe.booking_users WHERE project_id=$1 AND email=$2 AND active FOR SHARE',[id,email(d.email)]);
    const ok=await verifyPassword(d.password,u?.passhash||process.env.CIVIS_ADMIN_HASH);
    check(ok&&u&&u.manager===manager,'Ellenőrizd a belépési adatokat és a kiválasztott szerepkört.',401);
    const token=randomBytes(32).toString('hex');
    await c.query('DELETE FROM cwe.booking_sessions WHERE expires<=now() OR digest=$1',[digest(cookie||'')]);
    await c.query("INSERT INTO cwe.booking_sessions(digest,user_id,expires) VALUES($1,$2,now()+interval '8 hours')",[digest(token),u.id]);
    set(token);return {ok:true};
   }
   check(cookie,'Jelentkezz be.',401);
   const {rows:[u]}=await c.query(`SELECT u.id,u.name,u.manager FROM cwe.booking_users u JOIN cwe.booking_sessions s ON s.user_id=u.id
    WHERE u.project_id=$1 AND u.active AND s.digest=$2 AND s.expires>now()`,[id,digest(cookie)]);
   check(u&&u.manager===manager,'Jelentkezz be újra.',401);
   if(d.actor!==undefined)check(d.actor===u.id,'Másik fiók lépett be. Frissítsd az oldalt.',401);
   if(cmd==='updates'){
    const {rows}=await c.query(`SELECT id,rev,stage,starts IS NULL AS callback
     FROM cwe.booking_leads WHERE project_id=$1 AND ($2::boolean OR assigned=$3)
     AND stage IN ('new','assigned','confirmed')`,[id,u.manager,u.id]);
    return {items:rows};
   }
   if(cmd==='password'){
    check(validPassword(d.password),'A jelszó 15–128 karakter legyen.',400);
    await c.query('UPDATE cwe.booking_users SET passhash=$1 WHERE id=$2',[await makeHash(d.password),u.id]);
    await c.query('DELETE FROM cwe.booking_sessions WHERE user_id=$1',[u.id]);set('');return {ok:true};
   }
   return dashboard(c,id,d,cfg,u);
  });
  if(process.env.VERCEL_ENV==='production'&&process.env.CWE_MAIL_LIVE==='true'&&['book','assign','schedule','stage'].includes(cmd)){
   waitUntil(drain(fetch,id).catch(()=>console.error('CWE: a levélsor ütemezett feldolgozásra vár.')));
  }
  return result;
 }catch(e){
  if(e.code==='23505')throw new Problem(409,cmd==='member'?'Ez az e-mail-cím már szerepel a csapatban.':conflict);
  throw e;
 }
}

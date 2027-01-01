import {Problem,uuid,field} from './records.mjs';
import {transaction,db} from './database.mjs';

const titles={book:'Időpontfoglalás rögzítve',callback:'Új visszahíváskérés',assign:'Új ügyet kaptál',schedule:'Új időpont rögzítve',confirmed:'Időpont visszaigazolva',cancelled:'Lemondás',reminder:'Emlékeztető a holnapi időpontra'};
const roles={client:'Ügyfél',manager:'Vezető',staff:'Felelős'};
const targets={book:['client','manager'],callback:['manager'],assign:['staff'],schedule:['client','staff'],confirmed:['client'],cancelled:['client','staff','manager'],reminder:['client','staff']};
const ready=()=>process.env.CWE_MAIL_LIVE==='true'&&!!process.env.BREVO_API_KEY?.trim()&&process.env.CRON_SECRET?.length>=32&&(!process.env.VERCEL||process.env.VERCEL_ENV==='production');
const valid=v=>/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(v);
const demo=v=>/(?:^|[.@])(?:invalid|example|localhost|test|example\.(?:com|org|net))$/i.test(v);
const hex=(v,f)=>/^#[0-9a-f]{6}$/i.test(v)?v:f;
const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const date=new Intl.DateTimeFormat('hu-HU',{timeZone:'Europe/Budapest',dateStyle:'long',timeStyle:'short'});
const installed=async c=>(await c.query("SELECT to_regclass('cwe.mail_settings') AS t")).rows[0].t;
const one=async(c,q,a)=>(await c.query(q,a)).rows[0];
export function message(s,j,email){
 const subject=titles[j.event];
 const lines=[j.target!=='client'?'A részleteket a csapatfelületen találod. Ügyazonosító: '+j.lead_id.slice(0,8):
 ({book:'A foglalási igényét rögzítettük. A végleges időpontot külön igazoljuk vissza.',confirmed:'Várjuk a megbeszélt időpontban.',schedule:'Az alábbi időpontot rögzítettük. Ez felváltja a korábbi időpontot, ha volt ilyen.',cancelled:'A jelentkezését lemondottként rögzítettük.',reminder:'Hamarosan találkozunk. Ha változtak a tervei, kérjük, jelezze.'})[j.event]];
 if(j.starts)lines.push(date.format(new Date(j.starts))+' (budapesti idő)');
 lines.push('Kapcsolat: '+s.address);
 return {sender:{name:s.sender,email:s.address},to:[{email}],subject,
 textContent:[s.brand,subject,...lines].join('\n\n'),
 htmlContent:'<div lang="hu" style="margin:auto;max-width:560px;background:#faf8f1;color:#172e29;font:16px/1.6 Arial,sans-serif"><div style="background:'+s.ink+';color:white;padding:22px;border-bottom:5px solid '+s.accent+'"><b>'+escape(s.brand)+'</b></div><div style="padding:24px"><h2>'+subject+'</h2>'+lines.map(x=>'<p>'+escape(x)+'</p>').join('')+'</div></div>'};
}
export async function mailAdmin(d){
 const id=uuid(d.id);
 return transaction(async c=>{
  if(!await installed(c))throw new Problem(409,'Telepítsd a 006_booking_mail.sql fájlt.');
  const p=await one(c,"SELECT b.brand,p.domain,p.details->'site'->>'ink' AS ink,p.details->'site'->>'accent' AS accent FROM cwe.projects p JOIN cwe.booking_settings b ON p.id=b.project_id WHERE p.id=$1 AND NOT p.details ? 'archivedAt' FOR UPDATE OF p",[id]);
  if(!p)throw new Problem(404,'Először mentsd a foglaló beállításait.');
  const prev=await one(c,'SELECT * FROM cwe.mail_settings WHERE project_id=$1 FOR UPDATE',[id]);
  let s=prev||{mode:'off',sender:p.brand,address:'',ink:hex(p.ink,'#103d35'),accent:hex(p.accent,'#d7b572')};
  if(d.cmd==='mailSave'){
   const mode=d.mode;
   if(!['off','test','live'].includes(mode))throw new Problem(400,'Hibás üzemmód.');
   if(mode!=='off'){
    const sender=field(d.sender,80,'Feladó'),address=(d.address?field(d.address,200,'E-mail').toLowerCase():'');
    if((address&&!valid(address))||/[\r\n<>]/.test(sender))throw new Problem(400,'Ellenőrizd a feladót.');
    if(mode==='live'&&(!ready()||!address||demo(address)||demo(p.domain)||d.confirm!==true))throw new Problem(400,'Az élesítéshez valós projekt, hitelesített feladó, szerverbeállítások és megerősítés szükséges.');
    s={sender,address,ink:hex(d.ink,s.ink),accent:hex(d.accent,s.accent)};
   }
   s=await one(c,`INSERT INTO cwe.mail_settings(project_id,mode,sender,address,ink,accent) VALUES($1,$2,$3,$4,$5,$6)
   ON CONFLICT(project_id) DO UPDATE SET mode=$2,sender=$3,address=$4,ink=$5,accent=$6 RETURNING *`,[id,mode,s.sender,s.address,s.ink,s.accent]);
   if(prev&&(mode!==prev.mode||prev.address!==s.address))await c.query("UPDATE cwe.mail_jobs SET status='skipped',code='beállításváltás',updated=now() WHERE project_id=$1 AND status IN ('queued','failed','unknown')",[id]);
  }else if(d.cmd==='mailRetry'){
   if(!ready()||s.mode!=='live'||d.confirm!==true||!await one(c,"UPDATE cwe.mail_jobs SET status='queued',updated=now(),due_at=now(),code=NULL WHERE project_id=$1 AND id=$2 AND mode='live' AND status IN ('failed','unknown') RETURNING id",[id,uuid(d.job)]))throw new Problem(409,'Nem indítható újra.');
  }else if(d.cmd!=='mailRead')throw new Problem(400,'Ismeretlen művelet.');
  const jobs=(await c.query(`SELECT id,created,updated,due_at,attempts,code,status,event,target,left(lead_id::text,8) AS ref FROM cwe.mail_jobs WHERE project_id=$1 ORDER BY updated DESC,id LIMIT 100`,[id])).rows;
  const preview=message({...s,brand:p.brand,address:s.address||'minta@example.org'},{event:'confirmed',target:'client',starts:Date.now()+86400000},'demo@example.org').textContent;
  return {settings:s,ready:!!ready()&&!demo(p.domain),preview,jobs:jobs.map(j=>({...j,title:titles[j.event],role:roles[j.target]}))};
 });
}

// Az esemény és a foglalás mindig egy tranzakcióban készül.
export async function queueEvent(c,id,lid,event,old={}){
 if(!await installed(c))return;
 const s=await one(c,"SELECT m.mode,p.domain FROM cwe.mail_settings m JOIN cwe.projects p ON p.id=m.project_id WHERE project_id=$1 FOR SHARE OF m",[id]);
 if(!s||s.mode==='off')return;
 const l=await one(c,'SELECT *, starts >= now()+interval \'24 hours\' AS early FROM cwe.booking_leads WHERE project_id=$1 AND id=$2',[id,lid]);
 await c.query(`UPDATE cwe.mail_jobs SET status='skipped',code='megváltozott',updated=now()
 WHERE lead_id=$1 AND status IN ('queued','failed') AND (event IN ('reminder','confirmed') OR $2 IN ('cancelled','done') OR (event='assign' AND $2='assign') OR (event IN ('schedule','book') AND $2='schedule'))`,[lid,event]);
 if(event==='done')return;
 const users=(await c.query('SELECT id,email,manager FROM cwe.booking_users WHERE project_id=$1 AND active AND (manager OR id=$2)',[id,l.assigned])).rows;
 for(const kind of event==='confirmed'&&l.early?[event,'reminder']:[event]){
  const seen=new Set();
  for(const role of targets[kind]){
   const list=role==='client'?[{email:l.email}]:users.filter(u=>role==='manager'?u.manager:u.id===l.assigned);
   for(const u of list){
    if(seen.has(u.email.toLowerCase()))continue;
    seen.add(u.email.toLowerCase());
    const blocked=demo(s.domain)||demo(l.email)||demo(u.email)||/\[TESZT\]/i.test(l.note)||!valid(u.email);
    const status=s.mode==='test'?'simulated':blocked?'skipped':'queued';
    await c.query(`INSERT INTO cwe.mail_jobs(project_id,lead_id,rev,event,target,user_id,starts,mode,status,due_at,code)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,CASE WHEN $4='reminder' THEN $7::timestamptz-interval '24 hours' ELSE now() END,$10) ON CONFLICT DO NOTHING`,
    [id,lid,l.rev,kind,role,u.id??null,l.starts||old.starts||null,s.mode,status,status==='skipped'?'tesztadat vagy hibás cím':null]);
   }
  }
 }
}

async function claim(project){
 return transaction(async c=>{
  const j=await one(c,`SELECT j.*,m.sender,m.address,m.mode AS current_mode,m.ink,m.accent,b.brand,p.domain,p.details ? 'archivedAt' AS archived,
    l.email,l.stage,l.assigned,l.rev AS current_rev,l.note,u.active,u.email AS staff_email,u.manager,
    j.starts<=now() AS expired,j.starts IS DISTINCT FROM l.starts AS changed
    FROM cwe.mail_jobs j JOIN cwe.mail_settings m USING(project_id)
    JOIN cwe.booking_settings b USING(project_id) JOIN cwe.projects p ON p.id=j.project_id
    JOIN cwe.booking_leads l ON l.id=j.lead_id AND l.project_id=j.project_id
    LEFT JOIN cwe.booking_users u ON u.id=j.user_id AND u.project_id=j.project_id
    WHERE ($1::uuid IS NULL OR j.project_id=$1) AND j.mode='live' AND j.status='queued' AND j.due_at<=now() ORDER BY j.due_at,j.created,j.id LIMIT 1 FOR UPDATE OF j SKIP LOCKED`,[project]);
  if(!j)return null;
  const to=j.target==='client'?j.email:j.staff_email;
  const stale=j.archived||j.current_mode!=='live'||demo(j.domain)||demo(j.email)||demo(to)||!to||!valid(to)||/\[TESZT\]/i.test(j.note)||
   (j.target!=='client'&&!j.active)||(j.target==='manager'&&!j.manager)||(j.target==='staff'&&j.assigned!==j.user_id)||
   (j.event==='cancelled'?j.stage!=='cancelled':j.expired||j.changed||['done','cancelled'].includes(j.stage))||
   (['reminder','confirmed'].includes(j.event)&&(j.stage!=='confirmed'||j.current_rev!==j.rev));
  if(stale){
   await c.query("UPDATE cwe.mail_jobs SET status='skipped',code='már nem aktuális',updated=now() WHERE id=$1",[j.id]);
   return {skip:true};
  }
  await c.query("UPDATE cwe.mail_jobs SET status='processing',attempts=attempts+1,updated=now() WHERE id=$1",[j.id]);
  return {id:j.id,attempt:j.attempts+1,body:message(j,j,to)};
 });
}
export async function drain(transport=fetch,project=null){
 const counts={processed:0,accepted:0};
 if(!ready())return {...counts,disabled:true};
 if(!project)await db().query("UPDATE cwe.mail_jobs SET status='unknown',code='megszakadt',updated=now() WHERE status='processing' AND updated<now()-interval '10 minutes'");
 const until=Date.now()+35000;
 while(counts.processed<(project?6:40)&&Date.now()<until){
  const job=await claim(project);
  if(!job)break;
  counts.processed++;
  if(job.skip)continue;
  let status='unknown',code='ellenőrizd a Brevo naplót',delay=0;
  try{
   const r=await transport('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':process.env.BREVO_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(job.body),redirect:'error',signal:AbortSignal.timeout(7000)});
   code='HTTP '+r.status;
   if(r.ok){status='sent';counts.accepted++}
   else if(r.status!==408){
    const retry=(r.status===429||r.status>=500)&&job.attempt<4;
    status=retry?'queued':'failed';
    if(retry)delay=Math.max(300*2**(job.attempt-1),Math.min(86400,Number(r.headers?.get('retry-after'))||0));
   }
  }catch{/* Bizonytalan kimenetnél nincs automatikus ismétlés. */}
  await db().query(`UPDATE cwe.mail_jobs SET status=$2,code=$3,updated=now(),due_at=CASE WHEN $4::integer>0 THEN now()+$4*interval '1 second' ELSE due_at END WHERE id=$1 AND status='processing'`,[job.id,status,code,delay]);
 }
 return counts;
}

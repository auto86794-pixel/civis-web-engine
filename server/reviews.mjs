import {invite,extended,inviteReady} from './invites.mjs';
import {unpack} from '../src/client/media.js';
import {randomBytes,createHash} from 'node:crypto';
import {db,transaction} from './database.mjs';
import {Problem,field,uuid,revision,normalizeDomain} from './records.mjs';
import {makeHash,verifyPassword} from './password.mjs';
import {routes} from '../src/client/pages.js';
import {files} from '../src/client/render.js';
const error=(msg,status=400)=>{throw new Problem(status,msg)};
const stale=()=>error('A projekt másik ablakban változott. Frissítsd az adatokat.',409);
export async function locked(c,id,rev){
  const {rows:[p]}=await c.query("SELECT id,revision,details->'site' AS plan,details#>>'{working,token}' AS token,updated_at FROM cwe.projects WHERE id=$1 AND revision=$2 AND NOT details ? 'archivedAt' FOR UPDATE",[uuid(id),revision(rev)]);
  if(!p)stale();
  if(p.plan)await c.query(`INSERT INTO cwe.design_versions(project_id,rev,theme,plan,created_at)
    SELECT id,revision,details#>>'{site,theme}',details->'site',updated_at FROM cwe.projects
    WHERE id=$1 AND NOT EXISTS(SELECT 1 FROM cwe.design_versions WHERE project_id=$1 AND rev<=$2)
    ON CONFLICT(project_id,rev) DO NOTHING`,[id,p.revision]);
  return p;
}
async function alternatives(c,id){
  return (await c.query(`SELECT DISTINCT ON(theme) id,theme,rev FROM cwe.design_versions WHERE project_id=$1 ORDER BY theme,rev DESC`,[id])).rows;
}
// During a rolling update the legacy schema must still serve protected links.
async function trackingReady(c){
  const result=await c.query(`SELECT count(*)=3 AS ready FROM pg_attribute
    WHERE attrelid='cwe.design_reviews'::regclass AND NOT attisdropped
      AND attname IN ('open_count','first_opened_at','last_opened_at')`);
  return result.rows[0].ready;
}
// Read a single consistent snapshot without creating a design version.
// The approved A/B alternative can differ from the open editor.
async function delivery(id,rev){
 const {rows:[row]}=await db().query(`SELECT p.domain,p.details->'site' AS draft,
   r.id AS review,r.decision,r.alternative,r.decided_at,v.rev,v.theme,
   CASE WHEN r.decision='approve' THEN v.plan END AS approved,
   EXISTS(SELECT 1 FROM cwe.design_versions n WHERE n.project_id=p.id AND
    (n.created_at>r.created_at OR (n.theme=v.theme AND n.rev>v.rev))) AS outdated,
   s.title,s.description,s.path,s.indexable,s.revision AS seo_revision
   FROM cwe.projects p
   LEFT JOIN LATERAL (SELECT id,decision,decided_at,chosen,created_at,versions,(to_jsonb(rr)->>'alternative')::boolean AS alternative
    FROM cwe.design_reviews rr WHERE project_id=p.id ORDER BY created_at DESC,id DESC LIMIT 1) r ON true
   LEFT JOIN cwe.design_versions v ON v.project_id=p.id AND v.id=r.chosen AND v.id=ANY(r.versions)
   LEFT JOIN cwe.pages s ON s.project_id=p.id AND s.path='/'
   WHERE p.id=$1 AND p.revision=$2 AND NOT p.details ? 'archivedAt'`,[id,revision(rev)]);
 if(!row)stale();
 const {draft,approved,domain,title,description,path,indexable,seo_revision,...review}=row;
 const accepted=!!approved&&!row.outdated;
 return {plan:accepted?approved:draft,accepted,review,seo:{domain,title,description,path,indexable,revision:seo_revision}};
}
export async function manage(data){
  const id=uuid(data?.id),cmd=data.cmd;
  if(cmd==='invite')return invite(data);
  if(cmd==='delivery')return delivery(id,data.revision);
  return transaction(async c=>{
    const p=await locked(c,id,data.revision);
    const latest=await alternatives(c,id);
    if(cmd==='load'){
      const {rows:[v]}=await c.query('SELECT plan,rev FROM cwe.design_versions WHERE project_id=$1 AND id=$2',[id,uuid(data.version)]);
      return v||stale();
    }
    if(cmd==='copy'){
      const domain=normalizeDomain(data.domain),name=field(data.name,100,'Projektnév');
      const {rows:[target]}=await c.query(`INSERT INTO cwe.projects(name,domain,status,version,details,revision)
        SELECT $2,$3,'Tervezés','0.1.0', CASE WHEN details ? 'site' THEN jsonb_build_object('site',details->'site') ELSE '{}'::jsonb END,2
        FROM cwe.projects WHERE id=$1 RETURNING id`,[id,name,domain]);
      await c.query(`INSERT INTO cwe.pages(project_id,path,title,description,indexable) SELECT $2,path,title,description,false FROM cwe.pages WHERE project_id=$1`,[id,target.id]);
      for(const v of latest)await c.query('INSERT INTO cwe.design_versions(project_id,rev,theme,plan) SELECT $1,$2,theme,plan FROM cwe.design_versions WHERE id=$3',[target.id,v.theme===p.plan?.theme?2:1,v.id]);
      return target;
    }
    if(cmd==='note')await c.query('INSERT INTO cwe.design_notes(project_id,body) VALUES($1,$2)',[id,field(data.text,2000,'Megjegyzés',true)]);
    if(cmd==='toggle')await c.query('UPDATE cwe.design_notes SET done=NOT done WHERE project_id=$1 AND id=$2',[id,uuid(data.note)]);
    if(cmd==='revoke')await c.query("UPDATE cwe.design_reviews SET revoked=true,passhash='' WHERE project_id=$1 AND id=$2",[id,uuid(data.review)]);
    let created;
    if(cmd==='share'){
      if(!['A','B','AB'].includes(data.choice)||![1,7,14,30].includes(data.days))error('Ellenőrizd a megosztás beállításait.');
      const ids=latest.filter(v=>data.choice.includes(v.theme)).map(v=>v.id);
      if(ids.length!==data.choice.length||ids.join()!==data.versions?.join?.())stale();
      const password=randomBytes(15).toString('base64url');
      const {rows:[row]}=await c.query(`INSERT INTO cwe.design_reviews(project_id,versions,passhash,expires_at)
        VALUES($1,$2::uuid[],$3,now()+$4::integer*interval '1 day') RETURNING id`,[id,ids,await makeHash(password),data.days]);
      created={id:row.id,password};
    }
    const versions=(await c.query('SELECT id,rev,theme,created_at FROM cwe.design_versions WHERE project_id=$1 ORDER BY rev DESC',[id])).rows;
    const notes=(await c.query('SELECT id,body,done FROM cwe.design_notes WHERE project_id=$1 ORDER BY created_at DESC',[id])).rows;
    const metrics=await trackingReady(c)?'open_count,first_opened_at,last_opened_at,':'';
    const plus=await extended(c);
    const extra=plus?'alternative,invite_state,invite_at,':'';
    const reviews=(await c.query(`SELECT id,versions,created_at,${extra}${metrics}expires_at,revoked,expires_at<=now() AS expired,decision,feedback,chosen,decided_at FROM cwe.design_reviews WHERE project_id=$1 ORDER BY created_at DESC`,[id])).rows;
    return {created,versions,latest,notes,reviews,plus,canSend:plus&&inviteReady()};
  });
}
const denied=()=>error('A link vagy a jelszó hibás, lejárt vagy visszavonták.',403);
export async function guest(data,ip){
  const id=uuid(data?.id);
  if(typeof data.password!=='string'||data.password.length>128)denied();
  const c=db();
  const {rows:[r]}=await c.query("SELECT passhash FROM cwe.design_reviews WHERE id=$1 AND NOT revoked AND expires_at>now() AND project_id IN (SELECT id FROM cwe.projects WHERE NOT details ? 'archivedAt')",[id]);
  if(!r)denied();
  const bucket='review-'+createHash('sha256').update(id+'|'+ip).digest('hex');
  const attempt=await c.query(`INSERT INTO cwe.login_limits AS l(bucket,expires_at) VALUES($1,now()+interval '10 minutes')
    ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN l.expires_at<=now() THEN 1 ELSE l.attempts+1 END,
    expires_at=CASE WHEN l.expires_at<=now() THEN excluded.expires_at ELSE l.expires_at END
    WHERE l.expires_at<=now() OR l.attempts<8 RETURNING attempts`,[bucket]);
  if(!attempt.rows.length)error('Túl sok próbálkozás. Várj tíz percet.',429);
  if(!await verifyPassword(data.password,r.passhash))denied();
  await c.query('DELETE FROM cwe.login_limits WHERE bucket=$1',[bucket]);
  const {rows:versions}=await c.query(`SELECT v.id,v.theme,v.rev,r.decision,(to_jsonb(r)->>'alternative')::boolean AS alternative,r.chosen,r.expires_at,r.decided_at,
    v.plan->>'brand' AS brand,v.plan->>'title' AS headline
    FROM cwe.design_reviews r JOIN cwe.design_versions v ON v.project_id=r.project_id AND v.id=ANY(r.versions)
    WHERE r.id=$1 AND r.project_id IN (SELECT id FROM cwe.projects WHERE NOT details ? 'archivedAt') AND NOT r.revoked AND r.expires_at>now() ORDER BY v.theme`,[id]);
  if(!versions.length)denied();
  const chosen=versions.find(v=>v.id===(data.version||versions[0].id));
  if(!chosen)denied();
  if(data.cmd==='decide'){
    const alternative=data.decision==='alternative';
    if(alternative&&!await extended(c))error('A stúdiónak frissítenie kell a bemutatót.',409);
    if(!data.version||!['approve','changes','alternative'].includes(data.decision))error('Válassz műveletet.');
    const text=data.decision==='changes'||data.feedback?.trim()?field(data.feedback,2000,'Visszajelzés',true):'';
    const result=await c.query(`UPDATE cwe.design_reviews SET ${alternative?'alternative=true,':''}decision=$2,chosen=$3,feedback=$4,decided_at=now()
      WHERE id=$1 AND project_id IN (SELECT id FROM cwe.projects WHERE NOT details ? 'archivedAt') AND $3::uuid=ANY(versions) AND decision IS NULL AND expires_at>now() AND NOT revoked RETURNING id,decided_at`,[id,alternative?'changes':data.decision,chosen.id,text]);
    if(!result.rows.length)error('A link lejárt vagy már érkezett válasz.',409);
    return {ok:true,decided_at:result.rows[0].decided_at};
  }
  const {rows:[v]}=await c.query(`SELECT v.plan FROM cwe.design_versions v JOIN cwe.design_reviews r ON v.project_id=r.project_id
    AND v.id=ANY(r.versions) WHERE r.id=$1 AND r.project_id IN (SELECT id FROM cwe.projects WHERE NOT details ? 'archivedAt') AND v.id=$2 AND NOT r.revoked AND r.expires_at>now()`,[id,chosen.id]);
  if(!v)denied();
  const plan=unpack(v.plan);
  const page=files(plan,{},true,typeof data.route==='string'?data.route:'');
  // The initial password submission has no target version. Browsing uses explicit IDs.
  if(!data.version&&!data.route&&!data.cmd&&await trackingReady(c)){
    const counted=await c.query(`UPDATE cwe.design_reviews SET open_count=open_count+1,
      first_opened_at=coalesce(first_opened_at,statement_timestamp()),
      last_opened_at=greatest(last_opened_at,statement_timestamp())
      WHERE id=$1 AND NOT revoked AND expires_at>now() RETURNING id`,[id]);
    if(!counted.rows.length)denied();
  }
  return {versions,selected:chosen.id,pages:['Főoldal',...routes(plan).map(p=>p.title)],html:page['index.html'],css:page['style.css']};
}

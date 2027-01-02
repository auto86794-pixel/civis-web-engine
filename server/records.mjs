import {pack} from '../src/client/media.js';
import { validate } from '../src/client/site.js';
function checkedSite(site){
  try {return pack(validate(site))} catch {fail('Hibás weboldalterv.')}
}
import {locked} from './reviews.mjs';
export {field,uuid,revision};
// A draft has its own optimistic token. It never advances the project's design revision.
export async function workingCopy(data){
 const id=uuid(data?.id),rev=revision(data.revision);
 const filter="id=$1 AND revision=$2 AND NOT details ? 'archivedAt'";
 if(data.cmd==='read'){
   const {rows:[row]}=await db().query("SELECT details->'working' AS draft FROM cwe.projects WHERE "+filter,[id,rev]);
   if(!row)throw new Problem(409,'A projekt megváltozott. Frissítsd a munkateret.');
   return row;
 }
 const previous=data.token?uuid(data.token):'';
 if(!['store','drop'].includes(data.cmd)||(!previous&&data.cmd==='drop'))fail('Érvénytelen vázlatművelet.');
 const args=[id,rev,previous];
 let value="details - 'working'";
 const token=randomUUID();
 if(data.cmd==='store'){
   value="jsonb_set(details,'{working}',jsonb_build_object('token',$4::text,'savedAt',now(),'plan',$5::jsonb))";
   args.push(token,JSON.stringify(checkedSite(data.site)));
 }
 const result=await db().query("UPDATE cwe.projects SET details="+value+" WHERE "+filter+
   " AND coalesce(details#>>'{working,token}','')=$3 RETURNING details#>>'{working,savedAt}' AS stamp",args);
 if(!result.rows.length)throw new Problem(409,'A vázlat vagy a projekt máshol megváltozott. A felhőpéldányt megőriztük.');
 return {token:data.cmd==='store'?token:null,savedAt:result.rows[0].stamp};
}
export async function archiveProject(data){
 if(typeof data?.archived!=='boolean')fail('Válassz archiválást vagy visszaállítást.');
 return changed(await db().query(`UPDATE cwe.projects SET details=CASE WHEN $3::boolean THEN
    jsonb_set(details,'{archivedAt}',to_jsonb(now())) ELSE details - 'archivedAt' END,
    revision=revision+1,updated_at=now() WHERE id=$1 AND revision=$2 AND (details ? 'archivedAt')<>$3 RETURNING id`,
    [uuid(data.id),revision(data.revision),data.archived]));
}
export async function saveSite(data){
  const site=checkedSite(data?.site);
  if(site.booking&&!site.booking.endsWith('?p='+uuid(data.id)))fail('Másik projekt foglalója. Kapcsold ki, majd be a foglalási gombot.');
  return transaction(async c=>{
    const p=await locked(c,data.id,data.revision);
    if((p.token||'')!==(data.token||''))throw new Problem(409,'A felhővázlat megváltozott. Frissítsd a projektet.');
    const saved=changed(await c.query(
      "UPDATE cwe.projects SET details=jsonb_set(details - 'working' - 'pipeline' - 'readyFor','{site}',$1::jsonb),revision=revision+1,updated_at=now() WHERE id=$2 AND revision=$3 RETURNING id",
      [JSON.stringify(site),p.id,p.revision]));
    await c.query("INSERT INTO cwe.design_versions(project_id,rev,theme,plan) SELECT id,revision,details#>>'{site,theme}',details->'site' FROM cwe.projects WHERE id=$1",[p.id]);
    return saved;
  });
}
import { randomUUID } from 'node:crypto';
import { domainToASCII } from 'node:url';
import { db, transaction } from './database.mjs';

export class Problem extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = message => { throw new Problem(400, message); };
const phases = ['Tervezés', 'Fejlesztés', 'Tesztelés', 'Átadva'];

function field(value, max, label, multiline = false) {
  if (typeof value !== 'string') fail('Hiányzó mező: ' + label);
  const clean = value.trim().normalize('NFC');
  if (!clean || clean.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(clean)
    || (!multiline && /[\r\n\t]/.test(clean))) fail('Hibás vagy túl hosszú mező: ' + label);
  return clean;
}
function uuid(id) {
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) fail('Érvénytelen azonosító.');
  return id.toLowerCase();
}
function revision(v) {
  if (!Number.isSafeInteger(v) || v < 1 || v > 2147483646) fail('Érvénytelen módosítási sorszám.');
  return v;
}
export function normalizeDomain(value) {
  const name = field(value, 300, 'Domain').replace(/^https?:\/\//i, '').replace(/\/$/, '').replace(/\.$/, '');
  const invalid = 'Teljes domainnevet adj meg, útvonal nélkül. Például pelda.hu';
  if (/[\s\\/:@?#%]/u.test(name)) fail(invalid);
  const ascii = domainToASCII(name).toLowerCase();
  const labels = ascii.split('.');
  if (ascii.length > 253 || labels.length < 2 || labels.some(part => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))
    || !/^(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/.test(labels.at(-1))) fail(invalid);
  return ascii;
}
export function normalizePath(value) {
  let path = field(value, 500, 'Útvonal');
  if (!path.startsWith('/')) path = '/' + path;
  const invalid = 'Relatív útvonalat adj meg, például /kapcsolat. Szóköz, paraméter és horgonylink nélkül.';
  if (path.length > 500 || /[\\?#\s]|\/\/|%(?:2f|5c)/i.test(path)) fail(invalid);
  let decoded;
  try { decoded = decodeURIComponent(path); } catch { fail(invalid); }
  if (/[\u0000-\u001f\u007f\\?#]/u.test(decoded) || decoded.split('/').some(s => s === '.' || s === '..')) fail(invalid);
  return path;
}
export function projectDetails(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('Hibás projektadatok.');
  const result = {};
  const limits = {"clientName": 150, "company": 150, "email": 254, "phone": 60, "hosting": 200, "brand": 1000, "requirements": 4000, "startDate": 10, "dueDate": 10, "handover": 2000};
  for (const [key,max] of Object.entries(limits)) {
    const value = input[key] ?? '';
    if (typeof value !== 'string') fail('Hibás projektadat.');
    result[key] = value.trim() ? field(value,max,key,true) : '';
  }
  for (const key of ['startDate','dueDate']) {
    const v=result[key];
    if(v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || !Number.isFinite(Date.parse(v)) || new Date(v).toISOString().slice(0,10)!==v)) fail('Érvénytelen dátum.');
  }
  if(result.startDate && result.dueDate && result.startDate>result.dueDate) fail('Az átadás nem előzheti meg az indulást.');
  if(input.pipeline){
    if(!['lead','ready'].includes(input.pipeline))fail('Hibás ügyfélállapot.');
    result.pipeline=input.pipeline;
  }
  if(input.sentReview)result.sentReview=uuid(input.sentReview);
  if(input.pipeline==='ready'&&input.readyFor)result.readyFor=uuid(input.readyFor);
  if(input.site!==undefined)result.site=checkedSite(input.site);
  return result;
}
export function projectData(item) {
  if (!item || !phases.includes(item.status)) fail('Válassz projektállapotot.');
  return { name: field(item.name, 100, 'Projektnév'), domain: normalizeDomain(item.domain),
    version: field(item.version, 48, 'Verzió'), status: item.status, details: projectDetails(item.details) };
}
export function pageData(item) {
  if (typeof item?.indexable !== 'boolean') fail('Hiányzó indexelési beállítás.');
  return { project: uuid(item.project), path: normalizePath(item.path), title: field(item.title, 250, 'SEO-cím'),
    description: field(item.description, 1500, 'Meta leírás', true), indexable: item.indexable };
}

export async function readPhoto(data){
  const result=await db().query("SELECT COALESCE(details #>> '{site,photo}','') AS photo, (details->'site') - 'photo' AS plan FROM cwe.projects WHERE id=$1 AND revision=$2",
    [uuid(data?.id),revision(data?.revision)]);
  if(!result.rows[0]?.plan)throw new Problem(409,'A terv megváltozott. Frissítsd az adatokat.');
  return result.rows[0];
}
// Only the latest presentation represents the current review round.
export async function readProgress(){
 const result=await db().query(`WITH latest AS (
   SELECT DISTINCT ON(project_id) project_id,id,created_at,versions,chosen,decision,feedback,decided_at,revoked,expires_at,
     (to_jsonb(r)->>'first_opened_at') IS NOT NULL AS opened,
     (to_jsonb(r)->>'alternative')::boolean AS alternative,to_jsonb(r)->>'invite_state' AS invite_state
   FROM cwe.design_reviews r ORDER BY project_id,created_at DESC,id DESC
 )
 SELECT r.project_id AS project,r.id,r.decision,r.feedback,r.decided_at,r.revoked,r.expires_at<=now() AS expired,r.opened,r.alternative,r.invite_state,
   v.theme,v.rev,
   EXISTS(SELECT 1 FROM cwe.design_versions newer WHERE newer.project_id=r.project_id AND
     (newer.created_at>r.created_at OR (newer.theme=v.theme AND newer.rev>v.rev))) AS stale
 FROM latest r LEFT JOIN cwe.design_versions v ON v.project_id=r.project_id AND v.id=r.chosen`);
 return result.rows;
}
export async function readWorkspace() {
  // Egyetlen SQL-utasítás biztosít konzisztens pillanatképet a kis, egyszemélyes munkatérben.
  const result = await db().query(
    'SELECT COALESCE((SELECT json_agg(p ORDER BY p."updatedAt" DESC, p.id) FROM ' +
    `(SELECT id, name, domain, version, status, (details ? 'working') AS "hasDraft", (details - 'working') #- '{site,photo}' #- '{site,blocks}' #- '{site,gallery}' #- '{site,logo}' #- '{site,share}' #- '{site,favicon}' #- '{site,subpages}' #- '{site,pool}' #- '{site,media}' #- '{site,opening}' AS details,
      (details ? 'site') AS "hasPhoto", revision, updated_at AS "updatedAt" FROM cwe.projects) p)` + ', \'[]\') AS projects, ' +
    'COALESCE((SELECT json_agg(s ORDER BY s."updatedAt" DESC, s.id) FROM ' +
    '(SELECT id, project_id AS project, path, title, description, indexable, revision, updated_at AS "updatedAt" FROM cwe.pages) s), \'[]\') AS pages');
  return result.rows[0];
}

function changed(result) {
  if (!result.rowCount) throw new Problem(409, 'Egy másik ablakban változott ez a rekord. Frissítsd az adatokat, majd nyisd meg újra.');
  return { id: result.rows[0].id };
}
export async function saveProject(data) {
  const p = projectData(data);
  const args = [p.name, p.domain, p.version, p.status, JSON.stringify(p.details)];
  if (!data.id) return changed(await db().query(
    'INSERT INTO cwe.projects(name,domain,version,status,details) VALUES ($1,$2,$3,$4,$5::jsonb) RETURNING id', args));
  return changed(await db().query(
    "UPDATE cwe.projects SET name=$1, domain=$2, version=$3, status=$4, details=($5::jsonb - 'site') || (CASE WHEN details ? 'working' THEN jsonb_build_object('working',details->'working') ELSE '{}'::jsonb END) || (CASE WHEN details ? 'site' THEN jsonb_build_object('site',details->'site') ELSE '{}'::jsonb END), revision=revision+1, updated_at=now() WHERE id=$6 AND revision=$7 AND NOT details ? 'archivedAt' RETURNING id",
    [...args, uuid(data.id), revision(data.revision)]));
}
export async function savePage(data) {
  const p = pageData(data);
  const args = [p.project,p.path,p.title,p.description,p.indexable];
  return transaction(async client => {
    const active=await client.query("SELECT id FROM cwe.projects WHERE id=$1 AND NOT details ? 'archivedAt' FOR UPDATE",[p.project]);
    if(!active.rows.length)throw new Problem(409,'A projekt nem aktív.');
    const saved = data.id
      ? changed(await client.query('UPDATE cwe.pages SET path=$2, title=$3, description=$4, indexable=$5, revision=revision+1, updated_at=now() WHERE project_id=$1 AND id=$6 AND revision=$7 RETURNING id',
          [...args, uuid(data.id), revision(data.revision)]))
      : changed(await client.query('INSERT INTO cwe.pages(project_id,path,title,description,indexable) VALUES ($1,$2,$3,$4,$5) RETURNING id', args));
    await client.query('UPDATE cwe.projects SET updated_at=now() WHERE id=$1', [p.project]);
    return saved;
  });
}

export function prepareImport(input) {
  if (!Array.isArray(input?.projects) || !Array.isArray(input?.pages) || !input.projects.length)
    fail('A fájl nem tartalmaz betölthető Cívis-projektet.');
  const ids = new Map(), domains = new Set(), paths = new Set();
  const projects = input.projects.map(item => {
    const data = projectData(item);
    if(data.details.site)delete data.details.site.booking;
    if(item.details?.archivedAt)data.details.archivedAt=new Date().toISOString();
    delete data.details.sentReview;
    delete data.details.readyFor;
    const old = uuid(item.id);
    if (ids.has(old) || domains.has(data.domain)) fail('Ismétlődő projekt vagy domain van a mentésben.');
    domains.add(data.domain);
    ids.set(old, randomUUID());
    return { ...data, id: ids.get(old) };
  });
  const pages = input.pages.map(item => {
    const data = pageData(item);
    const ref = ids.get(data.project);
    if (!ref) fail('A mentésben egy oldalhoz hiányzik a projekt.');
    const key = ref + data.path;
    if (paths.has(key)) fail('Egy projekten belül többször szerepel ugyanaz az útvonal.');
    paths.add(key);
    return { ...data, project: ref };
  });
  return { projects, pages };
}

export async function importData(input) {
  const data = prepareImport(input);
  return transaction(async client => {
    await client.query('INSERT INTO cwe.projects(id,name,domain,version,status,details) SELECT id,name,domain,version,status,details FROM jsonb_to_recordset($1::jsonb) AS p(id uuid,name text,domain text,version text,status text,details jsonb)', [JSON.stringify(data.projects)]);
    if (data.pages.length) await client.query('INSERT INTO cwe.pages(project_id,path,title,description,indexable) SELECT project,path,title,description,indexable FROM jsonb_to_recordset($1::jsonb) AS p(project uuid,path text,title text,description text,indexable boolean)', [JSON.stringify(data.pages)]);
    return { addedProjects: data.projects.length, addedPages: data.pages.length, firstProjectId:(data.projects.find(p=>!p.details.archivedAt)||data.projects[0]).id };
  });
}

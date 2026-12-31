import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {db} from '../server/database.mjs';
import {saveProject,saveSite,savePage,archiveProject,readWorkspace,workingCopy} from '../server/records.mjs';
import {manage,guest} from '../server/reviews.mjs';
import {makeHash} from '../server/password.mjs';
import {sample} from '../src/client/site.js';
import engine from '../api/engine.js';
import {draftSession} from '../src/client/drafts.js';

test('3.0 • Projekt, vázlat és archívum',async t=>{
 const pg=new PGlite();
 t.after(()=>pg.close());
 delete process.env.VERCEL;
 process.env.DATABASE_URL='postgres://localhost/demo';
 process.env.CIVIS_ADMIN_HASH=await makeHash('temporary-test-only-34321');
 for(const name of ['001_civis_web_engine','002_project_details','003_reviews','004_review_opens'])await pg.exec(readFileSync('sql/'+name+'.sql','utf8'));
 db().query=async(q,a)=>{const r=await pg.query(q,a);return {...r,rowCount:r.rows.length}};
 db().connect=async()=>({query:db().query,release(){}});
 const proj={name:'Teszt',domain:'minta.hu',status:'Tervezés',version:'1',details:{}};
 const {id}=await saveProject(proj);
 await saveSite({id,revision:1,site:sample(true)});
 const args={id,revision:2};
 const list=await manage({...args,cmd:'list'}),version=list.latest[0].id;
 const auth=(await manage({...args,cmd:'share',choice:'A',versions:[version],days:7})).created;
 await guest({...auth,cmd:'decide',version,decision:'approve'},'local');
 const work={...args,cmd:'store',site:{...sample(true),brand:'Belső vázlat'}};
 const first=await workingCopy(work);
 await t.test('Csak bejelentkezett admin kezelhet vázlatot és archívumot',async()=>{
   for(const action of ['working','archive','manage','site','read','progress','photo','project','page','import']){
     const res={setHeader(){},end(s){this.payload=JSON.parse(s)}};
     await engine({headers:{host:'test.example',origin:'https://test.example','content-type':'application/json','x-civis':'1'},method:'POST',body:{action,data:{...args,...auth}}},res);
     assert.equal(res.statusCode,401);assert(!res.payload.projects);
   }
 });
 await t.test('A vázlat nem kerül a megosztásba, az átadásba vagy a listába',async()=>{
   const state=await readWorkspace();
   assert(state.projects[0].hasDraft);assert.equal(state.projects[0].revision,2);
   assert(!JSON.stringify(state).includes('Belső vázlat'));
   assert(!JSON.stringify(await guest(auth,'local')).includes('Belső vázlat'));
   const approved=await manage({...args,cmd:'delivery'});
   assert(approved.accepted);assert.equal(approved.plan.brand,'PénzRadar');
   assert.equal((await manage({...args,cmd:'list'})).versions.length,1);
 });
 await t.test('Ütközéskor a másik fül nem írhatja át a vázlatot',async()=>{
   await assert.rejects(workingCopy(work),{status:409});
   await assert.rejects(saveSite(work),{status:409});
   const newer=await workingCopy({...work,token:first.token});
   assert.notEqual(newer.token,first.token);
   await assert.rejects(workingCopy({...args,cmd:'drop',token:first.token}),{status:409});
   await assert.rejects(workingCopy({...work,token:newer.token,site:{}}),{status:400});
 });
 await t.test('Projektmódosítás és archiválás megőrzi a vázlatot, az archívum zárolt',async()=>{
   await saveProject({...proj,...args,name:'Új név'});
   await archiveProject({id,revision:3,archived:true});
   const archived={id,revision:4};
   assert((await readWorkspace()).projects[0].details.archivedAt);
   await assert.rejects(guest(auth,'local'),{status:403});
   await assert.rejects(workingCopy({...archived,cmd:'read'}),{status:409});
   await assert.rejects(saveProject({...proj,...archived}),{status:409});
   await assert.rejects(savePage({project:id,title:'Cím',description:'Teszt',indexable:false,path:'/'}),{status:409});
   await assert.rejects(manage({...archived,cmd:'delivery'}),{status:409});
   await assert.rejects(manage({...archived,cmd:'list'}),{status:409});
   await assert.rejects(archiveProject({...args,archived:false}),{status:409});
   await archiveProject({...archived,archived:false});
   assert((await guest(auth,'local')).html.includes('PénzRadar'));
   assert((await manage({id,revision:5,cmd:'delivery'})).accepted);
 });
 await t.test('Elvetés és kézi mentés csak a megfelelő vázlatot törli',async()=>{
   const restored={id,revision:5};
   const {draft}=await workingCopy({...restored,cmd:'read'});
   assert.equal(draft.plan.brand,'Belső vázlat');
   await workingCopy({...restored,cmd:'drop',token:draft.token});
   assert.equal((await workingCopy({...restored,cmd:'read'})).draft,null);
   const next=await workingCopy({...work,...restored});
   await saveSite({...restored,token:next.token,site:draft.plan});
   const project=(await readWorkspace()).projects[0];
   assert.equal(project.revision,6);assert(!project.hasDraft);
   assert.equal(project.details.site.brand,'Belső vázlat');
   assert(!(await manage({id,revision:6,cmd:'delivery'})).accepted);
 });
});
test('Automatikus mentés és kézi mentés sorrendje',async()=>{
 let done;
 const session=draftSession({id:'minta',revision:2},()=>new Promise(resolve=>done=resolve),()=>sample(true),()=>{});
 session.change();session.retry();assert(session.writing);
 const saving=session.beforeSave();
 done({token:'sajat',savedAt:new Date()});
 assert.equal(await saving,'sajat');assert(session.safe);session.close();
});

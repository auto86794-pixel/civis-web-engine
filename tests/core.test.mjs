import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { makeHash, validHash, verifyPassword } from '../server/password.mjs';
import { readToken, setCookie } from '../server/session.mjs';
import { normalizePath, normalizeDomain, prepareImport, pageData, projectData } from '../server/records.mjs';
import { connectionOptions } from '../server/database.mjs';
import engine from '../api/engine.js';

const project = { id: randomUUID(), name: 'Saját weboldal', domain: 'pelda.hu', status: 'Tervezés', version: '0.1.0' };
const page = { project: project.id, path: '/', title: 'Cím', description: 'Leírás', indexable: false };

test('A hash sózott, a jelszó érzékeny a pontos karakterekre', async () => {
  const pw = 'Jelszó-' + randomUUID();
  const hash = await makeHash(pw);
  assert(validHash(hash));
  assert.notEqual(hash, await makeHash(pw));
  assert(await verifyPassword(pw,hash));
  assert(!await verifyPassword(pw + '-',hash));
  assert(!await verifyPassword(pw,hash.slice(1)));
  await assert.rejects(makeHash('rövid'));
});
test('Az éles süti biztonsági jelzői és a törlés', () => {
  let cookie;
  const res = {setHeader(k,v){if(k === 'Set-Cookie') cookie=v;}};
  const token='c'.repeat(64);
  setCookie(res,token,false);
  for (const s of ['__Host-cwe=','SameSite=Strict','Secure','HttpOnly','Path=/','Max-Age=28800']) assert(cookie.includes(s));
  assert.equal(token,readToken('egyeb=a; ' + cookie,false));
  assert.equal(null,readToken('cwe_dev='+token,false));
  setCookie(res,null,false);
  assert(cookie.includes('Max-Age=0'));
});
test('A távoli PostgreSQL-csatlakozás ellenőrzi a tanúsítványt',()=>{
  const opt = connectionOptions('postgres://test:dummy@db.example.org/test?sslmode=no-verify');
  assert.equal(opt.ssl.rejectUnauthorized,true);
  assert(!opt.connectionString.includes('no-verify'));
});
test('Domain normalizálása, útvonal és az azonosító adatok tiltása',()=>{
  assert.equal(normalizeDomain('HTTPS://PELDA.HU/'),'pelda.hu');
  assert.match(normalizeDomain('cívis.hu'),/^xn--/);
  for(const name of ['hibas', '', 'user@pelda.hu','pelda.hu/ut','pelda.hu:81','127.0.0.1']) assert.throws(()=>normalizeDomain(name));
});
test('Útvonalak, ékezetes címek és noindex',()=>{
  assert.equal(normalizePath('érték/'),'/érték/');
  assert.equal(pageData(page).indexable,false);
  for(const p of ['//idegen.hu', '/a/../b','/%2e%2e/b', '/a?query=1','https://pelda.hu', '/a#b','/a b']) assert.throws(()=>normalizePath(p));
  assert.throws(()=>pageData({...page,indexable:'false'}));
  assert.throws(()=>projectData({...project,status:'nincs'}));
});
test('Az 1.0.0 mentésben az oldalak a helyes új projekthez kapcsolódnak',()=>{
  const data = prepareImport({projects:[project],pages:[page]});
  assert.notEqual(data.projects[0].id,project.id);
  assert.equal(data.pages[0].project,data.projects[0].id);
  assert.equal(data.pages[0].indexable,false);
});
test('Hiányos és ütköző mentések elutasítása',()=>{
  assert.throws(()=>prepareImport({projects:[project],pages:[{...page,project:randomUUID()}]}));
  assert.throws(()=>prepareImport({projects:[project],pages:[page,page]}));
  assert.throws(()=>prepareImport({projects:[project,{...project,id:randomUUID()}],pages:[]}));
});
test('Az API hiányzó konfiguráció esetén zárva marad, és idegen eredetet nem fogad el', async()=>{
  const old=process.env.CIVIS_ADMIN_HASH;
  delete process.env.CIVIS_ADMIN_HASH;
  try {
    const headers={host:'test.example',origin:'https://test.example','content-type':'application/json','x-civis':'1'};
    const res={setHeader(){},end(s){this.payload=JSON.parse(s);}};
    await engine({headers,method:'POST',body:{action:'read'}},res);
    assert.equal(res.statusCode,503);
    assert(!res.payload.projects);
    await engine({headers:{...headers,origin:'https://masik.example'},method:'POST',body:{action:'project'}},res);
    assert.equal(res.statusCode,403);
    await engine({headers,method:'GET'},res);
    assert.equal(res.statusCode,405);
  } finally { if(old !== undefined) process.env.CIVIS_ADMIN_HASH=old; }
});

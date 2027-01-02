import {covers} from '../server/covers.mjs';
import {mediaLibrary} from '../server/mediaLibrary.mjs';
import {createTemplate} from '../server/template.mjs';
import {library} from '../server/library.mjs';
import {mailAdmin} from '../server/mail.mjs';
import {booking,provision} from '../server/booking.mjs';
import {guest,manage} from '../server/reviews.mjs';
import { validHash } from '../server/password.mjs';
import { readToken, setCookie, login, authorize, logout } from '../server/session.mjs';
import { Problem, workingCopy, archiveProject, readProgress, readPhoto, saveSite, readWorkspace, savePage, saveProject, importData } from '../server/records.mjs';

const maxBody = 3 * 1024 * 1024;
const badJSON = () => new Problem(400, 'Érvénytelen JSON-adat.');
async function readBody(req) {
  const tooLarge = () => new Problem(413, 'A kérés nagyobb 3 MB-nál. Bontsd kisebb részekre a mentést.');
  if (Number(req.headers['content-length']) > maxBody) throw tooLarge();
  try {
    let raw = req.body;
    if (raw === undefined) {
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > maxBody) throw tooLarge();
        chunks.push(chunk);
      }
      raw = Buffer.concat(chunks).toString('utf8');
    }
    if (Buffer.isBuffer(raw)) raw = raw.toString('utf8');
    if (typeof raw !== 'string') raw = JSON.stringify(raw);
    if (Buffer.byteLength(raw) > maxBody) throw tooLarge();
    const data = JSON.parse(raw);
    if (!data || Array.isArray(data) || typeof data.action !== 'string') throw badJSON();
    return data;
  } catch (e) {
    if (e instanceof Problem) throw e;
    throw badJSON();
  }
}

function sameOrigin(req, local) {
  const expected = (local ? 'http://' : 'https://') + req.headers.host;
  if (req.headers.origin !== expected || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
      || req.headers['x-civis'] !== '1' || !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || ''))
    throw new Problem(403, 'A kérés csak a saját kezelőfelületről indítható.');
}

export default async function engine(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  function send(status, value) {
    res.statusCode = status;
    res.end(JSON.stringify(value));
  }
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      throw new Problem(405, 'Csak POST kérés engedélyezett.');
    }
    const local = !process.env.VERCEL && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(req.headers.host || '');
    sameOrigin(req, local);
    const { action, data } = await readBody(req);
    if (!process.env.DATABASE_URL || !validHash(process.env.CIVIS_ADMIN_HASH))
      throw new Problem(503, 'A belépés még nincs beállítva. Ellenőrizd a DATABASE_URL és a CIVIS_ADMIN_HASH szerverváltozókat.');
    if(action==='booking')return send(200,await booking(data,req,res,local));
    if(action==='guest')return send(200,await guest(data,process.env.VERCEL?String(req.headers['x-vercel-forwarded-for']||'shared').split(',')[0]:req.socket.remoteAddress));
    const token = readToken(req.headers.cookie, local);
    if (action === 'session' && !token) return send(200, { signedIn: false });
    if (action === 'login') {
      const ip = process.env.VERCEL ? String(req.headers['x-vercel-forwarded-for'] || 'shared').split(',')[0].trim() : req.socket.remoteAddress;
      const session = await login(data?.password, ip || 'shared');
      setCookie(res, session.token, local);
      return send(200, { expiresAt: session.expiresAt });
    }
    if (action === 'logout') {
      await logout(token);
      setCookie(res, null, local);
      return send(200, { signedOut: true });
    }
    const expiresAt = await authorize(token);
    switch (action) {
      case 'mailAdmin':return send(200,await mailAdmin(data));
      case 'provision':return send(200,await provision(data));
      case 'working': return send(200,await workingCopy(data));
      case 'archive': return send(200,await archiveProject(data));
      case 'progress': return send(200,await readProgress());
      case 'library':return send(200,await library(data));
      case 'covers':return send(200,await covers(data));
      case 'mediaLibrary':return send(200,await mediaLibrary(data));
      case 'manage': return send(200,await manage(data));
      case 'session':
      case 'read': return send(200, { ...await readWorkspace(), expiresAt, serverTime: Date.now() });
      case 'photo': return send(200, await readPhoto(data));
      case 'site': return send(200, await saveSite(data));
      case 'project': return send(200, await saveProject(data));
      case 'page': return send(200, await savePage(data));
      case 'template':return send(200,await createTemplate(data));
      case 'import': return send(200, await importData(data));
      default: throw new Problem(400, 'Ismeretlen művelet.');
    }
  } catch (err) {
    if (err instanceof Problem) return send(err.status, { error: err.message });
    if (err.code === '23505') return send(409, { error: err.constraint === 'projects_domain_key'
      ? 'Ezzel a domainnel már létezik projekt. A művelet nem írt felül adatot.'
      : 'Ez az útvonal már szerepel a projektben. Nyisd meg szerkesztésre a meglévő oldalt.' });
    if (err.code === '23503') return send(409, { error: 'A kapcsolódó projekt nem található. Frissítsd az adatokat.' });
    if (['42P01','3F000'].includes(err.code)) return send(503, { error: 'Hiányzik az adatbázisséma. Futtasd a csomaghoz tartozó SQL-t az új adatbázison.' });
    console.error('CWE kérés sikertelen', /^[A-Z0-9_]{3,30}$/.test(err.code || '') ? err.code : 'SERVER');
    return send(503, { error: 'A szerver nem tudta megerősíteni a műveletet. Ellenőrizd a kapcsolatot és frissítsd az adatokat.' });
  }
}

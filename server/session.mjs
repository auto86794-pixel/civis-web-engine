import { createHash, createHmac, randomBytes } from 'node:crypto';
import { db } from './database.mjs';
import { verifyPassword } from './password.mjs';
import { Problem } from './records.mjs';

const lifetime = 8 * 60 * 60;
const digest = value => createHash('sha256').update(value).digest('hex');
export const cookieName = local => local ? 'cwe_dev' : '__Host-cwe';
export function readToken(raw, local) {
  const entry = String(raw ?? '').split(';').map(x => x.trim()).find(s => s.startsWith(cookieName(local) + '='));
  const value = entry?.slice(cookieName(local).length + 1);
  return value && /^[a-f0-9]{64}$/.test(value) ? value : null;
}
export function setCookie(res, token, local) {
  res.setHeader('Set-Cookie', cookieName(local) + '=' + (token || '') + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
    (token ? lifetime : 0) + (local ? '' : '; Secure'));
}

export async function reserve(bucket, max) {
  const { rows } = await db().query(
    "INSERT INTO cwe.login_limits AS l(bucket,expires_at) VALUES ($1,now()+interval '15 minutes') " +
    "ON CONFLICT (bucket) DO UPDATE SET attempts=CASE WHEN l.expires_at <= now() THEN 1 ELSE l.attempts+1 END, " +
    "expires_at=CASE WHEN l.expires_at <= now() THEN excluded.expires_at ELSE l.expires_at END " +
    "WHERE l.expires_at <= now() OR l.attempts < $2 RETURNING attempts", [bucket, max]);
  if (!rows.length) throw new Problem(429, 'Túl sok belépési kísérlet. Legfeljebb 15 perc múlva próbáld újra.');
}

export async function login(password, ip) {
  const hash = process.env.CIVIS_ADMIN_HASH;
  const bucket = createHmac('sha256', hash).update(ip).digest('hex');
  await reserve(bucket, 8);
  await reserve('all', 60);
  if (!await verifyPassword(password, hash)) throw new Problem(401, 'Hibás jelszó. Ellenőrizd, majd próbáld újra.');
  const token = randomBytes(32).toString('hex');
  const result = await db().query(
    "WITH clean AS (DELETE FROM cwe.sessions WHERE expires_at<=now()), " +
    "limits AS (DELETE FROM cwe.login_limits WHERE expires_at<=now() OR bucket=$1) " +
    "INSERT INTO cwe.sessions(token_hash,credential_id,expires_at) VALUES ($2,$3,now()+($4::int * interval '1 second')) RETURNING expires_at",
    [bucket, digest(token), digest(hash), lifetime]);
  return { token, expiresAt: result.rows[0].expires_at };
}
export async function authorize(token) {
  if (!token) throw new Problem(401, 'Jelentkezz be a folytatáshoz.');
  const result = await db().query(
    'SELECT expires_at FROM cwe.sessions WHERE token_hash=$1 AND credential_id=$2 AND expires_at>now()',
    [digest(token), digest(process.env.CIVIS_ADMIN_HASH)]);
  if (!result.rowCount) throw new Problem(401, 'A munkamenet lejárt. Jelentkezz be újra.');
  return result.rows[0].expires_at;
}
export async function logout(token) {
  if (token) await db().query('DELETE FROM cwe.sessions WHERE token_hash=$1', [digest(token)]);
}

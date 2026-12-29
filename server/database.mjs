import pg from 'pg';
import { attachDatabasePool } from '@vercel/functions';

let pool;
export function connectionOptions(raw) {
  const uri = new URL(raw);
  if (!['postgres:', 'postgresql:'].includes(uri.protocol)) throw new Error('DATABASE_URL');
  const local = !process.env.VERCEL && ['localhost', '127.0.0.1', '[::1]'].includes(uri.hostname);
  // A távoli kapcsolatnál a szerver nevét és a tanúsítványt is ellenőrizzük.
  if (!local) {
    for (const key of ['sslmode','ssl','sslcert','sslkey','sslrootcert','uselibpqcompat']) uri.searchParams.delete(key);
  }
  return {
    connectionString: uri.toString(),
    ...(local ? {} : { ssl: { rejectUnauthorized: true }, enableChannelBinding: true }),
    connectionTimeoutMillis: 10000,
    query_timeout: 12000,
    application_name: 'civis-web-engine'
  };
}

export function db() {
  if (!pool) {
    pool = new pg.Pool({ ...connectionOptions(process.env.DATABASE_URL), max: 4, idleTimeoutMillis: 5000 });
    pool.on('error', () => console.error('CWE: megszakadt egy üres adatbázis-kapcsolat.'));
    if (process.env.VERCEL) attachDatabasePool(pool);
  }
  return pool;
}

export async function transaction(fn) {
  const client = await db().connect();
  let broken = false;
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { broken = true; }
    throw error;
  } finally { client.release(broken); }
}

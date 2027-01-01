import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { connectionOptions } from '../server/database.mjs';
let client;
try {
  const url = process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;
  if (!url || new URL(url).hostname.includes('-pooler.')) {
    throw new Error('direct');
  }
  const ddl = await readFile(new URL('../sql/001_civis_web_engine.sql', import.meta.url), 'utf8');
  client = new pg.Client(connectionOptions(url));
  await client.connect();
  await client.query(ddl);
  await client.query(await readFile(new URL('../sql/002_project_details.sql', import.meta.url), 'utf8'));
  await client.query(await readFile(new URL('../sql/003_reviews.sql', import.meta.url), 'utf8'));
  await client.query(await readFile(new URL('../sql/004_review_opens.sql', import.meta.url), 'utf8'));
  await client.query(await readFile(new URL('../sql/005_booking.sql', import.meta.url), 'utf8'));
  await client.query(await readFile(new URL('../sql/006_booking_mail.sql', import.meta.url), 'utf8'));
  await client.query(await readFile(new URL('../sql/007_review_invites.sql', import.meta.url), 'utf8'));
  await client.query(await readFile(new URL('../sql/008_section_library.sql', import.meta.url), 'utf8'));
  await client.query(await readFile(new URL('../sql/009_media_library.sql', import.meta.url), 'utf8'));
  const { rows } = await client.query("SELECT tablename FROM pg_tables WHERE schemaname='cwe' ORDER BY tablename");
  console.log('A cwe séma elkészült. Táblák:', rows.map(r => r.tablename).join(', '));
} catch (error) {
  console.error(error.message === 'direct'
    ? 'Adj meg közvetlen, pooler nélküli DATABASE_URL_DIRECT kapcsolatot a .env.local fájlban.'
    : 'Az adatbázis előkészítése sikertelen. Ellenőrizd a kapcsolatot és a jogosultságot. ' + (error.code || ''));
  process.exitCode = 1;
} finally { await client?.end().catch(() => {}); }

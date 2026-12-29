import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const params = { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 };
const pattern = /^s1:([a-f0-9]{32}):([a-f0-9]{128})$/;
export const validHash = value => typeof value === 'string' && pattern.test(value);
export const validPassword = value => typeof value === 'string' && [...value].length >= 15
  && [...value].length <= 128 && value.trim().length >= 15 && !/[\u0000-\u001f\u007f]/u.test(value);

export async function makeHash(password) {
  if (!validPassword(password)) throw new Error('A jelszó 15–128 karakter legyen.');
  const salt = randomBytes(16);
  const result = await derive(password, salt, 64, params);
  return 's1:' + salt.toString('hex') + ':' + result.toString('hex');
}
export async function verifyPassword(password, hash) {
  if (!validHash(hash) || !validPassword(password)) return false;
  const [, salt, key] = hash.match(pattern);
  const result = await derive(password, Buffer.from(salt, 'hex'), 64, params);
  return timingSafeEqual(result, Buffer.from(key, 'hex'));
}

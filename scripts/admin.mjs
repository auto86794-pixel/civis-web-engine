import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { makeHash, validPassword } from '../server/password.mjs';

// A jelszó nem kerül parancssori argumentumba, fájlba vagy konzolnaplóba.
async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Interaktív terminálban indítsd a parancsot.');
  const silent = new Writable({ write(_part, _encoding, done) { done(); } });
  const reader = createInterface({ input: process.stdin, output: silent, terminal: true, historySize: 0 });
  reader.on('SIGINT', () => reader.close());
  const ask = async label => {
    process.stdout.write(label);
    const value = await reader.question('');
    process.stdout.write('\n');
    return value;
  };
  try {
    console.log('Cívis Web Engine • Egyetlen adminisztrátori fiók\nVálassz egyedi, 15–128 karakteres jelszót. Gépelés közben nem látszik.');
    const first = await ask('Új jelszó: ');
    if (!validPassword(first)) throw new Error('A jelszó 15–128 karakter legyen. Futtasd újra az npm run admin parancsot.');
    if (await ask('Még egyszer: ') !== first) throw new Error('A két jelszó eltér. Próbáld újra.');
    reader.close();
    const hash = await makeHash(first);
    console.log('\nA CIVIS_ADMIN_HASH változó értéke (a teljes következő sor):\n\n' + hash);
    console.log('\nVercelben csak a Production környezethez, Sensitive típussal add meg.\nBelépéskor az eredeti jelszót használd. A fenti értéket se tedd Gitbe vagy üzenetbe.');
  } finally { reader.close(); }
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });

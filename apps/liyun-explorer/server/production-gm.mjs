import { scrypt, timingSafeEqual } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const isHex = (value, length) => typeof value === 'string' && value.length === length && /^[a-f0-9]+$/.test(value);

/** The live tester profile lives outside both the code release and the normal database. */
export function readProductionGm(dataDirectory) {
  const directory = path.join(dataDirectory, 'gm');
  const file = path.join(directory, 'access.json');
  let info;
  try { info = lstatSync(file); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  const storeDirectory = path.join(directory, 'data');
  if (!lstatSync(directory).isDirectory() || !lstatSync(storeDirectory).isDirectory()
    || !info.isFile() || info.size > 1024 || (info.mode & 0o077) !== 0) throw new Error('Invalid GM access profile permissions');
  const {salt, hash, accountPassword} = JSON.parse(readFileSync(file, 'utf8'));
  if (!isHex(salt,32) || !isHex(hash,128) || !isHex(accountPassword,64)) throw new Error('Invalid GM access profile');
  const expected = Buffer.from(hash, 'hex');
  return { directory: storeDirectory, accountPassword, async accepts(password) {
    return timingSafeEqual(await derive(password, salt, 64), expected);
  } };
}

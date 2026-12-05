import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { chmodSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { validatePassword } from './store.mjs';

const privateRoot = fileURLToPath(new URL('../../../.private/', import.meta.url));
const profileRoot = path.join(privateRoot, 'liyun-internal');
const profileFile = path.join(profileRoot, 'access.json');
const dataDir = path.join(profileRoot, 'data');
const derive = promisify(scrypt);

function checkDirectory(directory) {
  if (!lstatSync(directory).isDirectory()) throw new Error('理韵内测目录必须是实体目录');
}

export function createInternalTestingProfile(password) {
  validatePassword(password);
  for (const directory of [privateRoot, profileRoot, dataDir]) {
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    checkDirectory(directory);
  }
  const salt = randomBytes(16).toString('hex');
  const config = { salt, hash: scryptSync(password, salt, 64).toString('hex'), accountPassword: randomBytes(32).toString('hex') };
  writeFileSync(profileFile, JSON.stringify(config) + '\n', { flag: 'wx', mode: 0o600 });
  chmodSync(profileFile, 0o600);
}

export function loadInternalTestingProfile() {
  for (const directory of [privateRoot, profileRoot, dataDir]) checkDirectory(directory);
  const file = lstatSync(profileFile);
  if (!file.isFile() || file.size > 1024) throw new Error('理韵内测口令配置无效');
  let config;
  try { config = JSON.parse(readFileSync(profileFile, 'utf8')); }
  catch { throw new Error('理韵内测口令配置无效'); }
  const { salt, hash, accountPassword } = config ?? {};
  const hex = (value, length) => typeof value === 'string' && value.length === length && /^[a-f0-9]+$/.test(value);
  if (!hex(salt, 32) || !hex(hash, 128) || !hex(accountPassword, 64)) throw new Error('理韵内测口令配置无效');
  const expected = Buffer.from(hash, 'hex');
  return {
    dataDir,
    accountPassword,
    async accepts(password) { return timingSafeEqual(await derive(password, salt, 64), expected); },
  };
}

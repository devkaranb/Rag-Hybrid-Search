import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { env } from '../config/env.js';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = { N: 16_384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashAdminPassword(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 512) {
    throw new TypeError('Admin password must contain 12 to 512 characters.');
  }

  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  return `scrypt$${SCRYPT_OPTIONS.N}$${SCRYPT_OPTIONS.r}$${SCRYPT_OPTIONS.p}$${salt.toString('base64url')}$${Buffer.from(derivedKey).toString('base64url')}`;
}

export async function verifyAdminCredentials(username, password) {
  const [algorithm, cost, blockSize, parallelization, saltText, keyText, extra] = env.admin.passwordHash.split('$');
  if (algorithm !== 'scrypt' || !cost || !blockSize || !parallelization || !saltText || !keyText || extra !== undefined) {
    return false;
  }

  const expectedKey = Buffer.from(keyText, 'base64url');
  const salt = Buffer.from(saltText, 'base64url');
  if (expectedKey.length !== KEY_LENGTH || salt.length < 16 || salt.length > 64) return false;

  const parameters = { N: Number(cost), r: Number(blockSize), p: Number(parallelization), maxmem: 64 * 1024 * 1024 };
  if (![parameters.N, parameters.r, parameters.p].every(Number.isSafeInteger)
      || parameters.N < 16_384 || parameters.N > 65_536
      || parameters.r !== 8 || parameters.p !== 1) return false;

  const candidateKey = Buffer.from(await scrypt(password, salt, expectedKey.length, parameters));
  const passwordMatches = timingSafeEqual(candidateKey, expectedKey);
  const usernameMatches = username === env.admin.username;
  return passwordMatches && usernameMatches;
}

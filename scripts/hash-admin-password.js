import { pathToFileURL } from 'node:url';
import { hashAdminPassword } from '../src/services/admin-password.service.js';

async function main() {
  const password = process.env.ADMIN_PASSWORD_TO_HASH;
  if (!password) throw new Error('Set ADMIN_PASSWORD_TO_HASH temporarily before running this command.');
  console.log(`ADMIN_PASSWORD_HASH=${await hashAdminPassword(password)}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(`Could not create password hash: ${error.message}`);
    process.exitCode = 1;
  });
}

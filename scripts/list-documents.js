import { pathToFileURL } from 'node:url';
import { listDocuments } from '../src/repositories/document.repository.js';
import { pool } from '../src/database/pool.js';

async function main() {
  console.log(JSON.stringify(await listDocuments(), null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(`Could not list documents: ${error.message}`);
    process.exitCode = 1;
  }).finally(() => pool.end());
}

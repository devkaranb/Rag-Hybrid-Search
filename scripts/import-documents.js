import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ingestDocumentFile } from '../src/services/document-ingestion.service.js';
import { pool } from '../src/database/pool.js';

async function main() {
  const args = process.argv.slice(2);
  const reprocess = args.includes('--reprocess');
  const inputPath = args.find((argument) => argument !== '--reprocess');
  if (!inputPath) throw new Error('Usage: npm run import-documents -- <file-or-directory>');
  const fs = await import('node:fs/promises');
  const resolvedPath = path.resolve(inputPath);
  const stat = await fs.stat(resolvedPath);
  const files = [];

  if (stat.isDirectory()) {
    async function collect(directory) {
      for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) await collect(entryPath);
        else if (entry.isFile() && ['.txt', '.pdf'].includes(path.extname(entry.name).toLowerCase())) files.push(entryPath);
      }
    }
    await collect(resolvedPath);
  } else if (stat.isFile()) {
    files.push(resolvedPath);
  } else {
    throw new Error('Input must be a regular file or directory.');
  }

  if (!files.length) throw new Error('No .txt or .pdf files were found.');
  files.sort((a, b) => a.localeCompare(b));

  let failedCount = 0;
  for (const file of files) {
    try {
      console.log(JSON.stringify(await ingestDocumentFile(file, { force: reprocess })));
    } catch (error) {
      failedCount += 1;
      console.error(JSON.stringify({ file: path.basename(file), status: 'failed', error: error.message }));
    }
  }

  console.log(`Processed ${files.length} file(s); ${failedCount} failed.`);
  if (failedCount) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(`Import failed: ${error.message}`);
    process.exitCode = 1;
  }).finally(() => pool.end());
}

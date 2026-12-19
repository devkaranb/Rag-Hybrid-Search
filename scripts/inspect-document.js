import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { extractDocument } from '../src/services/document-extractor.service.js';

const inputPath = process.argv[2];

if (!inputPath) {
  console.error('Usage: npm.cmd run inspect-document -- <path-to-.pdf-or-.txt>');
  process.exitCode = 1;
} else {
  try {
    const resolvedPath = path.resolve(inputPath);
    const buffer = await readFile(resolvedPath);
    const result = await extractDocument({
      buffer,
      originalFilename: path.basename(resolvedPath),
    });

    console.log(JSON.stringify({
      file: path.basename(resolvedPath),
      mimeType: result.mimeType,
      characterCount: result.text.length,
      preview: result.text.slice(0, 500),
    }, null, 2));
  } catch (error) {
    console.error(`Document inspection failed: ${error.message}`);
    process.exitCode = 1;
  }
}

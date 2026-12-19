import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { extractDocument } from '../src/services/document-extractor.service.js';
import { chunkDocumentText, CHUNKING_DEFAULTS } from '../src/services/document-chunker.service.js';
import { embedDocumentChunk } from '../src/services/ollama-embedding.service.js';
import { env } from '../src/config/env.js';

async function main() {
  const filePath = process.argv[2];
  if (!filePath) throw new Error('Usage: npm run inspect-chunks -- <path-to-pdf-or-txt>');

  const buffer = await fs.readFile(filePath);
  const extracted = await extractDocument({ buffer, originalFilename: path.basename(filePath) });
  const chunks = chunkDocumentText(extracted.text);
  const results = [];

  for (const chunk of chunks) {
    const embedding = await embedDocumentChunk(chunk.content);
    results.push({
      chunkIndex: chunk.chunkIndex,
      sectionTitle: chunk.sectionTitle,
      characters: chunk.content.length,
      dimensions: embedding.length,
    });
  }

  console.log(JSON.stringify({
    file: path.basename(filePath),
    model: env.ollama.embeddingModel,
    chunking: CHUNKING_DEFAULTS,
    chunkCount: chunks.length,
    chunks: results,
  }, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(`Chunk inspection failed: ${error.message}`);
    process.exitCode = 1;
  });
}

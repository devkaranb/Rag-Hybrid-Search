import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { extractDocument } from './document-extractor.service.js';
import { chunkDocumentText } from './document-chunker.service.js';
import { embedDocumentChunk } from './ollama-embedding.service.js';
import { claimDocument, markDocumentFailed, saveDocumentChunks } from '../repositories/document.repository.js';

function safeErrorMessage(error) {
  return String(error?.message ?? 'Unknown ingestion error').replace(/[\r\n]+/g, ' ').slice(0, 1000);
}

export async function ingestDocumentFile(filePath) {
  const buffer = await readFile(filePath);
  const originalFilename = path.basename(filePath);
  const contentSha256 = createHash('sha256').update(buffer).digest('hex');
  let claim;
  let extracted;
  let chunks;

  extracted = await extractDocument({ buffer, originalFilename });
  chunks = chunkDocumentText(extracted.text);

  try {
    claim = await claimDocument({
      originalFilename,
      storageKey: `local:${contentSha256}`,
      mimeType: extracted.mimeType,
      fileSizeBytes: buffer.length,
      contentSha256,
    });

    if (!claim.isNew && !claim.retry) {
      return { file: originalFilename, status: claim.status, skipped: true, documentId: claim.id };
    }

    const embeddings = [];
    for (const chunk of chunks) embeddings.push(await embedDocumentChunk(chunk.content));
    await saveDocumentChunks(claim.id, chunks, embeddings);
    return { file: originalFilename, status: 'completed', skipped: false, documentId: claim.id, chunkCount: chunks.length };
  } catch (error) {
    if (claim?.id && (claim.isNew || claim.retry)) {
      await markDocumentFailed(claim.id, safeErrorMessage(error)).catch(() => {});
    }
    throw error;
  }
}

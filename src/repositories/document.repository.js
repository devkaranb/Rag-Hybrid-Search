import { pool } from '../database/pool.js';
import { env } from '../config/env.js';

function toVectorLiteral(values) {
  return `[${values.join(',')}]`;
}

export async function claimDocument({ originalFilename, storageKey, mimeType, fileSizeBytes, contentSha256, force = false }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const inserted = await client.query(
      `INSERT INTO documents (original_filename, storage_key, mime_type, file_size_bytes, content_sha256, status)
       VALUES ($1, $2, $3, $4, $5, 'processing')
       ON CONFLICT (content_sha256) DO NOTHING
       RETURNING id`,
      [originalFilename, storageKey, mimeType, fileSizeBytes, contentSha256],
    );

    if (inserted.rowCount) {
      await client.query('COMMIT');
      return { id: inserted.rows[0].id, isNew: true, storageKey };
    }

    const existingResult = await client.query(
      `SELECT id, status, storage_key FROM documents WHERE content_sha256 = $1 FOR UPDATE`,
      [contentSha256],
    );
    const existing = existingResult.rows[0];
    if (!existing) throw new Error('Could not find document after duplicate content conflict.');

    if (existing.status === 'processing' || (existing.status === 'completed' && !force)) {
      await client.query('COMMIT');
      return { id: existing.id, isNew: false, status: existing.status, storageKey: existing.storage_key };
    }

    await client.query(
      `UPDATE documents SET original_filename = $2, storage_key = $3, mime_type = $4,
       file_size_bytes = $5, status = 'processing', error_message = NULL, updated_at = now() WHERE id = $1`,
      [existing.id, originalFilename, storageKey, mimeType, fileSizeBytes],
    );
    await client.query('DELETE FROM document_chunks WHERE document_id = $1', [existing.id]);
    await client.query('COMMIT');
    return { id: existing.id, isNew: false, retry: true, storageKey };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function saveDocumentChunks(documentId, chunks, embeddings) {
  if (chunks.length !== embeddings.length) throw new Error('Chunk and embedding counts do not match.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (let index = 0; index < chunks.length; index += 1) {
      await client.query(
        `INSERT INTO document_chunks (document_id, chunk_index, section_title, content, embedding, embedding_model)
         VALUES ($1, $2, $3, $4, $5::vector, $6)`,
        [documentId, chunks[index].chunkIndex, chunks[index].sectionTitle, chunks[index].content, toVectorLiteral(embeddings[index]), env.ollama.embeddingModel],
      );
    }
    await client.query(
      `UPDATE documents SET status = 'completed', error_message = NULL, updated_at = now() WHERE id = $1`,
      [documentId],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function markDocumentFailed(documentId, errorMessage) {
  await pool.query(
    `UPDATE documents SET status = 'failed', error_message = $2, updated_at = now() WHERE id = $1`,
    [documentId, errorMessage.slice(0, 1000)],
  );
}

export async function listDocuments() {
  const result = await pool.query(
    `SELECT d.id, d.original_filename, d.status, d.file_size_bytes, d.error_message,
            d.created_at, COUNT(c.id)::int AS chunk_count
     FROM documents d LEFT JOIN document_chunks c ON c.document_id = d.id
     GROUP BY d.id ORDER BY d.created_at DESC`,
  );
  return result.rows;
}

export async function deleteDocument(documentId) {
  const result = await pool.query(
    'DELETE FROM documents WHERE id = $1 RETURNING id, original_filename, storage_key',
    [documentId],
  );
  return result.rows[0] ?? null;
}

export async function searchVector(embedding, limit = 5, documentId = null) {
  const result = await pool.query(
    `SELECT d.id AS document_id, d.original_filename, c.chunk_index, c.section_title, c.content,
            c.embedding <=> $1::vector AS distance,
            1 - (c.embedding <=> $1::vector) AS similarity
     FROM document_chunks c
     JOIN documents d ON d.id = c.document_id
     WHERE d.status = 'completed' AND c.embedding IS NOT NULL
       AND ($3::uuid IS NULL OR d.id = $3::uuid)
     ORDER BY c.embedding <=> $1::vector
     LIMIT $2`,
    [toVectorLiteral(embedding), limit, documentId],
  );
  return result.rows;
}

export async function searchKeyword(query, limit = 5, documentId = null) {
  const terms = query.match(/[\p{L}\p{N}]+/gu) ?? [];
  const tsQuery = terms.join(' | ');
  if (!tsQuery) return [];

  const result = await pool.query(
    `SELECT d.id AS document_id, d.original_filename, c.chunk_index, c.section_title, c.content,
            ts_rank_cd(c.search_vector, to_tsquery('english', $1)) AS rank
     FROM document_chunks c
     JOIN documents d ON d.id = c.document_id
     WHERE d.status = 'completed'
       AND c.search_vector @@ to_tsquery('english', $1)
       AND ($3::uuid IS NULL OR d.id = $3::uuid)
     ORDER BY rank DESC, c.id ASC
     LIMIT $2`,
    [tsQuery, limit, documentId],
  );
  return result.rows;
}

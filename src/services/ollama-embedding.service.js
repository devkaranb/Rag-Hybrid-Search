import { env } from '../config/env.js';

const EMBEDDING_DIMENSIONS = 768;
const DOCUMENT_PREFIX = 'title: none | text: ';
const QUERY_PREFIX = 'task: search result | query: ';

async function createEmbedding(input) {
  let response;
  try {
    response = await fetch(`${env.ollama.baseUrl}/api/embed`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.ollama.embeddingModel, input }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    throw new Error(`Could not reach Ollama at ${env.ollama.baseUrl}: ${error.message}`, { cause: error });
  }

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new Error(`Ollama embedding request failed (${response.status}): ${detail}`);
  }

  const payload = await response.json();
  const embedding = payload.embeddings?.[0];
  if (!Array.isArray(embedding) || embedding.length !== EMBEDDING_DIMENSIONS || !embedding.every(Number.isFinite)) {
    throw new Error(`Ollama returned an invalid embedding; expected ${EMBEDDING_DIMENSIONS} finite values.`);
  }

  return embedding;
}

export function embedDocumentChunk(content) {
  if (typeof content !== 'string' || !content.trim()) {
    throw new TypeError('Chunk content must be a non-empty string.');
  }
  return createEmbedding(`${DOCUMENT_PREFIX}${content}`);
}

export function embedSearchQuery(query) {
  if (typeof query !== 'string' || !query.trim()) {
    throw new TypeError('Search query must be a non-empty string.');
  }
  return createEmbedding(`${QUERY_PREFIX}${query.trim()}`);
}

export const EMBEDDING_MODEL_DIMENSIONS = EMBEDDING_DIMENSIONS;

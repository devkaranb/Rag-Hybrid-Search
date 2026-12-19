import { embedSearchQuery } from './ollama-embedding.service.js';
import { searchKeyword, searchVector } from '../repositories/document.repository.js';
import { fuseRankedCandidates, RRF_DEFAULTS } from './rank-fusion.service.js';
import { selectContext, CONTEXT_DEFAULTS } from './context-selection.service.js';

export async function retrieveCandidates(query, { limit = 5, documentId = null } = {}) {
  const normalizedQuery = typeof query === 'string' ? query.trim() : '';
  if (!normalizedQuery || normalizedQuery.length > 1000) {
    throw new TypeError('Query must contain 1 to 1000 characters.');
  }

  const embedding = await embedSearchQuery(normalizedQuery);
  const [vector, keyword] = await Promise.all([
    searchVector(embedding, limit, documentId),
    searchKeyword(normalizedQuery, limit, documentId),
  ]);
  const fused = fuseRankedCandidates(vector, keyword);
  const context = selectContext(fused);

  return { query: normalizedQuery, vector, keyword, fused, context, ranking: RRF_DEFAULTS, contextLimits: CONTEXT_DEFAULTS };
}

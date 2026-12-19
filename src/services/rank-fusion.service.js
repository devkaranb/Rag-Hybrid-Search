const DEFAULT_RRF_K = 60;
const DEFAULT_RESULT_LIMIT = 8;

function candidateKey(candidate) {
  return `${candidate.document_id}:${candidate.chunk_index}`;
}

export function fuseRankedCandidates(vectorResults, keywordResults, {
  rrfK = DEFAULT_RRF_K,
  limit = DEFAULT_RESULT_LIMIT,
} = {}) {
  const fused = new Map();

  for (const [source, results] of [['vector', vectorResults], ['keyword', keywordResults]]) {
    results.forEach((candidate, index) => {
      const key = candidateKey(candidate);
      const existing = fused.get(key) ?? {
        document_id: candidate.document_id,
        original_filename: candidate.original_filename,
        chunk_index: candidate.chunk_index,
        section_title: candidate.section_title,
        content: candidate.content,
        score: 0,
        vector_rank: null,
        keyword_rank: null,
      };
      const rank = index + 1;
      existing.score += 1 / (rrfK + rank);
      existing[`${source}_rank`] = rank;
      fused.set(key, existing);
    });
  }

  return [...fused.values()]
    .sort((a, b) => b.score - a.score || a.original_filename.localeCompare(b.original_filename) || a.chunk_index - b.chunk_index)
    .slice(0, limit);
}

export const RRF_DEFAULTS = Object.freeze({ k: DEFAULT_RRF_K, resultLimit: DEFAULT_RESULT_LIMIT });

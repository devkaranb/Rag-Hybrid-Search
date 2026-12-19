import { pathToFileURL } from 'node:url';
import { retrieveCandidates } from '../src/services/retrieval.service.js';
import { pool } from '../src/database/pool.js';

async function main() {
  const query = process.argv.slice(2).join(' ').trim();
  if (!query) throw new Error('Usage: npm run search-documents -- <question>');
  const result = await retrieveCandidates(query);
  console.log(JSON.stringify({
    query: result.query,
    vector: result.vector,
    keyword: result.keyword,
    fused: result.fused.map(({ document_id, original_filename, chunk_index, section_title, score, vector_rank, keyword_rank, content }) => ({
      document_id, original_filename, chunk_index, section_title, score, vector_rank, keyword_rank, preview: content.slice(0, 300),
    })),
    context: {
      selectedChunkCount: result.context.chunks.length,
      characterCount: result.context.characterCount,
      maxCharacters: result.context.maxCharacters,
      text: result.context.text,
    },
    ranking: result.ranking,
    contextLimits: result.contextLimits,
  }, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(`Search failed: ${error.message}`);
    process.exitCode = 1;
  }).finally(() => pool.end());
}

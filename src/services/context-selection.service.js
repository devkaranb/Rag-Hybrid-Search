const DEFAULT_CONTEXT_CHUNK_LIMIT = 5;
const DEFAULT_CONTEXT_CHARACTER_LIMIT = 8000;

export function selectContext(candidates, {
  maxChunks = DEFAULT_CONTEXT_CHUNK_LIMIT,
  maxCharacters = DEFAULT_CONTEXT_CHARACTER_LIMIT,
} = {}) {
  const selected = [];
  let context = '';

  for (const candidate of candidates) {
    if (selected.length >= maxChunks) break;
    const sourceLabel = `[Source: ${candidate.original_filename}, chunk ${candidate.chunk_index}]`;
    const section = `${sourceLabel}\n${candidate.content}`;
    const addition = context ? `\n\n${section}` : section;
    if (context.length + addition.length > maxCharacters) continue;
    selected.push(candidate);
    context += addition;
  }

  return {
    chunks: selected,
    text: context,
    characterCount: context.length,
    maxCharacters,
  };
}

export const CONTEXT_DEFAULTS = Object.freeze({ maxChunks: DEFAULT_CONTEXT_CHUNK_LIMIT, maxCharacters: DEFAULT_CONTEXT_CHARACTER_LIMIT });

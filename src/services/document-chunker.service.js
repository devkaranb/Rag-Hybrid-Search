const DEFAULT_CHUNK_SIZE = 1800;
const DEFAULT_CHUNK_OVERLAP = 250;

function findBoundary(text, start, maxEnd) {
  const minimumEnd = Math.min(start + Math.floor((maxEnd - start) * 0.6), maxEnd);
  const window = text.slice(minimumEnd, maxEnd);
  const boundary = Math.max(
    window.lastIndexOf('\n\n'),
    window.lastIndexOf('. '),
    window.lastIndexOf('! '),
    window.lastIndexOf('? '),
    window.lastIndexOf('\n'),
    window.lastIndexOf(' '),
  );

  return boundary === -1 ? maxEnd : minimumEnd + boundary + 1;
}

export function chunkDocumentText(text, { chunkSize = DEFAULT_CHUNK_SIZE, overlap = DEFAULT_CHUNK_OVERLAP } = {}) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new TypeError('Document text must be a non-empty string.');
  }
  if (!Number.isInteger(chunkSize) || chunkSize < 100) {
    throw new RangeError('Chunk size must be an integer of at least 100 characters.');
  }
  if (!Number.isInteger(overlap) || overlap < 0 || overlap >= chunkSize) {
    throw new RangeError('Overlap must be a non-negative integer smaller than chunk size.');
  }

  const normalized = text.replace(/\r\n?/g, '\n').trim();
  const chunks = [];
  let start = 0;

  while (start < normalized.length) {
    const maxEnd = Math.min(start + chunkSize, normalized.length);
    let end = maxEnd === normalized.length ? maxEnd : findBoundary(normalized, start, maxEnd);
    if (end <= start) end = maxEnd;
    const content = normalized.slice(start, end).trim();
    if (content) chunks.push({ chunkIndex: chunks.length, startChar: start, endChar: end, content });
    if (end >= normalized.length) break;

    const nextStart = Math.max(start + 1, end - overlap);
    start = nextStart;
    while (start < end && /\s/.test(normalized[start])) start += 1;
  }

  return chunks;
}

export const CHUNKING_DEFAULTS = Object.freeze({ chunkSize: DEFAULT_CHUNK_SIZE, overlap: DEFAULT_CHUNK_OVERLAP });

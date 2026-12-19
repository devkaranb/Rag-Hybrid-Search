import { retrieveCandidates } from './retrieval.service.js';
import { FALLBACK_ANSWER, generateGroundedAnswer } from './gemini-answer.service.js';
import { env } from '../config/env.js';

const MIN_VECTOR_SIMILARITY = 0.45;
const MIN_KEYWORD_RANK = 0.5;
const STRONG_VECTOR_SIMILARITY = 0.6;

function hasRelevantEvidence(retrieval) {
  const bestSimilarity = Math.max(0, ...retrieval.vector.map((candidate) => Number(candidate.similarity)));
  const bestKeywordRank = Math.max(0, ...retrieval.keyword.map((candidate) => Number(candidate.rank)));
  const lexicalAndSemanticSupport = bestSimilarity >= MIN_VECTOR_SIMILARITY
    && bestKeywordRank >= MIN_KEYWORD_RANK;

  return {
    supported: lexicalAndSemanticSupport || bestSimilarity >= STRONG_VECTOR_SIMILARITY,
    bestSimilarity,
    bestKeywordRank,
  };
}

export async function answerKnowledgeBaseQuestion(question) {
  const retrieval = await retrieveCandidates(question);
  const evidence = hasRelevantEvidence(retrieval);
  const answer = evidence.supported
    ? await generateGroundedAnswer({ question: retrieval.query, context: retrieval.context.text })
    : FALLBACK_ANSWER;

  return {
    answer,
    model: env.gemini.model,
    abstained: !evidence.supported,
    retrieval: {
      chunksUsed: retrieval.context.chunks.length,
      contextCharacters: retrieval.context.characterCount,
      contextCharacterLimit: retrieval.context.maxCharacters,
      sources: evidence.supported
        ? retrieval.context.chunks.map(({ original_filename, chunk_index, section_title }) => ({
          filename: original_filename,
          section: section_title || `Chunk ${chunk_index + 1}`,
          chunkIndex: chunk_index,
        }))
        : [],
      evidenceScores: {
        bestVectorSimilarity: Number(evidence.bestSimilarity.toFixed(4)),
        bestKeywordRank: Number(evidence.bestKeywordRank.toFixed(4)),
      },
    },
  };
}

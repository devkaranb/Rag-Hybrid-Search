import { pathToFileURL } from 'node:url';
import { answerKnowledgeBaseQuestion } from '../src/services/question-answer.service.js';
import { pool } from '../src/database/pool.js';

async function main() {
  const question = process.argv.slice(2).join(' ').trim();
  if (!question) throw new Error('Usage: npm run ask-knowledge-base -- <question>');
  console.log(JSON.stringify(await answerKnowledgeBaseQuestion(question), null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(`Question failed: ${error.message}`);
    process.exitCode = 1;
  }).finally(() => pool.end());
}

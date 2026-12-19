import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { answerKnowledgeBaseQuestion } from '../services/question-answer.service.js';

export const answerRouter = Router();

const requestSchema = z.object({
  question: z.string().trim().min(1).max(1000),
}).strict();

const askLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({
    error: 'Too Many Requests',
    message: 'Question limit reached. Please try again in a minute.',
  }),
});

answerRouter.post('/ask', askLimiter, async (req, res, next) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid Request',
      message: 'Send a JSON object with a question containing 1 to 1000 characters.',
    });
  }

  try {
    const result = await answerKnowledgeBaseQuestion(parsed.data.question);
    return res.status(200).json({
      answer: result.answer,
      abstained: result.abstained,
      sources: result.retrieval.sources,
    });
  } catch (error) {
    return next(error);
  }
});

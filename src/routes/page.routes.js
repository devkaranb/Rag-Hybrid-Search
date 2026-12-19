import { Router } from 'express';

export const pageRouter = Router();

pageRouter.get('/', (_req, res) => {
  res.render('chat', { pageTitle: 'Knowledge Chat' });
});

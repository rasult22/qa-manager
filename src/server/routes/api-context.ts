import { Router } from 'express';
import { getContext } from '../../core/context.js';
import { classifyError } from './error-utils.js';

export function createContextRouter(qaDir: string): Router {
  const router = Router();

  router.get('/context', (_req, res) => {
    try {
      const ctx = getContext(qaDir);
      res.json(ctx);
    } catch (err: any) {
      classifyError(err, res);
    }
  });

  return router;
}

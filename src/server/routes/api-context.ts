import { Router } from 'express';
import { getContext } from '../../core/context.js';

export function createContextRouter(qaDir: string): Router {
  const router = Router();

  router.get('/context', (_req, res) => {
    try {
      const ctx = getContext(qaDir);
      res.json(ctx);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}

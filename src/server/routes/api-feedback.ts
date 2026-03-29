import { Router } from 'express';
import { addFeedback, listFeedback } from '../../core/feedback.js';
import { FeedbackAuthor, TestCaseStatus } from '../../core/types.js';
import { classifyError } from './error-utils.js';

export function createFeedbackRouter(qaDir: string): Router {
  const router = Router();

  router.post('/feedback', (req, res) => {
    try {
      const { target, message, author, status } = req.body;
      if (!target || !message) {
        res.status(400).json({ error: 'target and message are required' });
        return;
      }
      const entry = addFeedback(qaDir, {
        target: target.toUpperCase(),
        message,
        author: (author || 'human') as FeedbackAuthor,
        status: status as TestCaseStatus,
      });
      res.status(201).json(entry);
    } catch (err: any) {
      classifyError(err, res);
    }
  });

  router.get('/feedback', (req, res) => {
    try {
      const target = req.query.target as string;
      if (!target) {
        res.status(400).json({ error: 'target query parameter is required' });
        return;
      }
      const entries = listFeedback(qaDir, target.toUpperCase());
      res.json(entries);
    } catch (err: any) {
      classifyError(err, res);
    }
  });

  return router;
}

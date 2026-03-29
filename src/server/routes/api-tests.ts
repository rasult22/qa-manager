import { Router } from 'express';
import {
  createTestCase,
  getTestCase,
  listTestCases,
  updateTestCase,
  deleteTestCase,
} from '../../core/test-case.js';
import { TestCaseStatus, FeedbackAuthor } from '../../core/types.js';

export function createTestsRouter(qaDir: string): Router {
  const router = Router();

  router.get('/tests', (req, res) => {
    try {
      const filters: { taskId?: string; status?: TestCaseStatus; module?: string } = {};
      if (req.query.taskId) filters.taskId = req.query.taskId as string;
      if (req.query.status) filters.status = req.query.status as TestCaseStatus;
      if (req.query.module) filters.module = req.query.module as string;
      const tests = listTestCases(qaDir, filters);
      res.json(tests.map((t) => ({ ...t.data, content: t.content })));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/tests', (req, res) => {
    try {
      const { title, taskId, steps, expectedResult, module, path } = req.body;
      if (!title || !taskId) {
        res.status(400).json({ error: 'title and taskId are required' });
        return;
      }
      const tc = createTestCase(qaDir, {
        title,
        taskId: taskId.toUpperCase(),
        steps,
        expectedResult,
        module,
        path,
      });
      res.status(201).json({ ...tc.data, content: tc.content });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.get('/tests/:id', (req, res) => {
    try {
      const tc = getTestCase(qaDir, req.params.id.toUpperCase());
      res.json({ ...tc.data, content: tc.content });
    } catch (err: any) {
      res.status(404).json({ error: err.message });
    }
  });

  router.put('/tests/:id', (req, res) => {
    try {
      const { title, status, actualResult, testedBy, module, path, content } = req.body;
      const updated = updateTestCase(qaDir, req.params.id.toUpperCase(), {
        title,
        status,
        actualResult,
        testedBy: testedBy as FeedbackAuthor,
        module,
        path,
        content,
      });
      res.json({ ...updated.data, content: updated.content });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.delete('/tests/:id', (req, res) => {
    try {
      deleteTestCase(qaDir, req.params.id.toUpperCase());
      res.json({ deleted: true, id: req.params.id.toUpperCase() });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}

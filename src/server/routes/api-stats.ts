import { Router } from 'express';
import { listTasks } from '../../core/task.js';
import { listTestCases } from '../../core/test-case.js';
import { Stats } from '../../core/types.js';
import { classifyError } from './error-utils.js';

export function createStatsRouter(qaDir: string): Router {
  const router = Router();

  router.get('/stats', (_req, res) => {
    try {
      const tasks = listTasks(qaDir);
      const tests = listTestCases(qaDir);

      const stats: Stats = {
        tasks: {
          total: tasks.length,
          todo: tasks.filter((t) => t.data.status === 'todo').length,
          'in-progress': tasks.filter((t) => t.data.status === 'in-progress').length,
          done: tasks.filter((t) => t.data.status === 'done').length,
          blocked: tasks.filter((t) => t.data.status === 'blocked').length,
        },
        testCases: {
          total: tests.length,
          pending: tests.filter((t) => t.data.status === 'pending').length,
          pass: tests.filter((t) => t.data.status === 'pass').length,
          fail: tests.filter((t) => t.data.status === 'fail').length,
          skip: tests.filter((t) => t.data.status === 'skip').length,
          neutral: tests.filter((t) => t.data.status === 'neutral').length,
        },
      };

      res.json(stats);
    } catch (err: any) {
      classifyError(err, res);
    }
  });

  return router;
}

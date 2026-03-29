import { Router } from 'express';
import { createTask, getTask, listTasks, updateTask, deleteTask } from '../../core/task.js';
import { listTestCases } from '../../core/test-case.js';
import { TaskStatus, TaskPriority } from '../../core/types.js';
import { classifyError } from './error-utils.js';

export function createTasksRouter(qaDir: string): Router {
  const router = Router();

  router.get('/tasks', (req, res) => {
    try {
      const status = req.query.status as TaskStatus | undefined;
      const module = req.query.module as string | undefined;
      const tasks = listTasks(qaDir, { status, module });
      const all = tasks.map((t) => ({ ...t.data, content: t.content }));

      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
      const sliced = limit !== undefined ? all.slice(offset, offset + limit) : all.slice(offset);

      res.setHeader('X-Total-Count', String(all.length));
      res.json(sliced);
    } catch (err: any) {
      classifyError(err, res);
    }
  });

  router.post('/tasks', (req, res) => {
    try {
      const { title, description, acceptanceCriteria, priority, module } = req.body;
      if (!title) {
        res.status(400).json({ error: 'title is required' });
        return;
      }
      const task = createTask(qaDir, {
        title,
        description,
        acceptanceCriteria,
        priority: priority as TaskPriority,
        module,
      });
      res.status(201).json({ ...task.data, content: task.content });
    } catch (err: any) {
      classifyError(err, res);
    }
  });

  router.get('/tasks/:id', (req, res) => {
    try {
      const task = getTask(qaDir, req.params.id.toUpperCase());
      const tests = listTestCases(qaDir, { taskId: task.data.id });
      res.json({
        ...task.data,
        content: task.content,
        testCaseDetails: tests.map((tc) => ({ ...tc.data, content: tc.content })),
      });
    } catch (err: any) {
      classifyError(err, res);
    }
  });

  router.put('/tasks/:id', (req, res) => {
    try {
      const { title, status, priority, module, content } = req.body;
      const updated = updateTask(qaDir, req.params.id.toUpperCase(), {
        title,
        status,
        priority,
        module,
        content,
      });
      res.json({ ...updated.data, content: updated.content });
    } catch (err: any) {
      classifyError(err, res);
    }
  });

  router.delete('/tasks/:id', (req, res) => {
    try {
      deleteTask(qaDir, req.params.id.toUpperCase());
      res.json({ deleted: true, id: req.params.id.toUpperCase() });
    } catch (err: any) {
      classifyError(err, res);
    }
  });

  return router;
}

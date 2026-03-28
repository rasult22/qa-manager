import { Router } from 'express';
import { createTask, getTask, listTasks, updateTask, deleteTask } from '../../core/task.js';
import { listTestCases } from '../../core/test-case.js';
import { TaskStatus, TaskPriority } from '../../core/types.js';

export function createTasksRouter(qaDir: string): Router {
  const router = Router();

  router.get('/tasks', (req, res) => {
    try {
      const status = req.query.status as TaskStatus | undefined;
      const tasks = listTasks(qaDir, status);
      res.json(tasks.map((t) => ({ ...t.data, content: t.content })));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/tasks', (req, res) => {
    try {
      const { title, description, priority } = req.body;
      if (!title) {
        res.status(400).json({ error: 'title is required' });
        return;
      }
      const task = createTask(qaDir, {
        title,
        description,
        priority: priority as TaskPriority,
      });
      res.status(201).json({ ...task.data, content: task.content });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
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
      res.status(404).json({ error: err.message });
    }
  });

  router.put('/tasks/:id', (req, res) => {
    try {
      const { title, status, priority, content } = req.body;
      const updated = updateTask(qaDir, req.params.id.toUpperCase(), {
        title,
        status,
        priority,
        content,
      });
      res.json({ ...updated.data, content: updated.content });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.delete('/tasks/:id', (req, res) => {
    try {
      deleteTask(qaDir, req.params.id.toUpperCase());
      res.json({ deleted: true, id: req.params.id.toUpperCase() });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}

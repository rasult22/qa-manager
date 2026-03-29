import { Router } from 'express';
import { getProject, updateProject } from '../../core/project.js';
import { ProjectData } from '../../core/types.js';
import { classifyError } from './error-utils.js';

export function createProjectRouter(qaDir: string): Router {
  const router = Router();

  router.get('/project', (_req, res) => {
    try {
      const project = getProject(qaDir);
      res.json({ ...project.data, content: project.content });
    } catch (err: any) {
      classifyError(err, res);
    }
  });

  router.put('/project', (req, res) => {
    try {
      const { content, ...updates } = req.body;
      const project = updateProject(qaDir, updates as Partial<ProjectData>, content);
      res.json({ ...project.data, content: project.content });
    } catch (err: any) {
      classifyError(err, res);
    }
  });

  return router;
}

import express from 'express';
import path from 'path';
import { createProjectRouter } from './routes/api-project.js';
import { createTasksRouter } from './routes/api-tasks.js';
import { createTestsRouter } from './routes/api-tests.js';
import { createFeedbackRouter } from './routes/api-feedback.js';
import { createStatsRouter } from './routes/api-stats.js';
import { createContextRouter } from './routes/api-context.js';

export function createServer(qaDir: string): express.Express {
  const app = express();

  app.use(express.json());

  // API routes
  app.use('/api', createProjectRouter(qaDir));
  app.use('/api', createTasksRouter(qaDir));
  app.use('/api', createTestsRouter(qaDir));
  app.use('/api', createFeedbackRouter(qaDir));
  app.use('/api', createStatsRouter(qaDir));
  app.use('/api', createContextRouter(qaDir));

  // Static files — serve from dist/web
  const webDir = path.join(__dirname, '..', 'web');
  app.use(express.static(webDir));

  // SPA fallback (Express 5 requires named param for wildcard)
  app.get('/{*path}', (_req, res) => {
    res.sendFile(path.join(webDir, 'index.html'));
  });

  return app;
}

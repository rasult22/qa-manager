import express from 'express';
import path from 'path';
import fs from 'fs';
import { createProjectRouter } from './routes/api-project.js';
import { createTasksRouter } from './routes/api-tasks.js';
import { createTestsRouter } from './routes/api-tests.js';
import { createFeedbackRouter } from './routes/api-feedback.js';
import { createStatsRouter } from './routes/api-stats.js';
import { createContextRouter } from './routes/api-context.js';

export function createServer(qaDir: string): express.Express {
  const app = express();

  app.use(express.json({ limit: '5mb' }));

  // API routes
  app.use('/api', createProjectRouter(qaDir));
  app.use('/api', createTasksRouter(qaDir));
  app.use('/api', createTestsRouter(qaDir));
  app.use('/api', createFeedbackRouter(qaDir));
  app.use('/api', createStatsRouter(qaDir));
  app.use('/api', createContextRouter(qaDir));

  // Logo upload/serve
  const logoExtensions = ['png', 'jpg', 'jpeg', 'svg', 'webp', 'gif'];

  function findLogo(): string | null {
    for (const ext of logoExtensions) {
      const p = path.join(qaDir, `logo.${ext}`);
      if (fs.existsSync(p)) return p;
    }
    return null;
  }

  function removeOldLogos(): void {
    for (const ext of logoExtensions) {
      const p = path.join(qaDir, `logo.${ext}`);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
  }

  app.get('/api/logo', (_req, res) => {
    const logoPath = findLogo();
    if (!logoPath) {
      res.status(404).json({ error: 'No logo uploaded' });
      return;
    }
    const ext = path.extname(logoPath).slice(1);
    const mimeMap: Record<string, string> = {
      png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
      svg: 'image/svg+xml', webp: 'image/webp', gif: 'image/gif',
    };
    res.setHeader('Content-Type', mimeMap[ext] || 'image/png');
    res.send(fs.readFileSync(logoPath));
  });

  app.post('/api/logo', (req, res) => {
    try {
      const { data, mimeType } = req.body;
      if (!data) {
        res.status(400).json({ error: 'data (base64) is required' });
        return;
      }
      const extMap: Record<string, string> = {
        'image/png': 'png', 'image/jpeg': 'jpg',
        'image/svg+xml': 'svg', 'image/webp': 'webp', 'image/gif': 'gif',
      };
      const ext = extMap[mimeType || 'image/png'] || 'png';
      removeOldLogos();
      const logoPath = path.join(qaDir, `logo.${ext}`);
      fs.writeFileSync(logoPath, Buffer.from(data, 'base64'));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/logo', (_req, res) => {
    removeOldLogos();
    res.json({ ok: true });
  });

  // Static files — serve from dist/web
  const webDir = path.join(__dirname, '..', 'web');
  app.use(express.static(webDir));

  // SPA fallback (Express 5 requires named param for wildcard)
  app.get('/{*path}', (_req, res) => {
    res.sendFile(path.join(webDir, 'index.html'));
  });

  return app;
}

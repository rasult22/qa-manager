import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createServer } from '../../src/server/index';
import { createTempQaDir, cleanupTempDir } from '../helpers';
import type { Express } from 'express';

let qaDir: string;
let app: Express;

// Helper to make requests to Express app without starting a server
async function request(
  app: Express,
  method: string,
  path: string,
  body?: any
): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const { createServer: createHttp } = require('http');
    const server = createHttp(app);
    server.listen(0, () => {
      const port = (server.address() as any).port;
      const url = `http://localhost:${port}${path}`;
      const options: RequestInit = {
        method,
        headers: { 'Content-Type': 'application/json' },
      };
      if (body) options.body = JSON.stringify(body);

      fetch(url, options)
        .then(async (res) => {
          const json = await res.json().catch(() => null);
          server.close();
          resolve({ status: res.status, body: json });
        })
        .catch((err) => {
          server.close();
          reject(err);
        });
    });
  });
}

beforeEach(() => {
  qaDir = createTempQaDir();
  app = createServer(qaDir);
});
afterEach(() => { cleanupTempDir(qaDir); });

// --- Project API ---
describe('GET /api/project', () => {
  it('returns project data', async () => {
    const res = await request(app, 'GET', '/api/project');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('active');
    expect(res.body.content).toContain('Mission');
  });
});

describe('PUT /api/project', () => {
  it('updates project content', async () => {
    const res = await request(app, 'PUT', '/api/project', {
      content: '## Mission\nUpdated mission',
    });
    expect(res.status).toBe(200);
    expect(res.body.content).toContain('Updated mission');
  });
});

// --- Tasks API ---
describe('POST /api/tasks', () => {
  it('creates a task', async () => {
    const res = await request(app, 'POST', '/api/tasks', {
      title: 'New task',
      priority: 'high',
    });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe('TASK-001');
    expect(res.body.title).toBe('New task');
    expect(res.body.priority).toBe('high');
  });

  it('returns 400 without title', async () => {
    const res = await request(app, 'POST', '/api/tasks', { priority: 'low' });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('title');
  });
});

describe('GET /api/tasks', () => {
  it('returns empty list initially', async () => {
    const res = await request(app, 'GET', '/api/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns created tasks', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'A' });
    await request(app, 'POST', '/api/tasks', { title: 'B' });
    const res = await request(app, 'GET', '/api/tasks');
    expect(res.body).toHaveLength(2);
  });

  it('filters by status', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'A' });
    await request(app, 'POST', '/api/tasks', { title: 'B' });
    await request(app, 'PUT', '/api/tasks/TASK-001', { status: 'done' });

    const res = await request(app, 'GET', '/api/tasks?status=todo');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe('TASK-002');
  });
});

describe('GET /api/tasks/:id', () => {
  it('returns task with test case details', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Task' });
    await request(app, 'POST', '/api/tests', { title: 'Test', taskId: 'TASK-001' });

    const res = await request(app, 'GET', '/api/tasks/TASK-001');
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Task');
    expect(res.body.testCaseDetails).toHaveLength(1);
    expect(res.body.testCaseDetails[0].id).toBe('TC-001');
  });

  it('returns 404 for non-existent task', async () => {
    const res = await request(app, 'GET', '/api/tasks/TASK-999');
    expect(res.status).toBe(404);
  });
});

describe('PUT /api/tasks/:id', () => {
  it('updates task fields', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Old' });
    const res = await request(app, 'PUT', '/api/tasks/TASK-001', {
      title: 'New',
      status: 'in-progress',
      priority: 'critical',
    });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('New');
    expect(res.body.status).toBe('in-progress');
    expect(res.body.priority).toBe('critical');
  });
});

describe('DELETE /api/tasks/:id', () => {
  it('deletes a task', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Gone' });
    const res = await request(app, 'DELETE', '/api/tasks/TASK-001');
    expect(res.status).toBe(200);
    expect(res.body.deleted).toBe(true);

    const list = await request(app, 'GET', '/api/tasks');
    expect(list.body).toHaveLength(0);
  });
});

// --- Tests API ---
describe('POST /api/tests', () => {
  it('creates a test case', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Parent' });
    const res = await request(app, 'POST', '/api/tests', {
      title: 'Login test',
      taskId: 'TASK-001',
      steps: '1. Do thing',
      expectedResult: 'Thing happens',
    });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe('TC-001');
    expect(res.body.taskId).toBe('TASK-001');
  });

  it('returns 400 without required fields', async () => {
    const res = await request(app, 'POST', '/api/tests', { title: 'No task' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/tests', () => {
  it('lists all test cases', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Task' });
    await request(app, 'POST', '/api/tests', { title: 'A', taskId: 'TASK-001' });
    await request(app, 'POST', '/api/tests', { title: 'B', taskId: 'TASK-001' });

    const res = await request(app, 'GET', '/api/tests');
    expect(res.body).toHaveLength(2);
  });

  it('filters by taskId', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Task 1' });
    await request(app, 'POST', '/api/tasks', { title: 'Task 2' });
    await request(app, 'POST', '/api/tests', { title: 'A', taskId: 'TASK-001' });
    await request(app, 'POST', '/api/tests', { title: 'B', taskId: 'TASK-002' });

    const res = await request(app, 'GET', '/api/tests?taskId=TASK-001');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].taskId).toBe('TASK-001');
  });

  it('filters by status', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Task' });
    await request(app, 'POST', '/api/tests', { title: 'A', taskId: 'TASK-001' });
    await request(app, 'POST', '/api/tests', { title: 'B', taskId: 'TASK-001' });
    await request(app, 'PUT', '/api/tests/TC-001', { status: 'pass' });

    const res = await request(app, 'GET', '/api/tests?status=pending');
    expect(res.body).toHaveLength(1);
  });
});

describe('PUT /api/tests/:id', () => {
  it('marks test as pass', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Task' });
    await request(app, 'POST', '/api/tests', { title: 'Test', taskId: 'TASK-001' });

    const res = await request(app, 'PUT', '/api/tests/TC-001', { status: 'pass' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('pass');
    expect(res.body.testedAt).toBeTruthy();
  });

  it('marks test as fail', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Task' });
    await request(app, 'POST', '/api/tests', { title: 'Test', taskId: 'TASK-001' });

    const res = await request(app, 'PUT', '/api/tests/TC-001', {
      status: 'fail',
      actualResult: 'Error: 500 returned',
    });
    expect(res.body.status).toBe('fail');
    expect(res.body.content).toContain('Error: 500 returned');
  });
});

describe('DELETE /api/tests/:id', () => {
  it('deletes a test case', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Task' });
    await request(app, 'POST', '/api/tests', { title: 'Test', taskId: 'TASK-001' });

    const res = await request(app, 'DELETE', '/api/tests/TC-001');
    expect(res.status).toBe(200);
    expect(res.body.deleted).toBe(true);
  });
});

// --- Feedback API ---
describe('POST /api/feedback', () => {
  it('adds feedback to a task', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Task' });
    const res = await request(app, 'POST', '/api/feedback', {
      target: 'TASK-001',
      message: 'Great job',
      author: 'human',
    });
    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Great job');
  });

  it('returns 400 without required fields', async () => {
    const res = await request(app, 'POST', '/api/feedback', { target: 'TASK-001' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/feedback', () => {
  it('lists feedback for a target', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'Task' });
    await request(app, 'POST', '/api/feedback', {
      target: 'TASK-001', message: 'Note 1', author: 'human',
    });
    await request(app, 'POST', '/api/feedback', {
      target: 'TASK-001', message: 'Note 2', author: 'ai',
    });

    const res = await request(app, 'GET', '/api/feedback?target=TASK-001');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it('returns 400 without target', async () => {
    const res = await request(app, 'GET', '/api/feedback');
    expect(res.status).toBe(400);
  });
});

// --- Stats API ---
describe('GET /api/stats', () => {
  it('returns zeroed stats initially', async () => {
    const res = await request(app, 'GET', '/api/stats');
    expect(res.status).toBe(200);
    expect(res.body.tasks.total).toBe(0);
    expect(res.body.testCases.total).toBe(0);
  });

  it('counts tasks and tests correctly', async () => {
    await request(app, 'POST', '/api/tasks', { title: 'A' });
    await request(app, 'POST', '/api/tasks', { title: 'B' });
    await request(app, 'PUT', '/api/tasks/TASK-001', { status: 'done' });

    await request(app, 'POST', '/api/tests', { title: 'T1', taskId: 'TASK-001' });
    await request(app, 'POST', '/api/tests', { title: 'T2', taskId: 'TASK-002' });
    await request(app, 'PUT', '/api/tests/TC-001', { status: 'pass' });

    const res = await request(app, 'GET', '/api/stats');
    expect(res.body.tasks.total).toBe(2);
    expect(res.body.tasks.done).toBe(1);
    expect(res.body.tasks.todo).toBe(1);
    expect(res.body.testCases.total).toBe(2);
    expect(res.body.testCases.pass).toBe(1);
    expect(res.body.testCases.pending).toBe(1);
  });
});

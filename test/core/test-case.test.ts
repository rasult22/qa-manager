import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { createTask, getTask } from '../../src/core/task';
import {
  createTestCase,
  getTestCase,
  listTestCases,
  updateTestCase,
  deleteTestCase,
} from '../../src/core/test-case';
import { createTempQaDir, cleanupTempDir } from '../helpers';

let qaDir: string;

beforeEach(() => {
  qaDir = createTempQaDir();
  createTask(qaDir, { title: 'Parent task' });
});
afterEach(() => { cleanupTempDir(qaDir); });

describe('createTestCase', () => {
  it('creates a test case with defaults', () => {
    const tc = createTestCase(qaDir, { title: 'Login test', taskId: 'TASK-001' });
    expect(tc.data.id).toBe('TC-001');
    expect(tc.data.title).toBe('Login test');
    expect(tc.data.taskId).toBe('TASK-001');
    expect(tc.data.status).toBe('pending');
    expect(tc.data.testedAt).toBeNull();
    expect(tc.data.testedBy).toBeNull();
  });

  it('creates with steps and expected result', () => {
    const tc = createTestCase(qaDir, {
      title: 'Test',
      taskId: 'TASK-001',
      steps: '1. Go to page\n2. Click button',
      expectedResult: 'Success message appears',
    });
    expect(tc.content).toContain('1. Go to page');
    expect(tc.content).toContain('Success message appears');
  });

  it('links test case to parent task', () => {
    createTestCase(qaDir, { title: 'Test', taskId: 'TASK-001' });
    const task = getTask(qaDir, 'TASK-001');
    expect(task.data.testCases).toContain('TC-001');
  });

  it('creates file on disk', () => {
    createTestCase(qaDir, { title: 'Disk', taskId: 'TASK-001' });
    expect(fs.existsSync(path.join(qaDir, 'test-cases', 'TC-001.md'))).toBe(true);
  });
});

describe('getTestCase', () => {
  it('reads a test case by ID', () => {
    createTestCase(qaDir, { title: 'Get me', taskId: 'TASK-001' });
    const tc = getTestCase(qaDir, 'TC-001');
    expect(tc.data.title).toBe('Get me');
  });

  it('throws for non-existent test case', () => {
    expect(() => getTestCase(qaDir, 'TC-999')).toThrow();
  });
});

describe('listTestCases', () => {
  it('returns all test cases', () => {
    createTestCase(qaDir, { title: 'A', taskId: 'TASK-001' });
    createTestCase(qaDir, { title: 'B', taskId: 'TASK-001' });
    expect(listTestCases(qaDir)).toHaveLength(2);
  });

  it('filters by taskId', () => {
    createTask(qaDir, { title: 'Second task' });
    createTestCase(qaDir, { title: 'A', taskId: 'TASK-001' });
    createTestCase(qaDir, { title: 'B', taskId: 'TASK-002' });
    expect(listTestCases(qaDir, { taskId: 'TASK-001' })).toHaveLength(1);
    expect(listTestCases(qaDir, { taskId: 'TASK-002' })).toHaveLength(1);
  });

  it('filters by status', () => {
    createTestCase(qaDir, { title: 'A', taskId: 'TASK-001' });
    createTestCase(qaDir, { title: 'B', taskId: 'TASK-001' });
    updateTestCase(qaDir, 'TC-001', { status: 'pass' });

    expect(listTestCases(qaDir, { status: 'pass' })).toHaveLength(1);
    expect(listTestCases(qaDir, { status: 'pending' })).toHaveLength(1);
  });
});

describe('updateTestCase', () => {
  it('updates status and sets testedAt', () => {
    createTestCase(qaDir, { title: 'Test', taskId: 'TASK-001' });
    const updated = updateTestCase(qaDir, 'TC-001', { status: 'pass' });
    expect(updated.data.status).toBe('pass');
    expect(updated.data.testedAt).toBeTruthy();
  });

  it('defaults testedBy to human when status changes', () => {
    createTestCase(qaDir, { title: 'Test', taskId: 'TASK-001' });
    updateTestCase(qaDir, 'TC-001', { status: 'fail' });
    const tc = getTestCase(qaDir, 'TC-001');
    expect(tc.data.testedBy).toBe('human');
  });

  it('respects explicit testedBy', () => {
    createTestCase(qaDir, { title: 'Test', taskId: 'TASK-001' });
    updateTestCase(qaDir, 'TC-001', { status: 'pass', testedBy: 'ai' });
    expect(getTestCase(qaDir, 'TC-001').data.testedBy).toBe('ai');
  });

  it('updates actual result in content', () => {
    createTestCase(qaDir, { title: 'Test', taskId: 'TASK-001' });
    updateTestCase(qaDir, 'TC-001', { actualResult: 'It worked!' });
    const tc = getTestCase(qaDir, 'TC-001');
    expect(tc.content).toContain('It worked!');
    expect(tc.content).not.toContain('Pending testing');
  });

  it('updates title', () => {
    createTestCase(qaDir, { title: 'Old', taskId: 'TASK-001' });
    updateTestCase(qaDir, 'TC-001', { title: 'New' });
    expect(getTestCase(qaDir, 'TC-001').data.title).toBe('New');
  });

  it('does not set testedAt when status is unchanged', () => {
    createTestCase(qaDir, { title: 'Test', taskId: 'TASK-001' });
    // Status stays pending
    updateTestCase(qaDir, 'TC-001', { title: 'Renamed' });
    const tc = getTestCase(qaDir, 'TC-001');
    expect(tc.data.testedAt).toBeNull();
  });
});

describe('deleteTestCase', () => {
  it('removes the file', () => {
    createTestCase(qaDir, { title: 'Test', taskId: 'TASK-001' });
    deleteTestCase(qaDir, 'TC-001');
    expect(fs.existsSync(path.join(qaDir, 'test-cases', 'TC-001.md'))).toBe(false);
  });

  it('does not throw for non-existent test case', () => {
    expect(() => deleteTestCase(qaDir, 'TC-999')).not.toThrow();
  });
});

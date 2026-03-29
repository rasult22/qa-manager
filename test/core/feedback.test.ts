import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTask } from '../../src/core/task';
import { createTestCase } from '../../src/core/test-case';
import { addFeedback, listFeedback } from '../../src/core/feedback';
import { createTempQaDir, cleanupTempDir } from '../helpers';

let qaDir: string;

beforeEach(() => {
  qaDir = createTempQaDir();
  createTask(qaDir, { title: 'Task for feedback' });
  createTestCase(qaDir, { title: 'Test for feedback', taskId: 'TASK-001' });
});
afterEach(() => { cleanupTempDir(qaDir); });

describe('addFeedback', () => {
  it('adds feedback to a task', () => {
    const entry = addFeedback(qaDir, {
      target: 'TASK-001',
      message: 'Looks good',
      author: 'human',
    });
    expect(entry.author).toBe('human');
    expect(entry.message).toBe('Looks good');
    expect(entry.timestamp).toBeTruthy();
  });

  it('adds feedback to a test case', () => {
    const entry = addFeedback(qaDir, {
      target: 'TC-001',
      message: 'Test passed manually',
      author: 'human',
      status: 'pass',
    });
    expect(entry.status).toBe('pass');
  });

  it('defaults author to human', () => {
    const entry = addFeedback(qaDir, {
      target: 'TASK-001',
      message: 'Default author',
    });
    expect(entry.author).toBe('human');
  });

  it('supports AI author', () => {
    const entry = addFeedback(qaDir, {
      target: 'TASK-001',
      message: 'Fixed the issue',
      author: 'ai',
    });
    expect(entry.author).toBe('ai');
  });

  it('throws for invalid target prefix', () => {
    expect(() =>
      addFeedback(qaDir, { target: 'BUG-001', message: 'Hi' })
    ).toThrow('Invalid target ID');
  });

  it('throws for non-existent target', () => {
    expect(() =>
      addFeedback(qaDir, { target: 'TASK-999', message: 'Hi' })
    ).toThrow('Target not found');
  });
});

describe('listFeedback', () => {
  it('returns empty array when no feedback', () => {
    const entries = listFeedback(qaDir, 'TASK-001');
    expect(entries).toEqual([]);
  });

  it('returns feedback entries in order', () => {
    addFeedback(qaDir, { target: 'TASK-001', message: 'First', author: 'human' });
    addFeedback(qaDir, { target: 'TASK-001', message: 'Second', author: 'ai' });

    const entries = listFeedback(qaDir, 'TASK-001');
    expect(entries).toHaveLength(2);
    expect(entries[0].message).toBe('First');
    expect(entries[0].author).toBe('human');
    expect(entries[1].message).toBe('Second');
    expect(entries[1].author).toBe('ai');
  });

  it('parses status from feedback headers', () => {
    addFeedback(qaDir, {
      target: 'TC-001',
      message: 'Failed',
      author: 'human',
      status: 'fail',
    });

    const entries = listFeedback(qaDir, 'TC-001');
    expect(entries).toHaveLength(1);
    expect(entries[0].status).toBe('fail');
  });

  it('throws for non-existent target', () => {
    expect(() => listFeedback(qaDir, 'TASK-999')).toThrow('Target not found');
  });
});

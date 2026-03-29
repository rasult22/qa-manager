import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { createTask, getTask, listTasks, updateTask, deleteTask, linkTestCase } from '../../src/core/task';
import { readConfig } from '../../src/core/store';
import { createTempQaDir, cleanupTempDir } from '../helpers';

let qaDir: string;

beforeEach(() => { qaDir = createTempQaDir(); });
afterEach(() => { cleanupTempDir(qaDir); });

describe('createTask', () => {
  it('creates a task with default values', () => {
    const task = createTask(qaDir, { title: 'My task' });
    expect(task.data.id).toBe('TASK-001');
    expect(task.data.title).toBe('My task');
    expect(task.data.status).toBe('todo');
    expect(task.data.priority).toBe('medium');
    expect(task.data.testCases).toEqual([]);
    expect(task.data.createdAt).toBeTruthy();
  });

  it('creates a task with custom priority and description', () => {
    const task = createTask(qaDir, {
      title: 'Important task',
      description: 'Do the thing',
      priority: 'critical',
    });
    expect(task.data.priority).toBe('critical');
    expect(task.content).toContain('Do the thing');
  });

  it('creates the markdown file on disk', () => {
    createTask(qaDir, { title: 'Disk test' });
    const filePath = path.join(qaDir, 'tasks', 'TASK-001.md');
    expect(fs.existsSync(filePath)).toBe(true);
    const raw = fs.readFileSync(filePath, 'utf-8');
    expect(raw).toContain('title: Disk test');
  });

  it('increments ID counter', () => {
    createTask(qaDir, { title: 'First' });
    createTask(qaDir, { title: 'Second' });
    const config = readConfig(qaDir);
    expect(config.nextTaskId).toBe(3);
  });
});

describe('getTask', () => {
  it('reads a task by ID', () => {
    createTask(qaDir, { title: 'Fetch me' });
    const task = getTask(qaDir, 'TASK-001');
    expect(task.data.title).toBe('Fetch me');
    expect(task.content).toContain('## Description');
  });

  it('throws for non-existent task', () => {
    expect(() => getTask(qaDir, 'TASK-999')).toThrow();
  });
});

describe('listTasks', () => {
  it('returns all tasks', () => {
    createTask(qaDir, { title: 'A' });
    createTask(qaDir, { title: 'B' });
    createTask(qaDir, { title: 'C' });
    const tasks = listTasks(qaDir);
    expect(tasks).toHaveLength(3);
  });

  it('returns empty array when no tasks', () => {
    expect(listTasks(qaDir)).toEqual([]);
  });

  it('filters by status', () => {
    createTask(qaDir, { title: 'A' });
    createTask(qaDir, { title: 'B' });
    updateTask(qaDir, 'TASK-001', { status: 'in-progress' });

    expect(listTasks(qaDir, { status: 'todo' })).toHaveLength(1);
    expect(listTasks(qaDir, { status: 'in-progress' })).toHaveLength(1);
    expect(listTasks(qaDir, { status: 'done' })).toHaveLength(0);
  });
});

describe('updateTask', () => {
  it('updates title', () => {
    createTask(qaDir, { title: 'Old' });
    const updated = updateTask(qaDir, 'TASK-001', { title: 'New' });
    expect(updated.data.title).toBe('New');
    // Persisted
    expect(getTask(qaDir, 'TASK-001').data.title).toBe('New');
  });

  it('updates status', () => {
    createTask(qaDir, { title: 'Task' });
    updateTask(qaDir, 'TASK-001', { status: 'done' });
    expect(getTask(qaDir, 'TASK-001').data.status).toBe('done');
  });

  it('updates priority', () => {
    createTask(qaDir, { title: 'Task' });
    updateTask(qaDir, 'TASK-001', { priority: 'critical' });
    expect(getTask(qaDir, 'TASK-001').data.priority).toBe('critical');
  });

  it('updates content', () => {
    createTask(qaDir, { title: 'Task' });
    updateTask(qaDir, 'TASK-001', { content: '## New Content\nHello' });
    expect(getTask(qaDir, 'TASK-001').content).toContain('New Content');
  });

  it('updates updatedAt timestamp', async () => {
    const task = createTask(qaDir, { title: 'Task' });
    const originalUpdated = task.data.updatedAt;
    await new Promise((r) => setTimeout(r, 10));
    const updated = updateTask(qaDir, 'TASK-001', { title: 'Changed' });
    expect(updated.data.updatedAt).not.toBe(originalUpdated);
  });

  it('preserves unchanged fields', () => {
    createTask(qaDir, { title: 'Task', priority: 'high' });
    updateTask(qaDir, 'TASK-001', { status: 'in-progress' });
    const task = getTask(qaDir, 'TASK-001');
    expect(task.data.title).toBe('Task');
    expect(task.data.priority).toBe('high');
  });
});

describe('deleteTask', () => {
  it('removes the task file', () => {
    createTask(qaDir, { title: 'To delete' });
    const filePath = path.join(qaDir, 'tasks', 'TASK-001.md');
    expect(fs.existsSync(filePath)).toBe(true);
    deleteTask(qaDir, 'TASK-001');
    expect(fs.existsSync(filePath)).toBe(false);
  });

  it('does not throw for non-existent task', () => {
    expect(() => deleteTask(qaDir, 'TASK-999')).not.toThrow();
  });
});

describe('linkTestCase', () => {
  it('adds test case ID to task', () => {
    createTask(qaDir, { title: 'Task' });
    linkTestCase(qaDir, 'TASK-001', 'TC-001');
    const task = getTask(qaDir, 'TASK-001');
    expect(task.data.testCases).toContain('TC-001');
  });

  it('does not add duplicate', () => {
    createTask(qaDir, { title: 'Task' });
    linkTestCase(qaDir, 'TASK-001', 'TC-001');
    linkTestCase(qaDir, 'TASK-001', 'TC-001');
    const task = getTask(qaDir, 'TASK-001');
    expect(task.data.testCases).toEqual(['TC-001']);
  });

  it('adds multiple test case IDs', () => {
    createTask(qaDir, { title: 'Task' });
    linkTestCase(qaDir, 'TASK-001', 'TC-001');
    linkTestCase(qaDir, 'TASK-001', 'TC-002');
    const task = getTask(qaDir, 'TASK-001');
    expect(task.data.testCases).toEqual(['TC-001', 'TC-002']);
  });
});

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const CLI_DIST = path.join(PROJECT_ROOT, 'dist', 'cli', 'index.js');

let tmpDir: string;
const cli = (args: string) => {
  return execSync(
    `node "${CLI_DIST}" ${args}`,
    { cwd: tmpDir, encoding: 'utf-8', env: { ...process.env, NO_COLOR: '1' }, timeout: 10000 }
  ).trim();
};

const cliJson = (args: string) => {
  return JSON.parse(cli(`${args} --format json`));
};

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-cli-'));
  cli('init --name "Test CLI"');
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('init command', () => {
  it('creates .qa-manager directory structure', () => {
    expect(fs.existsSync(path.join(tmpDir, '.qa-manager', 'config.json'))).toBe(true);
    expect(fs.existsSync(path.join(tmpDir, '.qa-manager', 'project.md'))).toBe(true);
    expect(fs.existsSync(path.join(tmpDir, '.qa-manager', 'tasks'))).toBe(true);
    expect(fs.existsSync(path.join(tmpDir, '.qa-manager', 'test-cases'))).toBe(true);
  });

  it('refuses to init twice', () => {
    const output = cli('init');
    expect(output).toContain('already initialized');
  });
});

describe('project commands', () => {
  it('shows project info in json', () => {
    const proj = cliJson('project show');
    expect(proj.name).toBe('Test CLI');
    expect(proj.status).toBe('active');
  });

  it('updates project name', () => {
    cli('project update --name "Renamed"');
    const proj = cliJson('project show');
    expect(proj.name).toBe('Renamed');
  });

  it('updates project status', () => {
    cli('project update --status paused');
    const proj = cliJson('project show');
    expect(proj.status).toBe('paused');
  });
});

describe('task commands', () => {
  it('creates and lists tasks', () => {
    cli('task create --title "First task" --priority high');
    cli('task create --title "Second task"');

    const tasks = cliJson('task list');
    expect(tasks).toHaveLength(2);
    expect(tasks[0].id).toBe('TASK-001');
    expect(tasks[0].title).toBe('First task');
    expect(tasks[0].priority).toBe('high');
    expect(tasks[1].id).toBe('TASK-002');
  });

  it('shows a task', () => {
    cli('task create --title "Show me"');
    const task = cliJson('task show TASK-001');
    expect(task.title).toBe('Show me');
    expect(task.status).toBe('todo');
  });

  it('updates task status', () => {
    cli('task create --title "To update"');
    cli('task update TASK-001 --status in-progress');
    const task = cliJson('task show TASK-001');
    expect(task.status).toBe('in-progress');
  });

  it('deletes a task', () => {
    cli('task create --title "To delete"');
    cli('task delete TASK-001');
    const tasks = cliJson('task list');
    expect(tasks).toHaveLength(0);
  });

  it('filters by module', () => {
    cli('task create --title "A" --module CLI');
    cli('task create --title "B" --module Web');
    const tasks = cliJson('task list --module CLI');
    expect(tasks).toHaveLength(1);
    expect(tasks[0].module).toBe('CLI');
  });

  it('filters by status', () => {
    cli('task create --title "A"');
    cli('task create --title "B"');
    cli('task update TASK-001 --status done');
    const tasks = cliJson('task list --status todo');
    expect(tasks).toHaveLength(1);
    expect(tasks[0].id).toBe('TASK-002');
  });
});

describe('test commands', () => {
  beforeEach(() => {
    cli('task create --title "Parent task"');
  });

  it('creates and lists test cases', () => {
    cli('test create --title "Test A" --task TASK-001');
    cli('test create --title "Test B" --task TASK-001');

    const tests = cliJson('test list');
    expect(tests).toHaveLength(2);
    expect(tests[0].taskId).toBe('TASK-001');
  });

  it('shows a test case', () => {
    cli('test create --title "Show me" --task TASK-001 --steps "1. Step one" --expected "It works"');
    const tc = cliJson('test show TC-001');
    expect(tc.title).toBe('Show me');
    expect(tc.status).toBe('pending');
    expect(tc.content).toContain('Step one');
  });

  it('updates test status', () => {
    cli('test create --title "Pass me" --task TASK-001');
    cli('test update TC-001 --status pass');
    const tc = cliJson('test show TC-001');
    expect(tc.status).toBe('pass');
    expect(tc.testedAt).toBeTruthy();
  });

  it('deletes a test case', () => {
    cli('test create --title "Delete me" --task TASK-001');
    cli('test delete TC-001');
    const tests = cliJson('test list');
    expect(tests).toHaveLength(0);
  });

  it('rejects test creation for non-existent task', () => {
    expect(() => cli('test create --title "Bad" --task TASK-999')).toThrow();
  });

  it('filters by task', () => {
    cli('task create --title "Second task"');
    cli('test create --title "A" --task TASK-001');
    cli('test create --title "B" --task TASK-002');
    const tests = cliJson('test list --task TASK-002');
    expect(tests).toHaveLength(1);
    expect(tests[0].taskId).toBe('TASK-002');
  });
});

describe('feedback commands', () => {
  beforeEach(() => {
    cli('task create --title "Feedback target"');
  });

  it('adds and lists feedback', () => {
    cli('feedback add --target TASK-001 --message "Looks good" --author human');
    cli('feedback add --target TASK-001 --message "AI agrees" --author ai');

    const feedback = cliJson('feedback list --target TASK-001');
    expect(feedback).toHaveLength(2);
    expect(feedback[0].message).toBe('Looks good');
    expect(feedback[0].author).toBe('human');
    expect(feedback[1].author).toBe('ai');
  });

  it('adds feedback with test status', () => {
    cli('test create --title "Test" --task TASK-001');
    cli('feedback add --target TC-001 --message "Passed" --author human --status pass');

    const feedback = cliJson('feedback list --target TC-001');
    expect(feedback).toHaveLength(1);
    expect(feedback[0].status).toBe('pass');
  });
});

describe('context command', () => {
  it('returns full project context', () => {
    cli('task create --title "Task A" --priority high');
    cli('test create --title "Test 1" --task TASK-001');
    cli('test update TC-001 --status fail');

    const ctx = cliJson('context');
    expect(ctx.project.name).toBe('Test CLI');
    expect(ctx.summary.totalTasks).toBe(1);
    expect(ctx.summary.totalTests).toBe(1);
    expect(ctx.tasks).toHaveLength(1);
    expect(ctx.tasks[0].testCases).toHaveLength(1);
    expect(ctx.actionNeeded.length).toBeGreaterThan(0);
    expect(ctx.actionNeeded.some((a: any) => a.type === 'failed-test')).toBe(true);
  });
});

describe('error handling', () => {
  it('shows clean error for non-existent task', () => {
    expect(() => cli('task show TASK-999')).toThrow();
  });

  it('shows clean error for non-existent test case', () => {
    expect(() => cli('test show TC-999')).toThrow();
  });
});

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  resolveQaDir,
  readEntity,
  writeEntity,
  listEntities,
  readConfig,
  writeConfig,
  getNextId,
} from '../../src/core/store';
import { Config } from '../../src/core/types';
import { createTempQaDir, cleanupTempDir } from '../helpers';

let qaDir: string;

beforeEach(() => { qaDir = createTempQaDir(); });
afterEach(() => { cleanupTempDir(qaDir); });

describe('resolveQaDir', () => {
  it('finds .qa-manager in the given directory', () => {
    const root = path.dirname(qaDir);
    const result = resolveQaDir(root);
    expect(result).toBe(qaDir);
  });

  it('finds .qa-manager walking up from a subdirectory', () => {
    const root = path.dirname(qaDir);
    const subDir = path.join(root, 'src', 'components');
    fs.mkdirSync(subDir, { recursive: true });
    const result = resolveQaDir(subDir);
    expect(result).toBe(qaDir);
  });

  it('throws when no .qa-manager found', () => {
    const tmpDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'qa-none-'));
    expect(() => resolveQaDir(tmpDir)).toThrow('Not a qa-manager project');
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});

describe('readEntity / writeEntity', () => {
  it('writes and reads back entity with frontmatter', () => {
    const filePath = path.join(qaDir, 'test-entity.md');
    const data = { id: 'TEST-001', title: 'Hello', count: 42 };
    const content = '## Description\nSome content here';

    writeEntity(filePath, data, content);

    const result = readEntity<typeof data>(filePath);
    expect(result.data.id).toBe('TEST-001');
    expect(result.data.title).toBe('Hello');
    expect(result.data.count).toBe(42);
    expect(result.content).toContain('Some content here');
  });

  it('creates directories if they do not exist', () => {
    const filePath = path.join(qaDir, 'deep', 'nested', 'entity.md');
    writeEntity(filePath, { key: 'value' }, 'content');
    expect(fs.existsSync(filePath)).toBe(true);
  });

  it('overwrites existing entity atomically', () => {
    const filePath = path.join(qaDir, 'overwrite.md');
    writeEntity(filePath, { v: 1 }, 'first');
    writeEntity(filePath, { v: 2 }, 'second');
    const result = readEntity<{ v: number }>(filePath);
    expect(result.data.v).toBe(2);
    expect(result.content).toBe('second');
    // No .tmp file left behind
    expect(fs.existsSync(filePath + '.tmp')).toBe(false);
  });
});

describe('listEntities', () => {
  it('returns empty array for empty directory', () => {
    const result = listEntities(path.join(qaDir, 'tasks'));
    expect(result).toEqual([]);
  });

  it('returns empty array for non-existent directory', () => {
    const result = listEntities(path.join(qaDir, 'nonexistent'));
    expect(result).toEqual([]);
  });

  it('returns sorted entities', () => {
    const tasksDir = path.join(qaDir, 'tasks');
    writeEntity(path.join(tasksDir, 'TASK-002.md'), { id: 'TASK-002' }, 'b');
    writeEntity(path.join(tasksDir, 'TASK-001.md'), { id: 'TASK-001' }, 'a');
    writeEntity(path.join(tasksDir, 'TASK-003.md'), { id: 'TASK-003' }, 'c');

    const result = listEntities<{ id: string }>(tasksDir);
    expect(result).toHaveLength(3);
    expect(result[0].data.id).toBe('TASK-001');
    expect(result[1].data.id).toBe('TASK-002');
    expect(result[2].data.id).toBe('TASK-003');
  });

  it('ignores non-md files', () => {
    const tasksDir = path.join(qaDir, 'tasks');
    writeEntity(path.join(tasksDir, 'TASK-001.md'), { id: 'TASK-001' }, 'a');
    fs.writeFileSync(path.join(tasksDir, 'notes.txt'), 'not markdown');

    const result = listEntities(tasksDir);
    expect(result).toHaveLength(1);
  });
});

describe('readConfig / writeConfig', () => {
  it('reads initial config', () => {
    const config = readConfig(qaDir);
    expect(config.version).toBe('1.0.0');
    expect(config.port).toBe(3847);
    expect(config.nextTaskId).toBe(1);
    expect(config.nextTestCaseId).toBe(1);
  });

  it('writes and reads updated config', () => {
    const config = readConfig(qaDir);
    config.nextTaskId = 5;
    config.port = 4000;
    writeConfig(qaDir, config);

    const updated = readConfig(qaDir);
    expect(updated.nextTaskId).toBe(5);
    expect(updated.port).toBe(4000);
  });
});

describe('getNextId', () => {
  it('generates sequential TASK IDs', () => {
    expect(getNextId(qaDir, 'TASK')).toBe('TASK-001');
    expect(getNextId(qaDir, 'TASK')).toBe('TASK-002');
    expect(getNextId(qaDir, 'TASK')).toBe('TASK-003');
  });

  it('generates sequential TC IDs', () => {
    expect(getNextId(qaDir, 'TC')).toBe('TC-001');
    expect(getNextId(qaDir, 'TC')).toBe('TC-002');
  });

  it('TASK and TC counters are independent', () => {
    expect(getNextId(qaDir, 'TASK')).toBe('TASK-001');
    expect(getNextId(qaDir, 'TC')).toBe('TC-001');
    expect(getNextId(qaDir, 'TASK')).toBe('TASK-002');
    expect(getNextId(qaDir, 'TC')).toBe('TC-002');
  });

  it('pads numbers to 3 digits', () => {
    const config = readConfig(qaDir);
    config.nextTaskId = 42;
    writeConfig(qaDir, config);
    expect(getNextId(qaDir, 'TASK')).toBe('TASK-042');
  });

  it('extends beyond 3 digits for large numbers', () => {
    const config = readConfig(qaDir);
    config.nextTaskId = 1000;
    writeConfig(qaDir, config);
    expect(getNextId(qaDir, 'TASK')).toBe('TASK-1000');
  });
});

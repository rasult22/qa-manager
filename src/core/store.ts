import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { Config } from './types.js';
import { migrateConfig, needsMigration } from './migrate.js';

const QA_DIR = '.qa-manager';
const CONFIG_FILE = 'config.json';
const LOCK_FILE = 'config.lock';

export function resolveQaDir(from?: string): string {
  let dir = from || process.cwd();
  while (true) {
    const candidate = path.join(dir, QA_DIR);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      return candidate;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      throw new Error(
        'Not a qa-manager project. Run "qa-manager init" first.'
      );
    }
    dir = parent;
  }
}

export function readEntity<T>(filePath: string): { data: T; content: string } {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const parsed = matter(raw);
  return {
    data: parsed.data as T,
    content: parsed.content.trim(),
  };
}

export function writeEntity<T extends Record<string, any>>(
  filePath: string,
  data: T,
  content: string
): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const output = matter.stringify('\n' + content + '\n', data);
  const tmpPath = filePath + '.tmp';
  fs.writeFileSync(tmpPath, output, 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

export function listEntities<T>(dirPath: string): { data: T; content: string }[] {
  if (!fs.existsSync(dirPath)) return [];
  const files = fs.readdirSync(dirPath).filter((f) => f.endsWith('.md')).sort();
  return files.map((f) => readEntity<T>(path.join(dirPath, f)));
}

export function readConfig(qaDir: string): Config {
  const configPath = path.join(qaDir, CONFIG_FILE);
  const raw = fs.readFileSync(configPath, 'utf-8');
  const config = JSON.parse(raw);
  if (needsMigration(config)) {
    const migrated = migrateConfig(config);
    writeConfig(qaDir, migrated);
    return migrated;
  }
  return config as Config;
}

export function writeConfig(qaDir: string, config: Config): void {
  const configPath = path.join(qaDir, CONFIG_FILE);
  const tmpPath = configPath + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(config, null, 2) + '\n', 'utf-8');
  fs.renameSync(tmpPath, configPath);
}

function acquireLock(qaDir: string): void {
  const lockPath = path.join(qaDir, LOCK_FILE);
  const timeout = 5000;
  const start = Date.now();
  while (true) {
    try {
      fs.writeFileSync(lockPath, String(process.pid), { flag: 'wx' });
      return;
    } catch {
      if (Date.now() - start > timeout) {
        // Stale lock — force remove and retry once
        try { fs.unlinkSync(lockPath); } catch {}
        try {
          fs.writeFileSync(lockPath, String(process.pid), { flag: 'wx' });
          return;
        } catch {
          throw new Error('Failed to acquire config lock');
        }
      }
      // Busy-wait briefly
      const wait = Date.now() + 50;
      while (Date.now() < wait) {}
    }
  }
}

function releaseLock(qaDir: string): void {
  try { fs.unlinkSync(path.join(qaDir, LOCK_FILE)); } catch {}
}

export function getNextId(qaDir: string, prefix: 'TASK' | 'TC'): string {
  acquireLock(qaDir);
  try {
    const config = readConfig(qaDir);
    const key = prefix === 'TASK' ? 'nextTaskId' : 'nextTestCaseId';
    const num = config[key];
    config[key] = num + 1;
    writeConfig(qaDir, config);
    const padded = String(num).padStart(3, '0');
    return `${prefix}-${padded}`;
  } finally {
    releaseLock(qaDir);
  }
}

export function getTasksDir(qaDir: string): string {
  return path.join(qaDir, 'tasks');
}

export function getTestCasesDir(qaDir: string): string {
  return path.join(qaDir, 'test-cases');
}

export function getProjectPath(qaDir: string): string {
  return path.join(qaDir, 'project.md');
}

export function getTaskPath(qaDir: string, id: string): string {
  return path.join(getTasksDir(qaDir), `${id}.md`);
}

export function getTestCasePath(qaDir: string, id: string): string {
  return path.join(getTestCasesDir(qaDir), `${id}.md`);
}

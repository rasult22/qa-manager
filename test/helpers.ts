import fs from 'fs';
import path from 'path';
import os from 'os';
import { Config, ProjectData } from '../src/core/types';
import { writeEntity } from '../src/core/store';

export function createTempQaDir(): string {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-test-'));
  const qaDir = path.join(tmpDir, '.qa-manager');

  fs.mkdirSync(qaDir);
  fs.mkdirSync(path.join(qaDir, 'tasks'));
  fs.mkdirSync(path.join(qaDir, 'test-cases'));

  const config: Config = {
    version: '1.0.0',
    port: 3847,
    nextTaskId: 1,
    nextTestCaseId: 1,
  };
  fs.writeFileSync(
    path.join(qaDir, 'config.json'),
    JSON.stringify(config, null, 2) + '\n'
  );

  const projectData: ProjectData = {
    name: 'Test Project',
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  writeEntity(
    path.join(qaDir, 'project.md'),
    projectData,
    '## Mission\nTest project\n\n## Description\nA test\n\n## Goals\n- Goal 1'
  );

  return qaDir;
}

export function cleanupTempDir(qaDir: string): void {
  const root = path.dirname(qaDir);
  fs.rmSync(root, { recursive: true, force: true });
}

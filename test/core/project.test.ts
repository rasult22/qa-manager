import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getProject, updateProject } from '../../src/core/project';
import { createTempQaDir, cleanupTempDir } from '../helpers';

let qaDir: string;

beforeEach(() => { qaDir = createTempQaDir(); });
afterEach(() => { cleanupTempDir(qaDir); });

describe('getProject', () => {
  it('reads project data', () => {
    const project = getProject(qaDir);
    expect(project.data.status).toBe('active');
    expect(project.content).toContain('Mission');
  });
});

describe('updateProject', () => {
  it('updates status', () => {
    const updated = updateProject(qaDir, { status: 'paused' });
    expect(updated.data.status).toBe('paused');
    // Persisted
    expect(getProject(qaDir).data.status).toBe('paused');
  });

  it('updates content', () => {
    const updated = updateProject(qaDir, {}, '## Mission\nNew mission');
    expect(updated.content).toContain('New mission');
    expect(getProject(qaDir).content).toContain('New mission');
  });

  it('preserves content when not provided', () => {
    const original = getProject(qaDir);
    updateProject(qaDir, { status: 'completed' });
    const after = getProject(qaDir);
    expect(after.content).toBe(original.content);
  });

  it('updates updatedAt', () => {
    const before = getProject(qaDir).data.updatedAt;
    updateProject(qaDir, { status: 'paused' });
    const after = getProject(qaDir).data.updatedAt;
    expect(after).not.toBe(before);
  });
});

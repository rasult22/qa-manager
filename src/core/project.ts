import { ProjectData, Project } from './types.js';
import { readEntity, writeEntity, getProjectPath } from './store.js';
import { validateProjectData } from './validate.js';

export function getProject(qaDir: string): Project {
  const entity = readEntity<ProjectData>(getProjectPath(qaDir));
  validateProjectData(entity.data as Record<string, any>);
  return entity;
}

export function updateProject(
  qaDir: string,
  updates: Partial<ProjectData>,
  content?: string
): Project {
  const current = getProject(qaDir);
  const data: ProjectData = {
    ...current.data,
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  const body = content !== undefined ? content : current.content;
  writeEntity(getProjectPath(qaDir), data, body);
  return { data, content: body };
}

import fs from 'fs';
import { TaskData, Task, TaskStatus, TaskPriority } from './types.js';
import {
  readEntity,
  writeEntity,
  listEntities,
  getNextId,
  getTasksDir,
  getTaskPath,
} from './store.js';
import { validateTaskData } from './validate.js';

export interface CreateTaskInput {
  title: string;
  description?: string;
  acceptanceCriteria?: string;
  priority?: TaskPriority;
  module?: string;
}

export interface UpdateTaskInput {
  title?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  module?: string;
  content?: string;
  testCases?: string[];
}

export function createTask(qaDir: string, input: CreateTaskInput): Task {
  const id = getNextId(qaDir, 'TASK');
  const now = new Date().toISOString();
  const data: TaskData = {
    id,
    title: input.title,
    module: input.module || '',
    status: 'todo',
    priority: input.priority || 'medium',
    testCases: [],
    createdAt: now,
    updatedAt: now,
  };
  const content = `## Description\n${input.description || ''}\n\n## Acceptance Criteria\n${input.acceptanceCriteria || ''}\n\n## Feedback`;
  writeEntity(getTaskPath(qaDir, id), data, content);
  return { data, content };
}

export function getTask(qaDir: string, id: string): Task {
  const entity = readEntity<TaskData>(getTaskPath(qaDir, id));
  validateTaskData(entity.data as Record<string, any>);
  return entity;
}

export function listTasks(qaDir: string, filters?: { status?: TaskStatus; module?: string }): Task[] {
  let tasks = listEntities<TaskData>(getTasksDir(qaDir));
  tasks.forEach(t => validateTaskData(t.data as Record<string, any>));
  if (filters?.status) {
    tasks = tasks.filter((t) => t.data.status === filters.status);
  }
  if (filters?.module) {
    tasks = tasks.filter((t) => t.data.module === filters.module);
  }
  return tasks;
}

export function updateTask(qaDir: string, id: string, input: UpdateTaskInput): Task {
  const current = getTask(qaDir, id);
  const data: TaskData = {
    ...current.data,
    ...(input.title !== undefined && { title: input.title }),
    ...(input.status !== undefined && { status: input.status }),
    ...(input.priority !== undefined && { priority: input.priority }),
    ...(input.module !== undefined && { module: input.module }),
    ...(input.testCases !== undefined && { testCases: input.testCases }),
    updatedAt: new Date().toISOString(),
  };
  const content = input.content !== undefined ? input.content : current.content;
  writeEntity(getTaskPath(qaDir, id), data, content);
  return { data, content };
}

export function deleteTask(qaDir: string, id: string): void {
  const filePath = getTaskPath(qaDir, id);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

export function linkTestCase(qaDir: string, taskId: string, testCaseId: string): void {
  const task = getTask(qaDir, taskId);
  if (!task.data.testCases.includes(testCaseId)) {
    updateTask(qaDir, taskId, {
      testCases: [...task.data.testCases, testCaseId],
    });
  }
}

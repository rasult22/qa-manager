import { TestCaseData, TestCase, TestCaseStatus, FeedbackAuthor } from './types.js';
import fs from 'fs';
import {
  readEntity,
  writeEntity,
  listEntities,
  getNextId,
  getTestCasesDir,
  getTestCasePath,
  getTaskPath,
} from './store.js';
import { linkTestCase } from './task.js';
import { validateTestCaseData } from './validate.js';

export interface CreateTestCaseInput {
  title: string;
  taskId: string;
  module?: string;
  path?: string;
  steps?: string;
  expectedResult?: string;
}

export interface UpdateTestCaseInput {
  title?: string;
  status?: TestCaseStatus;
  testedBy?: FeedbackAuthor;
  module?: string;
  path?: string;
  actualResult?: string;
  content?: string;
}

export function createTestCase(qaDir: string, input: CreateTestCaseInput): TestCase {
  const taskPath = getTaskPath(qaDir, input.taskId);
  if (!fs.existsSync(taskPath)) {
    throw new Error(`Task not found: ${input.taskId}`);
  }
  const id = getNextId(qaDir, 'TC');
  const now = new Date().toISOString();
  const data: TestCaseData = {
    id,
    title: input.title,
    taskId: input.taskId,
    module: input.module || '',
    path: input.path || '',
    status: 'pending',
    testedAt: null,
    testedBy: null,
    createdAt: now,
    updatedAt: now,
  };
  const steps = input.steps || '';
  const expected = input.expectedResult || '';
  const content = `## Steps\n${steps}\n\n## Expected Result\n${expected}\n\n## Actual Result\n_Pending testing_\n\n## Feedback`;

  writeEntity(getTestCasePath(qaDir, id), data, content);
  linkTestCase(qaDir, input.taskId, id);
  return { data, content };
}

export function getTestCase(qaDir: string, id: string): TestCase {
  const entity = readEntity<TestCaseData>(getTestCasePath(qaDir, id));
  validateTestCaseData(entity.data as Record<string, any>);
  return entity;
}

export function listTestCases(
  qaDir: string,
  filters?: { taskId?: string; status?: TestCaseStatus; module?: string }
): TestCase[] {
  let tests = listEntities<TestCaseData>(getTestCasesDir(qaDir));
  tests.forEach(t => validateTestCaseData(t.data as Record<string, any>));
  if (filters?.taskId) {
    tests = tests.filter((t) => t.data.taskId === filters.taskId);
  }
  if (filters?.status) {
    tests = tests.filter((t) => t.data.status === filters.status);
  }
  if (filters?.module) {
    tests = tests.filter((t) => t.data.module === filters.module);
  }
  return tests;
}

export function updateTestCase(
  qaDir: string,
  id: string,
  input: UpdateTestCaseInput
): TestCase {
  const current = getTestCase(qaDir, id);
  const now = new Date().toISOString();

  const statusChanged = input.status !== undefined && input.status !== current.data.status;

  const data: TestCaseData = {
    ...current.data,
    ...(input.title !== undefined && { title: input.title }),
    ...(input.status !== undefined && { status: input.status }),
    ...(input.module !== undefined && { module: input.module }),
    ...(input.path !== undefined && { path: input.path }),
    ...(input.testedBy !== undefined && { testedBy: input.testedBy }),
    ...(statusChanged && { testedAt: now }),
    ...(statusChanged && input.testedBy === undefined && { testedBy: 'human' as FeedbackAuthor }),
    updatedAt: now,
  };

  let content = input.content !== undefined ? input.content : current.content;

  if (input.actualResult !== undefined) {
    content = content.replace(
      /## Actual Result\n[\s\S]*?(?=\n## |$)/,
      `## Actual Result\n${input.actualResult}`
    );
  }

  writeEntity(getTestCasePath(qaDir, id), data, content);
  return { data, content };
}

export function deleteTestCase(qaDir: string, id: string): void {
  const filePath = getTestCasePath(qaDir, id);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

import { ProjectData, TaskData, TestCaseData } from './types.js';

export class ValidationError extends Error {
  constructor(entity: string, field: string, message: string) {
    super(`Invalid ${entity}.${field}: ${message}`);
    this.name = 'ValidationError';
  }
}

function assertString(entity: string, field: string, value: any): void {
  if (typeof value !== 'string') {
    throw new ValidationError(entity, field, `expected string, got ${typeof value}`);
  }
}

function assertOneOf(entity: string, field: string, value: any, allowed: string[]): void {
  if (!allowed.includes(value)) {
    throw new ValidationError(entity, field, `expected one of [${allowed.join(', ')}], got "${value}"`);
  }
}

function assertArray(entity: string, field: string, value: any): void {
  if (!Array.isArray(value)) {
    throw new ValidationError(entity, field, `expected array, got ${typeof value}`);
  }
}

export function validateProjectData(data: Record<string, any>): ProjectData {
  assertString('Project', 'name', data.name);
  assertString('Project', 'status', data.status);
  assertOneOf('Project', 'status', data.status, ['active', 'paused', 'completed']);
  assertString('Project', 'createdAt', data.createdAt);
  assertString('Project', 'updatedAt', data.updatedAt);
  return data as ProjectData;
}

export function validateTaskData(data: Record<string, any>): TaskData {
  assertString('Task', 'id', data.id);
  assertString('Task', 'title', data.title);
  assertString('Task', 'status', data.status);
  assertOneOf('Task', 'status', data.status, ['todo', 'in-progress', 'done', 'blocked']);
  assertString('Task', 'priority', data.priority);
  assertOneOf('Task', 'priority', data.priority, ['low', 'medium', 'high', 'critical']);
  assertArray('Task', 'testCases', data.testCases);
  assertString('Task', 'createdAt', data.createdAt);
  assertString('Task', 'updatedAt', data.updatedAt);
  // module is optional, default to empty string
  if (data.module !== undefined && typeof data.module !== 'string') {
    throw new ValidationError('Task', 'module', `expected string, got ${typeof data.module}`);
  }
  return data as TaskData;
}

export function validateTestCaseData(data: Record<string, any>): TestCaseData {
  assertString('TestCase', 'id', data.id);
  assertString('TestCase', 'title', data.title);
  assertString('TestCase', 'taskId', data.taskId);
  assertString('TestCase', 'status', data.status);
  assertOneOf('TestCase', 'status', data.status, ['pending', 'pass', 'fail', 'skip', 'neutral']);
  assertString('TestCase', 'createdAt', data.createdAt);
  assertString('TestCase', 'updatedAt', data.updatedAt);
  // nullable fields
  if (data.testedAt !== null && data.testedAt !== undefined && typeof data.testedAt !== 'string') {
    throw new ValidationError('TestCase', 'testedAt', `expected string or null, got ${typeof data.testedAt}`);
  }
  if (data.testedBy !== null && data.testedBy !== undefined && typeof data.testedBy !== 'string') {
    throw new ValidationError('TestCase', 'testedBy', `expected string or null, got ${typeof data.testedBy}`);
  }
  return data as TestCaseData;
}

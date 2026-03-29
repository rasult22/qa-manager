import fs from 'fs';
import { FeedbackEntry, FeedbackAuthor, TestCaseStatus } from './types.js';
import { readEntity, writeEntity, listEntities, getTaskPath, getTestCasePath, getTasksDir, getTestCasesDir } from './store.js';

export interface AddFeedbackInput {
  target: string;
  message: string;
  author?: FeedbackAuthor;
  status?: TestCaseStatus;
}

function resolveTargetPath(qaDir: string, target: string): string {
  if (target.startsWith('TASK-')) return getTaskPath(qaDir, target);
  if (target.startsWith('TC-')) return getTestCasePath(qaDir, target);
  throw new Error(`Invalid target ID: ${target}. Must start with TASK- or TC-`);
}

export function addFeedback(qaDir: string, input: AddFeedbackInput): FeedbackEntry {
  const filePath = resolveTargetPath(qaDir, input.target);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Target not found: ${input.target}`);
  }

  const entity = readEntity<Record<string, any>>(filePath);
  const author = input.author || 'human';
  const now = new Date();
  const timestamp = now.toISOString().replace('T', ' ').substring(0, 16);

  let header = `### [${timestamp}] ${author.charAt(0).toUpperCase() + author.slice(1)}`;
  if (input.status) {
    header += ` (${input.status.toUpperCase()})`;
  }

  const feedbackBlock = `${header}\n${input.message}`;

  let content = entity.content;
  const feedbackIdx = content.lastIndexOf('## Feedback');
  if (feedbackIdx !== -1) {
    const before = content.substring(0, feedbackIdx + '## Feedback'.length);
    const after = content.substring(feedbackIdx + '## Feedback'.length);
    content = `${before}${after}\n\n${feedbackBlock}`;
  } else {
    content += `\n\n## Feedback\n\n${feedbackBlock}`;
  }

  entity.data.updatedAt = new Date().toISOString();
  writeEntity(filePath, entity.data, content);

  return {
    timestamp: now.toISOString(),
    author,
    status: input.status,
    message: input.message,
  };
}

export function listFeedback(qaDir: string, target: string): FeedbackEntry[] {
  const filePath = resolveTargetPath(qaDir, target);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Target not found: ${target}`);
  }

  const entity = readEntity<Record<string, any>>(filePath);
  const content = entity.content;

  const feedbackIdx = content.indexOf('## Feedback');
  if (feedbackIdx === -1) return [];

  const feedbackSection = content.substring(feedbackIdx + '## Feedback'.length);
  const entries: FeedbackEntry[] = [];

  const regex = /### \[(.+?)\] (\w+)(?:\s+\((\w+)\))?\n([\s\S]*?)(?=\n### \[|$)/g;
  let match;
  while ((match = regex.exec(feedbackSection)) !== null) {
    entries.push({
      timestamp: match[1],
      author: match[2].toLowerCase() as FeedbackAuthor,
      status: match[3]?.toLowerCase() as TestCaseStatus | undefined,
      message: match[4].trim(),
    });
  }

  return entries;
}

function parseFeedbackFromContent(content: string): FeedbackEntry[] {
  const feedbackIdx = content.indexOf('## Feedback');
  if (feedbackIdx === -1) return [];

  const feedbackSection = content.substring(feedbackIdx + '## Feedback'.length);
  const entries: FeedbackEntry[] = [];

  const regex = /### \[(.+?)\] (\w+)(?:\s+\((\w+)\))?\n([\s\S]*?)(?=\n### \[|$)/g;
  let match;
  while ((match = regex.exec(feedbackSection)) !== null) {
    entries.push({
      timestamp: match[1],
      author: match[2].toLowerCase() as FeedbackAuthor,
      status: match[3]?.toLowerCase() as TestCaseStatus | undefined,
      message: match[4].trim(),
    });
  }

  return entries;
}

export function getAllFeedback(qaDir: string): Map<string, FeedbackEntry[]> {
  const result = new Map<string, FeedbackEntry[]>();

  const tasks = listEntities<{ id: string }>(getTasksDir(qaDir));
  for (const task of tasks) {
    const entries = parseFeedbackFromContent(task.content);
    result.set(task.data.id, entries);
  }

  const testCases = listEntities<{ id: string }>(getTestCasesDir(qaDir));
  for (const tc of testCases) {
    const entries = parseFeedbackFromContent(tc.content);
    result.set(tc.data.id, entries);
  }

  return result;
}

export function buildFeedbackMap(
  entities: Array<{ data: { id: string }; content: string }>
): Map<string, FeedbackEntry[]> {
  const result = new Map<string, FeedbackEntry[]>();
  for (const entity of entities) {
    result.set(entity.data.id, parseFeedbackFromContent(entity.content));
  }
  return result;
}

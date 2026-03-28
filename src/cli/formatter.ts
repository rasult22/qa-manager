import chalk from 'chalk';
import { TaskData, TestCaseData, TaskStatus, TestCaseStatus } from '../core/types.js';

export type OutputFormat = 'json' | 'text';

export function detectFormat(explicit?: string): OutputFormat {
  if (explicit === 'json' || explicit === 'text') return explicit;
  return process.stdout.isTTY ? 'text' : 'json';
}

export function output(data: any, format: OutputFormat): void {
  if (format === 'json') {
    console.log(JSON.stringify(data, null, 2));
  } else {
    if (typeof data === 'string') {
      console.log(data);
    } else {
      console.log(JSON.stringify(data, null, 2));
    }
  }
}

const statusColors: Record<TaskStatus, (s: string) => string> = {
  'todo': chalk.gray,
  'in-progress': chalk.yellow,
  'done': chalk.green,
  'blocked': chalk.red,
};

const testStatusColors: Record<TestCaseStatus, (s: string) => string> = {
  'pending': chalk.gray,
  'pass': chalk.green,
  'fail': chalk.red,
  'skip': chalk.dim,
};

const priorityColors: Record<string, (s: string) => string> = {
  'low': chalk.dim,
  'medium': chalk.white,
  'high': chalk.yellow,
  'critical': chalk.red,
};

export function formatTaskStatus(status: TaskStatus): string {
  return statusColors[status](`[${status}]`);
}

export function formatTestStatus(status: TestCaseStatus): string {
  return testStatusColors[status](`[${status}]`);
}

export function formatPriority(priority: string): string {
  const color = priorityColors[priority] || chalk.white;
  return color(priority.toUpperCase());
}

export function formatTaskRow(task: TaskData): string {
  const id = chalk.cyan(task.id.padEnd(9));
  const status = formatTaskStatus(task.status).padEnd(22);
  const priority = formatPriority(task.priority).padEnd(18);
  const tests = task.testCases.length > 0
    ? chalk.dim(`(${task.testCases.length} tests)`)
    : '';
  return `  ${id} ${status} ${priority} ${task.title}  ${tests}`;
}

export function formatTestCaseRow(tc: TestCaseData): string {
  const id = chalk.cyan(tc.id.padEnd(7));
  const status = formatTestStatus(tc.status).padEnd(20);
  const task = chalk.dim(tc.taskId);
  return `  ${id} ${status} ${task.padEnd(10)} ${tc.title}`;
}

export function formatSuccess(message: string): string {
  return chalk.green('✓') + ' ' + message;
}

export function formatError(message: string): string {
  return chalk.red('✗') + ' ' + message;
}

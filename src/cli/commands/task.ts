import { Command } from 'commander';
import { resolveQaDir } from '../../core/store.js';
import { createTask, getTask, listTasks, updateTask, deleteTask } from '../../core/task.js';
import { listTestCases } from '../../core/test-case.js';
import { TaskStatus, TaskPriority } from '../../core/types.js';
import {
  detectFormat,
  output,
  formatTaskRow,
  formatSuccess,
  formatTestCaseRow,
  wrapAction,
} from '../formatter.js';
import chalk from 'chalk';

export function registerTaskCommand(program: Command): void {
  const task = program.command('task').description('Manage tasks');

  task
    .command('list')
    .description('List all tasks')
    .option('-s, --status <status>', 'Filter by status: todo, in-progress, done, blocked')
    .option('-m, --module <module>', 'Filter by module')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((opts) => {
      const qaDir = resolveQaDir();
      const tasks = listTasks(qaDir, { status: opts.status as TaskStatus, module: opts.module });
      const format = detectFormat(opts.format);

      if (format === 'json') {
        output(tasks.map((t) => ({ ...t.data, content: t.content })), format);
      } else {
        if (tasks.length === 0) {
          console.log(chalk.dim('\n  No tasks found.\n'));
          return;
        }
        console.log(chalk.bold('\n  Tasks\n'));
        tasks.forEach((t) => console.log(formatTaskRow(t.data)));
        console.log();
      }
    }));

  task
    .command('create')
    .description('Create a new task')
    .requiredOption('-t, --title <title>', 'Task title')
    .option('-d, --description <text>', 'Task description')
    .option('-p, --priority <priority>', 'Priority: low, medium, high, critical', 'medium')
    .option('-m, --module <module>', 'Module name (e.g. CLI, Web UI, API)')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((opts) => {
      const qaDir = resolveQaDir();
      const task = createTask(qaDir, {
        title: opts.title,
        description: opts.description,
        priority: opts.priority as TaskPriority,
        module: opts.module,
      });
      const format = detectFormat(opts.format);

      if (format === 'json') {
        output({ ...task.data, content: task.content }, format);
      } else {
        console.log(formatSuccess(`Created task ${chalk.cyan(task.data.id)}: ${task.data.title}`));
      }
    }));

  task
    .command('show')
    .description('Show task details')
    .argument('<id>', 'Task ID (e.g., TASK-001)')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((id: string, opts) => {
      const qaDir = resolveQaDir();
      const t = getTask(qaDir, id.toUpperCase());
      const format = detectFormat(opts.format);

      if (format === 'json') {
        const tests = listTestCases(qaDir, { taskId: t.data.id });
        output({
          ...t.data,
          content: t.content,
          testCaseDetails: tests.map((tc) => tc.data),
        }, format);
      } else {
        console.log(chalk.bold(`\n  ${t.data.id}: ${t.data.title}\n`));
        console.log(`  Status:   ${t.data.status}`);
        console.log(`  Priority: ${t.data.priority}`);
        console.log(`  Created:  ${chalk.dim(t.data.createdAt)}`);
        console.log(`  Updated:  ${chalk.dim(t.data.updatedAt)}`);
        console.log();
        console.log(t.content);
        console.log();

        if (t.data.testCases.length > 0) {
          console.log(chalk.bold('  Test Cases:'));
          const tests = listTestCases(qaDir, { taskId: t.data.id });
          tests.forEach((tc) => console.log(formatTestCaseRow(tc.data)));
          console.log();
        }
      }
    }));

  task
    .command('update')
    .description('Update a task')
    .argument('<id>', 'Task ID (e.g., TASK-001)')
    .option('-t, --title <title>', 'New title')
    .option('-s, --status <status>', 'New status: todo, in-progress, done, blocked')
    .option('-p, --priority <priority>', 'New priority: low, medium, high, critical')
    .option('-m, --module <module>', 'Module name')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((id: string, opts) => {
      const qaDir = resolveQaDir();
      const updates: Record<string, any> = {};
      if (opts.title) updates.title = opts.title;
      if (opts.status) updates.status = opts.status;
      if (opts.priority) updates.priority = opts.priority;
      if (opts.module !== undefined) updates.module = opts.module;

      const updated = updateTask(qaDir, id.toUpperCase(), updates);
      const format = detectFormat(opts.format);

      if (format === 'json') {
        output({ ...updated.data, content: updated.content }, format);
      } else {
        console.log(formatSuccess(`Updated task ${chalk.cyan(updated.data.id)}`));
      }
    }));

  task
    .command('delete')
    .description('Delete a task')
    .argument('<id>', 'Task ID (e.g., TASK-001)')
    .action(wrapAction((id: string) => {
      const qaDir = resolveQaDir();
      deleteTask(qaDir, id.toUpperCase());
      console.log(formatSuccess(`Deleted task ${chalk.cyan(id.toUpperCase())}`));
    }));
}

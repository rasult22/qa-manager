import { Command } from 'commander';
import { resolveQaDir } from '../../core/store.js';
import {
  createTestCase,
  getTestCase,
  listTestCases,
  updateTestCase,
  deleteTestCase,
} from '../../core/test-case.js';
import { TestCaseStatus, FeedbackAuthor } from '../../core/types.js';
import {
  detectFormat,
  output,
  formatTestCaseRow,
  formatSuccess,
  wrapAction,
} from '../formatter.js';
import chalk from 'chalk';

export function registerTestCommand(program: Command): void {
  const test = program.command('test').description('Manage test cases');

  test
    .command('list')
    .description('List test cases')
    .option('--task <taskId>', 'Filter by task ID')
    .option('-s, --status <status>', 'Filter by status: pending, pass, fail, skip')
    .option('-m, --module <module>', 'Filter by module')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((opts) => {
      const qaDir = resolveQaDir();
      const tests = listTestCases(qaDir, {
        taskId: opts.task,
        status: opts.status as TestCaseStatus,
        module: opts.module,
      });
      const format = detectFormat(opts.format);

      if (format === 'json') {
        output(tests.map((t) => ({ ...t.data, content: t.content })), format);
      } else {
        if (tests.length === 0) {
          console.log(chalk.dim('\n  No test cases found.\n'));
          return;
        }
        console.log(chalk.bold('\n  Test Cases\n'));
        tests.forEach((t) => console.log(formatTestCaseRow(t.data)));
        console.log();
      }
    }));

  test
    .command('create')
    .description('Create a new test case')
    .requiredOption('-t, --title <title>', 'Test case title')
    .requiredOption('--task <taskId>', 'Parent task ID')
    .option('--steps <steps>', 'Test steps (use \\n for line breaks)')
    .option('--expected <result>', 'Expected result')
    .option('-m, --module <module>', 'Module name')
    .option('--path <path>', 'Route, API endpoint, or file path')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((opts) => {
      const qaDir = resolveQaDir();
      const steps = opts.steps?.replace(/\\n/g, '\n');
      const tc = createTestCase(qaDir, {
        title: opts.title,
        taskId: opts.task.toUpperCase(),
        steps,
        expectedResult: opts.expected,
        module: opts.module,
        path: opts.path,
      });
      const format = detectFormat(opts.format);

      if (format === 'json') {
        output({ ...tc.data, content: tc.content }, format);
      } else {
        console.log(
          formatSuccess(
            `Created test case ${chalk.cyan(tc.data.id)}: ${tc.data.title} → ${chalk.dim(tc.data.taskId)}`
          )
        );
      }
    }));

  test
    .command('show')
    .description('Show test case details')
    .argument('<id>', 'Test case ID (e.g., TC-001)')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((id: string, opts) => {
      const qaDir = resolveQaDir();
      const tc = getTestCase(qaDir, id.toUpperCase());
      const format = detectFormat(opts.format);

      if (format === 'json') {
        output({ ...tc.data, content: tc.content }, format);
      } else {
        console.log(chalk.bold(`\n  ${tc.data.id}: ${tc.data.title}\n`));
        console.log(`  Task:     ${chalk.cyan(tc.data.taskId)}`);
        console.log(`  Status:   ${tc.data.status}`);
        console.log(`  Tested:   ${tc.data.testedAt || chalk.dim('not yet')}`);
        console.log(`  By:       ${tc.data.testedBy || chalk.dim('—')}`);
        console.log(`  Created:  ${chalk.dim(tc.data.createdAt)}`);
        console.log();
        console.log(tc.content);
        console.log();
      }
    }));

  test
    .command('update')
    .description('Update a test case')
    .argument('<id>', 'Test case ID (e.g., TC-001)')
    .option('-s, --status <status>', 'New status: pending, pass, fail, skip')
    .option('-t, --title <title>', 'New title')
    .option('--actual <result>', 'Actual result')
    .option('--tested-by <who>', 'Who tested: human or ai')
    .option('-m, --module <module>', 'Module name')
    .option('--path <path>', 'Route, API endpoint, or file path')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((id: string, opts) => {
      const qaDir = resolveQaDir();
      const updates: Record<string, any> = {};
      if (opts.status) updates.status = opts.status;
      if (opts.title) updates.title = opts.title;
      if (opts.actual) updates.actualResult = opts.actual;
      if (opts.testedBy) updates.testedBy = opts.testedBy as FeedbackAuthor;
      if (opts.module !== undefined) updates.module = opts.module;
      if (opts.path !== undefined) updates.path = opts.path;

      const updated = updateTestCase(qaDir, id.toUpperCase(), updates);
      const format = detectFormat(opts.format);

      if (format === 'json') {
        output({ ...updated.data, content: updated.content }, format);
      } else {
        console.log(formatSuccess(`Updated test case ${chalk.cyan(updated.data.id)}`));
      }
    }));

  test
    .command('delete')
    .description('Delete a test case')
    .argument('<id>', 'Test case ID (e.g., TC-001)')
    .action(wrapAction((id: string) => {
      const qaDir = resolveQaDir();
      deleteTestCase(qaDir, id.toUpperCase());
      console.log(formatSuccess(`Deleted test case ${chalk.cyan(id.toUpperCase())}`));
    }));
}

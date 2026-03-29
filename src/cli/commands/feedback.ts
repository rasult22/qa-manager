import { Command } from 'commander';
import { resolveQaDir } from '../../core/store.js';
import { addFeedback, listFeedback } from '../../core/feedback.js';
import { FeedbackAuthor, TestCaseStatus } from '../../core/types.js';
import { detectFormat, output, formatSuccess, wrapAction } from '../formatter.js';
import chalk from 'chalk';

export function registerFeedbackCommand(program: Command): void {
  const feedback = program.command('feedback').description('Manage feedback');

  feedback
    .command('add')
    .description('Add feedback to a task or test case')
    .requiredOption('--target <id>', 'Target ID (TASK-001 or TC-001)')
    .requiredOption('-m, --message <text>', 'Feedback message')
    .option('--author <who>', 'Author: human or ai', 'human')
    .option('--status <status>', 'Test result status: pass, fail, skip (for test cases)')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((opts) => {
      const qaDir = resolveQaDir();
      const entry = addFeedback(qaDir, {
        target: opts.target.toUpperCase(),
        message: opts.message,
        author: opts.author as FeedbackAuthor,
        status: opts.status as TestCaseStatus,
      });
      const format = detectFormat(opts.format);

      if (format === 'json') {
        output(entry, format);
      } else {
        console.log(
          formatSuccess(
            `Added feedback to ${chalk.cyan(opts.target.toUpperCase())}`
          )
        );
      }
    }));

  feedback
    .command('list')
    .description('List feedback for a task or test case')
    .option('--target <id>', 'Target ID (TASK-001 or TC-001)')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((opts) => {
      if (!opts.target) {
        console.log(chalk.red('Please specify --target'));
        return;
      }
      const qaDir = resolveQaDir();
      const entries = listFeedback(qaDir, opts.target.toUpperCase());
      const format = detectFormat(opts.format);

      if (format === 'json') {
        output(entries, format);
      } else {
        if (entries.length === 0) {
          console.log(chalk.dim('\n  No feedback found.\n'));
          return;
        }
        console.log(chalk.bold(`\n  Feedback for ${opts.target.toUpperCase()}\n`));
        entries.forEach((e) => {
          const statusTag = e.status ? chalk.yellow(` (${e.status.toUpperCase()})`) : '';
          console.log(`  ${chalk.dim(e.timestamp)} ${chalk.bold(e.author)}${statusTag}`);
          console.log(`  ${e.message}`);
          console.log();
        });
      }
    }));
}

import { Command } from 'commander';
import { resolveQaDir } from '../../core/store.js';
import { getContext } from '../../core/context.js';
import { detectFormat, output, wrapAction } from '../formatter.js';
import chalk from 'chalk';

export function registerContextCommand(program: Command): void {
  program
    .command('context')
    .description('Show full project context (for AI or quick overview)')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((opts) => {
      const qaDir = resolveQaDir();
      const ctx = getContext(qaDir);
      const format = detectFormat(opts.format);

      if (format === 'json') {
        output(ctx, format);
      } else {
        // Project info
        const title = ctx.project.name || 'Project';
        console.log(chalk.bold(`\n  ${title}\n`));
        console.log(chalk.dim('  ─────────────────────────────────────'));
        console.log();
        console.log(ctx.project.content);
        console.log();

        // Summary
        console.log(chalk.dim('  ─────────────────────────────────────'));
        console.log(chalk.bold('  Summary'));
        console.log();
        console.log(`  Tasks:      ${ctx.summary.totalTasks} total`);
        for (const [status, count] of Object.entries(ctx.summary.tasksByStatus)) {
          const color = status === 'done' ? chalk.green
            : status === 'in-progress' ? chalk.yellow
            : status === 'blocked' ? chalk.red
            : chalk.dim;
          console.log(`              ${color(`${count} ${status}`)}`);
        }
        console.log();
        console.log(`  Tests:      ${ctx.summary.totalTests} total (${ctx.summary.passRate} pass rate)`);
        for (const [status, count] of Object.entries(ctx.summary.testsByStatus)) {
          const color = status === 'pass' ? chalk.green
            : status === 'fail' ? chalk.red
            : status === 'neutral' ? chalk.blue
            : chalk.dim;
          console.log(`              ${color(`${count} ${status}`)}`);
        }
        console.log();

        // Tasks breakdown
        if (ctx.tasks.length > 0) {
          console.log(chalk.dim('  ─────────────────────────────────────'));
          console.log(chalk.bold('  Tasks'));
          console.log();
          for (const t of ctx.tasks) {
            const statusColor = t.status === 'done' ? chalk.green
              : t.status === 'in-progress' ? chalk.yellow
              : t.status === 'blocked' ? chalk.red
              : chalk.dim;
            const priorityColor = t.priority === 'critical' ? chalk.red
              : t.priority === 'high' ? chalk.yellow
              : chalk.dim;
            console.log(`  ${chalk.cyan(t.id)}  ${statusColor(`[${t.status}]`)}  ${priorityColor(t.priority)}  ${t.title}`);

            if (t.testCases.length > 0) {
              for (const tc of t.testCases) {
                const tcColor = tc.status === 'pass' ? chalk.green
                  : tc.status === 'fail' ? chalk.red
                  : tc.status === 'neutral' ? chalk.blue
                  : chalk.dim;
                const fbSuffix = tc.lastFeedback
                  ? chalk.dim(` — "${truncate(tc.lastFeedback.message, 40)}"`)
                  : '';
                console.log(`    ${chalk.dim(tc.id)}  ${tcColor(`[${tc.status}]`)}  ${tc.title}${fbSuffix}`);
              }
            }
            if (t.lastFeedback) {
              console.log(chalk.dim(`    Last feedback: "${truncate(t.lastFeedback.message, 50)}"`));
            }
            console.log();
          }
        }

        // Action needed
        if (ctx.actionNeeded.length > 0) {
          console.log(chalk.dim('  ─────────────────────────────────────'));
          console.log(chalk.bold.yellow('  Action Needed'));
          console.log();
          for (const a of ctx.actionNeeded) {
            const icon = a.type === 'failed-test' ? chalk.red('✗')
              : a.type === 'pending-test' ? chalk.yellow('○')
              : chalk.dim('!');
            console.log(`  ${icon}  ${chalk.cyan(a.id)}  ${a.reason}`);
          }
          console.log();
        }
      }
    }));
}

function truncate(str: string, max: number): string {
  return str.length > max ? str.substring(0, max) + '…' : str;
}

import { Command } from 'commander';
import { resolveQaDir, readConfig } from '../../core/store.js';
import { createServer } from '../../server/index.js';
import chalk from 'chalk';

export function registerStartCommand(program: Command): void {
  program
    .command('start')
    .description('Start the qa-manager web server')
    .option('-p, --port <port>', 'Port number')
    .option('--no-open', 'Do not open browser automatically')
    .action(async (opts) => {
      const qaDir = resolveQaDir();
      const config = readConfig(qaDir);
      const port = parseInt(opts.port) || config.port || 3847;

      const app = createServer(qaDir);

      app.listen(port, () => {
        const url = `http://localhost:${port}`;
        console.log();
        console.log(chalk.green('✓') + ' qa-manager is running');
        console.log();
        console.log('  ' + chalk.bold('Web UI:') + '  ' + chalk.cyan(url));
        console.log('  ' + chalk.bold('API:') + '     ' + chalk.cyan(url + '/api'));
        console.log();
        console.log(chalk.dim('  Press Ctrl+C to stop'));
        console.log();

        if (opts.open !== false) {
          import('open').then((mod) => mod.default(url)).catch(() => {});
        }
      });
    });
}

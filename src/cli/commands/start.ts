import { Command } from 'commander';
import net from 'net';
import { resolveQaDir, readConfig } from '../../core/store.js';
import { getProject } from '../../core/project.js';
import { createServer } from '../../server/index.js';
import chalk from 'chalk';

function isPortFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => { server.close(); resolve(true); });
    server.listen(port, '127.0.0.1');
  });
}

async function findFreePort(startPort: number): Promise<number> {
  let port = startPort;
  while (port < startPort + 100) {
    if (await isPortFree(port)) return port;
    port++;
  }
  throw new Error(`No free port found in range ${startPort}-${port}`);
}

export function registerStartCommand(program: Command): void {
  program
    .command('start')
    .description('Start the qa-manager web server')
    .option('-p, --port <port>', 'Port number')
    .option('--no-open', 'Do not open browser automatically')
    .action(async (opts) => {
      const qaDir = resolveQaDir();
      const config = readConfig(qaDir);
      const preferredPort = parseInt(opts.port) || config.port || 3847;

      let port: number;
      if (opts.port) {
        // Explicit port — use as-is, fail if taken
        port = preferredPort;
      } else {
        // Auto-find free port
        port = await findFreePort(preferredPort);
        if (port !== preferredPort) {
          console.log(chalk.yellow(`  Port ${preferredPort} is in use, using ${port}`));
        }
      }

      let projectName = '';
      try {
        projectName = getProject(qaDir).data.name || '';
      } catch {}

      const app = createServer(qaDir);

      app.listen(port, () => {
        const url = `http://localhost:${port}`;
        console.log();
        if (projectName) {
          console.log(chalk.bold(`  ${projectName}`));
          console.log();
        }
        console.log(chalk.green('✓') + ' qa-manager is running');
        console.log();
        console.log('  ' + chalk.bold('Web UI:') + '  ' + chalk.cyan.underline(url));
        console.log('  ' + chalk.bold('API:') + '     ' + chalk.cyan.underline(url + '/api'));
        console.log();
        console.log(chalk.dim('  Press Ctrl+C to stop'));
        console.log();

        if (opts.open !== false) {
          import('open').then((mod) => mod.default(url)).catch(() => {});
        }
      });
    });
}

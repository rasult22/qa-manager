import fs from 'fs';
import path from 'path';
import { Command } from 'commander';
import chalk from 'chalk';
import { Config, ProjectData } from '../../core/types.js';
import { writeEntity } from '../../core/store.js';

const QA_DIR = '.qa-manager';

export function registerInitCommand(program: Command): void {
  program
    .command('init')
    .description('Initialize qa-manager in the current directory')
    .option('-n, --name <name>', 'Project name')
    .action((opts) => {
      const qaDir = path.join(process.cwd(), QA_DIR);
      const projectName = opts.name || path.basename(process.cwd());

      if (fs.existsSync(qaDir)) {
        console.log(chalk.yellow('qa-manager is already initialized in this directory.'));
        return;
      }

      // Create directory structure
      fs.mkdirSync(qaDir, { recursive: true });
      fs.mkdirSync(path.join(qaDir, 'tasks'), { recursive: true });
      fs.mkdirSync(path.join(qaDir, 'test-cases'), { recursive: true });

      // Create config
      const config: Config = {
        version: '1.0.0',
        port: 3847,
        nextTaskId: 1,
        nextTestCaseId: 1,
      };
      fs.writeFileSync(
        path.join(qaDir, 'config.json'),
        JSON.stringify(config, null, 2) + '\n',
        'utf-8'
      );

      // Create project.md
      const projectData: ProjectData = {
        name: projectName,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const projectContent = `## Mission\n\n\n## Description\n\n\n## Goals\n-`;
      writeEntity(path.join(qaDir, 'project.md'), projectData, projectContent);

      console.log(chalk.green('✓') + ' Initialized qa-manager in ' + chalk.cyan(QA_DIR + '/'));
      console.log();
      console.log('  Created:');
      console.log('    ' + chalk.dim(QA_DIR + '/config.json'));
      console.log('    ' + chalk.dim(QA_DIR + '/project.md'));
      console.log('    ' + chalk.dim(QA_DIR + '/tasks/'));
      console.log('    ' + chalk.dim(QA_DIR + '/test-cases/'));
      console.log();
      console.log('  Next steps:');
      console.log('    ' + chalk.cyan('qa-manager start') + '  — open web UI');
      console.log('    ' + chalk.cyan('qa-manager task create --title "..."') + '  — create a task');
    });
}

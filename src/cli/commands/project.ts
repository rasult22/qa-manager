import { Command } from 'commander';
import { resolveQaDir } from '../../core/store.js';
import { getProject, updateProject } from '../../core/project.js';
import { detectFormat, output, wrapAction } from '../formatter.js';
import chalk from 'chalk';

export function registerProjectCommand(program: Command): void {
  const project = program.command('project').description('Manage project information');

  project
    .command('show')
    .description('Show project information')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((opts) => {
      const qaDir = resolveQaDir();
      const proj = getProject(qaDir);
      const format = detectFormat(opts.format);

      if (format === 'json') {
        output({ ...proj.data, content: proj.content }, format);
      } else {
        console.log(chalk.bold(`\n  ${proj.data.name || 'Project'}\n`));
        console.log('  Status:  ' + chalk.green(proj.data.status));
        console.log('  Created: ' + chalk.dim(proj.data.createdAt));
        console.log('  Updated: ' + chalk.dim(proj.data.updatedAt));
        console.log();
        console.log(proj.content);
        console.log();
      }
    }));

  project
    .command('update')
    .description('Update project information')
    .option('--name <name>', 'Project name')
    .option('--mission <text>', 'Project mission')
    .option('--description <text>', 'Project description')
    .option('--goals <items>', 'Comma-separated goals')
    .option('--status <status>', 'Project status: active, paused, completed')
    .option('-f, --format <format>', 'Output format: json or text')
    .action(wrapAction((opts) => {
      const qaDir = resolveQaDir();
      const current = getProject(qaDir);
      const format = detectFormat(opts.format);

      let content = current.content;
      if (opts.mission || opts.description || opts.goals) {
        const mission = opts.mission || extractSection(content, 'Mission');
        const description = opts.description || extractSection(content, 'Description');
        const goals = opts.goals
          ? opts.goals.split(',').map((g: string) => `- ${g.trim()}`).join('\n')
          : extractSection(content, 'Goals');
        content = `## Mission\n${mission}\n\n## Description\n${description}\n\n## Goals\n${goals}`;
      }

      const updates: Record<string, any> = {};
      if (opts.name) updates.name = opts.name;
      if (opts.status) updates.status = opts.status;

      const updated = updateProject(qaDir, updates, content);

      if (format === 'json') {
        output({ ...updated.data, content: updated.content }, format);
      } else {
        console.log(chalk.green('✓') + ' Project updated.');
      }
    }));
}

function extractSection(content: string, heading: string): string {
  const regex = new RegExp(`## ${heading}\\n([\\s\\S]*?)(?=\\n## |$)`);
  const match = content.match(regex);
  return match ? match[1].trim() : '';
}

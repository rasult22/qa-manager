import fs from 'fs';
import path from 'path';
import { Command } from 'commander';
import chalk from 'chalk';
import { Config, ProjectData } from '../../core/types.js';
import { writeEntity } from '../../core/store.js';

const QA_DIR = '.qa-manager';
const SKILL_DIR = path.join('.claude', 'skills', 'qa');

export function registerInitCommand(program: Command): void {
  program
    .command('init')
    .description('Initialize qa-manager in the current directory')
    .option('-n, --name <name>', 'Project name')
    .action((opts) => {
      const cwd = process.cwd();
      const qaDir = path.join(cwd, QA_DIR);
      const projectName = opts.name || path.basename(cwd);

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

      // Install Claude Code skill
      const skillDir = path.join(cwd, SKILL_DIR);
      fs.mkdirSync(skillDir, { recursive: true });
      const skillSource = path.join(__dirname, '..', '..', 'skill', 'SKILL.md');
      const skillDest = path.join(skillDir, 'SKILL.md');
      if (fs.existsSync(skillSource)) {
        fs.copyFileSync(skillSource, skillDest);
      } else {
        // Fallback: write skill inline if bundled file not found
        fs.writeFileSync(skillDest, getSkillContent(), 'utf-8');
      }

      console.log(chalk.green('✓') + ' Initialized qa-manager in ' + chalk.cyan(QA_DIR + '/'));
      console.log();
      console.log('  Created:');
      console.log('    ' + chalk.dim(QA_DIR + '/config.json'));
      console.log('    ' + chalk.dim(QA_DIR + '/project.md'));
      console.log('    ' + chalk.dim(QA_DIR + '/tasks/'));
      console.log('    ' + chalk.dim(QA_DIR + '/test-cases/'));
      console.log('    ' + chalk.dim(SKILL_DIR + '/SKILL.md'));
      console.log();
      console.log('  Next steps:');
      console.log('    ' + chalk.cyan('qa-manager start') + '  — open web UI');
      console.log('    ' + chalk.cyan('qa-manager task create --title "..."') + '  — create a task');
      console.log();
      console.log(chalk.dim('  Claude Code skill installed at ' + SKILL_DIR + '/'));
      console.log(chalk.dim('  Use /qa in Claude Code to interact with QA Manager'));
    });
}

function getSkillContent(): string {
  return `---
name: qa
description: Interact with QA Manager — read project context, create tasks and test cases, submit feedback, check test results. Use when the user mentions tasks, tests, QA, testing, feedback, or when starting work on a project with .qa-manager/ directory.
allowed-tools: Bash, Read, Glob, Grep
---

# QA Manager Skill

You have access to QA Manager — a project management tool for AI-assisted development. All data is stored in \`.qa-manager/\` as Markdown files.

## When to use this skill

- Starting a new coding session — run \`qa-manager context\` first
- After completing a task — create test cases
- When the user asks about tasks, tests, or project status
- When you need to understand what has been done and what needs attention

## Getting project context

Always start by understanding the current state:

\`\`\`bash
npx qa-manager context --format json
\`\`\`

This returns everything: project mission, all tasks with statuses, test cases with results, feedback, and action items.

## CLI Commands Reference

### Read operations

\`\`\`bash
npx qa-manager context --format json
npx qa-manager project show --format json
npx qa-manager task list --format json
npx qa-manager task show TASK-001 --format json
npx qa-manager test list --format json
npx qa-manager test list --task TASK-001 --format json
npx qa-manager test list --status fail --format json
npx qa-manager test show TC-001 --format json
npx qa-manager feedback list --target TASK-001 --format json
\`\`\`

### Write operations

\`\`\`bash
npx qa-manager project update --name "My App"
npx qa-manager project update --mission "Build the best app"
npx qa-manager task create --title "Implement feature X" --priority high --format json
npx qa-manager task update TASK-001 --status in-progress
npx qa-manager task update TASK-001 --status done
npx qa-manager test create --title "Feature X works" --task TASK-001 --steps "1. Do this\\n2. Do that" --expected "Expected outcome" --format json
npx qa-manager test update TC-001 --status pass --actual "Works as expected"
npx qa-manager feedback add --target TASK-001 --message "Implemented using X approach" --author ai
\`\`\`

## Workflow

### When starting work

1. Run \`npx qa-manager context --format json\`
2. Read project mission and goals
3. Check tasks and their statuses
4. Look at "actionNeeded" — failed tests, tasks without tests, pending tests

### When finishing a task

1. Create test cases covering what you built
2. Mark task as done
3. Add feedback summarizing what was done
4. Tell the user to check the web UI: \`npx qa-manager start\`

### When tests fail

1. Read feedback: \`npx qa-manager feedback list --target TC-XXX --format json\`
2. Fix the issue
3. Add feedback: \`npx qa-manager feedback add --target TC-XXX --message "Fixed by..." --author ai\`

## Important rules

- Always use \`--format json\` when reading data
- Always use \`--author ai\` when adding feedback
- Create test cases for every task you complete
- Read feedback before fixing bugs
- Don't mark tests as pass unless you can verify the result
`;
}

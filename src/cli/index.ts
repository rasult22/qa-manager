import { Command } from 'commander';
import { registerInitCommand } from './commands/init.js';
import { registerStartCommand } from './commands/start.js';
import { registerProjectCommand } from './commands/project.js';
import { registerTaskCommand } from './commands/task.js';
import { registerTestCommand } from './commands/test.js';
import { registerFeedbackCommand } from './commands/feedback.js';
import { registerContextCommand } from './commands/context.js';

const program = new Command();

program
  .name('qa-manager')
  .description('QA management tool for AI-assisted development')
  .version('0.1.0');

registerInitCommand(program);
registerStartCommand(program);
registerProjectCommand(program);
registerTaskCommand(program);
registerTestCommand(program);
registerFeedbackCommand(program);
registerContextCommand(program);

program.parse(process.argv);

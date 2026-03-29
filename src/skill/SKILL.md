---
name: qa
description: Interact with QA Manager — read project context, create tasks and test cases, submit feedback, check test results. Use when the user mentions tasks, tests, QA, testing, feedback, or when starting work on a project with .qa-manager/ directory.
allowed-tools: Bash, Read, Glob, Grep
---

# QA Manager Skill

You have access to QA Manager — a project management tool for AI-assisted development. All data is stored in `.qa-manager/` as Markdown files.

## When to use this skill

- Starting a new coding session — run `npx qa-manager context` first
- After completing a task — create test cases with detailed steps
- When the user asks about tasks, tests, or project status
- When you need to understand what has been done and what needs attention

## Getting project context

Always start by understanding the current state:

```bash
npx qa-manager context --format json
```

This returns: project mission, all tasks with statuses, test cases with results, feedback, and action items.

## Modules

Tasks and test cases are organized by **modules** — logical groupings like `CLI`, `Web UI`, `API`, `Core`, `Auth`, etc. Always specify a module when creating tasks and test cases.

## CLI Commands

### Read operations

```bash
npx qa-manager context --format json
npx qa-manager project show --format json
npx qa-manager task list --format json
npx qa-manager task list --module "Web UI" --format json
npx qa-manager task list --status in-progress --format json
npx qa-manager task show TASK-001 --format json
npx qa-manager test list --format json
npx qa-manager test list --module "CLI" --format json
npx qa-manager test list --task TASK-001 --status fail --format json
npx qa-manager test show TC-001 --format json
npx qa-manager feedback list --target TASK-001 --format json
```

### Creating tasks

Always include `--module`:

```bash
npx qa-manager task create \
  --title "Implement user login" \
  --module "Auth" \
  --priority high \
  --description "JWT-based login with email/password" \
  --format json
```

### Creating test cases

**Always fill in all fields properly.** Every test case MUST have:
- `--title`: Short, specific description of what is being tested
- `--task`: Parent task ID
- `--module`: Module name (inherit from task if not specified)
- `--path`: The route, API endpoint, CLI command, or file path being tested
- `--steps`: Numbered step-by-step instructions to reproduce
- `--expected`: Clear, specific expected result

```bash
npx qa-manager test create \
  --title "Login with valid credentials succeeds" \
  --task TASK-001 \
  --module "Auth" \
  --path "POST /api/auth/login" \
  --steps "1. Send POST to /api/auth/login with body {\"email\": \"user@test.com\", \"password\": \"Pass123!\"}\n2. Check response status\n3. Check response body" \
  --expected "Status 200. Response contains {\"token\": \"...\", \"user\": {\"email\": \"user@test.com\"}}" \
  --format json
```

More examples by type:

**Web UI test:**
```bash
npx qa-manager test create \
  --title "Dashboard shows task statistics" \
  --task TASK-005 \
  --module "Web UI" \
  --path "#/" \
  --steps "1. Open http://localhost:3847\n2. Check the stats grid section\n3. Verify numbers match actual task/test counts" \
  --expected "Stats cards show correct counts: Total Tasks, In Progress, Completed, Tests Passed, Tests Failed, Tests Pending" \
  --format json
```

**CLI test:**
```bash
npx qa-manager test create \
  --title "task list filters by status" \
  --task TASK-009 \
  --module "CLI" \
  --path "qa-manager task list --status" \
  --steps "1. Create 3 tasks\n2. Set TASK-001 to done, TASK-002 to in-progress\n3. Run: npx qa-manager task list --status todo\n4. Check output" \
  --expected "Only TASK-003 is shown (the one still in todo status)" \
  --format json
```

**API test:**
```bash
npx qa-manager test create \
  --title "PUT /api/tasks/:id updates status" \
  --task TASK-009 \
  --module "API" \
  --path "PUT /api/tasks/:id" \
  --steps "1. Create a task via POST /api/tasks\n2. Send PUT /api/tasks/TASK-001 with body {\"status\": \"done\"}\n3. GET /api/tasks/TASK-001" \
  --expected "Task status is 'done', updatedAt is changed" \
  --format json
```

### Updating test results

```bash
npx qa-manager test update TC-001 --status pass --actual "Works as expected"
npx qa-manager test update TC-001 --status fail --actual "Error: returned 500 instead of 200"
```

### Adding feedback

```bash
npx qa-manager feedback add \
  --target TASK-001 \
  --message "Implemented login using JWT with 24h expiry. Passwords hashed with bcrypt." \
  --author ai
```

## Workflow

### Starting work

1. Run `npx qa-manager context --format json`
2. Read project mission and goals
3. Check `actionNeeded` — failed tests, tasks without tests, pending tests
4. Ask the user what to work on

### After completing a task

1. Create detailed test cases (with steps, expected result, path, module)
2. Mark task as done: `npx qa-manager task update TASK-XXX --status done`
3. Add feedback explaining what was done
4. Tell the user to test via web UI: `npx qa-manager start`

### When tests fail

1. Read feedback: `npx qa-manager feedback list --target TC-XXX --format json`
2. Understand what the human observed
3. Fix the issue
4. Add feedback: `npx qa-manager feedback add --target TC-XXX --message "Fixed by ..." --author ai`
5. Ask user to re-test

## Rules

- Always use `--format json` when reading data for yourself
- Always use `--author ai` when adding feedback
- Always specify `--module` when creating tasks and test cases
- Always specify `--path` for test cases (route, endpoint, command, or file)
- Always write detailed `--steps` with numbered instructions
- Always write specific `--expected` results, not vague descriptions
- Create test cases for every task you complete
- Read feedback before fixing bugs
- Don't mark tests as pass unless you can actually verify

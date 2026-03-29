# QA Manager

QA management tool for AI-assisted development workflows.

Gives vibe-coders a single place to track tasks, test cases, and feedback between humans and AI throughout the development cycle. Deploys into any project with zero configuration — all data stored in Markdown files, readable by both humans and AI tools.

## Quick Start

```bash
# Initialize in any project
npx qa-manager init

# Start web UI
npx qa-manager start
```

That's it. A `.qa-manager/` directory is created with Markdown files. Open the browser link and start working.

## How It Works

```
Human                          AI (Claude Code, etc.)
  │                               │
  │  1. Fill project context      │
  │  via web UI                   │
  │                               │  2. Read context
  │                               │  qa-manager context --format json
  │                               │
  │                               │  3. Build feature
  │                               │
  │                               │  4. Write test cases
  │                               │  qa-manager test create --title "..." --task TASK-001
  │                               │
  │  5. Test in web UI            │
  │  Mark pass/fail + feedback    │
  │                               │
  │                               │  6. Read feedback, fix bugs
  │                               │  qa-manager context --format json
  │                               │
  │  7. Re-test, iterate          │
  └───────────────────────────────┘
```

New AI context? Run `qa-manager context` — full project state in one command: mission, tasks, test results, feedback, what needs attention.

## Features

- **Zero setup** — `init` in any existing project, no database, no external services
- **Markdown storage** — all data in `.qa-manager/` as `.md` files with YAML frontmatter, human-readable and git-friendly
- **Web UI** — dark Vercel-style interface for managing tasks, test cases, and feedback
- **CLI** — full CRUD for all entities, JSON output for programmatic use
- **Context command** — one-command project summary with action items for AI tools
- **Inline testing** — mark tests pass/fail/neutral with feedback directly from the table
- **Task creation from feedback** — create tasks from failed tests in one click
- **Auto port detection** — finds a free port if default is taken
- **Project identity** — name, mission, description, goals

## CLI Reference

### Project

```bash
# Initialize (uses directory name, or specify --name)
qa-manager init
qa-manager init --name "My App"

# Start web server
qa-manager start                    # auto-finds free port, opens browser
qa-manager start --port 4000        # specific port
qa-manager start --no-open          # don't open browser

# Full project context (for AI consumption)
qa-manager context                  # human-readable
qa-manager context --format json    # for AI tools

# Project info
qa-manager project show
qa-manager project update --name "New Name"
qa-manager project update --mission "Build the best app"
qa-manager project update --status paused
```

### Tasks

```bash
qa-manager task create --title "Implement auth" --priority high
qa-manager task list
qa-manager task list --status in-progress
qa-manager task show TASK-001
qa-manager task update TASK-001 --status done
qa-manager task update TASK-001 --title "New title" --priority critical
qa-manager task delete TASK-001
```

### Test Cases

```bash
qa-manager test create --title "Login works" --task TASK-001
qa-manager test create --title "Signup flow" --task TASK-001 \
  --steps "1. Go to /signup\n2. Fill form\n3. Submit" \
  --expected "User is created"
qa-manager test list
qa-manager test list --task TASK-001
qa-manager test list --status fail
qa-manager test show TC-001
qa-manager test update TC-001 --status pass
qa-manager test update TC-001 --status fail --actual "Error 500"
qa-manager test delete TC-001
```

### Feedback

```bash
# Human feedback
qa-manager feedback add --target TASK-001 --message "Looks good"
qa-manager feedback add --target TC-001 --message "Button misaligned" --status fail

# AI feedback
qa-manager feedback add --target TASK-001 --message "Fixed the issue" --author ai

# List feedback
qa-manager feedback list --target TASK-001
```

### Output Format

CLI auto-detects the output format:
- **Terminal (TTY)** — human-readable colored text
- **Piped** — JSON (for AI tools or scripting)
- **Explicit** — `--format json` or `--format text`

```bash
# Human reads
qa-manager task list

# AI reads
qa-manager task list --format json
```

## Data Format

All data lives in `.qa-manager/` inside your project:

```
.qa-manager/
├── config.json          # settings, ID counters
├── project.md           # name, mission, description, goals
├── tasks/
│   ├── TASK-001.md
│   └── TASK-002.md
└── test-cases/
    ├── TC-001.md
    └── TC-002.md
```

### Task file (`TASK-001.md`)

```markdown
---
id: "TASK-001"
title: "Implement user auth"
status: "in-progress"
priority: "high"
testCases:
  - "TC-001"
  - "TC-002"
createdAt: "2026-03-28T10:00:00Z"
updatedAt: "2026-03-28T12:00:00Z"
---

## Description
JWT-based authentication with login and signup.

## Acceptance Criteria
- User can sign up
- User can log in
- Protected routes work

## Feedback

### [2026-03-28 14:30] Human
Add email validation on the client side.

### [2026-03-28 15:00] Ai
Added client-side email validation.
```

### Test case file (`TC-001.md`)

```markdown
---
id: "TC-001"
title: "Login with valid credentials"
taskId: "TASK-001"
status: "pass"
testedAt: "2026-03-28T16:00:00Z"
testedBy: "human"
createdAt: "2026-03-28T10:00:00Z"
updatedAt: "2026-03-28T16:00:00Z"
---

## Steps
1. Navigate to /login
2. Enter valid email and password
3. Click "Log In"

## Expected Result
User is redirected to the dashboard.

## Actual Result
Works as expected.

## Feedback

### [2026-03-28 16:00] Human (PASS)
Login works, redirect is fast.
```

## REST API

The web server exposes a JSON API at `/api`:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/project` | Project info |
| PUT | `/api/project` | Update project |
| GET | `/api/context` | Full project context |
| GET | `/api/stats` | Dashboard statistics |
| GET | `/api/tasks` | List tasks (filter: `?status=`) |
| POST | `/api/tasks` | Create task |
| GET | `/api/tasks/:id` | Task detail with test cases |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |
| GET | `/api/tests` | List tests (filter: `?taskId=`, `?status=`) |
| POST | `/api/tests` | Create test case |
| GET | `/api/tests/:id` | Test case detail |
| PUT | `/api/tests/:id` | Update test case |
| DELETE | `/api/tests/:id` | Delete test case |
| POST | `/api/feedback` | Add feedback |
| GET | `/api/feedback` | List feedback (filter: `?target=`) |

## Statuses

**Tasks:** `todo` | `in-progress` | `done` | `blocked`

**Test cases:** `pending` | `pass` | `fail` | `neutral` | `skip`

**Priority:** `low` | `medium` | `high` | `critical`

## Tech Stack

- **CLI:** Commander + Chalk
- **Data:** gray-matter (YAML frontmatter in Markdown)
- **Server:** Express
- **Frontend:** Preact + Pico CSS (dark theme)
- **Build:** esbuild
- **Tests:** Vitest (94 tests)
- **Language:** TypeScript

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run build:watch

# Run tests
npm test

# Dev mode (runs TS directly)
npm run dev -- context
```

## License

MIT

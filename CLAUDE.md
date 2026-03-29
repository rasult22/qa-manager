# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Test Commands

```bash
npm run build          # Build backend (CLI+server) and frontend (Preact SPA) with esbuild
npm test               # Run all 94 tests with vitest
npx vitest run test/core/store.test.ts   # Run a single test file
npm run build:watch    # Watch mode for development
npm run dev -- context # Run CLI directly from TypeScript source (via tsx)
```

## Architecture

Three-layer system: **CLI** (Commander) → **Core** (Markdown I/O) → **Server/Web** (Express + Preact).

### Core Data Layer (`src/core/`)

All data stored as Markdown files with YAML frontmatter in `.qa-manager/` using `gray-matter`. The `store.ts` module is the single point for all file I/O — no other module touches the filesystem directly.

- `store.ts` — `resolveQaDir()` walks up directories to find `.qa-manager/` (like git). `readEntity/writeEntity` handle frontmatter parsing. Writes are atomic (temp file + rename). `getNextId()` generates sequential IDs (`TASK-001`, `TC-001`) from counters in `config.json`.
- `types.ts` — All TypeScript interfaces. `ProjectData`, `TaskData`, `TestCaseData`, `FeedbackEntry`, `Config`, `Stats`.
- Entity modules (`project.ts`, `task.ts`, `test-case.ts`, `feedback.ts`) — CRUD operations built on `store.ts`. Feedback is stored inline in entity Markdown files under `## Feedback` as `### [timestamp] Author` sections, parsed with regex.
- `context.ts` — Aggregates all entities into a single `ProjectContext` object with summary stats and `actionNeeded` items.

### CLI (`src/cli/`)

Each command file exports `registerXCommand(program: Command)`. Commands registered in `src/cli/index.ts`. Output auto-detects format: TTY → colored text, piped → JSON. Override with `--format json|text`.

### Server (`src/server/`)

Express 5 app. API routes under `/api/` — each route file creates a `Router` that receives `qaDir` and calls core functions. Static files served from `dist/web/`. SPA fallback uses Express 5 syntax: `app.get('/{*path}', ...)`.

### Frontend (`src/web/`)

Single-file Preact SPA (`app.jsx`). Hash-based routing. All components inline. Built by esbuild with `jsxFactory=h, jsxFragment=Fragment`. Bundled as ES module. Pico CSS from CDN, custom dark theme in `styles.css`.

### Build System

`esbuild.config.js` runs two builds: backend (CJS, externals not bundled) and frontend (ESM, everything bundled including Preact). Static files (`index.html`, `styles.css`) are copied to `dist/web/`. The `dist/` directory is gitignored but included in the npm package via `files` in `package.json`.

### Skill Installation

`init` command creates `.claude/skills/qa/SKILL.md` — a Claude Code skill that teaches AI how to use qa-manager CLI. Source template lives in `src/skill/SKILL.md` with an inline fallback in `init.ts`.

## Key Patterns

- **Entity CRUD pattern**: `createX(qaDir, input) → getX(qaDir, id) → listX(qaDir, filters?) → updateX(qaDir, id, updates) → deleteX(qaDir, id)`. All return `{ data: T, content: string }`.
- **Test pattern**: `createTempQaDir()` in `beforeEach`, `cleanupTempDir()` in `afterEach`. Each test gets an isolated `.qa-manager/` in a temp directory.
- **API test pattern**: Creates an Express app via `createServer(qaDir)`, spins up an HTTP server on port 0, uses `fetch()` to test endpoints.
- **Feedback storage**: Appended as Markdown H3 headers inside task/test-case files — `### [2026-03-28 14:30] Human (PASS)`. Parsed by regex in `listFeedback()`.

## Publish

```bash
npm run publish:patch   # bump patch, build, test, publish to npm
npm run publish:minor   # bump minor version
npm run publish:major   # bump major version
```

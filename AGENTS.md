# AGENTS

## Project Snapshot
- TypeScript-only package with a single entry at `src/index.ts` (currently a console log).
- Build emits to `dist/` (`package.json` -> `build: tsc`, `tsconfig.json` -> `outDir: dist`).
- No runtime dependencies and no test script defined yet.

## Architecture + WIP Design
- The main design work lives in `architect/pending/2026-05-15-cli-router-express-style-contract/`.
- This design proposes a CLI router with Express-style route contracts and Clipanion-inspired registration:
  - `router.register(ViteCreateCommand);`
  - `router.command("project:create/:generator", { meta, middlewares, handler })`
- Core types and files are planned under `src/cli-router/` (see `plan.md` for the proposed file list and request/response shapes).
- Key CLI mapping from the plan:
  - params -> CLI positional/route params
  - query -> flags/options
  - body -> command input (stdin/body flags)
  - headers -> logical auth token slots

## Conventions + Project Memory
- Architectural decisions and plans are tracked in `architect/` with status folders and structured files.
- See `architect/README.md` for the canonical lifecycle, naming, and file roles (e.g., `meta.json`, `brief.md`, `todo.md`, `context.md`).
- The current CLI router plan is in a nested pending entry (note the repeated `architect/pending/...` path); treat it as the authoritative design source.

## Decision Points to Keep in Mind
- Open choices live in `blockers.md` in the CLI router entry:
  - CLI method naming (`router.command`/`router.task` vs `router.get`/`router.post`).
  - Whether auth metadata stays as `headers` or is renamed to `tokens`.
  - Clipanion integration depth (wrap vs generate vs independent parsing).


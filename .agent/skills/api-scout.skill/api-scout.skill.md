# api-scout.skill

## Purpose

`api-scout` is an agent skill for inspecting a source repository and producing a public API surface map.

Its job is to help another agent understand what can be safely imported, executed, extended, or generated against after the repository is built or published.

The skill must focus on externally accessible APIs only.

It must ignore private, internal, test-only, mock-only, fixture-only, generated, and unexposed implementation files.

---

## Skill Summary

```txt
api-scout = discover public API surfaces and generate agent-readable skeleton contracts.
```

Use this skill when an agent needs to:

- inspect a library repository
- find public exports
- identify CLI entrypoints
- identify post-build callable scripts
- document exposed classes, functions, types, interfaces, enums, constants, and commands
- generate skeleton signatures without implementation bodies
- create a reusable reference for code-generation agents

---

## Command Overview

```sh
api-scout scan <repo>
api-scout write <repo> [options]
api-scout check <repo> [options]
```

### Command Roles

| Command | Purpose                                                               | Writes Files |
|---------|-----------------------------------------------------------------------|-------------:|
| `scan`  | Discover and report public API surfaces                               |           no |
| `write` | Discover, render, and save skeleton documentation                     |          yes |
| `check` | Validate an existing skeleton document against the current repository |           no |

---

# Command: `api-scout scan`

## Purpose

Read-only repository inspection.

Use `scan` when the agent needs to preview what public API surfaces exist before generating documentation.

## Usage

```sh
api-scout scan <repo> [options]
```

## Examples

```sh
api-scout scan .
api-scout scan ./packages/my-lib
api-scout scan ./repo --include-cli
api-scout scan ./repo --format json
```

## Behavior

`scan` must:

1. Inspect the repository.
2. Detect public entrypoints.
3. Detect reachable public exports.
4. Detect public CLI/bin entries.
5. Detect public scripts callable outside the library after build.
6. Print or return a structured report.
7. Avoid creating, editing, or deleting files.

## Expected Output

Human-readable output may look like:

```txt
Public entrypoints found:
- package.json#exports["."]
- package.json#exports["./cli"]
- package.json#bin["api-scout"]
- src/index.ts
- src/cli.ts

Public exports found:
- ApiScoutScanner
- createApiSurfaceMap
- PublicApiSkeleton
- ApiScoutOptions
```

JSON output may look like:

```json
{
  "repo": ".",
  "entrypoints": [
    {
      "kind": "package-export",
      "source": "package.json",
      "path": ".",
      "target": "./dist/index.js"
    }
  ],
  "exports": [
    {
      "name": "ApiScoutScanner",
      "kind": "class",
      "source": "src/ApiScoutScanner.ts",
      "publicAccess": "package export"
    }
  ],
  "excluded": [
    {
      "file": "src/internal/resolvePrivateState.ts",
      "reason": "not reachable from public exports"
    }
  ]
}
```

---

# Command: `api-scout write`

## Purpose

Generate and save the final public API skeleton document.

Use `write` when the agent should create a durable artifact for future agents.

## Usage

```sh
api-scout write <repo> [options]
```

## Examples

```sh
api-scout write .
api-scout write . --out .agent/docs/public-api-skeletons.md
api-scout write ./packages/my-lib --format md
api-scout write ./packages/my-lib --format json
api-scout write . --include-cli --include-scripts
api-scout write . --fail-on-private-leak
```

## Behavior

`write` must:

1. Run the same discovery logic as `scan`.
2. Determine which files and symbols are publicly reachable.
3. Generate public API skeletons.
4. Include short descriptions for each exported item.
5. Include parameters, return values, thrown errors, and examples when inferable.
6. Include CLI/script documentation when public.
7. Include an excluded-files section.
8. Save the result to the configured output path.

## Default Output Path

```txt
.agent/docs/public-api-skeletons.md
```

If `.agent/docs/` does not exist, the skill may create it.

## Default Output Format

```txt
md
```

---

# Command: `api-scout check`

## Purpose

Validate that an existing public API skeleton document still matches the repository.

Use `check` in CI, pre-release review, or before another agent relies on an existing skeleton.

## Usage

```sh
api-scout check <repo> [options]
```

## Examples

```sh
api-scout check .
api-scout check . --doc .agent/docs/public-api-skeletons.md
api-scout check . --fail-on-missing
api-scout check . --fail-on-stale
```

## Behavior

`check` must:

1. Inspect the current repository.
2. Load the existing skeleton document.
3. Compare public entrypoints and exported symbols.
4. Report missing, stale, renamed, or removed APIs.
5. Avoid modifying files.

## Expected Output

```txt
api-scout check failed:

Missing from skeleton:
- createForgeRouter
- CliRouteMetadata

Stale entries:
- OldRouterOptions no longer appears in public exports

Suggested command:
api-scout write . --out .agent/docs/public-api-skeletons.md
```

---

# Shared Options

These options may be supported by multiple commands.

| Option | Commands | Description |
|---|---|---|
| `--format md` | `scan`, `write` | Output Markdown |
| `--format json` | `scan`, `write` | Output structured JSON |
| `--out <file>` | `write` | Destination file for generated documentation |
| `--doc <file>` | `check` | Existing skeleton document to validate |
| `--include-cli` | `scan`, `write`, `check` | Include public CLI/bin entrypoints |
| `--include-scripts` | `scan`, `write`, `check` | Include public post-build callable scripts |
| `--include-types` | `scan`, `write`, `check` | Include type-only exports |
| `--exclude <glob>` | all | Exclude files or directories from scanning |
| `--entry <path>` | all | Add an explicit public entrypoint |
| `--package <name>` | all | Limit scan to a workspace package |
| `--fail-on-private-leak` | `write`, `check` | Fail if private/internal files appear in the public skeleton |
| `--fail-on-missing` | `check` | Fail when public exports are missing from the skeleton |
| `--fail-on-stale` | `check` | Fail when skeleton entries no longer exist |
| `--verbose` | all | Print detailed discovery reasoning |
| `--dry-run` | `write` | Generate output preview without writing files |

---

# Public API Discovery Rules

The agent must prove public accessibility before documenting a symbol.

A file or symbol is public only when it is reachable through one or more public access paths.

## TypeScript / JavaScript

Inspect:

- `package.json`
  - `exports`
  - `main`
  - `module`
  - `types`
  - `bin`
  - `files`
  - relevant published scripts
- barrel files such as:
  - `index.ts`
  - `index.js`
  - `mod.ts`
  - `main.ts`
- workspace package boundaries
- CLI entry files
- build configuration only when needed to understand emitted paths

Include:

- exported classes
- exported functions
- exported constants
- exported enums
- exported interfaces
- exported types
- public CLI commands
- public post-build executable scripts

Ignore:

- non-exported symbols
- private class members
- files under `internal`
- files under `private`
- files under `test`, `tests`, `spec`, `__tests__`
- mocks
- fixtures
- examples unless explicitly exported
- build output such as `dist`, `build`, `out`, `.next`, `.nuxt`
- dependency folders such as `node_modules`
- local-only development scripts

## Java

Inspect:

- public classes
- public interfaces
- public enums
- exported Java modules
- Maven or Gradle artifact boundaries
- public methods and constructors

Ignore:

- package-private classes
- private methods
- protected/internal implementation details unless part of intended extension API
- test sources
- generated build output

## Python

Inspect:

- package `__init__.py`
- `pyproject.toml`
- setup config
- public modules
- exported symbols
- console scripts

Ignore:

- underscore-private modules and functions unless explicitly exported
- tests
- fixtures
- generated files

## PHP

Inspect:

- `composer.json`
- autoload config
- public classes
- public methods
- public functions exposed by package autoloading

## Rust

Inspect:

- `lib.rs`
- `pub mod`
- `pub use`
- public structs, enums, traits, and functions

## Go

Inspect:

- module packages
- exported identifiers
- public functions, structs, interfaces, constants, and variables

## CSharp

Inspect:

- public assemblies
- public classes
- public interfaces
- public methods
- public properties
- public records and enums

---

# Output Document Contract

When `api-scout write` creates Markdown, use this structure.

```md
# Public API Skeletons

## Repository Overview

Brief description of what the repository publicly exposes.

## Public Entry Points

| Entry Point | Type | Source | Description |
|---|---|---|---|
| `entry-name` | import / CLI / script / module | `path/to/file` | Brief description |

---

## File: `path/to/public/file`

### Overview

Brief explanation of what this file exposes and when a consumer should use it.

### Public Access

```txt
Import path: package-name/path
Exported by: path/to/barrel-or-package-config
Runtime availability: source / post-build / CLI / type-only
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `ExportName` | class / function / type / enum / const | Brief purpose |

### API Skeleton

```ts
export class ClassName {
  constructor(param1: Type, param2?: Type);

  methodName(input: InputType): ReturnType;
}

export function fnName(param1: Type): ReturnType;

export type TypeName = {
  field: Type;
};

export enum EnumName {
  Value = "value"
}
```

### API Details

#### `ClassName`

Brief description of the class.

##### Constructor

```ts
constructor(param1: Type, param2?: Type)
```

###### Parameters

| Name | Type | Required | Description |
|---|---:|---:|---|
| `param1` | `Type` | yes | Brief explanation |
| `param2` | `Type` | no | Brief explanation |

###### Returns

```ts
ClassName
```

---

#### `methodName(...)`

Brief description of the method.

```ts
methodName(input: InputType): ReturnType
```

##### Parameters

| Name | Type | Required | Description |
|---|---:|---:|---|
| `input` | `InputType` | yes | Brief explanation |

##### Returns

```ts
ReturnType
```

Brief explanation of the returned value.

##### Throws

| Error | Condition |
|---|---|
| `ErrorName` | When this error may occur |

##### Example

```ts
const result = instance.methodName(input);
```

---

## CLI / Script Entrypoints

### Command: `command-name`

```sh
command-name [args] [options]
```

#### Source

```txt
path/to/source
```

#### Overview

Brief explanation.

#### Arguments

| Name | Required | Description |
|---|---:|---|
| `arg` | yes | Brief explanation |

#### Options

| Option | Type | Default | Description |
|---|---|---|---|
| `--flag` | `boolean` | `false` | Brief explanation |

#### Output

```txt
Describe stdout, generated files, exit codes, or returned result.
```

#### Example

```sh
command-name ./input --flag
```

---

## Excluded Files

| File | Reason |
|---|---|
| `path/to/file` | Private helper / not exported / test-only / build artifact |

---

## Agent Usage Notes

Explain how another agent should use this documentation safely.
```

---

# Skeleton Rules

The generated skeleton must:

- show signatures only
- omit implementation bodies
- preserve exact public names
- preserve generic parameters
- preserve overloads where possible
- preserve optional parameters
- preserve default values when visible
- preserve return types
- mark type-only exports clearly
- document thrown errors only when inferable
- avoid copying large source excerpts
- avoid inventing behavior
- mark uncertain descriptions with `Needs verification`

The generated skeleton must not:

- expose private implementation details
- document non-exported symbols as public
- include full method bodies
- include test-only APIs
- include local dev-only scripts
- treat source existence as proof of public accessibility

---

# Description Rules

Each description should help a future code-generation agent answer:

- What is this symbol?
- When should it be used?
- What values does it accept?
- What does it return?
- Does it mutate state?
- Does it perform I/O?
- Does it throw?
- Is it type-only?
- Is it stable public API?

Avoid vague descriptions.

Bad:

```txt
The options.
The data.
Does the thing.
```

Good:

```txt
Configuration object used to control route registration, path prefixing, and command resolution behavior.
```

---

# Agent Behavior Rules

When using this skill, the agent must:

1. Start from package-level public entrypoints.
2. Trace exports outward from those entrypoints.
3. Confirm reachability before documenting a file.
4. Separate library imports from CLI commands.
5. Separate runtime exports from type-only exports.
6. Prefer accurate minimal documentation over broad speculative documentation.
7. Preserve unresolved uncertainty instead of guessing.
8. Record exclusions with reasons.
9. Never document private APIs as safe to use.
10. Never copy implementation bodies into the skeleton.

---

# Recommended Workflow

## Preview

```sh
api-scout scan .
```

Use this to see what the skill believes is public.

## Generate

```sh
api-scout write . --out .agent/docs/public-api-skeletons.md
```

Use this to create the reusable agent documentation artifact.

## Validate

```sh
api-scout check . --doc .agent/docs/public-api-skeletons.md
```

Use this to verify the skeleton is still aligned with the repository.

---

# Exit Code Guidance

| Exit Code | Meaning |
|---:|---|
| `0` | Success |
| `1` | Scan or generation failed |
| `2` | Invalid command/options |
| `3` | Public API mismatch found during `check` |
| `4` | Possible private API leak detected |
| `5` | Repository type unsupported or ambiguous |

---

# Minimal Skill Invocation Examples

```sh
api-scout scan .
```

```sh
api-scout write . --out .agent/docs/public-api-skeletons.md
```

```sh
api-scout check . --doc .agent/docs/public-api-skeletons.md
```

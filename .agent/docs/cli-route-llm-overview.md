# CLI Route LLM Overview

## Purpose

This document is for agents that need to generate working `cli-express` commands from the route structure. It focuses on how CLI route paths map into command tokens, `req.params`, `req.query`, body input, access policy, and known failure responses.

Use this document before generating a command. Prefer the route card's examples when available.

## Route Snapshot Contract

Each route snapshot should use this shape:

```ts
type CliRouteLlmSnapshot = {
  id: string;
  method: string;
  path: string;
  aliases: string[];
  pathStartsWithParam: boolean;
  commandForms: string[];
  query: Array<{
    query: string;
    pattern: string;
    source: "path" | "flag" | "programmatic";
    value?: string;
    required?: boolean;
    notes?: string;
  }>;
  params: Array<{
    param: string;
    pattern: string;
    required: boolean;
    repeat?: "one" | "zero-or-one" | "one-or-more" | "zero-or-more";
    values?: string[];
    notes?: string;
  }>;
  body: Array<{
    field: string;
    required: boolean;
    notes?: string;
  }>;
  access: {
    mode: "public" | "authenticated" | "admin";
    roles?: string[];
  };
  middleware: string[];
  resultType: string;
  knownFailures: Array<{
    code: string;
    cause: string;
  }>;
};
```

The `query` entry is always an array of objects. Put the query key in `query`, and the related route path substring or CLI flag in `pattern`.

Example:

```json
[
  { "query": "command", "pattern": "project:create", "source": "path", "value": "create" },
  { "query": "name", "pattern": "--name <value>", "source": "flag" }
]
```

## Route Grammar Notes

- Route paths are tokenized by slash and whitespace.
- Command input may use slash form or spaced argv form when routed through `runFromArgv(...)`.
- A command-head segment before the first slash-colon boundary can contribute path-derived query state.
- For the current default route, `project:create` contributes `req.query.command === "create"`.
- The first slash-colon boundary starts route params. In `project:create/:generator`, `:generator` becomes `req.params.generator`.
- Grouped captures such as `:(option1|option2|dry-run)+` become `req.params.options`.
- Unknown values in an explicit grouped union fail route matching.
- A route path starting with `/:param` or `:param` can be intended as a positional param instead of a command query. Do not infer `query.command` for that case unless the route snapshot explicitly lists a path-derived `command` query entry.

## Command Generation Rules

1. Select a route by `id`, `method`, `tags`, or `summary`.
2. Start with one of the route's `commandForms`.
3. Fill every required `params` entry in path order.
4. For grouped `params.options`, include at least one listed value when the repeat mode is `one-or-more`.
5. Add flag-sourced `query` entries only when the user asks for them or a useful default is needed.
6. Add body input programmatically, with `--body`, `--body-file`, or `--body-stdin` only when the route card says body input is accepted.
7. Check `access` before generating a command that requires an actor.
8. Avoid inventing params, grouped option values, or flags not listed in the snapshot.

## Route Index

| Route Id | Method | Path | Access | Result |
|---|---|---|---|---|
| `project.create` | `GENERATOR` | `project:create/:generator/:(option1\|option2\|dry-run)+` | `public` | `ProjectCreateResult` |

## Route: `project.create`

```json
{
  "id": "project.create",
  "method": "GENERATOR",
  "path": "project:create/:generator/:(option1|option2|dry-run)+",
  "aliases": [
    "project/create/:generator/:(option1|option2|dry-run)+"
  ],
  "pathStartsWithParam": false,
  "commandForms": [
    "project:create <generator> <option...> [flags]",
    "project/create/<generator>/<option...> [flags]"
  ],
  "query": [
    {
      "query": "command",
      "pattern": "project:create",
      "source": "path",
      "value": "create",
      "required": true,
      "notes": "Path-derived command-head query value."
    },
    {
      "query": "name",
      "pattern": "--name <value>",
      "source": "flag",
      "required": false,
      "notes": "Project name. Defaults to <generator>-app."
    },
    {
      "query": "language",
      "pattern": "--language <ts|js>",
      "source": "flag",
      "required": false,
      "notes": "Planned source extension. Defaults to ts."
    },
    {
      "query": "packageManager",
      "pattern": "--package-manager <npm|pnpm|yarn>",
      "source": "flag",
      "required": false,
      "notes": "Package manager used in suggested commands. Defaults to npm."
    },
    {
      "query": "dryRun",
      "pattern": "--dry-run | --no-dry-run",
      "source": "flag",
      "required": false,
      "notes": "Defaults to true unless --no-dry-run is provided."
    },
    {
      "query": "role",
      "pattern": "--role <value>",
      "source": "flag",
      "required": false,
      "notes": "Available for auth middleware patterns."
    },
    {
      "query": "roles",
      "pattern": "--roles <value>",
      "source": "flag",
      "required": false,
      "notes": "Available for auth middleware patterns."
    }
  ],
  "params": [
    {
      "param": "generator",
      "pattern": ":generator",
      "required": true,
      "repeat": "one",
      "values": [
        "vite",
        "react",
        "next",
        "node",
        "express",
        "vue",
        "angular",
        "empty"
      ],
      "notes": "Validated by requireKnownGenerator middleware."
    },
    {
      "param": "options",
      "pattern": ":(option1|option2|dry-run)+",
      "required": true,
      "repeat": "one-or-more",
      "values": [
        "option1",
        "option2",
        "dry-run"
      ],
      "notes": "Captured as ordered raw strings in req.params.options."
    }
  ],
  "body": [
    {
      "field": "targetDir",
      "required": false,
      "notes": "Overrides the returned target directory."
    },
    {
      "field": "files",
      "required": false,
      "notes": "Declared by the body type; current handler does not read it."
    }
  ],
  "access": {
    "mode": "public"
  },
  "middleware": [
    "requireKnownGenerator"
  ],
  "resultType": "ProjectCreateResult",
  "knownFailures": [
    {
      "code": "CLI_ROUTE_NOT_FOUND",
      "cause": "The command does not match the path, misses a required segment, or uses an unknown grouped option value."
    },
    {
      "code": "UNKNOWN_GENERATOR",
      "cause": "The generator param is not one of the supported generator values."
    }
  ]
}
```

### Working Commands

```txt
project:create vite option1 dry-run --name my-app --package-manager pnpm
project:create node option2 --language js --name api-service
project/create/vite/option1/dry-run --name my-app
```

### Do Not Generate

```txt
project:create vite --name my-app
```

Reason: this omits the required grouped option segment from `:(option1|option2|dry-run)+`.

```txt
project:create vite unknown
```

Reason: `unknown` is not in the grouped option union, so the route does not match.

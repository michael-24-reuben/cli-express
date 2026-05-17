# cli-express

TypeScript CLI router with Express-style command contracts.

## Core Shape

```ts
import { createDefaultRouter } from "cli-express";

const router = createDefaultRouter();

const result = await router.execute("project:create vite option1 dry-run --name my-app --package-manager pnpm", {
  body: {
    targetDir: "J:/Users/jbeas/Repositories/Dev.web-2026/artifacts/my-app"
  }
});

if (result.ok) {
  console.log(result.data);
}
```

Command modules register route-like contracts:

```ts
const router = new CliRouter().register("project", ViteCreateCommand);

router.command(":create/:generator/:(option1|option2|dry-run)+", {
  meta: {
    id: "project.create",
    method: "GENERATOR",
    path: ":create/:generator/:(option1|option2|dry-run)+",
    auth: { type: "public" },
    types: {
      params: "ProjectCreateParams",
      query: "ProjectCreateOptions",
      body: "ProjectCreateBody",
      response: "ProjectCreateResult"
    }
  },
  middlewares: [requireKnownGenerator],
  handler: async (req, res) => res.ok({
    generator: req.params.generator,
    command: req.query.command,
    optionSegments: req.params.options,
    options: req.query,
    body: req.body
  })
});
```

Register-time path prefixes let command modules stay portable. With the example above, the module can declare `:create/:generator/:(option1|option2|dry-run)+` and the registered route becomes `project:create/:generator/:(option1|option2|dry-run)+`.

## Request Mapping

- `params`: positional values captured from the route path, such as `:generator`.
- `params.options`: ordered raw grouped option captures, such as `["option1", "dry-run"]`.
- `query`: command-head state such as `command: "create"` plus CLI flags like `--name my-app`, `--dry-run`, and `--package-manager pnpm`.
- `body`: programmatic input, `--body` JSON, `--body-file`, or `--body-stdin`.
- `headers`: logical credential slots resolved from explicit headers, flags, env, config, or stdin token maps.

## Response Model

Handlers return structured responses through the response toolkit:

- `res.ok(data)`
- `res.created(data)`
- `res.fail(error, code)`
- `res.blocked(reason)`
- `res.skipped(reason)`

The router returns the response object instead of printing by default. Use `renderCliResponse` or `runFromArgv` for console output.

## Runtime Enforcement

Routes can declare CLI-native access policy in metadata:

```ts
router.command("admin-only", {
  meta: {
    id: "admin.only",
    path: "admin-only",
    access: {
      mode: "admin",
      roles: ["admin"]
    }
  },
  handler: async (_req, res) => res.ok({ ok: true })
});

await router.execute("admin-only", {
  actor: {
    type: "user",
    id: "admin-1",
    authenticated: true,
    roles: ["admin"]
  }
});
```

Completion listeners receive structured runtime data after matched commands finish:

```ts
router.onCompletion((event) => {
  console.log(event.routeId, event.ok, event.durationMs);
});
```

## Discovery

```ts
router.list();
router.describe("project.create");
router.schema();
router.getStats("project.create");
```

`router.schema()` returns a JSON-serializable route document. Query entries can stay as strings for ordinary flags, or use `{ query, pattern }` when the query value is intentionally bound to a route-pattern substring:

```json
{
  "routes": [
    {
      "id": "project.create",
      "path": "project:create/:generator/:(option1|option2|dry-run)+",
      "params": ["generator", "options"],
      "query": [
        {
          "query": "command",
          "pattern": "project"
        },
        {
          "query": "name",
          "pattern": ":create"
        },
        "language",
        "packageManager",
        "dryRun"
      ],
      "access": "public",
      "responses": ["ProjectCreateResult"],
      "errors": ["CLI_ROUTE_NOT_FOUND", "UNKNOWN_GENERATOR"]
    }
  ]
}
```

Use a leading slash when the same command tokens should be modeled as route params instead of path-bound query selectors:

```ts
router.command("/:command/:name/:generator/:(option1|option2|dry-run)+", {
  meta: {
    id: "project.create.params",
    path: "/:command/:name/:generator/:(option1|option2|dry-run)+",
    schema: {
      query: ["language", "packageManager", "dryRun"]
    }
  },
  handler: async (req, res) => res.ok({
    command: req.params.command,
    name: req.params.name,
    generator: req.params.generator
  })
});
```

## CLI argv execution

```ts
import { createDefaultRouter, runFromArgv } from "cli-express";

await runFromArgv(createDefaultRouter(), {
  argv: ["project:create", "vite", "option1", "dry-run", "--name", "my-app"],
  outputFormat: "json"
});
```

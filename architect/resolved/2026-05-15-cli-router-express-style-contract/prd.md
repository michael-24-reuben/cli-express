# PRD: Express-Style CLI Router Contract

## Problem

Current CLI command libraries are command-first. They usually focus on parsing argv into command classes, flags, and positional arguments.

The desired system needs a higher-level router abstraction that feels closer to an HTTP server router:

- route metadata is declared near the handler
- auth requirements are explicit
- middleware can enrich or reject a request
- params/query/body are typed separately
- handlers return structured responses
- commands can be registered as modules
- commands can be executed programmatically and yield values

This makes CLI commands easier for both humans and agents to inspect, document, invoke, and compose.

## Product Goal

Create a TypeScript CLI routing layer that uses Clipanion-like command registration while exposing an Express-like developer model.

The core DX target:

```ts
router.register(ViteCreateCommand);
```

Inside a command module, route definitions should feel like:

```ts
router.command("project:create/:generator", {
  meta: {
    id: "project.create",
    summary: "Create a new project from a generator.",
    auth: {
      type: "authToken",
      headers: ["x-auth-token", "x-key-id"]
    },
    types: {
      params: "ProjectCreateParams",
      query: "ProjectCreateOptions",
      body: "ProjectCreateBody",
      response: "ProjectCreateResult | CliErrorResponse"
    }
  },
  middlewares: [
    requireAuthToken,
    requireKnownGenerator,
    resolveWorkspaceRoot
  ],
  handler: async (req, res) => {
    return res.ok(await createProject(req.params.generator, req.query, req.body));
  }
});
```

## Request Model

The CLI request should separate command data into three explicit areas.

### Params

Params represent the command objective.

Examples:

```txt
project:create vite
template:inspect react
repo:clone express-api-starter
```

Suggested shape:

```ts
export type CliParams = Record<string, string>;
```

Params can be populated from:

- route path segments
- positional arguments
- command aliases
- generator names
- subcommand names

### Query

Query represents options and configuration.

Examples:

```txt
--name my-app
--language ts
--package-manager pnpm
--dry-run
--verbose
```

Suggested shape:

```ts
export type CliQuery = Record<string, unknown>;
```

Query can be populated from:

- flags
- options
- environment fallback values
- config profiles
- workspace defaults

### ReqBody

Request body represents executable data.

Examples:

- document paths
- selected files
- JSON payloads
- project manifests
- command batches
- stdin payloads
- output from a previous command

Suggested shape:

```ts
export type CliBody = unknown;
```

Body can be populated from:

- `--body <json>`
- `--body-file <path>`
- stdin
- config files
- prior command result
- programmatic caller input

## Response Model

Handlers should not print directly by default. They should return a structured response that can later be rendered, piped, stored, or assigned.

Suggested shape:

```ts
export type CliResponse<T = unknown> = {
  ok: boolean;
  status: "success" | "failed" | "blocked" | "skipped";
  code: number;
  data?: T;
  error?: CliErrorBody;
  meta?: {
    commandId: string;
    durationMs?: number;
    warnings?: string[];
  };
};
```

A response helper should mirror Express-style response building:

```ts
res.ok(data);
res.created(data);
res.fail(error);
res.blocked(reason);
res.skipped(reason);
```

## Middleware Model

Middlewares should run before the handler and may:

- inspect request metadata
- validate params/query/body
- authenticate the actor
- enrich `req.actor`
- resolve workspace paths
- load project config
- block disabled commands
- inject command execution context
- short-circuit with a response

Suggested signature:

```ts
export type CliMiddleware<
  TReq extends CliRequest = CliRequest,
  TRes extends CliResponse = CliResponse
> = (
  req: TReq,
  res: CliResponseToolkit,
  next: CliNext
) => Promise<TRes | void> | TRes | void;
```

## Auth Model

Auth should be command metadata, not hidden inside handlers.

Supported auth types should align with the existing route auth concept:

```ts
type CliAuth =
  | { type: "public" }
  | { type: "accessToken"; headers: ["Authorization"] }
  | { type: "apiKey"; headers: ["x-api-key"] }
  | { type: "authToken"; headers: ["x-auth-token", "x-key-id"] }
  | { type: "custom"; headers: string[]; description: string };
```

For CLI, `headers` should be interpreted as logical token names that can be resolved from:

- argv flags
- environment variables
- local config files
- keychain/credential store
- stdin
- explicit programmatic request headers

Example mappings:

```txt
Authorization -> --authorization, env AUTHORIZATION
x-api-key -> --api-key, env X_API_KEY
x-auth-token -> --auth-token, env X_AUTH_TOKEN
x-key-id -> --key-id, env X_KEY_ID
```

## Metadata Requirements

Each route-command should include metadata for inspection and future agent use.

Minimum:

```ts
type CliRouteMeta = {
  id: string;
  method: "COMMAND" | "QUERY" | "TASK" | "GENERATOR";
  path: string;
  summary?: string;
  description?: string;
  tags?: string[];
  availability?: RouteAvailability;
  visible?: boolean;
  auth?: CliAuth;
  headers?: RouteHeaderMeta[];
  types?: RouteTypeShape;
  access?: {
    mode?: "public" | "admin";
  };
  tracking?: {
    trackRequests?: boolean;
    trackLatency?: boolean;
    trackErrors?: boolean;
  };
  notes?: string[];
};
```

## Execution Pipeline

The command lifecycle should be:

```txt
argv/programmatic call
-> command match
-> params/query/body extraction
-> request object creation
-> availability check
-> auth token resolution
-> middleware chain
-> handler
-> response object
-> renderer/output adapter
```

## Programmatic Execution

The router should allow commands to be invoked from TypeScript and assigned to variables.

Example:

```ts
const result = await router.execute("project:create vite", {
  query: {
    name: "my-app",
    packageManager: "pnpm"
  },
  body: {
    targetDir: "J:/Users/jbeas/Repositories/Dev.web-2026/artifacts/my-app"
  }
});

if (result.ok) {
  const createdProject = result.data;
}
```

## Non-Goals

The first version should not attempt to:

- replace every Clipanion feature
- implement remote HTTP serving
- implement full OpenAPI generation
- implement every project generator
- create a GUI
- solve distributed auth/session management

## Acceptance Criteria

- A command can be registered with `router.register(...)`.
- A route-command can define `meta`, `middlewares`, and `handler`.
- Params, query, and body are separated in the request object.
- Middleware can enrich `req.actor`.
- Middleware can short-circuit the handler.
- Auth metadata can be inspected before command execution.
- A handler can return a typed response.
- A command can be executed from CLI argv.
- A command can be executed programmatically and assigned to a variable.
- Route metadata can be listed for agent discovery.
- The API can support project-generator commands such as `project:create vite`.

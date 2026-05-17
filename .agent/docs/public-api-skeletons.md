# Public API Skeletons

## Repository Overview

`cli-express` exposes a TypeScript CLI routing library through the package root import. The public API lets consumers define route-like CLI commands, register command modules under path prefixes, execute string or argv input, resolve logical auth tokens, render structured responses, and run a default project generator command.

The package currently has no `bin` entry. CLI execution is exposed programmatically through `runFromArgv(...)` and `executeFromArgv(...)`.

## Public Entry Points

| Entry Point | Type | Source | Description |
|---|---|---|---|
| `cli-express` | import | `package.json#exports["."]`, `src/index.ts` | Root import exposing router, command, middleware, request/response, renderer, platform, and built-in generator APIs. |
| `project.create` | command | `src/generators/vite/ViteCreateCommand.ts` | Built-in command registered by `createDefaultRouter()` for project generator planning. |

---

## File: `src/index.ts`

### Overview

Root barrel for the package. Consumers should import all public runtime and type APIs from `cli-express`.

### Public Access

```txt
Import path: cli-express
Exported by: package.json#exports["."]
Runtime availability: post-build root import
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `createCliRouter` | function | Creates an empty `CliRouter` instance. |
| `createDefaultRouter` | function | Creates a `CliRouter` with the built-in project generator command registered under `project`. |
| Re-exported symbols | mixed | Re-exports the public symbols documented in the remaining sections. |

### API Skeleton

```ts
export function createCliRouter(): CliRouter;
export function createDefaultRouter(): CliRouter;
```

### API Details

#### `createCliRouter()`

Creates a new router without registered commands.

```ts
createCliRouter(): CliRouter
```

##### Returns

```ts
CliRouter
```

An empty router that can register command modules and route definitions.

##### Example

```ts
import { createCliRouter } from "cli-express";

const router = createCliRouter();
```

---

#### `createDefaultRouter()`

Creates a router and registers `ViteCreateCommand` with the `project` path prefix.

```ts
createDefaultRouter(): CliRouter
```

##### Returns

```ts
CliRouter
```

A router containing the built-in `project.create` generator command.

##### Example

```ts
import { createDefaultRouter } from "cli-express";

const router = createDefaultRouter();
const result = await router.execute("project:create vite option1 dry-run --name my-app");
```

---

## File: `src/router/CliRouter.ts`

### Overview

Defines the main router class used to register command modules, inspect routes, match user input, and execute handlers.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: runtime
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CliRouter` | class | Mutable command router with Express-style command registration and execution. |

### API Skeleton

```ts
export class CliRouter {
  constructor(options?: CliRegisterOptions);

  register(pathPrefix: string, module: CliCommandModule | CliCommandRegistrant): this;
  onCompletion(listener: CliRouterListener): this;
  offCompletion(listener: CliRouterListener): this;

  command<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown>(
    path: string,
    definition: CliRouteInput<Params, ReqBody, Query, ResBody>
  ): CliRoute<Params, ReqBody, Query, ResBody>;

  list(): CliRouteSummary[];
  describe(id: string): CliRouteSummary | undefined;
  schema(): CliRouteSummary[];
  match(input: string | string[]): CliRouteMatch | undefined;
  getStats(id: string): CliRouteRuntimeStats | undefined;

  execute<ResBody = unknown, ReqBody = unknown, Query = Record<string, unknown>>(
    input: string | string[],
    options?: CliExecuteOptions<ReqBody, Query>
  ): Promise<CliResponseResult<ResBody>>;
}
```

### API Details

#### `new CliRouter(...)`

Creates a router. Optional registration options can set a root path prefix.

##### Parameters

| Name | Type | Required | Description |
|---|---:|---:|---|
| `options` | `CliRegisterOptions` | no | Router-level registration options. |

---

#### `register(...)`

Registers a command module or registration function under a path prefix.

```ts
register(pathPrefix: string, module: CliCommandModule | CliCommandRegistrant): this
```

##### Parameters

| Name | Type | Required | Description |
|---|---:|---:|---|
| `pathPrefix` | `string` | yes | Prefix prepended to module-defined route paths and aliases. |
| `module` | `CliCommandModule | CliCommandRegistrant` | yes | Object or function that registers commands on the router. |

##### Returns

```ts
this
```

The same router instance for chaining.

---

#### `command(...)`

Defines a route-like command contract on the current router.

```ts
command<Params, ReqBody, Query, ResBody>(
  path: string,
  definition: CliRouteInput<Params, ReqBody, Query, ResBody>
): CliRoute<Params, ReqBody, Query, ResBody>
```

##### Parameters

| Name | Type | Required | Description |
|---|---:|---:|---|
| `path` | `string` | yes | Route pattern for command tokens, including `:param` segments. |
| `definition` | `CliRouteInput<Params, ReqBody, Query, ResBody>` | yes | Metadata, middleware, aliases, and handler for the command. |

##### Returns

```ts
CliRoute<Params, ReqBody, Query, ResBody>
```

The route object added to the router.

---

#### `list()`

Returns visible route summaries.

```ts
list(): CliRouteSummary[]
```

---

#### `describe(...)`

Finds a route summary by route id.

```ts
describe(id: string): CliRouteSummary | undefined
```

---

#### `schema()`

Returns the public route schema. Currently this is the same visible-route list returned by `list()`.

```ts
schema(): CliRouteSummary[]
```

---

#### `match(...)`

Matches a string or argv array against route ids, route paths, and aliases.

```ts
match(input: string | string[]): CliRouteMatch | undefined
```

---

#### `execute(...)`

Parses input, resolves route params/query/body/token headers, runs middleware and the handler, and returns a structured response.

```ts
execute<ResBody = unknown, ReqBody = unknown, Query = Record<string, unknown>>(
  input: string | string[],
  options?: CliExecuteOptions<ReqBody, Query>
): Promise<CliResponseResult<ResBody>>
```

##### Throws

| Error | Condition |
|---|---|
| Captured as failed response | Handler, middleware, body parsing, or body-file read errors are caught and converted to `CliResponse.fail(...)`. |

---

## File: `src/router/CliRoute.ts`

### Overview

Represents one registered command route, including normalized metadata, aliases, and the handler definition.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: runtime
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CliRoute` | class | Public route record returned from `CliRouter.command(...)`. |

### API Skeleton

```ts
export class CliRoute<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown> {
  readonly path: string;
  readonly aliases: string[];
  readonly definition: CliRouteDefinition<Params, ReqBody, Query, ResBody>;
  readonly meta: CliRouteMeta;

  constructor(definition: CliRouteDefinition<Params, ReqBody, Query, ResBody>);
  summary(): CliRouteSummary;
}
```

---

## File: `src/router/route-types.ts`

### Overview

Type-only contract surface for route metadata, handlers, definitions, summaries, availability, and auth descriptors.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: type-only
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `MaybePromise` | type | Value or promise helper used by handlers and middleware. |
| `CliRouteId` | type | String route id alias. |
| `CliRouteMethod` | type | Supported logical command method names. |
| `CliCommandAvailability` | type | Availability metadata for a command. |
| `CliAuth` | type | Auth metadata for public, token, API key, auth token, or custom auth slots. |
| `CliTokenMeta` | type | Logical token metadata used in route headers. |
| `CliTypeShape` | type | Names of request/response shape types carried in route metadata. |
| `CliRouteMeta` | type | Full route metadata contract. |
| `CliRouteHandler` | type | Handler function signature. |
| `CliRouteDefinition` | type | Full route definition contract. |
| `CliRouteInput` | type | Route definition input without the path field. |
| `CliRouteSummary` | type | Public summary returned by router discovery APIs. |

### API Skeleton

```ts
export type MaybePromise<T> = T | Promise<T>;
export type CliRouteId = string;
export type CliRouteMethod = "COMMAND" | "QUERY" | "TASK" | "GENERATOR";

export type CommandAvailabilityState = "Enabled" | "Revoked" | "Disabled";
export type LegacyCommandAvailabilityState = "available" | "disabled" | "hidden" | "experimental";

export type CliCommandAvailability = {
  status:
    | CommandAvailabilityState
    | LegacyCommandAvailabilityState
    | boolean
    | ((req: CliRequest, currState: CommandAvailabilityState) => boolean);
  reason?: string;
};

export type CliAuth =
  | { type: "public" }
  | { type: "accessToken"; headers: readonly string[] }
  | { type: "apiKey"; headers: readonly string[] }
  | { type: "authToken"; headers: readonly string[] }
  | { type: "custom"; headers: readonly string[]; description: string };

export type CliTokenMeta = {
  name: string;
  description?: string;
  required?: boolean;
};

export type CliAccessMode = "public" | "authenticated" | "admin";

export type CliAccessPolicy = {
  mode?: CliAccessMode;
  roles?: readonly string[];
  requireAllRoles?: boolean;
  reason?: string;
};

export type CliTypeShape = {
  params?: string;
  query?: string;
  body?: string;
  response?: string;
};

export type CliRouteMeta = {
  id: CliRouteId;
  method: CliRouteMethod;
  path: string;
  summary?: string;
  description?: string;
  tags?: string[];
  availability?: CliCommandAvailability;
  visible?: boolean;
  auth?: CliAuth;
  headers?: readonly (string | CliTokenMeta)[];
  types?: CliTypeShape;
  access?: CliAccessPolicy;
  tracking?: {
    trackRequests?: boolean;
    trackLatency?: boolean;
    trackErrors?: boolean;
  };
  notes?: string[];
};

export type CliRouteHandler<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown> = (
  req: CliRequest<Params, ReqBody, Query>,
  res: CliResponseToolkit<ResBody>
) => MaybePromise<CliResponseResult<ResBody>>;

export type CliRouteDefinition<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown> = {
  path: string;
  aliases?: string[];
  meta: Partial<CliRouteMeta> & Pick<CliRouteMeta, "id">;
  middlewares?: CliMiddleware<Params, ReqBody, Query, ResBody>[];
  handler: CliRouteHandler<Params, ReqBody, Query, ResBody>;
};

export type CliRouteInput<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown> =
  Omit<CliRouteDefinition<Params, ReqBody, Query, ResBody>, "path">;

export type CliRouteSummary = {
  id: string;
  path: string;
  aliases: string[];
  meta: CliRouteMeta;
};
```

---

## File: `src/router/cli-records.ts`

### Overview

Type-only execution, registration, and match records re-exported from the root package.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts named re-exports
Runtime availability: type-only
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CliExecuteOptions` | type | Options used by router and platform execution helpers. |
| `CliRouteMatch` | type | Route match record returned by `CliRouter.match(...)`. |
| `CliRegisterOptions` | type | Router registration options. |

### API Skeleton

```ts
export type CliExecuteOptions<ReqBody = unknown, Query = Record<string, unknown>> = {
  query?: Partial<Query> | Record<string, unknown>;
  body?: ReqBody;
  headers?: Record<string, string | undefined>;
  env?: CliEnv;
  cwd?: string;
  stdin?: string;
  stdinTokens?: Record<string, string | undefined>;
  localConfig?: Record<string, string | undefined>;
  globalConfig?: Record<string, string | undefined>;
  readFile?: (path: string) => MaybePromise<string>;
  now?: () => Date;
  allowStdinBody?: boolean;
};

export type CliRouteMatch = {
  route: AnyCliRoute;
  params: Record<string, string>;
  commandArgs: string[];
  remainingArgs: string[];
};

export type CliRegisterOptions = {
  pathPrefix?: string;
};
```

`CliRouteMatch.route` references an internal route alias in this file; consumers should treat it as an opaque route object compatible with `CliRoute`.

---

## File: `src/command/CliCommand.ts`

### Overview

Defines the command module shapes accepted by `CliRouter.register(...)`.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: type-only
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CliCommandModule` | interface | Object-style command module with a `register` method. |
| `CliCommandRegistrant` | type | Function-style command module. |

### API Skeleton

```ts
export interface CliCommandModule {
  register(router: CliRouter): void;
}

export type CliCommandRegistrant = (router: CliRouter) => void;
```

---

## File: `src/command/CommandRegistry.ts`

### Overview

Simple in-memory collection for command modules or registration callbacks.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: runtime
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CommandRegistry` | class | Stores command modules and returns registered entries. |

### API Skeleton

```ts
export class CommandRegistry {
  register(module: CliCommandModule | CliCommandRegistrant): void;
  list(): Array<CliCommandModule | CliCommandRegistrant>;
}
```

---

## File: `src/request/CliRequest.ts`

### Overview

Type-only request contract passed to route handlers and middleware.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: type-only
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CliRequest` | interface | Handler request object containing parsed CLI input, body, headers, env, actor, and execution context. |
| `AuthenticatedCliRequest` | type | `CliRequest` refinement with an authenticated actor. |

### API Skeleton

```ts
export interface CliRequest<Params = unknown, ReqBody = unknown, Query = unknown> {
  id: string;
  path: string;
  argv: string[];
  params: Params;
  query: Query;
  body: ReqBody;
  headers: Record<string, string | undefined>;
  env: CliEnv;
  cwd: string;
  actor?: CliActor;
  context: CliExecutionContext;
}

export type AuthenticatedCliRequest<Params = unknown, ReqBody = unknown, Query = unknown> =
  CliRequest<Params, ReqBody, Query> & {
    actor: CliActor & { authenticated: true };
  };
```

---

## File: `src/request/CliResponse.ts`

### Overview

Structured response toolkit returned by handlers and router execution.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: runtime and type-only
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CliResponseStatus` | type | Allowed response status names. |
| `CliErrorBody` | type | Normalized error payload shape. |
| `CliResponseMeta` | type | Response metadata shape. |
| `CliResponseResult` | type | Structured command result. |
| `CliResponseToolkit` | interface | Handler-facing response helpers. |
| `CliResponse` | class | Concrete response helper implementation. |
| `normalizeCliError` | function | Converts unknown error values into `CliErrorBody`. |

### API Skeleton

```ts
export type CliResponseStatus = "success" | "failed" | "blocked" | "skipped";

export type CliErrorBody = {
  code: string;
  message: string;
  details?: unknown;
};

export type CliResponseMeta = {
  commandId: string;
  durationMs?: number;
  warnings?: string[];
  trace?: unknown[];
};

export type CliResponseResult<T = unknown> = {
  ok: boolean;
  status: CliResponseStatus;
  code: number;
  data?: T;
  error?: CliErrorBody;
  meta: CliResponseMeta;
};

export interface CliResponseToolkit<T = unknown> {
  ok(data: T, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
  created(data: T, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
  fail(error: unknown, code?: number, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
  blocked(reason: string, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
  skipped(reason: string, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
}

export class CliResponse<T = unknown> implements CliResponseToolkit<T> {
  constructor(commandId: string);

  ok(data: T, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
  created(data: T, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
  fail(error: unknown, code?: number, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
  blocked(reason: string, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
  skipped(reason: string, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
}

export function normalizeCliError(error: unknown): CliErrorBody;
```

### API Details

#### `normalizeCliError(...)`

Preserves existing `{ code, message }` error objects, converts `Error` and string values, and places other values in `details`.

```ts
normalizeCliError(error: unknown): CliErrorBody
```

---

## File: `src/request/CliContext.ts`

### Overview

Type-only execution context and actor/token trace shapes attached to each request.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: type-only
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CliEnv` | type | Environment variable map. |
| `CliActor` | type | Actor attached by auth middleware. |
| `CliRouteContext` | type | Matched route context. |
| `CliTokenResolution` | type | Resolved token value and source. |
| `CliTraceEvent` | type | Execution trace event record. |
| `CliExecutionContext` | type | Full execution context attached to `CliRequest`. |

### API Skeleton

```ts
export type CliEnv = Record<string, string | undefined>;

export type CliActor = {
  type: string;
  id?: string;
  name?: string;
  roles?: string[];
  authenticated?: boolean;
  tokenName?: string;
  tokenSource?: string;
  [key: string]: unknown;
};

export type CliRouteContext = {
  id: string;
  path: string;
  meta: CliRouteMeta;
};

export type CliTokenResolution = {
  name: string;
  value?: string;
  source?: "headers" | "flags" | "env" | "localConfig" | "globalConfig" | "stdin";
};

export type CliTraceEvent = {
  at: Date;
  type: "route:matched" | "middleware:start" | "middleware:end" | "handler:start" | "handler:end" | "error";
  note: string;
  durationMs?: number;
};

export type CliExecutionContext = {
  invokedAt: Date;
  cwd: string;
  argv: string[];
  rawInput: string[];
  commandArgs: string[];
  flags: Record<string, unknown>;
  env: CliEnv;
  route: CliRouteContext;
  tokens: Record<string, CliTokenResolution>;
  trace: CliTraceEvent[];
};
```

---

## File: `src/middleware/Middleware.ts`

### Overview

Type-only middleware signature used by route definitions.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: type-only
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CliMiddleware` | type | Middleware function that can return a response or call `next`. |

### API Skeleton

```ts
export type CliMiddleware<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown> = (
  req: CliRequest<Params, ReqBody, Query>,
  res: CliResponseToolkit<ResBody>,
  next: () => MaybePromise<void>
) => MaybePromise<CliResponseResult<ResBody> | void>;
```

---

## File: `src/middleware/auth.ts`

### Overview

Token resolution helpers and auth middleware for commands that declare logical token headers.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: runtime and type-only
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CliTokenSource` | type | Source where a logical token was found. |
| `CliResolvedToken` | type | Resolved token value and source. |
| `CliTokenResolver` | type | Function that resolves one logical token name. |
| `CliTokenResolverInput` | type | Token source maps provided to a resolver. |
| `createCliTokenResolver` | function | Creates a resolver backed by headers, flags, env, config, and stdin tokens. |
| `resolveCliToken` | function | Resolves one token name against ordered token sources. |
| `resolveAuthHeaders` | function | Builds a header map from token names and a resolver. |
| `requireAuthToken` | const | Middleware that blocks when declared auth/header tokens are missing. |
| `requireAdminActor` | const | Middleware that blocks when the request lacks an authenticated admin actor. |
| `logicalTokenAliases` | function | Generates lookup aliases for a logical token name. |

### API Skeleton

```ts
export type CliTokenSource = "headers" | "flags" | "env" | "localConfig" | "globalConfig" | "stdin";

export type CliResolvedToken = {
  name: string;
  value?: string;
  source?: CliTokenSource;
};

export type CliTokenResolver = (tokenName: string) => CliResolvedToken;

export type CliTokenResolverInput = {
  headers?: Record<string, string | undefined>;
  flags?: Record<string, unknown>;
  env?: CliEnv;
  localConfig?: Record<string, string | undefined>;
  globalConfig?: Record<string, string | undefined>;
  stdinTokens?: Record<string, string | undefined>;
};

export function createCliTokenResolver(input: CliTokenResolverInput): CliTokenResolver;
export function resolveCliToken(tokenName: string, input: CliTokenResolverInput): CliResolvedToken;
export function resolveAuthHeaders(
  tokenNames: readonly string[],
  resolver: CliTokenResolver
): Record<string, string | undefined>;

export const requireAuthToken: CliMiddleware;
export const requireAdminActor: CliMiddleware;

export function logicalTokenAliases(tokenName: string): string[];
```

### API Details

#### `resolveCliToken(...)`

Looks for a token across headers, flags, env, local config, global config, and stdin token maps, using aliases from `logicalTokenAliases(...)`.

```ts
resolveCliToken(tokenName: string, input: CliTokenResolverInput): CliResolvedToken
```

##### Returns

```ts
CliResolvedToken
```

The resolved token and source, or a record with only `name` when no token is found.

---

## File: `src/output/renderers.ts`

### Overview

String renderers for command responses and route summaries.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: runtime and type-only
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CliOutputFormat` | type | Supported output rendering modes. |
| `renderCliResponse` | function | Renders a structured response as JSON, raw, pretty, table, or silent output. |
| `renderRouteList` | function | Renders route summaries as JSON/raw or a text table. |

### API Skeleton

```ts
export type CliOutputFormat = "json" | "pretty" | "silent" | "raw" | "table";

export function renderCliResponse(response: CliResponseResult, format?: CliOutputFormat): string;
export function renderRouteList(routes: CliRouteSummary[], format?: CliOutputFormat): string;
```

---

## File: `src/platform/node.ts`

### Overview

Node-oriented helpers that execute a router from argv, read stdin/body files when requested, render output, and set process exit code on failure.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: Node-compatible runtime
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `CliNodeRunOptions` | type | Node execution options extending `CliExecuteOptions`. |
| `executeFromArgv` | function | Executes a router from argv without writing rendered output. |
| `runFromArgv` | function | Executes a router from argv, renders the response, writes output by default, and sets `process.exitCode` on failure. |

### API Skeleton

```ts
export type CliNodeRunOptions = CliExecuteOptions & {
  argv?: string[];
  outputFormat?: CliOutputFormat;
  writeOutput?: boolean;
};

export function executeFromArgv(
  router: CliRouter,
  options?: CliNodeRunOptions
): Promise<CliResponseResult>;

export function runFromArgv(
  router: CliRouter,
  options?: CliNodeRunOptions
): Promise<CliResponseResult>;
```

### API Details

#### `executeFromArgv(...)`

Executes a router using `options.argv` or `process.argv.slice(2)`. It supplies environment, current working directory, stdin body, and file-reading defaults when available.

##### Parameters

| Name | Type | Required | Description |
|---|---:|---:|---|
| `router` | `CliRouter` | yes | Router to execute. |
| `options` | `CliNodeRunOptions` | no | Execution and runtime options. |

##### Returns

```ts
Promise<CliResponseResult>
```

---

#### `runFromArgv(...)`

Executes from argv and renders the response to stdout/stderr unless `writeOutput` is `false`.

##### Parameters

| Name | Type | Required | Description |
|---|---:|---:|---|
| `router` | `CliRouter` | yes | Router to execute. |
| `options` | `CliNodeRunOptions` | no | Execution, output, and runtime options. |

##### Returns

```ts
Promise<CliResponseResult>
```

---

## File: `src/generators/vite/ViteCreateCommand.ts`

### Overview

Built-in project generator command module. Despite the filename, the command accepts several generator names and returns a structured creation plan instead of writing files directly.

### Public Access

```txt
Import path: cli-express
Exported by: src/index.ts
Runtime availability: runtime and type-only
```

### Exports

| Name | Kind | Description |
|---|---|---|
| `ProjectCreateParams` | type | Route params for the generator command. |
| `ProjectCreateOptions` | type | Query/flag options for project creation planning. |
| `ProjectCreateBody` | type | Programmatic body input for target directory and file list. |
| `ProjectCreateResult` | type | Response payload returned by the generator command. |
| `ViteCreateCommand` | const | Command module that registers `project.create` route definitions. |

### API Skeleton

```ts
export type ProjectCreateParams = {
  generator: string;
};

export type ProjectCreateOptions = {
  name?: string;
  language?: "ts" | "js";
  packageManager?: "npm" | "pnpm" | "yarn";
  dryRun?: boolean;
  role?: string;
  roles?: string;
};

export type ProjectCreateBody = {
  targetDir?: string;
  files?: string[];
};

export type ProjectCreateResult = {
  projectName: string;
  generator: string;
  targetDir: string;
  dryRun: boolean;
  filesCreated: string[];
  plannedFiles: string[];
  commandsSuggested: string[];
};

export const ViteCreateCommand: CliCommandModule;
```

---

## CLI / Script Entrypoints

No public `package.json#bin` entry is currently declared.

### Command: `project:create/:generator/:(option1|option2|dry-run)+`

```sh
project:create <generator> <option-segment...> [flags]
```

#### Source

```txt
src/generators/vite/ViteCreateCommand.ts
```

#### Overview

Built-in route registered by `createDefaultRouter()`. It returns a structured project creation plan for supported generators: `vite`, `react`, `next`, `node`, `express`, `vue`, `angular`, and `empty`.

#### Arguments

| Name | Required | Description |
|---|---:|---|
| `generator` | yes | Generator name captured from the route. |
| `option-segment` | yes | One or more grouped option names captured as ordered raw strings in `req.params.options`. Supported values are `option1`, `option2`, and `dry-run`. |

#### Options

| Option | Type | Default | Description |
|---|---|---|---|
| `--name` | `string` | `<generator>-app` | Project name used in the response. |
| `--language` | `"ts" | "js"` | `"ts"` | File extension choice for planned source files. |
| `--package-manager` | `"npm" | "pnpm" | "yarn"` | `"npm"` | Package manager used in suggested commands. |
| `--dry-run` / `--no-dry-run` | `boolean` | `true` | Controls whether files are reported as created. |
| `--role`, `--roles` | `string` | none | Role flags consumed by auth middleware patterns. |

#### Body

| Field | Type | Required | Description |
|---|---|---:|---|
| `targetDir` | `string` | no | Target directory in the returned plan. |
| `files` | `string[]` | no | Declared by the body type. Current handler does not read this field. |

#### Output

```ts
ProjectCreateResult
```

The command returns project name, generator, target directory, dry-run state, planned files, created files, and suggested shell commands.

#### Errors

| Error | Condition |
|---|---|
| `UNKNOWN_GENERATOR` | The requested generator is not in the supported generator set. |

#### Example

```ts
import { createDefaultRouter } from "cli-express";

const router = createDefaultRouter();
const result = await router.execute("project:create vite option1 dry-run --name my-app --package-manager pnpm", {
  body: {
    targetDir: "J:/Users/jbeas/Repositories/Dev.web-2026/artifacts/my-app"
  }
});
```

---

## Excluded Files

| File | Reason |
|---|---|
| `src/router/helper.ts` | Internal helper module; not re-exported from `src/index.ts`. |
| `test/` | Test-only files; not public package API. |
| `dist/` | Build output; used for signature verification but not documented as source. |
| `dist-test/` | Test build output; not public package API. |
| `node_modules/` | Dependency folder. |
| `.agent/` | Agent documentation and skill workspace; not package API. |
| `architect/` | Planning records; not package API. |
| `.idea/` | Editor metadata. |
| `.DS_Store` | Platform metadata. |

---

## Agent Usage Notes

Use `cli-express` root imports only; there are no documented subpath exports. Treat `src/router/helper.ts` and any generated `dist-test` artifacts as private. Prefer `createCliRouter()` for custom command graphs and `createDefaultRouter()` when the built-in `project.create` command should be available. For actual CLI binaries, consumers must currently provide their own entry file that calls `runFromArgv(...)`.

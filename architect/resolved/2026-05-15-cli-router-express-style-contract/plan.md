# Plan

## 1. Define Core Types

Create a small core package or module for the router contract.

Suggested files:

```txt
src/cli-router/
├─ CliRequest.ts
├─ CliResponse.ts
├─ CliRouteMeta.ts
├─ CliRouteDefinition.ts
├─ CliMiddleware.ts
├─ CliRouter.ts
├─ CliRouterRegistry.ts
├─ CliExecutionContext.ts
└─ auth/
   ├─ CliAuth.ts
   ├─ CliTokenResolver.ts
   └─ middleware.ts
```

## 2. Mirror the Existing Route Metadata Shape

The attached route metadata file already defines useful concepts:

- route availability
- access policy
- request/response type shape
- header metadata
- auth metadata
- tracking metadata
- notes

Reuse those ideas, but rename HTTP-specific wording when needed for CLI.

Potential mapping:

```txt
RouteMeta -> CliRouteMeta
RouteAuth -> CliAuth
RouteTypeShape -> CliTypeShape
RouteHeaderMeta -> CliTokenMeta
RouteAvailability -> CliCommandAvailability
```

## 3. Design the CLI Request

Suggested request type:

```ts
export interface CliRequest<
  Params = unknown,
  ReqBody = unknown,
  Query = unknown
> {
  id: string;
  path: string;
  argv: string[];
  params: Params;
  query: Query;
  body: ReqBody;
  headers: Record<string, string | undefined>;
  env: NodeJS.ProcessEnv;
  cwd: string;
  actor?: VerifiedActor;
  context: CliExecutionContext;
}
```

## 4. Design the Router Registration API

Support module-style command registration:

```ts
export interface CliCommandModule {
  register(router: CliRouter): void;
}
```

Example:

```ts
router.register(ViteCreateCommand);
router.register(NextCreateCommand);
router.register(ReactNativeCreateCommand);
```

Where a command module can define:

```ts
export const ViteCreateCommand: CliCommandModule = {
  register(router) {
    router.command("project:create/:generator", {
      meta: { ... },
      middlewares: [ ... ],
      handler: async (req, res) => { ... }
    });
  }
};
```

## 5. Implement Route Resolution

The router should resolve commands in this order:

1. exact command id
2. path pattern
3. aliases
4. fallback/help command

Resolution output:

```ts
type CliRouteMatch = {
  route: CliRouteDefinition;
  params: Record<string, string>;
  remainingArgs: string[];
};
```

## 6. Implement Query and Body Parsing

Query parsing should handle flags:

```txt
--name my-app
--dry-run
--verbose
--template react-ts
```

Body parsing should support:

```txt
--body '{"targetDir":"./my-app"}'
--body-file ./payload.json
stdin
programmatic body
```

## 7. Implement Middleware Chain

Middlewares should receive the same `req` and `res` objects as the handler.

Rules:

- run in declared order
- allow mutation/enrichment of `req`
- allow returning a response early
- handler runs only when all middleware calls `next` or returns void
- middleware errors are converted to structured error responses

## 8. Implement Auth Token Resolution

Build a token resolver that converts logical header names into CLI-accessible values.

Resolution priority:

1. explicit programmatic headers
2. CLI flags
3. environment variables
4. local project config
5. global user config
6. stdin/interactive prompt if allowed

## 9. Implement Response Toolkit

Response toolkit should provide typed helpers:

```ts
res.ok(data);
res.fail(error);
res.blocked(reason);
res.skipped(reason);
```

The router should return the response object to the caller instead of printing immediately.

## 10. Add Output Renderers

Separate execution from display.

Renderers:

- JSON
- pretty console
- silent
- table
- raw

This lets agents use structured output while humans get readable output.

## 11. Add Route Discovery

Expose:

```ts
router.list();
router.describe(id);
router.schema();
```

This allows agents to discover available project generator abilities before executing them.

## 12. Add First Generator Route

Use `project:create/:generator` as the first proving route.

Initial generator examples:

- vite
- react
- next
- node
- express
- vue
- angular
- empty

## Risks

- Too much HTTP vocabulary may make the CLI model feel unnatural.
- Middleware can become hard to debug unless execution tracing is included.
- Auth token naming should be logical, not literally HTTP-only.
- Body parsing must avoid unsafe arbitrary command execution.
- Project generators must clearly separate dry-run planning from real filesystem writes.

## Rejected Alternatives

### Plain Clipanion Command Classes Only

Rejected because it does not provide enough route-like metadata, middleware, auth, and request/response structure for agent discovery.

### HTTP Server Wrapper

Rejected for the first version because the goal is local CLI execution, not remote serving.

### Direct Function Registry Only

Rejected because command-line argv parsing, help output, aliases, and shell usage still matter.

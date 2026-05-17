# Plan

## 1. Introduce A CLI Registry

Create a CLI-native registry inspired by `RouteRegistry`.

Suggested file:

```txt
src/router/CliRouteRegistry.ts
```

Responsibilities:

- store registered route records by id
- reject duplicate route ids
- expose `getAll()`, `getById()`, and route-tree/schema helpers
- store runtime stats for calls, success, errors, last call time, and average latency
- resolve availability state
- resolve access state from CLI actor/context, not Express request objects
- notify listeners after command completion

Suggested types:

```ts
export type CliAvailabilityState = "Enabled" | "Revoked" | "Disabled";

export type CliRegisteredRoute = {
  route: AnyCliRoute;
  stats: CliRouteRuntimeStats;
};

export type CliRouteRuntimeStats = {
  calls: number;
  success: number;
  errors: number;
  avgLatencyMs: number;
  lastCalledAt?: number;
};
```

## 2. Rebuild `CliRouter` Around Registry Flow

`CliRouter` should follow this lifecycle:

1. normalize route path and aliases
2. normalize route metadata
3. register metadata and executable route in `CliRouteRegistry`
4. match input against id, path, then aliases
5. build `CliRequest`
6. enforce availability
7. enforce access
8. run middleware chain
9. run handler
10. catch errors as structured CLI failures
11. record stats and notify listeners in a `finally` block

This mirrors `TrackedRouter.register(...)` without copying Express-specific request, response, or error classes.

## 3. Replace The Current Route Storage Split

Choose one internal route source of truth.

Recommended shape:

```ts
class CliRouter {
  private readonly registry: CliRouteRegistry;
  private readonly executableRoutes = new Map<string, AnyCliRoute>();
}
```

`list()`, `describe()`, `schema()`, `getAll()`, and `getById()` should read from the registry or from a single registry-backed route list. Avoid a `Map` that is later treated like an array.

## 4. Add A Pattern Compiler

Move route parsing out of `matchPattern(...)` and into a compiled route pattern module.

Suggested file:

```txt
src/router/CliRoutePattern.ts
```

Responsibilities:

- normalize patterns into slash-separated segments
- separate command head from parameter tail
- compile tokens once at registration time
- match command input tokens at execution time
- return params, query additions, and remaining args

Suggested output:

```ts
export type CliCompiledPattern = {
  source: string;
  commandHead: CliPatternToken[];
  paramTail: CliPatternToken[];
  match(tokens: string[]): CliPatternMatch | undefined;
};

export type CliPatternMatch = {
  params: Record<string, unknown>;
  query: Record<string, unknown>;
  consumed: number;
  remainingArgs: string[];
};
```

## 5. Implement Colon-Segment Grammar

Pattern compiler rules:

- split input and patterns on `/`
- detect the first slash-colon boundary in the normalized pattern
- treat all pattern tokens before that boundary as command head
- treat the boundary token and everything after it as parameter tail
- convert command-head colon tokens into `query.command`
- convert parameter-tail colon tokens into params

Token forms:

```txt
:name
:name?
:name+
:name*
:(a|b)
:(a|b)?
:(a|b)+
:(a|b)*
```

For `:(option1|option2)+`, the matcher should:

- require at least one segment
- accept multiple slash-separated option segments
- reject a segment outside the allowed option set
- expose the captured group under `params.options`
- preserve raw matched option names in order, such as `req.params.options = ["option1", "option2", "dry-run"]`

The stable key should be configurable later, but the first implementation maps grouped option captures to `params.options`.

## 6. Keep Query, Body, And Token Resolution Separate

`parseCliArgs(...)` should still extract flags into `query` and body inputs into `body`.

The pattern matcher can return additional query-like values from command-head segments. For `:create`, the first implementation returns `query.command = "create"`. During request construction, merge in this order:

1. command-head query additions
2. parsed flags
3. programmatic `options.query`

This preserves CLI flags and programmatic caller overrides.

## 7. Make Availability CLI-Native

Replace mixed HTTP-style availability logic with CLI-native state.

Recommended states:

```txt
Enabled
Revoked
Disabled
```

Mapping:

- `Enabled`: command can run
- `Revoked`: admins or override-capable actors may run if supported
- `Disabled`: command cannot run

If the existing lowercase states are kept, convert them consistently at route registration boundaries instead of mixing both styles.

## 8. Add CLI Listener Support

Create a listener contract similar to `TrackedRouterListener`.

Suggested file:

```txt
src/router/CliRouterListener.ts
```

Suggested context:

```ts
export type CliRouteInvocationContext = {
  routeId: string;
  path: string;
  startedAt: number;
  durationMs: number;
  ok: boolean;
  statusCode: number;
  argv: string[];
  params: unknown;
  query: unknown;
  actorId?: string;
  error?: unknown;
};
```

## 9. Update The Generator Proof Route

Use the redesigned grammar in `ViteCreateCommand`:

```ts
router.command<ProjectCreateParams, ProjectCreateBody, ProjectCreateOptions, ProjectCreateResult>(
  ":create/:generator/:(option1|option2|dry-run)+",
  { ... }
);
```

Route behavior:

- `:create` becomes `req.query.command === "create"`
- `:generator` becomes `params.generator`
- grouped option segments become `params.options`, for example `["option1", "option2", "dry-run"]`
- flags such as `--name`, `--language`, and `--dry-run` remain `query`

## 10. Verification Plan

Add focused tests for:

- exact id matching
- path matching
- alias matching
- command-head query capture
- required param capture
- optional param capture
- `+` variadic group success and failure
- `*` variadic group success with zero and many segments
- `?` optional group success with zero and one segment
- middleware early return
- middleware thrown error
- handler thrown error
- availability disabled behavior
- listener/stat updates for success and failure

Run:

```txt
npm run build
```

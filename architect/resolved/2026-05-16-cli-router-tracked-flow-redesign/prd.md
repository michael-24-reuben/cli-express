# PRD

## Goal

Make `CliRouter` behave like a CLI-native version of `TrackedRouter`: commands should be registered, normalized, enforced, executed, tracked, and exposed through a registry instead of being handled only by direct array scans and ad hoc matching helpers.

## Problems To Solve

The current `CliRouter` implementation has several design gaps:

- `routes` is declared as a `Map`, but several methods still use array APIs such as `push`, `filter`, and `find`.
- Some methods appear copied from HTTP `TrackedRouter` concepts but still reference HTTP-only types such as `Request`, `AuthenticatedUserRequest`, `ForbiddenError`, `NotFoundError`, and `this.registry`.
- route availability exists in metadata, but the lifecycle is not centralized in a registry.
- route completion events and runtime stats are not first-class.
- route matching only supports simple `:param` tokens.
- the new command grammar needs to distinguish command-head query segments from typed route params.

## Requirements

1. `CliRouter` must own or receive a `CliRouteRegistry`.
2. `CliRouteRegistry` must be the source of truth for registered command metadata and runtime stats.
3. `router.command(...)` must normalize metadata, register it, then store an executable route record.
4. Command matching must support exact id, pattern path, and aliases.
5. Pattern parsing must support command-head and parameter-tail separation.
6. Parameter-tail matching must support required params and grouped variadic params.
7. Middleware execution must be wrapped so errors become structured CLI responses.
8. Handler execution must be wrapped so completion is tracked in all outcomes.
9. Availability checks must be resolved before middleware and handler execution.
10. Access checks must be CLI-native and must not depend on Express request types.
11. The router must notify listeners after each completed command execution.
12. The request object must expose typed `params`, `query`, `body`, `headers`, `context`, and optional actor data.
13. The response toolkit must remain structured and programmatic, with rendering kept separate.

## Command Pattern Requirements

The parser must normalize both pattern strings and input strings into route segments.

Pattern examples:

```txt
:create/:generator
:create/:generator/:(option1|option2)+
:create/:generator/:(option1|option2|dry-run)*
:create/:generator/:template?
```

Semantics:

- leading command-head segments before the first slash-colon parameter boundary are not stored in `params`
- colon command-head segments are reflected as `query.command`, for example `req.query.command === "create"`
- `:name` captures one required segment into `params.name`
- `:name?` captures zero or one segment into `params.name`
- `:name+` captures one or more segments into `params.name`
- `:name*` captures zero or more segments into `params.name`
- `:(a|b)+` captures one or more option segments that match the allowed option names
- `:(a|b)*` captures zero or more option segments that match the allowed option names
- `:(a|b)?` captures zero or one option segment that matches the allowed option names

The grouped option capture should support typed downstream interpretation through the generic route params type. Runtime captures raw option segment names under the stable `params.options` key, such as `req.params.options = ["option1", "option2", "dry-run"]`. Middleware validates and coerces these raw names into the declared `ProjectCreateParams` shape when needed.

When grouped option syntax declares an explicit union, unknown option segments fail route matching instead of remaining in `remainingArgs`.

## Non-Goals

- Do not turn the package into an HTTP server.
- Do not directly import Express types into the CLI router.
- Do not make Clipanion a hard dependency just to satisfy the router contract.
- Do not make rendering or console printing part of route execution.
- Do not implement filesystem-generating project commands until dry-run planning is stable.

## Acceptance Criteria

- `npm run build` succeeds.
- A route can be registered with `router.register("project", ViteCreateCommand)`.
- `router.command(":create/:generator/:(option1|option2)+", ...)` compiles.
- `:create/vite/option1/option2` matches the route.
- `req.params.generator` is `vite`.
- `req.params.options` captures the grouped option segments as ordered raw names.
- `:create` is reflected as `req.query.command === "create"` and is not present in `req.params`.
- missing required generator or missing required `+` options returns a structured route-not-found or validation response.
- route availability and access checks run before middleware.
- middleware and handler errors are returned as structured `CliResponseResult` failures.
- route completion stats update for success and failure.

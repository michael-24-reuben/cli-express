# PRD: Route Query Pattern Schema Contract

## Problem

The current route schema shape can list `query` values as strings, but a plain string cannot explain whether a query key comes from:

- a CLI flag such as `--language ts`
- a programmatic `options.query` value
- a command-head segment captured from the path
- a path substring such as `project` or `:create`

That ambiguity makes route discovery weaker for humans and agents. A route schema can say that `command` exists, but not why `command` exists or which command pattern produced it.

## Product Goal

Extend the route schema contract so path-derived query values can be represented as structured query bindings:

```ts
export type CliRouteSchemaQueryEntry =
  | string
  | {
      query: string;
      pattern: string;
    };
```

The string form can remain available for ordinary query values when no path binding is known or needed. The object form should be used when the query key is derived from a path pattern or substring.

## Target Example

The route:

```txt
project:create/:generator/:(option1|option2|dry-run)+
```

can expose a schema like:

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
      "middlewares": ["requireKnownGenerator"],
      "responses": ["ProjectCreateResult"],
      "errors": ["CLI_ROUTE_NOT_FOUND", "UNKNOWN_GENERATOR"]
    }
  ]
}
```

The exact mapping for `project` and `:create` should be validated during implementation against the route grammar already established by `CliRoutePattern`.

## Route Param Alternative

The schema contract must also allow an alternate model where the route begins with a param segment:

```txt
/:command/:name/:generator/:(option1|option2|dry-run)+
```

In that shape, `command` and `name` may be route params instead of query bindings. The implementation should make this distinction explicit rather than silently converting everything into one bucket.

## Requirements

- Preserve the current ability to list ordinary query keys as strings.
- Add a structured query binding object with at least `query` and `pattern`.
- Treat `pattern` as a route-pattern substring or token, not a generated display label.
- Make path-derived query values visible in `router.schema()` output.
- Keep `params` for path params that should be consumed as command objective data.
- Keep `query` for flags, options, programmatic query values, and explicitly chosen path-derived selectors.
- Document the distinction between object query entries and `/:param` route modeling.

## Non-Goals

- Do not replace the existing `params`, `query`, `body`, and `headers` model.
- Do not introduce OpenAPI generation in this entry.
- Do not force every query entry to be an object when no path pattern is relevant.
- Do not implement full route schema generation as part of creating this pending record.

## Acceptance Criteria

- The route schema type supports query entries shaped as `{ query, pattern }`.
- A route schema can represent `project:create/:generator/:(option1|option2|dry-run)+` with path-bound query entries.
- The implementation documents how `/:param` differs from path-bound query entries.
- Existing flag-derived query keys such as `language`, `packageManager`, and `dryRun` remain representable.
- Tests cover schema output for mixed string and object query entries.

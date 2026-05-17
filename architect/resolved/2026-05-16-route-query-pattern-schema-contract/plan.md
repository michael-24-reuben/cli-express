# Plan

## 1. Add Schema Query Entry Types

Introduce a route-schema-only query entry type.

Suggested shape:

```ts
export type CliRouteSchemaQueryEntry =
  | string
  | {
      query: string;
      pattern: string;
    };
```

Keep this separate from runtime `req.query`, which should remain the actual query object seen by middleware and handlers.

## 2. Decide Where Schema Metadata Lives

Review whether the structured query entries belong in:

- `CliRouteMeta.types`
- a new `CliRouteMeta.schema` object
- a route summary/schema projection derived from the compiled route pattern

Prefer deriving from compiled route metadata when possible, but allow explicit route metadata when a human-authored binding is clearer.

## 3. Teach `router.schema()` To Emit Bindings

Update schema output so `query` can include mixed entries:

```json
[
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
]
```

The output should stay stable and JSON-serializable.

## 4. Preserve The Param Alternative

Document and test an alternate route shape:

```txt
/:command/:name/:generator/:(option1|option2|dry-run)+
```

In this route, `command` and `name` should remain params unless the route metadata explicitly maps them into query entries.

## 5. Verification

Add focused tests for:

- schema output with plain string query entries
- schema output with object query entries
- mixed query entry arrays
- `project:create/:generator/:(option1|option2|dry-run)+` route schema
- `/:command/:name/:generator/...` route schema alternative

Run:

```txt
npm run build
npm test
```

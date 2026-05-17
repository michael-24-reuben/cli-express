# Brief

## Request

Create a pending architect entry for extending the CLI route schema contract so `query` entries can explicitly describe which path substring or route pattern produced a query value.

The motivating schema shape is:

```json
{
  "routes": [
    {
      "id": "project.create",
      "path": "project:create/:generator/:(option1|option2|dry-run)+",
      "params": ["generator", "options"],
      "query": ["command", "name", "language", "packageManager", "dryRun"],
      "access": "public",
      "middlewares": ["requireKnownGenerator"],
      "responses": ["ProjectCreateResult"],
      "errors": ["CLI_ROUTE_NOT_FOUND", "UNKNOWN_GENERATOR"]
    }
  ]
}
```

The requested change is that a query entry may be an object value in the array, with the query key and the path pattern or substring that maps to it:

```json
[
  {
    "query": "command",
    "pattern": "project"
  },
  {
    "query": "name",
    "pattern": ":create"
  }
]
```

The design also needs to preserve the possibility that a route path starts with `/:param` instead of representing the same value as a query binding.

## Goal

Capture a future schema contract for route inspection and agent-readable route discovery where:

- path-derived query values are not hidden behind plain strings
- the schema can explain which route pattern segment contributes each query value
- route params and path-derived query selectors can be compared as alternate models
- downstream code generation or docs can reconstruct the user-facing command grammar

## Scope Boundary

This is a pending design record only. It does not implement schema generation or route matching changes.

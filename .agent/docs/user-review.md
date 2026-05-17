### Standard Audit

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

### Full Audit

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
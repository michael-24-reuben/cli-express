# Context

## Related Work

This entry builds on:

- `architect/resolved/2026-05-15-cli-router-express-style-contract`
- `architect/resolved/2026-05-16-cli-router-tracked-flow-redesign`

The resolved tracked-flow work already established:

- route metadata and schema listing through `router.schema()`
- command-head query capture
- grouped option params through `:(option1|option2|dry-run)+`
- separate runtime buckets for `params`, `query`, `body`, and headers/tokens

## Current Route Example

The current proof route is `project.create` and uses a path in this family:

```txt
project:create/:generator/:(option1|option2|dry-run)+
```

Runtime behavior already separates:

- `params.generator`
- `params.options`
- `query.command`
- CLI flags such as `name`, `language`, `packageManager`, and `dryRun`

This new schema record is about making the route description more explicit, not changing those runtime buckets by default.

## Design Notes

Structured query entries should explain source intent:

```json
{
  "query": "command",
  "pattern": "project"
}
```

The `pattern` should be taken from the route path or a recognizable path substring. It should not be a free-form sentence.

The route-start `/:param` alternative matters because some command grammars may prefer to model leading path tokens as params instead of query selectors. Future implementation should make that choice visible in schema output rather than hiding it behind identical runtime data.

## Likely Files

- `src/router/route-types.ts`
- `src/router/CliRoute.ts`
- `src/router/CliRouter.ts`
- `src/router/CliRoutePattern.ts`
- `src/generators/vite/ViteCreateCommand.ts`
- `test/scripts/cli-express.test.js`
- `README.md`

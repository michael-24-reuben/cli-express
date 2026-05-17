# Assessment

## Result

The route schema contract is now implemented as schema-only metadata plus a concrete `router.schema()` projection.

The runtime request model remains unchanged for ordinary command execution: handlers still receive `params`, `query`, `body`, and `headers` in separate buckets. Structured query bindings are used for route discovery, documentation, and agent-readable command grammar.

## Design Decision

Structured path-derived query values are explicit metadata on `CliRouteMeta.schema.query`.

That keeps runtime parsing independent from schema description and avoids guessing whether a command-head substring should be documented as `command`, `name`, or another domain-specific query key.

## Param Alternative

The route matcher now preserves a leading slash param route such as `/:command/:name/:generator/...` as params. Existing command-head routes such as `:create/:generator/...` continue to produce `query.command` for the command-head segment.

This lets schema authors model leading command tokens as either path-bound query selectors or route params without collapsing both forms into the same runtime bucket.

# Fixes

## Files Changed

- `src/router/route-types.ts`
- `src/router/CliRoute.ts`
- `src/router/CliRouter.ts`
- `src/router/CliRoutePattern.ts`
- `src/generators/vite/ViteCreateCommand.ts`
- `test/scripts/cli-express.test.js`
- `README.md`
- `.gitignore`

## Behavior Changes

- Added `CliRouteSchemaQueryEntry`, supporting either a plain query key string or `{ query, pattern }`.
- Added route schema metadata through `CliRouteMeta.schema`.
- Changed `router.schema()` to return `{ routes: [...] }` with stable, JSON-serializable route schema entries.
- Added explicit `project.create` schema query bindings for `command` and `name`, plus ordinary flag-derived query keys.
- Added route-pattern description support for deriving route params in schema output.
- Preserved `/:param` route-start behavior as params instead of command-head query capture.
- Removed the `/architect` ignore rule so architect lifecycle records can be tracked normally on `main`.

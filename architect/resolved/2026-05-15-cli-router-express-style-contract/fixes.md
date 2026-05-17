# Fixes

## Files Changed

- `src/router/route-types.ts`
- `src/router/CliRoute.ts`
- `src/router/CliRouter.ts`
- `src/request/CliContext.ts`
- `src/request/CliRequest.ts`
- `src/request/CliResponse.ts`
- `src/middleware/Middleware.ts`
- `src/middleware/auth.ts`
- `src/command/CliCommand.ts`
- `src/command/CommandRegistry.ts`
- `src/generators/vite/ViteCreateCommand.ts`
- `src/output/renderers.ts`
- `src/platform/node.ts`
- `src/index.ts`
- `README.md`
- `package.json`
- `tsconfig.json`

## Behavioral Changes

- Added typed route metadata, auth metadata, type-shape metadata, route summaries, and aliases.
- Added `router.execute(...)`, route matching, exact id matching, pattern matching, flag parsing, body parsing, middleware execution, structured errors, and availability checks.
- Added logical token resolution from explicit headers, flags, env, local config, global config, and stdin token maps.
- Added `requireAuthToken` and `requireAdminActor` middleware.
- Added `createDefaultRouter()` with the first `project:create/:generator` generator route.
- Added output renderers and Node argv helpers for CLI-style execution.
- Added declaration output and package `types`/`exports` metadata for TypeScript consumers.
- Added `router.register(module, "prefix")` / `router.register(module, { pathPrefix })` support and made registration chainable.
- Updated `ViteCreateCommand` to declare `:create/:generator` while the default router registers it under the `project` prefix.

# Fixes

## Files Changed

- `src/router/CliRouter.ts`
- `src/router/CliRouterListener.ts`
- `src/router/cli-records.ts`
- `src/router/route-types.ts`
- `src/request/CliResponse.ts`
- `src/index.ts`
- `test/scripts/cli-express.test.js`
- `README.md`
- `.agent/docs/public-api-skeletons.md`

## Behavioral Changes

- Added CLI-native access policy metadata with `public`, `authenticated`, and `admin` modes plus optional role checks.
- Added `actor` execution input so access checks can use CLI actor data.
- Added completion listener registration through `onCompletion(...)`, `offCompletion(...)`, and constructor listeners.
- Added `CliRouterListener` completion payloads with route id, path, duration, status, argv, params, query, actor id, and error.
- Centralized matched-command completion so structured responses, stats, trace metadata, and listeners are handled consistently.
- Preserved structured failures for middleware and handler exceptions.
- Expanded route-pattern tests for aliases, named modifiers, grouped modifiers, failure handling, access, listener payloads, and stats.

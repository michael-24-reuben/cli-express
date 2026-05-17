# Notes

## 2026-05-16T12:40:21-04:00

- Activated the redesign entry before code changes.
- Initial live-code finding: `CliRouter` has a `Map` route field but still uses array methods (`push`, `filter`, `find`, iteration over routes) and also contains copied HTTP-only methods that reference undefined Express classes and `this.registry`.
- First implementation slice will establish a CLI-native registry, compiled route pattern matching, fixed route storage, and the selected command-head/grouped-capture behavior.

## 2026-05-16T12:48:34-04:00

- Added `src/router/CliRouteRegistry.ts` for duplicate-id checks, route listing, lookup, and runtime stats.
- Added `src/router/CliRoutePattern.ts` for command-head versus parameter-tail parsing, required/optional/variadic params, and grouped `params.options` captures.
- Reworked `CliRouter` to use the registry, merge pattern-derived `query.command` before parsed flags and programmatic query overrides, normalize availability, and remove copied HTTP-only methods.
- Updated `ViteCreateCommand` to `:create/:generator/:(option1|option2|dry-run)+`.
- Updated README/demo/test coverage for the new grouped option contract.
- Verification: `npm test` passed with 5 tests after an initial sandboxed `node --test` run hit `spawn EPERM`; the successful run used elevated test execution.
- Remaining work: CLI-native access enforcement, listener callbacks, broader matcher tests for `*`, `?`, aliases, middleware errors, and handler errors.

## 2026-05-16T13:09:11-04:00

- Added CLI-native access policy support through route metadata and `CliExecuteOptions.actor`.
- Added completion listener support with `CliRouterListener`, `onCompletion(...)`, constructor listeners, and listener payloads for success and failure.
- Centralized matched-command completion so availability blocks, access denial, middleware early returns, middleware throws, handler throws, and handler success all record stats, attach trace metadata, and notify listeners.
- Expanded tests from 5 to 13 cases.
- Verification: `npm run build` passed and `npm test` passed with 13 tests.

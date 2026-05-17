# Todo

## Contract

- [x] Define `CliRequest<Params, ReqBody, Query>`.
- [x] Define `AuthenticatedCliRequest<Params, ReqBody, Query>`.
- [x] Define `CliResponse<T>`.
- [x] Define `CliResponseToolkit`.
- [x] Define `CliRouteMeta`.
- [x] Define `CliRouteDefinition`.
- [x] Define `CliMiddleware`.
- [x] Define `CliCommandModule`.

## Router

- [x] Implement `router.register(commandModule)`.
- [x] Implement `router.command(path, definition)`.
- [x] Implement route matching for command paths with params.
- [x] Implement aliases.
- [x] Implement route discovery via `router.list()` and `router.describe(id)`.

## Request Parsing

- [x] Parse positional params from route path.
- [x] Parse flags/options into `query`.
- [x] Parse `--body`.
- [x] Parse `--body-file`.
- [x] Support stdin body input.
- [x] Support programmatic execution body input.

## Middleware

- [x] Implement middleware chain execution.
- [x] Support middleware short-circuit response.
- [x] Add `req.actor` enrichment.
- [x] Add error-to-response conversion.
- [x] Add optional middleware timing/tracing.

## Auth

- [x] Port existing auth metadata into CLI auth.
- [x] Implement logical header/token resolver.
- [x] Resolve tokens from flags.
- [x] Resolve tokens from environment variables.
- [x] Resolve tokens from local/global config.
- [x] Implement `requireAuthToken`.
- [x] Implement `requireAdminActor`.

## Generator Proof

- [x] Add `project:create/:generator`.
- [x] Add `ViteCreateCommand`.
- [x] Add dry-run output.
- [x] Return created files as structured response data.
- [x] Verify programmatic execution result can be assigned to a variable.

## Documentation

- [x] Document request model.
- [x] Document response model.
- [x] Document auth token resolution.
- [x] Document middleware lifecycle.
- [x] Add command examples.
- [x] Add agent-discovery examples.

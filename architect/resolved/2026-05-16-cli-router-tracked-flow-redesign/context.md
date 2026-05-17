# Context

## Current CLI Router State

`src/router/CliRouter.ts` currently mixes two models:

- a CLI route matcher and executor using `parseCliArgs`, `matchPattern`, `CliRequest`, `CliResponse`, and middleware
- partial `TrackedRouter`/HTTP concepts such as registry-based enable checks and access enforcement

The file currently declares:

```ts
private readonly routes = new Map<string, CliRouteDefinition>();
```

but later uses array-style operations such as `push`, `filter`, and `find`. This should be resolved as part of the redesign by choosing a single registry-backed route storage model.

## Current Pattern Matcher

`src/router/helper.ts` currently supports only simple colon params:

```ts
if (patternToken.startsWith(":")) {
  params[patternToken.slice(1)] = commandToken;
  continue;
}
```

That is not enough for:

- command-head query segments
- grouped captures
- variadic params
- optional params
- one-or-more validation

## TrackedRouter Concepts To Reuse

The useful flow in `TrackedRouter` is:

1. normalize route path
2. compute full path
3. normalize route metadata
4. register metadata in a registry
5. wrap execution
6. enforce route enabled state
7. enforce route accessibility
8. execute handler
9. catch and normalize errors
10. log and notify listeners in `finally`

The CLI router should reuse the flow, not the Express-specific types.

## RouteRegistry Concepts To Reuse

The useful registry concepts are:

- `Map<string, RegisteredRoute>` as the canonical route table
- duplicate id rejection
- `getAll()`
- `getById()`
- runtime stats
- route completion callbacks
- availability resolution
- access policy resolution

The CLI version should use `CliRequest`, `CliActor`, and `CliExecutionContext` instead of Express `Request`.

## Existing Related Architect Entry

This entry follows the resolved initial design:

```txt
architect/resolved/2026-05-15-cli-router-express-style-contract
```

That entry established the first Express-style CLI route contract. This new entry supersedes the execution and matching mechanism while preserving the broader goal: typed commands with params, query, body, headers, middleware, metadata, and structured responses.

## User-Supplied Example

The desired command module shape remains:

```ts
export function createCliRouter(): CliRouter {
  return new CliRouter();
}

export function createDefaultRouter(): CliRouter {
  const router = createCliRouter();
  router.register("project", ViteCreateCommand);
  return router;
}

export const ViteCreateCommand: CliCommandModule = {
  register(router) {
    router.command<ProjectCreateParams, ProjectCreateBody, ProjectCreateOptions, ProjectCreateResult>(
      ":create/:generator",
      {
        aliases: ["create/:generator"],
        meta: {
          id: "project.create",
          method: "GENERATOR",
          path: ":create/:generator"
        },
        middlewares: [requireKnownGenerator],
        handler: async (req, res) => {
          // ...
        }
      }
    );
  }
};
```

The route path is expected to evolve to:

```txt
:create/:generator/:(option1|option2)+
```

with `ProjectCreateParams` controlling the typed middleware and handler contract.

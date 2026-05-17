# CLI Router Express Style Contract

## Original Request

Create an architecture entry for a custom CLI router inspired by Clipanion, but shaped around an Express-like route resolution model.

The desired usage should support a command registration style similar to:

```ts
router.register(ViteCreateCommand);
```

The router should allow CLI commands to be declared with route-like contracts that resemble HTTP route definitions:

```ts
router.get("", {
  meta: {
    id: "users.listUsers",
    summary: "Returns a filtered list of users.",
    auth: {
      type: "accessToken",
      headers: ["Authorization"]
    },
    headers: accessTokenHeaderMeta(),
    types: {
      query: "GetUsersFilters",
      response: "UserDataResContext[] | ErrorResBody"
    }
  },
  middlewares: [verifyAccessTokenFromHeader, requireAdminActor],
  handler: async (req, res) => {
    // ...
  }
});
```

## Design Goal

Build a typed CLI router where a command can be treated like a route:

- params become the command objective or positional route path values
- query becomes options/configuration flags
- request body becomes executable input data, such as document paths, command payloads, file lists, or data consumed by the command
- middlewares run before the handler
- auth tokens can be read from CLI flags, environment variables, config files, stdin, or command body
- command execution can return a typed response object
- executable command results can be read into a variable by the caller

## Scope

This is an architecture/design entry, not a bug fix.

The first milestone should define the contract, type model, lifecycle, and minimum implementation skeleton before building every generator command.

## Proposed Entry Status

`pending`

This design is known and planned, but implementation has not started yet.

# Brief

## Request

Redesign `CliRouter` around the stronger flow already present in `TrackedRouter`.

The current CLI router should stop being a small path matcher plus middleware loop and should instead move toward a tracked route runtime with:

- explicit registration through a registry
- normalized route metadata
- route availability and access enforcement before handler execution
- wrapped middleware and handler execution
- structured completion events
- traceable runtime stats
- a richer command-pattern parser for colon-prefixed CLI routes

## Core Route Grammar Change

Command recognition should treat the command head separately from the parameter tail. In a route pattern, the first slash-colon boundary marks the start of typed route params. The matched slash-colon segment itself belongs to the parameter tail.

Example:

```txt
:create/:generator/:(option1|option2)+
```

Expected interpretation:

- `:create` is exposed as `req.query.command === "create"` and not stored as `params.create`.
- `:generator` is treated as a required route parameter.
- `:(option1|option2)+` is treated as a variadic route parameter group.
- `+` means one or more additional option segments are required.
- `*` should mean zero or more option segments are accepted.
- `?` should mean zero or one option segment is accepted.

Example input:

```txt
:create/vite/option1/option2
```

Expected params shape:

```ts
export type ProjectCreateParams = {
  generator: string;
  options: ["option1", "option2"];
};
```

For input that includes all supported group members:

```txt
:create/vite/option1/option2/dry-run
```

the stable grouped capture shape is:

```ts
req.params.options = ["option1", "option2", "dry-run"];
```

The route matcher validates allowed option names and captures raw segment names only. Middleware remains responsible for validating and coercing any typed downstream `ProjectCreateParams` structure.

`ProjectCreateParams` should flow into middleware and handlers through the existing generic shape:

```ts
CliMiddleware<ProjectCreateParams, ProjectCreateBody, ProjectCreateOptions, ProjectCreateResult>
```

## Affected Files

- `src/router/CliRouter.ts`
- `src/router/helper.ts`
- `src/router/CliRoute.ts`
- `src/router/route-types.ts`
- `src/router/cli-records.ts`
- `src/request/CliRequest.ts`
- `src/request/CliContext.ts`
- `src/middleware/Middleware.ts`
- `src/generators/vite/ViteCreateCommand.ts`
- `J:/Users/jbeas/Repositories/Dev.web-2026/artifacts/lib/@mrk/credentials/src/tracked-router/TrackedRouter.ts`
- `J:/Users/jbeas/Repositories/Dev.web-2026/artifacts/lib/@mrk/credentials/src/tracked-router/RouteRegistry.ts`

## Scope Boundary

This entry is a design and implementation target. It does not claim the redesign has been implemented yet.

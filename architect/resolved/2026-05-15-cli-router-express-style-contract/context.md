# Context

## Background

The CLI router should be built from the decision to use Clipanion as inspiration while remodeling the project’s own command architecture.

The user wants this to support project-generation workflows, where an LLM agent can inspect available abilities and execute a generator command safely.

The target style is:

```ts
router.register(ViteCreateCommand);
```

But the internal command definition should feel similar to an Express route:

```ts
router.command("project:create/:generator", {
  meta,
  middlewares,
  handler
});
```

## Existing Route Metadata Influence

The attached TypeScript file defines an HTTP route metadata shape with:

- `RouteAvailabilityState`
- `RouteAccessPolicy`
- `RouteAvailability`
- `RouteTypeShape`
- `RouteHeaderMeta`
- `RouteMeta`
- `auth`
- `headers`
- `types`
- `access`
- `tracking`
- `notes`

This should be used as the conceptual base for CLI route metadata.

Important adaptation:

- `headers` should become logical token slots for CLI, not literal HTTP headers only.
- `method` should not be limited to HTTP verbs.
- `path` should describe command path patterns, not HTTP URLs.
- `Request` should be replaced by `CliRequest`.

## Express Request Analogy

The user provided this request model:

```ts
export interface AuthenticatedUserRequest<
  Params = X,
  ReqBody = X,
  Query = X
> extends Request<Params, any, ReqBody, Query> {
  actor?: VerifiedActor;
}
```

CLI equivalent:

```ts
export interface AuthenticatedCliRequest<
  Params = unknown,
  ReqBody = unknown,
  Query = unknown
> extends CliRequest<Params, ReqBody, Query> {
  actor?: VerifiedActor;
}
```

## Semantic Mapping

```txt
Express Params -> CLI objective / route path params
Express Query -> CLI flags/options/configuration
Express ReqBody -> executable input data
Express Headers -> logical auth/config token source
Express Middleware -> CLI middleware chain
Express Handler -> command handler
Express Response -> structured command result
```

## Example Command Concept

```ts
type ProjectCreateParams = {
  generator: "vite" | "next" | "react" | "node" | "express";
};

type ProjectCreateQuery = {
  name?: string;
  packageManager?: "npm" | "pnpm" | "yarn";
  dryRun?: boolean;
  overwrite?: boolean;
};

type ProjectCreateBody = {
  targetDir: string;
  template?: string;
  files?: string[];
};

type ProjectCreateResult = {
  projectName: string;
  targetDir: string;
  generator: string;
  filesCreated: string[];
  commandsSuggested: string[];
};
```

## Open Design Questions

- Should `router.get`, `router.post`, etc. exist for CLI, or should the API use `router.command`, `router.query`, `router.task`, and `router.generator`?
- Should `headers` be kept as-is for compatibility with existing route metadata, or renamed to `tokens`/`credentials` in CLI metadata?
- Should Clipanion command classes wrap this router, or should the custom router generate Clipanion command classes internally?
- Should command output render automatically by default, or should rendering be an explicit caller concern?
- Should body input support arbitrary shell commands, or only safe structured inputs?
- How much schema validation should be built in initially?

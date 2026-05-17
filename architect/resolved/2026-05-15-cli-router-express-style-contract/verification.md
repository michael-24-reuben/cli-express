# Verification

## Commands

```txt
npm run build
```

Result: passed.

```txt
node -e "... compiled smoke assertions ..."
```

Result: passed. The smoke check asserted:

- `router.list()` exposes the default route.
- `router.describe("project.create")` returns route metadata.
- `router.execute(["project:create","vite",...])` returns assignable structured data.
- `create next --name web` resolves through the route alias.
- `--body-file` is parsed through an injected `readFile`.
- `requireAuthToken` blocks missing tokens.
- `requireAuthToken` resolves `X_AUTH_TOKEN` from env and enriches `req.actor`.

```txt
node -e "... executeFromArgv smoke assertions ..."
```

Result: passed. The check asserted argv execution for `project:create vite --name argv-app`.

```txt
node -e "... register path-prefix smoke assertions ..."
```

Result: passed. The check asserted:

- `new CliRouter().register(ViteCreateCommand, "project")` returns a router.
- The prefixed route is listed as `project:create/:generator`.
- `project:create vite --name prefixed-app` executes successfully.
- `createDefaultRouter()` still executes `project:create next`.
- Bare registration without a prefix still executes `create vite`.

## Remaining Risks

- The MVP does not generate Clipanion command classes; it keeps the inspired registration model and independent parser.
- Real filesystem project generation is intentionally not performed by the proof route. The route returns structured dry-run/planned-file output.

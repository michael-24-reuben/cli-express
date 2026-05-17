const assert = require("node:assert/strict");
const test = require("node:test");
const {createCliRouter, createDefaultRouter} = require("../../dist");

test("router.execute merges CLI flags with programmatic body input", async () => {
    const router = createDefaultRouter();

    const result = await router.execute("project:create vite option1 dry-run --name my-app --package-manager pnpm", {
        body: {
            targetDir: "J:/Users/jbeas/Repositories/Dev.web-2026/artifacts/my-app",
        },
    });

    assert.equal(result.ok, true);
    assert.equal(result.status, "success");
    assert.equal(result.code, 200);
    assert.equal(result.meta.commandId, "project.create");
    assert.equal(typeof result.meta.durationMs, "number");
    assert.deepEqual(result.data, {
        projectName: "my-app",
        generator: "vite",
        targetDir: "J:/Users/jbeas/Repositories/Dev.web-2026/artifacts/my-app",
        dryRun: true,
        plannedFiles: ["package.json", "index.html", "src/main.ts"],
        filesCreated: [],
        commandsSuggested: [
            "cd J:/Users/jbeas/Repositories/Dev.web-2026/artifacts/my-app",
            "pnpm install",
            "pnpm run dev",
        ],
    });
});

test("command-head colon segments become query.command and grouped captures use params.options", async () => {
    const router = createCliRouter();

    router.command(":create/:generator/:(option1|option2|dry-run)+", {
        meta: {
            id: "test.create",
            path: ":create/:generator/:(option1|option2|dry-run)+",
        },
        handler: (req, res) => res.ok({
            params: req.params,
            query: req.query,
        }),
    });

    const result = await router.execute(":create/vite/option1/option2/dry-run");

    assert.equal(result.ok, true);
    assert.deepEqual(result.data.params, {
        generator: "vite",
        options: ["option1", "option2", "dry-run"],
    });
    assert.equal(result.data.query.command, "create");
});

test("router.schema emits mixed query entries with path-bound patterns", () => {
    const router = createDefaultRouter();
    const schema = router.schema();
    const route = schema.routes.find((entry) => entry.id === "project.create");

    assert.ok(route);
    assert.equal(route.path, "project:create/:generator/:(option1|option2|dry-run)+");
    assert.deepEqual(route.params, ["generator", "options"]);
    assert.deepEqual(route.query, [
        {
            query: "command",
            pattern: "project",
        },
        {
            query: "name",
            pattern: ":create",
        },
        "language",
        "packageManager",
        "dryRun",
    ]);
    assert.deepEqual(route.responses, ["ProjectCreateResult"]);
    assert.deepEqual(route.errors, ["CLI_ROUTE_NOT_FOUND", "UNKNOWN_GENERATOR"]);
});

test("router.schema preserves plain string query entries", () => {
    const router = createCliRouter();

    router.command("search/:scope", {
        meta: {
            id: "test.schema-plain-query",
            path: "search/:scope",
            schema: {
                query: ["term", "limit"],
            },
        },
        handler: (_req, res) => res.ok({matched: true}),
    });

    const route = router.schema().routes.find((entry) => entry.id === "test.schema-plain-query");

    assert.ok(route);
    assert.deepEqual(route.params, ["scope"]);
    assert.deepEqual(route.query, ["term", "limit"]);
});

test("leading slash params stay params instead of command-head query bindings", async () => {
    const router = createCliRouter();

    router.command("/:command/:name/:generator/:(option1|option2|dry-run)+", {
        meta: {
            id: "test.leading-param-route",
            path: "/:command/:name/:generator/:(option1|option2|dry-run)+",
            schema: {
                query: ["language", "packageManager", "dryRun"],
            },
        },
        handler: (req, res) => res.ok({
            params: req.params,
            query: req.query,
        }),
    });

    const result = await router.execute("project create vite option1 --language ts");
    const route = router.schema().routes.find((entry) => entry.id === "test.leading-param-route");

    assert.equal(result.ok, true);
    assert.deepEqual(result.data.params, {
        command: "project",
        name: "create",
        generator: "vite",
        options: ["option1"],
    });
    assert.deepEqual(result.data.query, {
        language: "ts",
    });
    assert.ok(route);
    assert.deepEqual(route.params, ["command", "name", "generator", "options"]);
    assert.deepEqual(route.query, ["language", "packageManager", "dryRun"]);
});

test("explicit grouped option unions reject unknown segments", async () => {
    const router = createCliRouter();

    router.command(":create/:generator/:(option1|option2)+", {
        meta: {
            id: "test.strict-options",
            path: ":create/:generator/:(option1|option2)+",
        },
        handler: (_req, res) => res.ok({matched: true}),
    });

    const result = await router.execute(":create/vite/unknown");

    assert.equal(result.ok, false);
    assert.equal(result.code, 404);
    assert.equal(result.error.code, "CLI_ROUTE_NOT_FOUND");
});

test("registry records route stats after execution", async () => {
    const router = createCliRouter();

    router.command("stats/:name", {
        meta: {
            id: "test.stats",
            path: "stats/:name",
        },
        handler: (req, res) => res.ok({name: req.params.name}),
    });

    const result = await router.execute("stats demo");
    const stats = router.getStats("test.stats");

    assert.equal(result.ok, true);
    assert.equal(stats.calls, 1);
    assert.equal(stats.success, 1);
    assert.equal(stats.errors, 0);
    assert.equal(typeof stats.avgLatencyMs, "number");
});

test("disabled availability blocks before handler execution", async () => {
    const router = createCliRouter();
    let handled = false;

    router.command("disabled", {
        meta: {
            id: "test.disabled",
            path: "disabled",
            availability: {
                status: "Disabled",
                reason: "Nope.",
            },
        },
        handler: (_req, res) => {
            handled = true;
            return res.ok({handled});
        },
    });

    const result = await router.execute("disabled");

    assert.equal(result.ok, false);
    assert.equal(result.status, "blocked");
    assert.equal(result.error.message, "Nope.");
    assert.equal(handled, false);
});

test("alias matching captures route params", async () => {
    const router = createCliRouter();

    router.command("primary/:name", {
        aliases: ["alias/:name"],
        meta: {
            id: "test.alias",
            path: "primary/:name",
        },
        handler: (req, res) => res.ok({name: req.params.name}),
    });

    const result = await router.execute("alias demo");

    assert.equal(result.ok, true);
    assert.deepEqual(result.data, {name: "demo"});
});

test("named param modifiers support optional, one-or-more, and zero-or-more captures", async () => {
    const router = createCliRouter();

    router.command("template/:name?", {
        meta: {
            id: "test.optional-param",
            path: "template/:name?",
        },
        handler: (req, res) => res.ok(req.params),
    });
    router.command("collect/:items+", {
        meta: {
            id: "test.one-or-more-param",
            path: "collect/:items+",
        },
        handler: (req, res) => res.ok(req.params),
    });
    router.command("maybe/:items*", {
        meta: {
            id: "test.zero-or-more-param",
            path: "maybe/:items*",
        },
        handler: (req, res) => res.ok(req.params),
    });

    const missingOptional = await router.execute("template");
    const presentOptional = await router.execute("template basic");
    const oneOrMore = await router.execute("collect a b");
    const zeroOrMore = await router.execute("maybe");

    assert.deepEqual(missingOptional.data, {});
    assert.deepEqual(presentOptional.data, {name: "basic"});
    assert.deepEqual(oneOrMore.data, {items: ["a", "b"]});
    assert.deepEqual(zeroOrMore.data, {items: []});
});

test("group modifiers support optional and zero-or-more options", async () => {
    const router = createCliRouter();

    router.command(":create/:generator/:(a|b)?", {
        meta: {
            id: "test.optional-group",
            path: ":create/:generator/:(a|b)?",
        },
        handler: (req, res) => res.ok(req.params),
    });
    router.command(":build/:generator/:(a|b)*", {
        meta: {
            id: "test.zero-or-more-group",
            path: ":build/:generator/:(a|b)*",
        },
        handler: (req, res) => res.ok(req.params),
    });

    const optionalMissing = await router.execute(":create/vite");
    const optionalPresent = await router.execute(":create/vite/a");
    const zeroMissing = await router.execute(":build/vite");
    const zeroPresent = await router.execute(":build/vite/a/b");

    assert.deepEqual(optionalMissing.data, {generator: "vite", options: []});
    assert.deepEqual(optionalPresent.data, {generator: "vite", options: ["a"]});
    assert.deepEqual(zeroMissing.data, {generator: "vite", options: []});
    assert.deepEqual(zeroPresent.data, {generator: "vite", options: ["a", "b"]});
});

test("middleware early returns are structured and tracked", async () => {
    const router = createCliRouter();

    router.command("guarded", {
        meta: {
            id: "test.middleware-early-return",
            path: "guarded",
        },
        middlewares: [
            (_req, res) => res.fail({
                code: "STOPPED_BY_MIDDLEWARE",
                message: "Stopped.",
            }, 409),
        ],
        handler: (_req, res) => res.ok({handled: true}),
    });

    const result = await router.execute("guarded");
    const stats = router.getStats("test.middleware-early-return");

    assert.equal(result.ok, false);
    assert.equal(result.code, 409);
    assert.equal(result.error.code, "STOPPED_BY_MIDDLEWARE");
    assert.equal(stats.calls, 1);
    assert.equal(stats.errors, 1);
});

test("middleware thrown errors become structured failures", async () => {
    const router = createCliRouter();

    router.command("middleware-throws", {
        meta: {
            id: "test.middleware-throws",
            path: "middleware-throws",
        },
        middlewares: [
            () => {
                throw new Error("Middleware failed.");
            },
        ],
        handler: (_req, res) => res.ok({handled: true}),
    });

    const result = await router.execute("middleware-throws");
    const stats = router.getStats("test.middleware-throws");

    assert.equal(result.ok, false);
    assert.equal(result.code, 500);
    assert.equal(result.error.message, "Middleware failed.");
    assert.equal(stats.calls, 1);
    assert.equal(stats.errors, 1);
    assert.ok(result.meta.trace.some((entry) => entry.type === "error"));
});

test("handler thrown errors become structured failures", async () => {
    const router = createCliRouter();

    router.command("handler-throws", {
        meta: {
            id: "test.handler-throws",
            path: "handler-throws",
        },
        handler: () => {
            throw new Error("Handler failed.");
        },
    });

    const result = await router.execute("handler-throws");
    const stats = router.getStats("test.handler-throws");

    assert.equal(result.ok, false);
    assert.equal(result.error.message, "Handler failed.");
    assert.equal(stats.calls, 1);
    assert.equal(stats.errors, 1);
});

test("admin access policy blocks non-admin actors before handler execution", async () => {
    const router = createCliRouter();
    let handled = false;

    router.command("admin-only", {
        meta: {
            id: "test.admin-only",
            path: "admin-only",
            access: {
                mode: "admin",
            },
        },
        handler: (_req, res) => {
            handled = true;
            return res.ok({handled});
        },
    });

    const denied = await router.execute("admin-only", {
        actor: {
            type: "user",
            id: "user-1",
            authenticated: true,
            roles: ["user"],
        },
    });
    const allowed = await router.execute("admin-only", {
        actor: {
            type: "user",
            id: "admin-1",
            authenticated: true,
            roles: ["admin"],
        },
    });

    assert.equal(denied.ok, false);
    assert.equal(denied.code, 403);
    assert.equal(denied.error.code, "CLI_ACCESS_DENIED");
    assert.equal(allowed.ok, true);
    assert.equal(handled, true);
});

test("listeners receive completion data for success and failure", async () => {
    const router = createCliRouter();
    const events = [];

    router.onCompletion((event) => {
        events.push(event);
    });
    router.command("listen/:name", {
        meta: {
            id: "test.listener-success",
            path: "listen/:name",
        },
        handler: (req, res) => res.ok({name: req.params.name}),
    });
    router.command("listen-fail", {
        meta: {
            id: "test.listener-failure",
            path: "listen-fail",
        },
        handler: () => {
            throw new Error("Listener failure path.");
        },
    });

    await router.execute("listen demo", {
        actor: {
            type: "user",
            id: "actor-1",
        },
    });
    await router.execute("listen-fail");

    assert.equal(events.length, 2);
    assert.equal(events[0].routeId, "test.listener-success");
    assert.equal(events[0].ok, true);
    assert.equal(events[0].statusCode, 200);
    assert.deepEqual(events[0].params, {name: "demo"});
    assert.equal(events[0].actorId, "actor-1");
    assert.equal(events[1].routeId, "test.listener-failure");
    assert.equal(events[1].ok, false);
    assert.equal(events[1].statusCode, 500);
    assert.ok(events[1].error);
});

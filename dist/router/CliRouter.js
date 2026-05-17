"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CliRouter = void 0;
const auth_1 = require("../middleware/auth");
const CliResponse_1 = require("../request/CliResponse");
const CliRoute_1 = require("./CliRoute");
const CliRoutePattern_js_1 = require("./CliRoutePattern.js");
const CliRouteRegistry_js_1 = require("./CliRouteRegistry.js");
const helper_js_1 = require("./helper.js");
class CliRouter {
    options;
    registry = new CliRouteRegistry_js_1.CliRouteRegistry();
    listeners = [];
    pathPrefixStack = [];
    constructor(options) {
        this.options = options;
        if (typeof options === "object" && options.listeners) {
            this.listeners.push(...options.listeners);
        }
    }
    register(pathPrefix, module) {
        const rootPrefix = typeof this.options === "string" ? this.options : this.options?.pathPrefix ?? "";
        const fullPrefix = (0, helper_js_1.joinCliPath)(rootPrefix, pathPrefix);
        this.withPathPrefix(fullPrefix, () => {
            if (typeof module === "function") {
                module(this);
                return;
            }
            module.register(this);
        });
        return this;
    }
    command(path, definition) {
        const prefixedPath = this.applyCurrentPathPrefix(path);
        const route = new CliRoute_1.CliRoute({
            path: prefixedPath,
            ...definition,
            aliases: definition.aliases?.map((alias) => this.applyCurrentPathPrefix(alias)),
            meta: {
                ...definition.meta,
                path: this.applyCurrentPathPrefix(definition.meta.path ?? path),
            },
        });
        this.registry.register(route);
        return route;
    }
    onCompletion(listener) {
        this.listeners.push(listener);
        return this;
    }
    offCompletion(listener) {
        const index = this.listeners.indexOf(listener);
        if (index >= 0) {
            this.listeners.splice(index, 1);
        }
        return this;
    }
    list() {
        return this.registry.list();
    }
    describe(id) {
        return this.registry.getById(id)?.summary();
    }
    schema() {
        return {
            routes: this.registry.getAll().map((route) => route.schema()),
        };
    }
    match(input) {
        const argv = (0, helper_js_1.normalizeInput)(input);
        const parsed = (0, helper_js_1.parseCliArgs)(argv);
        return (this.matchExactId(parsed.commandArgs) ??
            this.matchPath(parsed.commandArgs, (route) => route.path) ??
            this.matchPath(parsed.commandArgs, (route) => route.aliases));
    }
    async execute(input, options = {}) {
        const rawInput = (0, helper_js_1.normalizeInput)(input);
        const parsed = (0, helper_js_1.parseCliArgs)(rawInput);
        const match = this.matchExactId(parsed.commandArgs) ??
            this.matchPath(parsed.commandArgs, (route) => route.path) ??
            this.matchPath(parsed.commandArgs, (route) => route.aliases);
        if (!match) {
            return new CliResponse_1.CliResponse("unknown").fail({
                code: "CLI_ROUTE_NOT_FOUND",
                message: `No CLI route matched: ${rawInput.join(" ")}`,
            }, 404);
        }
        const startedAt = (options.now ?? (() => new Date()))();
        const response = new CliResponse_1.CliResponse(match.route.meta.id);
        const query = {
            ...match.query,
            ...parsed.query,
            ...options.query,
        };
        const emptyTokenResolutions = {};
        const context = (0, helper_js_1.createContext)({
            invokedAt: startedAt,
            rawInput,
            match,
            query,
            env: options.env ?? {},
            cwd: options.cwd ?? ".",
            tokens: emptyTokenResolutions,
        });
        let req;
        try {
            const body = await (0, helper_js_1.resolveBody)(parsed, options);
            const tokenNames = (0, helper_js_1.collectTokenNames)(match.route.meta);
            const tokenResolver = (0, auth_1.createCliTokenResolver)({
                headers: options.headers,
                flags: query,
                env: options.env,
                localConfig: options.localConfig,
                globalConfig: options.globalConfig,
                stdinTokens: options.stdinTokens,
            });
            const tokenResolutions = tokenNames.reduce((tokens, tokenName) => {
                tokens[tokenName] = tokenResolver(tokenName);
                return tokens;
            }, {});
            context.tokens = tokenResolutions;
            const headers = {
                ...Object.fromEntries(Object.entries(tokenResolutions).map(([name, token]) => [name, token.value])),
                ...options.headers,
            };
            req = {
                id: match.route.meta.id,
                path: match.route.path,
                argv: rawInput,
                params: match.params,
                query,
                body,
                headers,
                env: options.env ?? {},
                cwd: options.cwd ?? ".",
                actor: options.actor,
                context,
            };
            const blocked = this.resolveBlockedReason(match.route, req);
            if (blocked) {
                return await this.completeExecution({
                    route: match.route,
                    req,
                    result: response.blocked(blocked),
                    startedAt,
                    now: options.now,
                    traceEvents: context.trace,
                });
            }
            const denied = this.resolveAccessDenied(match.route, req);
            if (denied) {
                return await this.completeExecution({
                    route: match.route,
                    req,
                    result: response.fail({
                        code: "CLI_ACCESS_DENIED",
                        message: denied,
                    }, 403),
                    startedAt,
                    now: options.now,
                    traceEvents: context.trace,
                });
            }
            const middlewareResult = await this.runMiddlewares(match.route, req, response, context.trace);
            if (middlewareResult) {
                return await this.completeExecution({
                    route: match.route,
                    req,
                    result: middlewareResult,
                    startedAt,
                    now: options.now,
                    traceEvents: context.trace,
                });
            }
            context.trace.push((0, helper_js_1.trace)("handler:start", match.route.meta.id));
            const handlerResult = await match.route.definition.handler(req, response);
            context.trace.push((0, helper_js_1.trace)("handler:end", match.route.meta.id));
            return await this.completeExecution({
                route: match.route,
                req,
                result: handlerResult,
                startedAt,
                now: options.now,
                traceEvents: context.trace,
            });
        }
        catch (error) {
            context.trace.push((0, helper_js_1.trace)("error", match.route.meta.id));
            return await this.completeExecution({
                route: match.route,
                req,
                result: response.fail(error),
                startedAt,
                now: options.now,
                traceEvents: context.trace,
                error,
            });
        }
    }
    getAll() {
        return this.registry.getAll();
    }
    getById(id) {
        return this.registry.getById(id);
    }
    getStats(id) {
        return this.registry.getStats(id);
    }
    matchExactId(commandArgs) {
        const id = commandArgs[0];
        const route = id ? this.registry.getById(id) : undefined;
        if (!route) {
            return undefined;
        }
        return {
            route,
            params: {},
            query: {},
            commandArgs,
            remainingArgs: commandArgs.slice(1),
        };
    }
    matchPath(commandArgs, getPatterns) {
        const commandTokens = (0, CliRoutePattern_js_1.tokenizeCommandArgs)(commandArgs);
        for (const route of this.registry.getAll()) {
            const patterns = getPatterns(route);
            const patternList = Array.isArray(patterns) ? patterns : [patterns];
            for (const pattern of patternList) {
                const result = (0, CliRoutePattern_js_1.matchCliPattern)(pattern, commandTokens);
                if (result) {
                    return {
                        route,
                        params: result.params,
                        query: result.query,
                        commandArgs,
                        remainingArgs: result.remainingArgs,
                    };
                }
            }
        }
        return undefined;
    }
    resolveBlockedReason(route, req) {
        const availability = route.meta.availability;
        if (!availability) {
            return undefined;
        }
        const currentState = (0, CliRouteRegistry_js_1.normalizeAvailabilityState)(typeof availability.status === "function" ? undefined : availability.status);
        const isAvailable = typeof availability.status === "function"
            ? availability.status(req, currentState)
            : currentState === "Enabled";
        return isAvailable ? undefined : availability.reason ?? "Command is disabled.";
    }
    resolveAccessDenied(route, req) {
        const access = route.meta.access;
        const mode = access?.mode ?? "public";
        if (mode === "public" && !access?.roles?.length) {
            return undefined;
        }
        if (mode === "authenticated" && !isAuthenticatedActor(req.actor)) {
            return access?.reason ?? "Command requires an authenticated CLI actor.";
        }
        if (mode === "admin" && !isAdminActor(req.actor)) {
            return access?.reason ?? "Command requires an admin CLI actor.";
        }
        if (access?.roles?.length && !hasRequiredRoles(req.actor, access.roles, access.requireAllRoles ?? false)) {
            return access.reason ?? `Command requires role: ${access.roles.join(access.requireAllRoles ? ", " : " or ")}.`;
        }
        return undefined;
    }
    async completeExecution(input) {
        const result = (0, helper_js_1.withDuration)(input.result, input.startedAt, input.now);
        result.meta.trace = [...input.traceEvents];
        this.registry.recordInvocation(input.route.meta.id, {
            ok: result.ok,
            durationMs: result.meta.durationMs ?? 0,
            at: input.startedAt,
        });
        await this.notifyListeners({
            route: input.route,
            req: input.req,
            result,
            startedAt: input.startedAt,
            error: input.error ?? result.error,
        });
        return result;
    }
    async notifyListeners(input) {
        if (this.listeners.length === 0) {
            return;
        }
        const context = {
            routeId: input.route.meta.id,
            path: input.route.path,
            startedAt: input.startedAt.getTime(),
            durationMs: input.result.meta.durationMs ?? 0,
            ok: input.result.ok,
            statusCode: input.result.code,
            argv: input.req?.argv ?? [],
            params: input.req?.params ?? {},
            query: input.req?.query ?? {},
            actorId: input.req?.actor?.id,
            error: input.error,
        };
        for (const listener of this.listeners) {
            try {
                await listener(context);
            }
            catch {
                // Listener failures must not change the command response.
            }
        }
    }
    async runMiddlewares(route, req, response, traceEvents) {
        for (const middleware of route.definition.middlewares ?? []) {
            let nextCalled = false;
            const middlewareName = middleware.name || "anonymous";
            traceEvents.push((0, helper_js_1.trace)("middleware:start", middlewareName));
            const result = await middleware(req, response, () => {
                nextCalled = true;
            });
            traceEvents.push((0, helper_js_1.trace)("middleware:end", middlewareName));
            if (result) {
                return result;
            }
            if (nextCalled) {
                continue;
            }
        }
        return undefined;
    }
    withPathPrefix(pathPrefix, callback) {
        const normalized = (0, helper_js_1.normalizePathPrefix)(pathPrefix);
        if (!normalized) {
            callback();
            return;
        }
        this.pathPrefixStack.push(normalized);
        try {
            callback();
        }
        finally {
            this.pathPrefixStack.pop();
        }
    }
    applyCurrentPathPrefix(path) {
        return this.pathPrefixStack.reduce((nextPath, prefix) => (0, helper_js_1.joinCliPath)(prefix, nextPath), path);
    }
}
exports.CliRouter = CliRouter;
function isAuthenticatedActor(actor) {
    return Boolean(actor?.authenticated || actor?.id);
}
function isAdminActor(actor) {
    if (!actor) {
        return false;
    }
    return (actor.type === "admin" ||
        actor.roles?.includes("admin") === true ||
        actor.isAdmin === true);
}
function hasRequiredRoles(actor, roles, requireAllRoles) {
    if (!roles.length) {
        return true;
    }
    const actorRoles = actor?.roles ?? [];
    return requireAllRoles
        ? roles.every((role) => actorRoles.includes(role))
        : roles.some((role) => actorRoles.includes(role));
}

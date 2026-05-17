import {CliCommandModule, CliCommandRegistrant} from "../command/CliCommand";
import {createCliTokenResolver} from "../middleware/auth";
import {CliActor, CliTokenResolution, CliTraceEvent} from "../request/CliContext";
import {CliRequest} from "../request/CliRequest";
import {CliResponse, CliResponseResult} from "../request/CliResponse";
import {AnyCliRoute, CliExecuteOptions, CliRegisterOptions, CliRouteMatch} from "./cli-records.js";
import {CliRoute} from "./CliRoute";
import {matchCliPattern, tokenizeCommandArgs} from "./CliRoutePattern.js";
import {CliRouteRegistry, normalizeAvailabilityState} from "./CliRouteRegistry.js";
import {CliRouterListener} from "./CliRouterListener.js";
import {
    collectTokenNames, createContext, joinCliPath,
    normalizeInput, normalizePathPrefix, parseCliArgs, resolveBody,
    trace, withDuration
} from "./helper.js";
import {CliRouteInput, CliRouterSchema, CliRouteSummary} from "./route-types";

export class CliRouter {
    private readonly registry = new CliRouteRegistry();
    private readonly listeners: CliRouterListener[] = [];
    private readonly pathPrefixStack: string[] = [];

    constructor(private readonly options?: CliRegisterOptions) {
        if (typeof options === "object" && options.listeners) {
            this.listeners.push(...options.listeners);
        }
    }

    register(pathPrefix: string, module: CliCommandModule | CliCommandRegistrant): this {
        const rootPrefix = typeof this.options === "string" ? this.options : this.options?.pathPrefix ?? "";

        const fullPrefix = joinCliPath(rootPrefix, pathPrefix);

        this.withPathPrefix(fullPrefix, () => {
            if (typeof module === "function") {
                module(this);
                return;
            }

            module.register(this);
        });

        return this;
    }

    command<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown>(
        path: string,
        definition: CliRouteInput<Params, ReqBody, Query, ResBody>
    ): CliRoute<Params, ReqBody, Query, ResBody> {
        const prefixedPath = this.applyCurrentPathPrefix(path);
        const route = new CliRoute<Params, ReqBody, Query, ResBody>({
            path: prefixedPath,
            ...definition,
            aliases: definition.aliases?.map((alias) => this.applyCurrentPathPrefix(alias)),
            meta: {
                ...definition.meta,
                path: this.applyCurrentPathPrefix(definition.meta.path ?? path),
            },
        });

        this.registry.register(route as unknown as AnyCliRoute);
        return route;
    }

    onCompletion(listener: CliRouterListener): this {
        this.listeners.push(listener);
        return this;
    }

    offCompletion(listener: CliRouterListener): this {
        const index = this.listeners.indexOf(listener);

        if (index >= 0) {
            this.listeners.splice(index, 1);
        }

        return this;
    }

    list(): CliRouteSummary[] {
        return this.registry.list();
    }

    describe(id: string): CliRouteSummary | undefined {
        return this.registry.getById(id)?.summary();
    }

    schema(): CliRouterSchema {
        return {
            routes: this.registry.getAll().map((route) => route.schema()),
        };
    }

    match(input: string | string[]): CliRouteMatch | undefined {
        const argv = normalizeInput(input);
        const parsed = parseCliArgs(argv);

        return (
            this.matchExactId(parsed.commandArgs) ??
            this.matchPath(parsed.commandArgs, (route) => route.path) ??
            this.matchPath(parsed.commandArgs, (route) => route.aliases)
        );
    }

    async execute<ResBody = unknown, ReqBody = unknown, Query = Record<string, unknown>>(
        input: string | string[],
        options: CliExecuteOptions<ReqBody, Query> = {}
    ): Promise<CliResponseResult<ResBody>> {
        const rawInput = normalizeInput(input);
        const parsed = parseCliArgs(rawInput);
        const match =
            this.matchExactId(parsed.commandArgs) ??
            this.matchPath(parsed.commandArgs, (route) => route.path) ??
            this.matchPath(parsed.commandArgs, (route) => route.aliases);

        if (!match) {
            return new CliResponse<ResBody>("unknown").fail(
                {
                    code: "CLI_ROUTE_NOT_FOUND",
                    message: `No CLI route matched: ${rawInput.join(" ")}`,
                },
                404
            ) as CliResponseResult<ResBody>;
        }

        const startedAt = (options.now ?? (() => new Date()))();
        const response = new CliResponse<ResBody>(match.route.meta.id);
        const query = {
            ...match.query,
            ...parsed.query,
            ...(options.query as Record<string, unknown> | undefined),
        };
        const emptyTokenResolutions: Record<string, CliTokenResolution> = {};
        const context = createContext({
            invokedAt: startedAt,
            rawInput,
            match,
            query,
            env: options.env ?? {},
            cwd: options.cwd ?? ".",
            tokens: emptyTokenResolutions,
        });

        let req: CliRequest<Record<string, unknown>, unknown, Record<string, unknown>> | undefined;

        try {
            const body = await resolveBody(parsed, options);
            const tokenNames = collectTokenNames(match.route.meta);
            const tokenResolver = createCliTokenResolver({
                headers: options.headers,
                flags: query,
                env: options.env,
                localConfig: options.localConfig,
                globalConfig: options.globalConfig,
                stdinTokens: options.stdinTokens,
            });
            const tokenResolutions = tokenNames.reduce<Record<string, CliTokenResolution>>((tokens, tokenName) => {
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
                }) as CliResponseResult<ResBody>;
            }

            const denied = this.resolveAccessDenied(match.route, req);
            if (denied) {
                return await this.completeExecution({
                    route: match.route,
                    req,
                    result: response.fail(
                        {
                            code: "CLI_ACCESS_DENIED",
                            message: denied,
                        },
                        403
                    ),
                    startedAt,
                    now: options.now,
                    traceEvents: context.trace,
                }) as CliResponseResult<ResBody>;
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
                }) as CliResponseResult<ResBody>;
            }

            context.trace.push(trace("handler:start", match.route.meta.id));
            const handlerResult = await match.route.definition.handler(req, response);
            context.trace.push(trace("handler:end", match.route.meta.id));

            return await this.completeExecution({
                route: match.route,
                req,
                result: handlerResult as CliResponseResult<unknown>,
                startedAt,
                now: options.now,
                traceEvents: context.trace,
            }) as CliResponseResult<ResBody>;
        } catch (error) {
            context.trace.push(trace("error", match.route.meta.id));
            return await this.completeExecution({
                route: match.route,
                req,
                result: response.fail(error),
                startedAt,
                now: options.now,
                traceEvents: context.trace,
                error,
            }) as CliResponseResult<ResBody>;
        }
    }

    getAll(): AnyCliRoute[] {
        return this.registry.getAll();
    }

    getById(id: string): AnyCliRoute | undefined {
        return this.registry.getById(id);
    }

    getStats(id: string) {
        return this.registry.getStats(id);
    }


    private matchExactId(commandArgs: string[]): CliRouteMatch | undefined {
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

    private matchPath(
        commandArgs: string[],
        getPatterns: (route: AnyCliRoute) => string | string[]
    ): CliRouteMatch | undefined {
        const commandTokens = tokenizeCommandArgs(commandArgs);

        for (const route of this.registry.getAll()) {
            const patterns = getPatterns(route);
            const patternList = Array.isArray(patterns) ? patterns : [patterns];

            for (const pattern of patternList) {
                const result = matchCliPattern(pattern, commandTokens);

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

    private resolveBlockedReason(
        route: AnyCliRoute,
        req: CliRequest<Record<string, unknown>, unknown, Record<string, unknown>>
    ): string | undefined {
        const availability = route.meta.availability;

        if (!availability) {
            return undefined;
        }

        const currentState = normalizeAvailabilityState(
            typeof availability.status === "function" ? undefined : availability.status
        );
        const isAvailable =
            typeof availability.status === "function"
                ? availability.status(req, currentState)
                : currentState === "Enabled";

        return isAvailable ? undefined : availability.reason ?? "Command is disabled.";
    }

    private resolveAccessDenied(
        route: AnyCliRoute,
        req: CliRequest<Record<string, unknown>, unknown, Record<string, unknown>>
    ): string | undefined {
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

    private async completeExecution(input: {
        route: AnyCliRoute;
        req?: CliRequest<Record<string, unknown>, unknown, Record<string, unknown>>;
        result: CliResponseResult<unknown>;
        startedAt: Date;
        now: (() => Date) | undefined;
        traceEvents: CliTraceEvent[];
        error?: unknown;
    }): Promise<CliResponseResult<unknown>> {
        const result = withDuration(input.result, input.startedAt, input.now);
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

    private async notifyListeners(input: {
        route: AnyCliRoute;
        req?: CliRequest<Record<string, unknown>, unknown, Record<string, unknown>>;
        result: CliResponseResult<unknown>;
        startedAt: Date;
        error?: unknown;
    }): Promise<void> {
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
            } catch {
                // Listener failures must not change the command response.
            }
        }
    }

    private async runMiddlewares(
        route: AnyCliRoute,
        req: CliRequest<Record<string, unknown>, unknown, Record<string, unknown>>,
        response: CliResponse<unknown>,
        traceEvents: CliTraceEvent[]
    ): Promise<CliResponseResult<unknown> | undefined> {
        for (const middleware of route.definition.middlewares ?? []) {
            let nextCalled = false;
            const middlewareName = middleware.name || "anonymous";
            traceEvents.push(trace("middleware:start", middlewareName));
            const result = await middleware(req, response, () => {
                nextCalled = true;
            });
            traceEvents.push(trace("middleware:end", middlewareName));

            if (result) {
                return result;
            }

            if (nextCalled) {
                continue;
            }
        }

        return undefined;
    }

    private withPathPrefix(pathPrefix: string | undefined, callback: () => void): void {
        const normalized = normalizePathPrefix(pathPrefix);

        if (!normalized) {
            callback();
            return;
        }

        this.pathPrefixStack.push(normalized);

        try {
            callback();
        } finally {
            this.pathPrefixStack.pop();
        }
    }

    private applyCurrentPathPrefix(path: string): string {
        return this.pathPrefixStack.reduce((nextPath, prefix) => joinCliPath(prefix, nextPath), path);
    }
}

function isAuthenticatedActor(actor: CliActor | undefined): boolean {
    return Boolean(actor?.authenticated || actor?.id);
}

function isAdminActor(actor: CliActor | undefined): boolean {
    if (!actor) {
        return false;
    }

    return (
        actor.type === "admin" ||
        actor.roles?.includes("admin") === true ||
        (actor as { isAdmin?: unknown }).isAdmin === true
    );
}

function hasRequiredRoles(
    actor: CliActor | undefined,
    roles: readonly string[],
    requireAllRoles: boolean
): boolean {
    if (!roles.length) {
        return true;
    }

    const actorRoles = actor?.roles ?? [];
    return requireAllRoles
        ? roles.every((role) => actorRoles.includes(role))
        : roles.some((role) => actorRoles.includes(role));
}

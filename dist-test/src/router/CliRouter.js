"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CliRouter = void 0;
const CliRoute_1 = require("./CliRoute");
const CliResponse_1 = require("../request/CliResponse");
const auth_1 = require("../middleware/auth");
class CliRouter {
    routes = [];
    register(module) {
        if (typeof module === "function") {
            module(this);
            return;
        }
        module.register(this);
    }
    command(path, definition) {
        const route = new CliRoute_1.CliRoute({
            path,
            ...definition,
        });
        this.routes.push(route);
        return route;
    }
    list() {
        return this.routes
            .filter((route) => route.meta.visible !== false)
            .map((route) => route.summary());
    }
    describe(id) {
        return this.routes.find((route) => route.meta.id === id)?.summary();
    }
    schema() {
        return this.list();
    }
    match(input) {
        const argv = normalizeInput(input);
        const parsed = parseCliArgs(argv);
        return (this.matchExactId(parsed.commandArgs) ??
            this.matchPath(parsed.commandArgs, (route) => route.path) ??
            this.matchPath(parsed.commandArgs, (route) => route.aliases));
    }
    async execute(input, options = {}) {
        const rawInput = normalizeInput(input);
        const parsed = parseCliArgs(rawInput);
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
            ...parsed.query,
            ...options.query,
        };
        const body = await resolveBody(parsed, options);
        const tokenNames = collectTokenNames(match.route.meta);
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
        const headers = {
            ...Object.fromEntries(Object.entries(tokenResolutions).map(([name, token]) => [name, token.value])),
            ...options.headers,
        };
        const context = createContext({
            invokedAt: startedAt,
            rawInput,
            match,
            query,
            env: options.env ?? {},
            cwd: options.cwd ?? ".",
            tokens: tokenResolutions,
        });
        const req = {
            id: match.route.meta.id,
            path: match.route.path,
            argv: rawInput,
            params: match.params,
            query,
            body,
            headers,
            env: options.env ?? {},
            cwd: options.cwd ?? ".",
            context,
        };
        const availability = match.route.meta.availability;
        if (availability?.status === "disabled") {
            return response.blocked(availability.reason ?? "Command is disabled.");
        }
        try {
            const middlewareResult = await this.runMiddlewares(match.route, req, response, context.trace);
            if (middlewareResult) {
                return withDuration(middlewareResult, startedAt, options.now);
            }
            context.trace.push(trace("handler:start", match.route.meta.id));
            const handlerResult = await match.route.definition.handler(req, response);
            context.trace.push(trace("handler:end", match.route.meta.id));
            return withDuration(handlerResult, startedAt, options.now);
        }
        catch (error) {
            context.trace.push(trace("error", match.route.meta.id));
            return withDuration(response.fail(error), startedAt, options.now);
        }
    }
    matchExactId(commandArgs) {
        const id = commandArgs[0];
        const route = this.routes.find((candidate) => candidate.meta.id === id);
        if (!route) {
            return undefined;
        }
        return {
            route,
            params: {},
            commandArgs,
            remainingArgs: commandArgs.slice(1),
        };
    }
    matchPath(commandArgs, getPatterns) {
        const commandTokens = tokenizeCommandArgs(commandArgs);
        for (const route of this.routes) {
            const patterns = getPatterns(route);
            const patternList = Array.isArray(patterns) ? patterns : [patterns];
            for (const pattern of patternList) {
                const result = matchPattern(pattern, commandTokens);
                if (result) {
                    return {
                        route,
                        params: result.params,
                        commandArgs,
                        remainingArgs: result.remainingArgs,
                    };
                }
            }
        }
        return undefined;
    }
    async runMiddlewares(route, req, response, traceEvents) {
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
}
exports.CliRouter = CliRouter;
function normalizeInput(input) {
    return Array.isArray(input) ? [...input] : splitCommandLine(input);
}
function splitCommandLine(input) {
    const args = [];
    let current = "";
    let quote;
    let escaped = false;
    for (const char of input) {
        if (escaped) {
            current += char;
            escaped = false;
            continue;
        }
        if (char === "\\") {
            escaped = true;
            continue;
        }
        if (quote) {
            if (char === quote) {
                quote = undefined;
            }
            else {
                current += char;
            }
            continue;
        }
        if (char === "\"" || char === "'") {
            quote = char;
            continue;
        }
        if (/\s/.test(char)) {
            if (current) {
                args.push(current);
                current = "";
            }
            continue;
        }
        current += char;
    }
    if (current) {
        args.push(current);
    }
    return args;
}
function parseCliArgs(argv) {
    const commandArgs = [];
    const query = {};
    let bodyArg;
    let bodyFile;
    let wantsStdinBody = false;
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];
        if (!arg.startsWith("-")) {
            commandArgs.push(arg);
            continue;
        }
        if (arg === "--") {
            commandArgs.push(...argv.slice(index + 1));
            break;
        }
        if (arg === "--body-stdin") {
            wantsStdinBody = true;
            continue;
        }
        const parsedFlag = parseFlag(arg, argv[index + 1]);
        if (parsedFlag.consumedNext) {
            index += 1;
        }
        if (parsedFlag.key === "body") {
            bodyArg = String(parsedFlag.value);
            continue;
        }
        if (parsedFlag.key === "bodyFile") {
            bodyFile = String(parsedFlag.value);
            continue;
        }
        assignQueryValue(query, parsedFlag.key, parsedFlag.value);
    }
    return {
        commandArgs,
        query,
        bodyArg,
        bodyFile,
        wantsStdinBody,
    };
}
function parseFlag(arg, nextArg) {
    const trimmed = arg.replace(/^-+/, "");
    const equalsIndex = trimmed.indexOf("=");
    const hasInlineValue = equalsIndex >= 0;
    const rawKey = hasInlineValue ? trimmed.slice(0, equalsIndex) : trimmed;
    const key = toCamelCase(rawKey.startsWith("no-") ? rawKey.slice(3) : rawKey);
    if (rawKey.startsWith("no-")) {
        return { key, value: false, consumedNext: false };
    }
    if (hasInlineValue) {
        return { key, value: parseScalar(trimmed.slice(equalsIndex + 1)), consumedNext: false };
    }
    if (nextArg && !nextArg.startsWith("-")) {
        return { key, value: parseScalar(nextArg), consumedNext: true };
    }
    return { key, value: true, consumedNext: false };
}
function assignQueryValue(query, key, value) {
    const existing = query[key];
    if (existing === undefined) {
        query[key] = value;
        return;
    }
    if (Array.isArray(existing)) {
        existing.push(value);
        return;
    }
    query[key] = [existing, value];
}
async function resolveBody(parsed, options) {
    if (options.body !== undefined) {
        return options.body;
    }
    if (parsed.bodyArg !== undefined) {
        return parseBodyValue(parsed.bodyArg);
    }
    if (parsed.bodyFile) {
        if (!options.readFile) {
            throw new Error("A readFile option is required to use --body-file in this runtime.");
        }
        return parseBodyValue(await options.readFile(parsed.bodyFile));
    }
    if (parsed.wantsStdinBody || options.allowStdinBody) {
        return options.stdin ? parseBodyValue(options.stdin) : undefined;
    }
    return undefined;
}
function parseBodyValue(value) {
    const trimmed = value.trim();
    if (!trimmed) {
        return undefined;
    }
    if ((trimmed.startsWith("{") && trimmed.endsWith("}")) ||
        (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
        return JSON.parse(trimmed);
    }
    return value;
}
function parseScalar(value) {
    if (value === "true") {
        return true;
    }
    if (value === "false") {
        return false;
    }
    if (value !== "" && !Number.isNaN(Number(value))) {
        return Number(value);
    }
    return value;
}
function tokenizeCommandArgs(args) {
    return args.flatMap((arg) => arg.split("/").filter(Boolean));
}
function tokenizePattern(pattern) {
    return pattern.split(/[\/\s]+/).filter(Boolean);
}
function matchPattern(pattern, commandTokens) {
    const patternTokens = tokenizePattern(pattern);
    if (commandTokens.length < patternTokens.length) {
        return undefined;
    }
    const params = {};
    for (let index = 0; index < patternTokens.length; index += 1) {
        const patternToken = patternTokens[index];
        const commandToken = commandTokens[index];
        if (patternToken.startsWith(":")) {
            params[patternToken.slice(1)] = commandToken;
            continue;
        }
        if (patternToken !== commandToken) {
            return undefined;
        }
    }
    return {
        params,
        remainingArgs: commandTokens.slice(patternTokens.length),
    };
}
function collectTokenNames(meta) {
    const authHeaders = meta.auth && "headers" in meta.auth ? [...meta.auth.headers] : [];
    const metaHeaders = (meta.headers ?? []).map((header) => (typeof header === "string" ? header : header.name));
    return Array.from(new Set([...authHeaders, ...metaHeaders]));
}
function createContext(input) {
    return {
        invokedAt: input.invokedAt,
        cwd: input.cwd,
        argv: input.rawInput,
        rawInput: input.rawInput,
        commandArgs: input.match.commandArgs,
        flags: input.query,
        env: input.env,
        route: {
            id: input.match.route.meta.id,
            path: input.match.route.path,
            meta: input.match.route.meta,
        },
        tokens: input.tokens,
        trace: [trace("route:matched", input.match.route.meta.id)],
    };
}
function trace(type, note) {
    return {
        at: new Date(),
        type,
        note,
    };
}
function withDuration(result, startedAt, now) {
    return {
        ...result,
        meta: {
            ...result.meta,
            durationMs: (now ?? (() => new Date()))().getTime() - startedAt.getTime(),
        },
    };
}
function toCamelCase(value) {
    return value.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());
}

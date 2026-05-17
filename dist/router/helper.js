"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeInput = normalizeInput;
exports.parseCliArgs = parseCliArgs;
exports.resolveBody = resolveBody;
exports.tokenizeCommandArgs = tokenizeCommandArgs;
exports.matchPattern = matchPattern;
exports.collectTokenNames = collectTokenNames;
exports.createContext = createContext;
exports.trace = trace;
exports.withDuration = withDuration;
exports.normalizePathPrefix = normalizePathPrefix;
exports.joinCliPath = joinCliPath;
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
function normalizePathPrefix(pathPrefix) {
    const normalized = pathPrefix?.trim().replace(/^\/+|\/+$/g, "");
    return normalized || undefined;
}
function joinCliPath(prefix, path) {
    const normalizedPrefix = normalizePathPrefix(prefix);
    const normalizedPath = path.trim().replace(/^\/+/, "");
    if (!normalizedPrefix) {
        return normalizedPath;
    }
    if (!normalizedPath) {
        return normalizedPrefix;
    }
    if (pathHasPrefix(normalizedPath, normalizedPrefix)) {
        return normalizedPath;
    }
    if (normalizedPath.startsWith(":")) {
        return `${normalizedPrefix}${normalizedPath}`;
    }
    return `${normalizedPrefix}/${normalizedPath}`;
}
function pathHasPrefix(path, prefix) {
    return path === prefix || path.startsWith(`${prefix}:`) || path.startsWith(`${prefix}/`);
}

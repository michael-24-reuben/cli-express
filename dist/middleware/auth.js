"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdminActor = exports.requireAuthToken = void 0;
exports.createCliTokenResolver = createCliTokenResolver;
exports.resolveCliToken = resolveCliToken;
exports.resolveAuthHeaders = resolveAuthHeaders;
exports.logicalTokenAliases = logicalTokenAliases;
function createCliTokenResolver(input) {
    return (tokenName) => resolveCliToken(tokenName, input);
}
function resolveCliToken(tokenName, input) {
    const aliases = logicalTokenAliases(tokenName);
    const sources = [
        ["headers", input.headers],
        ["flags", input.flags],
        ["env", input.env],
        ["localConfig", input.localConfig],
        ["globalConfig", input.globalConfig],
        ["stdin", input.stdinTokens],
    ];
    for (const [source, values] of sources) {
        const value = findTokenValue(values, aliases);
        if (value !== undefined && value !== "") {
            return {
                name: tokenName,
                value,
                source,
            };
        }
    }
    return { name: tokenName };
}
function resolveAuthHeaders(tokenNames, resolver) {
    return tokenNames.reduce((headers, tokenName) => {
        headers[tokenName] = resolver(tokenName).value;
        return headers;
    }, {});
}
const requireAuthToken = (req, res) => {
    const auth = req.context.route.meta.auth;
    const tokenNames = auth && "headers" in auth ? auth.headers : [];
    const resolved = tokenNames
        .map((tokenName) => req.context.tokens[tokenName])
        .find((token) => token?.value);
    if (!resolved?.value) {
        return res.blocked("Missing required authentication token.");
    }
    req.actor = {
        type: "token",
        authenticated: true,
        tokenName: resolved.name,
        tokenSource: resolved.source,
        roles: readRoles(req),
    };
};
exports.requireAuthToken = requireAuthToken;
const requireAdminActor = (req, res) => {
    const roles = req.actor?.roles ?? [];
    if (!req.actor?.authenticated) {
        return res.blocked("Authenticated actor is required.");
    }
    if (!roles.includes("admin")) {
        return res.blocked("Admin actor is required.");
    }
};
exports.requireAdminActor = requireAdminActor;
function logicalTokenAliases(tokenName) {
    const lower = tokenName.toLowerCase();
    const kebab = lower.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const snake = kebab.replace(/-/g, "_");
    const camel = kebab.replace(/-([a-z0-9])/g, (_, value) => value.toUpperCase());
    const upperSnake = snake.toUpperCase();
    return Array.from(new Set([tokenName, lower, kebab, snake, camel, upperSnake]));
}
function findTokenValue(values, aliases) {
    if (!values) {
        return undefined;
    }
    for (const alias of aliases) {
        const value = values[alias];
        if (typeof value === "string") {
            return value;
        }
    }
    return undefined;
}
function readRoles(req) {
    const roleValue = req.headers["x-role"] ??
        req.headers["x-roles"] ??
        (typeof req.query === "object" && req.query !== null
            ? req.query.role ??
                req.query.roles
            : undefined);
    if (!roleValue) {
        return [];
    }
    return String(roleValue)
        .split(",")
        .map((role) => role.trim())
        .filter(Boolean);
}

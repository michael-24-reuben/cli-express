import { CliMiddleware } from "./Middleware";
import { CliEnv, CliTokenResolution } from "../request/CliContext";

export type CliTokenSource = "headers" | "flags" | "env" | "localConfig" | "globalConfig" | "stdin";

export type CliResolvedToken = {
  name: string;
  value?: string;
  source?: CliTokenSource;
};

export type CliTokenResolver = (tokenName: string) => CliResolvedToken;

export type CliTokenResolverInput = {
  headers?: Record<string, string | undefined>;
  flags?: Record<string, unknown>;
  env?: CliEnv;
  localConfig?: Record<string, string | undefined>;
  globalConfig?: Record<string, string | undefined>;
  stdinTokens?: Record<string, string | undefined>;
};

export function createCliTokenResolver(input: CliTokenResolverInput): CliTokenResolver {
  return (tokenName) => resolveCliToken(tokenName, input);
}

export function resolveCliToken(tokenName: string, input: CliTokenResolverInput): CliResolvedToken {
  const aliases = logicalTokenAliases(tokenName);
  const sources: Array<[CliTokenSource, Record<string, unknown> | undefined]> = [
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

export function resolveAuthHeaders(
  tokenNames: readonly string[],
  resolver: CliTokenResolver
): Record<string, string | undefined> {
  return tokenNames.reduce<Record<string, string | undefined>>((headers, tokenName) => {
    headers[tokenName] = resolver(tokenName).value;
    return headers;
  }, {});
}

export const requireAuthToken: CliMiddleware = (req, res) => {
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

export const requireAdminActor: CliMiddleware = (req, res) => {
  const roles = req.actor?.roles ?? [];

  if (!req.actor?.authenticated) {
    return res.blocked("Authenticated actor is required.");
  }

  if (!roles.includes("admin")) {
    return res.blocked("Admin actor is required.");
  }
};

export function logicalTokenAliases(tokenName: string): string[] {
  const lower = tokenName.toLowerCase();
  const kebab = lower.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const snake = kebab.replace(/-/g, "_");
  const camel = kebab.replace(/-([a-z0-9])/g, (_, value: string) => value.toUpperCase());
  const upperSnake = snake.toUpperCase();

  return Array.from(new Set([tokenName, lower, kebab, snake, camel, upperSnake]));
}

function findTokenValue(values: Record<string, unknown> | undefined, aliases: string[]): string | undefined {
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

function readRoles(req: Parameters<CliMiddleware>[0]): string[] {
  const roleValue =
    req.headers["x-role"] ??
    req.headers["x-roles"] ??
    (typeof req.query === "object" && req.query !== null
      ? ((req.query as Record<string, unknown>).role as string | undefined) ??
        ((req.query as Record<string, unknown>).roles as string | undefined)
      : undefined);

  if (!roleValue) {
    return [];
  }

  return String(roleValue)
    .split(",")
    .map((role) => role.trim())
    .filter(Boolean);
}


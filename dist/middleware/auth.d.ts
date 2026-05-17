import { CliMiddleware } from "./Middleware";
import { CliEnv } from "../request/CliContext";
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
export declare function createCliTokenResolver(input: CliTokenResolverInput): CliTokenResolver;
export declare function resolveCliToken(tokenName: string, input: CliTokenResolverInput): CliResolvedToken;
export declare function resolveAuthHeaders(tokenNames: readonly string[], resolver: CliTokenResolver): Record<string, string | undefined>;
export declare const requireAuthToken: CliMiddleware;
export declare const requireAdminActor: CliMiddleware;
export declare function logicalTokenAliases(tokenName: string): string[];

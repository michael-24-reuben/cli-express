import { CliEnv, CliExecutionContext, CliTokenResolution, CliTraceEvent } from "../request/CliContext.js";
import { CliResponseResult } from "../request/CliResponse.js";
import { AnyCliRoute, CliExecuteOptions, CliRouteMatch } from "./cli-records.js";
export type ParsedCliArgs = {
    commandArgs: string[];
    query: Record<string, unknown>;
    bodyArg?: string;
    bodyFile?: string;
    wantsStdinBody: boolean;
};
export declare function normalizeInput(input: string | string[]): string[];
export declare function parseCliArgs(argv: string[]): ParsedCliArgs;
export declare function resolveBody<ReqBody, Query>(parsed: ParsedCliArgs, options: CliExecuteOptions<ReqBody, Query>): Promise<unknown>;
export declare function tokenizeCommandArgs(args: string[]): string[];
export declare function matchPattern(pattern: string, commandTokens: string[]): {
    params: Record<string, string>;
    remainingArgs: string[];
} | undefined;
export declare function collectTokenNames(meta: AnyCliRoute["meta"]): string[];
export declare function createContext(input: {
    invokedAt: Date;
    rawInput: string[];
    match: CliRouteMatch;
    query: Record<string, unknown>;
    env: CliEnv;
    cwd: string;
    tokens: Record<string, CliTokenResolution>;
}): CliExecutionContext;
export declare function trace(type: CliTraceEvent["type"], note: string): CliTraceEvent;
export declare function withDuration<T>(result: CliResponseResult<T>, startedAt: Date, now: (() => Date) | undefined): CliResponseResult<T>;
export declare function normalizePathPrefix(pathPrefix: string | undefined): string | undefined;
export declare function joinCliPath(prefix: string, path: string): string;

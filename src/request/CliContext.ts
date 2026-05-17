import {CliRouteMeta} from "../router/route-types";

export type CliEnv = Record<string, string | undefined>;

export type CliActor = {
    type: string;
    id?: string;
    name?: string;
    roles?: string[];
    authenticated?: boolean;
    tokenName?: string;
    tokenSource?: string;
    [key: string]: unknown;
};

export type CliRouteContext = {
    id: string;
    path: string;
    meta: CliRouteMeta;
};

export type CliTokenResolution = {
    name: string;
    value?: string;
    source?: "headers" | "flags" | "env" | "localConfig" | "globalConfig" | "stdin";
};

export type CliTraceEvent = {
    at: Date;
    type: "route:matched" | "middleware:start" | "middleware:end" | "handler:start" | "handler:end" | "error";
    note: string;
    durationMs?: number;
};

export type CliExecutionContext = {
    invokedAt: Date;
    cwd: string;
    argv: string[];
    rawInput: string[];
    commandArgs: string[];
    flags: Record<string, unknown>;
    env: CliEnv;
    route: CliRouteContext;
    tokens: Record<string, CliTokenResolution>;
    trace: CliTraceEvent[];
};


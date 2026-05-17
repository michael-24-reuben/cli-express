import { CliActor, CliEnv } from "../request/CliContext.js";
import { CliRouterListener } from "./CliRouterListener.js";
import { CliRoute } from "./CliRoute.js";
import { MaybePromise } from "./route-types.js";
export type AnyCliRoute = CliRoute<unknown, unknown, unknown, unknown>;
export type CliExecuteOptions<ReqBody = unknown, Query = Record<string, unknown>> = {
    query?: Partial<Query> | Record<string, unknown>;
    body?: ReqBody;
    headers?: Record<string, string | undefined>;
    env?: CliEnv;
    cwd?: string;
    stdin?: string;
    stdinTokens?: Record<string, string | undefined>;
    localConfig?: Record<string, string | undefined>;
    globalConfig?: Record<string, string | undefined>;
    readFile?: (path: string) => MaybePromise<string>;
    now?: () => Date;
    allowStdinBody?: boolean;
    actor?: CliActor;
};
export type CliRouteMatch = {
    route: AnyCliRoute;
    params: Record<string, unknown>;
    query: Record<string, unknown>;
    commandArgs: string[];
    remainingArgs: string[];
};
export type CliRegisterOptions = {
    pathPrefix?: string;
    listeners?: readonly CliRouterListener[];
};

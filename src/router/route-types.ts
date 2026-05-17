import {CliMiddleware} from "../middleware/Middleware";
import {CliRequest} from "../request/CliRequest";
import {CliResponseResult, CliResponseToolkit} from "../request/CliResponse";
import {AnyCliRoute} from "./cli-records.js";
import {CliRoute} from "./CliRoute.js";

export type MaybePromise<T> = T | Promise<T>;
export type CliRouteId = string;
export type CliRouteMethod = "COMMAND" | "QUERY" | "TASK" | "GENERATOR";

export type CommandAvailabilityState = "Enabled" | "Revoked" | "Disabled";
export type LegacyCommandAvailabilityState = "available" | "disabled" | "hidden" | "experimental";
export type RouteAvailability<Params = unknown, ReqBody = unknown, Query = unknown> =
    | CommandAvailabilityState
    | LegacyCommandAvailabilityState
    | boolean
    | ((req: CliRequest<Params, ReqBody, Query>, currState: CommandAvailabilityState) => boolean);

export type CliCommandAvailability<Params = unknown, ReqBody = unknown, Query = unknown> = {
    status: RouteAvailability<Params, ReqBody, Query>;
    reason?: string;
};

export type CliAuth =
    | { type: "public" }
    | { type: "accessToken"; headers: readonly string[] }
    | { type: "apiKey"; headers: readonly string[] }
    | { type: "authToken"; headers: readonly string[] }
    | { type: "custom"; headers: readonly string[]; description: string };

export type CliTokenMeta = {
    name: string;
    description?: string;
    required?: boolean;
};

export type CliAccessMode = "public" | "authenticated" | "admin";

export type CliAccessPolicy = {
    mode?: CliAccessMode;
    roles?: readonly string[];
    requireAllRoles?: boolean;
    reason?: string;
};

export type CliTypeShape = {
    params?: string;
    query?: string;
    body?: string;
    response?: string;
};

export type CliRouteSchemaQueryBinding = {
    query: string;
    pattern: string;
};

export type CliRouteSchemaQueryEntry = string | CliRouteSchemaQueryBinding;

export type CliRouteSchemaMeta = {
    params?: readonly string[];
    query?: readonly CliRouteSchemaQueryEntry[];
    body?: string | readonly string[];
    responses?: readonly string[];
    errors?: readonly string[];
};

export type CliRouteMeta<Params = unknown, ReqBody = unknown, Query = unknown> = {
    id: CliRouteId;
    method: CliRouteMethod;
    path: string;
    summary?: string;
    description?: string;
    tags?: string[];
    availability?: CliCommandAvailability<Params, ReqBody, Query>;
    visible?: boolean;
    auth?: CliAuth;
    headers?: readonly (string | CliTokenMeta)[];
    types?: CliTypeShape;
    access?: CliAccessPolicy;
    tracking?: {
        trackRequests?: boolean;
        trackLatency?: boolean;
        trackErrors?: boolean;
    };
    notes?: string[];
    schema?: CliRouteSchemaMeta;
};

export type CliRouteHandler<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown> = (
    req: CliRequest<Params, ReqBody, Query>,
    res: CliResponseToolkit<ResBody>
) => MaybePromise<CliResponseResult<ResBody>>;

export type CliRouteDefinition<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown> = {
    path: string;
    aliases?: string[];
    meta: Partial<CliRouteMeta<Params, ReqBody, Query>> & Pick<CliRouteMeta<Params, ReqBody, Query>, "id">;
    middlewares?: CliMiddleware<Params, ReqBody, Query, ResBody>[];
    handler: CliRouteHandler<Params, ReqBody, Query, ResBody>;
};

export type CliRouteInput<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown> =
    Omit<CliRouteDefinition<Params, ReqBody, Query, ResBody>, "path">;

export type CliRouteSummary<Params = unknown, ReqBody = unknown, Query = unknown> = {
    id: string;
    path: string;
    aliases: string[];
    meta: CliRouteMeta<Params, ReqBody, Query>;
};

export type CliRouteSchemaRoute<Params = unknown, ReqBody = unknown, Query = unknown> = {
    id: string;
    path: string;
    aliases: string[];
    params: string[];
    query: CliRouteSchemaQueryEntry[];
    access: CliAccessMode;
    middlewares: string[];
    responses: string[];
    errors: string[];
    meta: CliRouteMeta<Params, ReqBody, Query>;
};

export type CliRouterSchema = {
    routes: CliRouteSchemaRoute[];
};

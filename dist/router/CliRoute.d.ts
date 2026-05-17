import { CliRouteDefinition, CliRouteMeta, CliRouteSchemaRoute, CliRouteSummary } from "./route-types";
export declare class CliRoute<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown> {
    readonly path: string;
    readonly aliases: string[];
    readonly definition: CliRouteDefinition<Params, ReqBody, Query, ResBody>;
    readonly meta: CliRouteMeta<Params, ReqBody, Query>;
    constructor(definition: CliRouteDefinition<Params, ReqBody, Query, ResBody>);
    summary(): CliRouteSummary<Params, ReqBody, Query>;
    schema(): CliRouteSchemaRoute<Params, ReqBody, Query>;
}

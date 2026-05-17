import {CliRouteDefinition, CliRouteMeta, CliRouteSummary} from "./route-types";

export class CliRoute<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown> {
    public readonly path: string;
    public readonly aliases: string[];
    public readonly definition: CliRouteDefinition<Params, ReqBody, Query, ResBody>;
    public readonly meta: CliRouteMeta<Params, ReqBody, Query>;

    constructor(definition: CliRouteDefinition<Params, ReqBody, Query, ResBody>) {
        this.path = definition.path;
        this.aliases = definition.aliases ?? [];
        this.definition = definition;
        this.meta = normalizeRouteMeta<Params, ReqBody, Query>(definition.path, definition.meta);
    }

    summary(): CliRouteSummary<Params, ReqBody, Query> {
        return {
            id: this.meta.id,
            path: this.path,
            aliases: [...this.aliases],
            meta: this.meta,
        };
    }
}

function normalizeRouteMeta<Params = unknown, ReqBody = unknown, Query = unknown>(
    path: string,
    meta: CliRouteDefinition<Params, ReqBody, Query, unknown>["meta"]
): CliRouteMeta<Params, ReqBody, Query> {
    return {
        method: "COMMAND",
        visible: true,
        ...meta,
        id: meta.id,
        path: meta.path ?? path,
    };
}

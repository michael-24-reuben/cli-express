import {describeCliRoutePattern} from "./CliRoutePattern.js";
import {CliRouteDefinition, CliRouteMeta, CliRouteSchemaRoute, CliRouteSummary} from "./route-types";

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

    schema(): CliRouteSchemaRoute<Params, ReqBody, Query> {
        const pattern = describeCliRoutePattern(this.path);

        return {
            id: this.meta.id,
            path: this.path,
            aliases: [...this.aliases],
            params: [...(this.meta.schema?.params ?? pattern.params)],
            query: [...(this.meta.schema?.query ?? [])],
            access: this.meta.access?.mode ?? authToAccessMode(this.meta.auth),
            middlewares: (this.definition.middlewares ?? []).map((middleware) => middleware.name || "anonymous"),
            responses: [...(this.meta.schema?.responses ?? responseTypes(this.meta))],
            errors: [...(this.meta.schema?.errors ?? [])],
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

function authToAccessMode(auth: CliRouteMeta["auth"]): CliRouteSchemaRoute["access"] {
    if (!auth || auth.type === "public") {
        return "public";
    }

    return "authenticated";
}

function responseTypes<Params = unknown, ReqBody = unknown, Query = unknown>(
    meta: CliRouteMeta<Params, ReqBody, Query>
): string[] {
    return meta.types?.response ? [meta.types.response] : [];
}

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CliRoute = void 0;
const CliRoutePattern_js_1 = require("./CliRoutePattern.js");
class CliRoute {
    path;
    aliases;
    definition;
    meta;
    constructor(definition) {
        this.path = definition.path;
        this.aliases = definition.aliases ?? [];
        this.definition = definition;
        this.meta = normalizeRouteMeta(definition.path, definition.meta);
    }
    summary() {
        return {
            id: this.meta.id,
            path: this.path,
            aliases: [...this.aliases],
            meta: this.meta,
        };
    }
    schema() {
        const pattern = (0, CliRoutePattern_js_1.describeCliRoutePattern)(this.path);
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
exports.CliRoute = CliRoute;
function normalizeRouteMeta(path, meta) {
    return {
        method: "COMMAND",
        visible: true,
        ...meta,
        id: meta.id,
        path: meta.path ?? path,
    };
}
function authToAccessMode(auth) {
    if (!auth || auth.type === "public") {
        return "public";
    }
    return "authenticated";
}
function responseTypes(meta) {
    return meta.types?.response ? [meta.types.response] : [];
}

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CliRoute = void 0;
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

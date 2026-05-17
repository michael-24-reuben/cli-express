"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CliResponse = void 0;
exports.normalizeCliError = normalizeCliError;
class CliResponse {
    commandId;
    constructor(commandId) {
        this.commandId = commandId;
    }
    ok(data, meta = {}) {
        return this.result(true, "success", 200, { data, meta });
    }
    created(data, meta = {}) {
        return this.result(true, "success", 201, { data, meta });
    }
    fail(error, code = 500, meta = {}) {
        return this.result(false, "failed", code, {
            error: normalizeCliError(error),
            meta,
        });
    }
    blocked(reason, meta = {}) {
        return this.result(false, "blocked", 403, {
            error: {
                code: "CLI_BLOCKED",
                message: reason,
            },
            meta,
        });
    }
    skipped(reason, meta = {}) {
        return this.result(true, "skipped", 204, {
            error: {
                code: "CLI_SKIPPED",
                message: reason,
            },
            meta,
        });
    }
    result(ok, status, code, payload) {
        return {
            ok,
            status,
            code,
            data: payload.data,
            error: payload.error,
            meta: {
                commandId: this.commandId,
                ...payload.meta,
            },
        };
    }
}
exports.CliResponse = CliResponse;
function normalizeCliError(error) {
    if (isCliErrorBody(error)) {
        return error;
    }
    if (error instanceof Error) {
        return {
            code: error.name || "CLI_ERROR",
            message: error.message,
        };
    }
    if (typeof error === "string") {
        return {
            code: "CLI_ERROR",
            message: error,
        };
    }
    return {
        code: "CLI_ERROR",
        message: "Command execution failed.",
        details: error,
    };
}
function isCliErrorBody(value) {
    return (typeof value === "object" &&
        value !== null &&
        typeof value.code === "string" &&
        typeof value.message === "string");
}

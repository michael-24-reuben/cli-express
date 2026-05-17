"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CliRouteRegistry = void 0;
exports.normalizeAvailabilityState = normalizeAvailabilityState;
class CliRouteRegistry {
    routes = new Map();
    register(route) {
        if (this.routes.has(route.meta.id)) {
            throw new Error(`Duplicate route id: ${route.meta.id}`);
        }
        this.routes.set(route.meta.id, {
            route,
            stats: {
                calls: 0,
                success: 0,
                errors: 0,
                avgLatencyMs: 0,
            },
        });
    }
    getAll() {
        return [...this.routes.values()].map((entry) => entry.route);
    }
    getById(id) {
        return this.routes.get(id)?.route;
    }
    list() {
        return this.getAll()
            .filter((route) => route.meta.visible !== false)
            .map((route) => route.summary());
    }
    getStats(id) {
        const stats = this.routes.get(id)?.stats;
        return stats ? { ...stats } : undefined;
    }
    recordInvocation(id, input) {
        const entry = this.routes.get(id);
        if (!entry) {
            return;
        }
        const nextCalls = entry.stats.calls + 1;
        entry.stats.avgLatencyMs =
            (entry.stats.avgLatencyMs * entry.stats.calls + input.durationMs) / nextCalls;
        entry.stats.calls = nextCalls;
        entry.stats.lastCalledAt = input.at.getTime();
        if (input.ok) {
            entry.stats.success += 1;
        }
        else {
            entry.stats.errors += 1;
        }
    }
}
exports.CliRouteRegistry = CliRouteRegistry;
function normalizeAvailabilityState(state) {
    if (state === false || state === "disabled" || state === "hidden" || state === "Disabled") {
        return "Disabled";
    }
    if (state === "Revoked") {
        return "Revoked";
    }
    return "Enabled";
}

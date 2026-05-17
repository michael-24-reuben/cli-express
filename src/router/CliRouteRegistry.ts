import {AnyCliRoute} from "./cli-records.js";
import {CliRouteSummary, CommandAvailabilityState, LegacyCommandAvailabilityState} from "./route-types.js";

export type CliRouteRuntimeStats = {
    calls: number;
    success: number;
    errors: number;
    avgLatencyMs: number;
    lastCalledAt?: number;
};

export type CliRegisteredRoute = {
    route: AnyCliRoute;
    stats: CliRouteRuntimeStats;
};

export class CliRouteRegistry {
    private readonly routes = new Map<string, CliRegisteredRoute>();

    register(route: AnyCliRoute): void {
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

    getAll(): AnyCliRoute[] {
        return [...this.routes.values()].map((entry) => entry.route);
    }

    getById(id: string): AnyCliRoute | undefined {
        return this.routes.get(id)?.route;
    }

    list(): CliRouteSummary[] {
        return this.getAll()
            .filter((route) => route.meta.visible !== false)
            .map((route) => route.summary());
    }

    getStats(id: string): CliRouteRuntimeStats | undefined {
        const stats = this.routes.get(id)?.stats;

        return stats ? {...stats} : undefined;
    }

    recordInvocation(id: string, input: { ok: boolean; durationMs: number; at: Date }): void {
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
        } else {
            entry.stats.errors += 1;
        }
    }
}

export function normalizeAvailabilityState(
    state: CommandAvailabilityState | LegacyCommandAvailabilityState | boolean | undefined
): CommandAvailabilityState {
    if (state === false || state === "disabled" || state === "hidden" || state === "Disabled") {
        return "Disabled";
    }

    if (state === "Revoked") {
        return "Revoked";
    }

    return "Enabled";
}

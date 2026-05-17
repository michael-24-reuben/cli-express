import { AnyCliRoute } from "./cli-records.js";
import { CliRouteSummary, CommandAvailabilityState, LegacyCommandAvailabilityState } from "./route-types.js";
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
export declare class CliRouteRegistry {
    private readonly routes;
    register(route: AnyCliRoute): void;
    getAll(): AnyCliRoute[];
    getById(id: string): AnyCliRoute | undefined;
    list(): CliRouteSummary[];
    getStats(id: string): CliRouteRuntimeStats | undefined;
    recordInvocation(id: string, input: {
        ok: boolean;
        durationMs: number;
        at: Date;
    }): void;
}
export declare function normalizeAvailabilityState(state: CommandAvailabilityState | LegacyCommandAvailabilityState | boolean | undefined): CommandAvailabilityState;

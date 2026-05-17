export type CliRouteInvocationContext = {
    routeId: string;
    path: string;
    startedAt: number;
    durationMs: number;
    ok: boolean;
    statusCode: number;
    argv: string[];
    params: unknown;
    query: unknown;
    actorId?: string;
    error?: unknown;
};

export type CliRouterListener = (context: CliRouteInvocationContext) => void | Promise<void>;

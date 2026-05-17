export type CliResponseStatus = "success" | "failed" | "blocked" | "skipped";
export type CliErrorBody = {
    code: string;
    message: string;
    details?: unknown;
};
export type CliResponseMeta = {
    commandId: string;
    durationMs?: number;
    warnings?: string[];
    trace?: unknown[];
};
export type CliResponseResult<T = unknown> = {
    ok: boolean;
    status: CliResponseStatus;
    code: number;
    data?: T;
    error?: CliErrorBody;
    meta: CliResponseMeta;
};
export interface CliResponseToolkit<T = unknown> {
    ok(data: T, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
    created(data: T, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
    fail(error: unknown, code?: number, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
    blocked(reason: string, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
    skipped(reason: string, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
}
export declare class CliResponse<T = unknown> implements CliResponseToolkit<T> {
    private readonly commandId;
    constructor(commandId: string);
    ok(data: T, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
    created(data: T, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
    fail(error: unknown, code?: number, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
    blocked(reason: string, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
    skipped(reason: string, meta?: Partial<CliResponseMeta>): CliResponseResult<T>;
    private result;
}
export declare function normalizeCliError(error: unknown): CliErrorBody;

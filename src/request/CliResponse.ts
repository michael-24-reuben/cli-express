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

export class CliResponse<T = unknown> implements CliResponseToolkit<T> {
  constructor(private readonly commandId: string) {}

  ok(data: T, meta: Partial<CliResponseMeta> = {}): CliResponseResult<T> {
    return this.result(true, "success", 200, { data, meta });
  }

  created(data: T, meta: Partial<CliResponseMeta> = {}): CliResponseResult<T> {
    return this.result(true, "success", 201, { data, meta });
  }

  fail(error: unknown, code = 500, meta: Partial<CliResponseMeta> = {}): CliResponseResult<T> {
    return this.result(false, "failed", code, {
      error: normalizeCliError(error),
      meta,
    });
  }

  blocked(reason: string, meta: Partial<CliResponseMeta> = {}): CliResponseResult<T> {
    return this.result(false, "blocked", 403, {
      error: {
        code: "CLI_BLOCKED",
        message: reason,
      },
      meta,
    });
  }

  skipped(reason: string, meta: Partial<CliResponseMeta> = {}): CliResponseResult<T> {
    return this.result(true, "skipped", 204, {
      error: {
        code: "CLI_SKIPPED",
        message: reason,
      },
      meta,
    });
  }

  private result(
    ok: boolean,
    status: CliResponseStatus,
    code: number,
    payload: {
      data?: T;
      error?: CliErrorBody;
      meta?: Partial<CliResponseMeta>;
    }
  ): CliResponseResult<T> {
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

export function normalizeCliError(error: unknown): CliErrorBody {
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

function isCliErrorBody(value: unknown): value is CliErrorBody {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { code?: unknown }).code === "string" &&
    typeof (value as { message?: unknown }).message === "string"
  );
}


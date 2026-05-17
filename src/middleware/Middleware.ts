import { CliRequest } from "../request/CliRequest";
import { CliResponseResult, CliResponseToolkit } from "../request/CliResponse";
import { MaybePromise } from "../router/route-types";

export type CliMiddleware<Params = unknown, ReqBody = unknown, Query = unknown, ResBody = unknown> = (
  req: CliRequest<Params, ReqBody, Query>,
  res: CliResponseToolkit<ResBody>,
  next: () => MaybePromise<void>
) => MaybePromise<CliResponseResult<ResBody> | void>;

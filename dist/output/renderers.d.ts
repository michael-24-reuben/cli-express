import { CliResponseResult } from "../request/CliResponse";
import { CliRouteSummary } from "../router/route-types";
export type CliOutputFormat = "json" | "pretty" | "silent" | "raw" | "table";
export declare function renderCliResponse(response: CliResponseResult, format?: CliOutputFormat): string;
export declare function renderRouteList(routes: CliRouteSummary[], format?: CliOutputFormat): string;

import { CliActor, CliEnv, CliExecutionContext } from "./CliContext";
export interface CliRequest<Params = unknown, ReqBody = unknown, Query = unknown> {
    id: string;
    path: string;
    argv: string[];
    params: Params;
    query: Query;
    body: ReqBody;
    headers: Record<string, string | undefined>;
    env: CliEnv;
    cwd: string;
    actor?: CliActor;
    context: CliExecutionContext;
}
export type AuthenticatedCliRequest<Params = unknown, ReqBody = unknown, Query = unknown> = CliRequest<Params, ReqBody, Query> & {
    actor: CliActor & {
        authenticated: true;
    };
};

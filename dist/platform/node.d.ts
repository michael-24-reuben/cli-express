import { CliExecuteOptions } from "../router/cli-records.js";
import { CliRouter } from "../router/CliRouter";
import { CliResponseResult } from "../request/CliResponse";
import { CliOutputFormat } from "../output/renderers";
export type CliNodeRunOptions = CliExecuteOptions & {
    argv?: string[];
    outputFormat?: CliOutputFormat;
    writeOutput?: boolean;
};
export declare function executeFromArgv(router: CliRouter, options?: CliNodeRunOptions): Promise<CliResponseResult>;
export declare function runFromArgv(router: CliRouter, options?: CliNodeRunOptions): Promise<CliResponseResult>;

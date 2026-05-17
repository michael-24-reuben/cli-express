import {CliExecuteOptions} from "../router/cli-records.js";
import { CliRouter } from "../router/CliRouter";
import { CliResponseResult } from "../request/CliResponse";
import { renderCliResponse, CliOutputFormat } from "../output/renderers";

declare const require: undefined | ((id: string) => unknown);
declare const process:
  | undefined
  | {
      argv: string[];
      env: Record<string, string | undefined>;
      cwd(): string;
      stdin?: { isTTY?: boolean };
      stdout?: { write(value: string): void };
      stderr?: { write(value: string): void };
      exitCode?: number;
    };

type NodeFs = {
  readFileSync(path: string | number, encoding: "utf8"): string;
};

export type CliNodeRunOptions = CliExecuteOptions & {
  argv?: string[];
  outputFormat?: CliOutputFormat;
  writeOutput?: boolean;
};

export async function executeFromArgv(
  router: CliRouter,
  options: CliNodeRunOptions = {}
): Promise<CliResponseResult> {
  const argv = options.argv ?? process?.argv.slice(2) ?? [];
  const stdin = options.stdin ?? readStdinIfRequested(argv);

  return router.execute(argv, {
    ...options,
    env: options.env ?? process?.env ?? {},
    cwd: options.cwd ?? process?.cwd() ?? ".",
    stdin,
    readFile: options.readFile ?? readTextFile,
  });
}

export async function runFromArgv(router: CliRouter, options: CliNodeRunOptions = {}): Promise<CliResponseResult> {
  const response = await executeFromArgv(router, options);
  const output = renderCliResponse(response, options.outputFormat ?? "pretty");

  if (options.writeOutput !== false && output) {
    const stream = response.ok ? process?.stdout : process?.stderr;
    stream?.write(`${output}\n`);
  }

  if (!response.ok && process) {
    process.exitCode = response.code > 0 ? response.code : 1;
  }

  return response;
}

function readTextFile(path: string): string {
  return getFs().readFileSync(path, "utf8");
}

function readStdinIfRequested(argv: string[]): string | undefined {
  if (!argv.includes("--body-stdin") || process?.stdin?.isTTY !== false) {
    return undefined;
  }

  return getFs().readFileSync(0, "utf8");
}

function getFs(): NodeFs {
  if (!require) {
    throw new Error("Node require is unavailable in this runtime.");
  }

  return require("node:fs") as NodeFs;
}

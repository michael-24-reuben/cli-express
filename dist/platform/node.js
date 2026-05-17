"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executeFromArgv = executeFromArgv;
exports.runFromArgv = runFromArgv;
const renderers_1 = require("../output/renderers");
async function executeFromArgv(router, options = {}) {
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
async function runFromArgv(router, options = {}) {
    const response = await executeFromArgv(router, options);
    const output = (0, renderers_1.renderCliResponse)(response, options.outputFormat ?? "pretty");
    if (options.writeOutput !== false && output) {
        const stream = response.ok ? process?.stdout : process?.stderr;
        stream?.write(`${output}\n`);
    }
    if (!response.ok && process) {
        process.exitCode = response.code > 0 ? response.code : 1;
    }
    return response;
}
function readTextFile(path) {
    return getFs().readFileSync(path, "utf8");
}
function readStdinIfRequested(argv) {
    if (!argv.includes("--body-stdin") || process?.stdin?.isTTY !== false) {
        return undefined;
    }
    return getFs().readFileSync(0, "utf8");
}
function getFs() {
    if (!require) {
        throw new Error("Node require is unavailable in this runtime.");
    }
    return require("node:fs");
}

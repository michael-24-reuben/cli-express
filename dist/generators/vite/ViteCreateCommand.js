"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ViteCreateCommand = void 0;
const knownGenerators = new Set(["vite", "react", "next", "node", "express", "vue", "angular", "empty"]);
const requireKnownGenerator = (req, res) => {
    if (!knownGenerators.has(req.params.generator)) {
        return res.fail({
            code: "UNKNOWN_GENERATOR",
            message: `Unknown project generator: ${req.params.generator}`,
            details: {
                supportedGenerators: [...knownGenerators],
            },
        }, 400);
    }
};
exports.ViteCreateCommand = {
    register(router) {
        router.command(":create/:generator/:(option1|option2|dry-run)+", {
            aliases: ["create/:generator/:(option1|option2|dry-run)+"],
            meta: {
                id: "project.create",
                method: "GENERATOR",
                availability: {
                    status: (req, currState) => Boolean(req.params.generator) && currState === "Enabled",
                },
                summary: "Create a project from a generator plan.",
                description: "Returns a structured creation plan for a supported project generator.",
                auth: {
                    type: "public",
                },
                headers: [
                    {
                        name: "Authorization",
                        description: "Optional logical token slot for authenticated generator workflows.",
                        required: false,
                    },
                ],
                tags: ["generator", "vite", "project"],
                types: {
                    params: "ProjectCreateParams",
                    query: "ProjectCreateOptions",
                    body: "ProjectCreateBody",
                    response: "ProjectCreateResult",
                },
                schema: {
                    query: [
                        {
                            query: "command",
                            pattern: "project",
                        },
                        {
                            query: "name",
                            pattern: ":create",
                        },
                        "language",
                        "packageManager",
                        "dryRun",
                    ],
                    responses: ["ProjectCreateResult"],
                    errors: ["CLI_ROUTE_NOT_FOUND", "UNKNOWN_GENERATOR"],
                },
                tracking: {
                    trackRequests: true,
                    trackLatency: true,
                    trackErrors: true,
                },
            },
            middlewares: [requireKnownGenerator],
            handler: async (req, res) => {
                const projectName = req.query.name ?? `${req.params.generator}-app`;
                const dryRun = req.query.dryRun !== false;
                const targetDir = req.body?.targetDir ?? `${req.cwd}/${projectName}`;
                const packageManager = req.query.packageManager ?? "npm";
                const plannedFiles = planFiles(req.params.generator, req.query.language ?? "ts");
                return res.ok({
                    projectName,
                    generator: req.params.generator,
                    targetDir,
                    dryRun,
                    plannedFiles,
                    filesCreated: dryRun ? [] : plannedFiles,
                    commandsSuggested: [
                        `cd ${targetDir}`,
                        `${packageManager} install`,
                        `${packageManager} run dev`,
                    ],
                });
            },
        });
    },
};
function planFiles(generator, language) {
    if (generator === "empty") {
        return ["README.md"];
    }
    if (generator === "node" || generator === "express") {
        return ["package.json", `src/index.${language}`];
    }
    return ["package.json", "index.html", `src/main.${language === "ts" ? "ts" : "js"}`];
}

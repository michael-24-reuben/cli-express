import {CliCommandModule} from "../../command/CliCommand";
import {CliMiddleware} from "../../middleware/Middleware";

export type ProjectCreateParams = {
    generator: string;
    options: string[];
};

export type ProjectCreateOptions = {
    name?: string;
    language?: "ts" | "js";
    packageManager?: "npm" | "pnpm" | "yarn";
    dryRun?: boolean;
    role?: string;
    roles?: string;
};

export type ProjectCreateBody = {
    targetDir?: string;
    files?: string[];
};

export type ProjectCreateResult = {
    projectName: string;
    generator: string;
    targetDir: string;
    dryRun: boolean;
    filesCreated: string[];
    plannedFiles: string[];
    commandsSuggested: string[];
};

const knownGenerators = new Set(["vite", "react", "next", "node", "express", "vue", "angular", "empty"]);

const requireKnownGenerator: CliMiddleware<ProjectCreateParams, ProjectCreateBody, ProjectCreateOptions, ProjectCreateResult> = (
    req,
    res
) => {
    if (!knownGenerators.has(req.params.generator)) {
        return res.fail(
            {
                code: "UNKNOWN_GENERATOR",
                message: `Unknown project generator: ${req.params.generator}`,
                details: {
                    supportedGenerators: [...knownGenerators],
                },
            },
            400
        );
    }
};

export const ViteCreateCommand: CliCommandModule = {
    register(router) {
        router.command<ProjectCreateParams, ProjectCreateBody, ProjectCreateOptions, ProjectCreateResult>(
            ":create/:generator/:(option1|option2|dry-run)+",
            {
                aliases: ["create/:generator/:(option1|option2|dry-run)+"],
                meta: {
                    id: "project.create",
                    method: "GENERATOR",
                    availability: {
                        status: (req, currState) =>
                            Boolean(req.params.generator) && currState === "Enabled",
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
            }
        );
    },
};

function planFiles(generator: string, language: "ts" | "js"): string[] {
    if (generator === "empty") {
        return ["README.md"];
    }

    if (generator === "node" || generator === "express") {
        return ["package.json", `src/index.${language}`];
    }

    return ["package.json", "index.html", `src/main.${language === "ts" ? "ts" : "js"}`];
}
